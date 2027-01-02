import {
    AvatarAction,
    AvatarScaleType,
    AvatarSetType,
    GetAvatarRenderManager,
    GetRoomEngine,
    GetSessionDataManager,
    type IAvatarImageListener,
    type IRoomSession,
    RoomObjectCategory,
    RoomObjectUserType,
    RoomObjectVariable,
    TextureUtils
} from '@octane/renderer';
import type { PicnicCrowdRoom } from './PicnicCrowd';
import type { PicnicStage } from './PicnicStage';
import type { PicnicSpot } from './picnicMath';

export const ROOM_CANVAS_ID = 1;
export const HEART_SIGN = 11;
/** How long a heart sign counts: after that the heart in the sky is made. */
export const HEART_SIGN_MS = 4500;

const LAMP = 'room_info15_lamp1';
const BLANKET = 'room_pcnc15_blanket';

/** A player who held up the heart: the same avatar leaving and coming back is another one. */
type HeartSigns = Map<number, { instanceId: number; startMs: number }>;

/** Remembers who holds up the heart sign, and since when. */
export const noteHeartSigns = (roomId: number, timeMs: number, signs: HeartSigns) => {
    for (const unit of GetRoomEngine().getRoomObjects(roomId, RoomObjectCategory.UNIT)) {
        if (unit.type !== RoomObjectUserType.USER || unit.model?.getValue<number>(RoomObjectVariable.FIGURE_SIGN) !== HEART_SIGN) continue;
        if (signs.get(unit.id)?.instanceId !== unit.instanceId) signs.set(unit.id, { instanceId: unit.instanceId, startMs: timeMs });
    }
};

/** The places the show aims at: the picnic blankets and lamps, and the players who held up a heart. */
export const picnicSpots = (session: IRoomSession, stage: PicnicStage, signs: HeartSigns | null): { guests: PicnicSpot[]; lamps: PicnicSpot[] } => {
    const engine = GetRoomEngine();
    const { roomId } = session;
    const guests: PicnicSpot[] = [];
    const lamps: PicnicSpot[] = [];

    for (const { id, type } of engine.getRoomObjects(roomId, RoomObjectCategory.FLOOR)) {
        if (type !== LAMP && type !== BLANKET) continue;

        const place = engine.getRoomObjectScreenLocation(roomId, id, RoomObjectCategory.FLOOR, ROOM_CANVAS_ID);
        const box = engine.getRoomObjectBoundingRectangle(roomId, id, RoomObjectCategory.FLOOR, ROOM_CANVAS_ID);

        if (!place) continue;

        const x = box ? box.x + box.width / 2 : place.x;

        // The light of a lamp is near its top; a blanket lies flat.
        if (type === LAMP) lamps.push(stage.toPlane(x, box ? box.y + box.height * 0.22 : place.y, place.y));
        else guests.push(stage.toPlane(x, box ? box.y + box.height / 2 : place.y));
    }

    for (const [id, { instanceId, startMs }] of signs ?? []) {
        if (engine.getRoomObject(roomId, id, RoomObjectCategory.UNIT)?.instanceId !== instanceId) continue;

        const place = engine.getRoomObjectScreenLocation(roomId, id, RoomObjectCategory.UNIT, ROOM_CANVAS_ID);
        const box = engine.getRoomObjectBoundingRectangle(roomId, id, RoomObjectCategory.UNIT, ROOM_CANVAS_ID);

        // The heart leaves from the sign, which is held above the head.
        if (place) guests.push({ ...stage.toPlane(place.x, box ? box.y : place.y, place.y), startMs, ownAvatar: id === session.ownRoomIndex });
    }

    return { guests, lamps };
};

/** The players of the room for the faces in the fireworks; who the player ignores or blocks gets no face. */
export const createCrowdRoom = (session: IRoomSession): PicnicCrowdRoom & { dispose(): void } => {
    // Only there to have the clothes loaded: the head is asked for again until they are.
    const listener: IAvatarImageListener = { disposed: false, dispose: () => undefined, resetFigure: () => undefined };
    const userOf = (id: number) => session.userDataManager?.getUserData(id);

    return {
        // The own player comes with the list of everyone; a spectator is not on it.
        hasPlayers: () => session.isSpectator || !!userOf(GetSessionDataManager().userId),
        playerIds: () =>
            session.userDataManager
                ?.getRoomUserListSnapshot()
                .filter((user) => user.type === 1)
                .map((user) => user.webID) ?? [],
        figureOf: (id) => userOf(id)?.figure || null,
        isHidden: (id) => {
            const user = userOf(id);

            return !user || GetSessionDataManager().isUserIgnored(id) || GetSessionDataManager().isBlocked(id);
        },
        headOf: (figure, direction) => {
            const avatar = GetAvatarRenderManager().createAvatarImage(figure, AvatarScaleType.LARGE, null, listener);

            if (!avatar) return null;

            try {
                if (avatar.isPlaceholder()) return null;

                avatar.setDirection(AvatarSetType.FULL, direction);
                avatar.initActionAppends();
                avatar.appendAction(AvatarAction.GESTURE, AvatarAction.GESTURE_SMILE);
                avatar.endActionAppends();

                const texture = avatar.processAsTexture(AvatarSetType.HEAD, false);
                const canvas = texture ? (TextureUtils.generateCanvas(texture) as HTMLCanvasElement) : null;

                return canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height) ?? null;
            } finally {
                avatar.dispose();
            }
        },
        dispose: () => {
            listener.disposed = true;
        }
    };
};
