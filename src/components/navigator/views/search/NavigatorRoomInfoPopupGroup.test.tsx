/* @vitest-environment jsdom */

import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    handlers: new Map<unknown, (event: unknown) => void>(),
    send: vi.fn(),
    store: { room: null as unknown, visible: true, x: 0, y: 0 }
}));

vi.mock('@octane/renderer', async (importOriginal) => ({
    ...(await importOriginal<Record<string, unknown>>()),
    GroupInformationEvent: class GroupInformationEvent {},
    GroupInformationComposer: class {
        constructor(
            public id: number,
            public opens: boolean
        ) {}
    }
}));

vi.mock('../../../../api', async (importOriginal) => ({
    ...(await importOriginal<Record<string, unknown>>()),
    GetConfigurationValue: (_key: string, fallback: unknown) => fallback,
    LocalizeText: (key: string) => key,
    SendMessageComposer: mocks.send
}));

vi.mock('../../../../common', () => ({ LayoutBadgeImageView: () => null, LayoutRoomThumbnailView: () => null, UserProfileIconView: () => null }));

vi.mock('../../../../hooks', () => ({
    useHelp: () => ({}),
    useMessageEvent: (type: unknown, handler: (event: unknown) => void) => mocks.handlers.set(type, handler),
    useNavigatorData: () => ({}),
    useNavigatorFavourite: () => ({}),
    useNavigatorRoomInfoPopupStore: (select: (state: unknown) => unknown) => select(mocks.store),
    useNavigatorUiStore: () => null,
    useUserDataSnapshot: () => ({ userId: 1 })
}));

import { GroupInformationEvent } from '@octane/renderer';
import { NavigatorRoomInfoPopupView } from './NavigatorRoomInfoPopupView';

const room = (habboGroupId: number) => ({
    roomId: 5,
    roomName: 'Room',
    ownerId: 2,
    ownerName: 'Bo',
    showOwner: true,
    habboGroupId,
    groupName: 'Group',
    groupBadgeCode: habboGroupId ? 'b1' : ''
});
const told = (group: object) => act(() => mocks.handlers.get(GroupInformationEvent)({ getParser: () => group }));
const icons = () =>
    [...document.querySelectorAll('.octane-navigator-air__room-group-icons img')].map((icon) => JSON.stringify({ ...(icon as HTMLElement).dataset }));

describe('the group of a room in its popup', () => {
    beforeEach(() => {
        mocks.handlers.clear();
        mocks.send.mockClear();
    });

    afterEach(cleanup);

    it('shows a crown to its owner, and how it lets people in and furnish', () => {
        mocks.store.room = room(7);
        render(<NavigatorRoomInfoPopupView />);

        // Asked for without opening its window.
        expect(mocks.send.mock.calls.map(([composer]) => composer)).toEqual([{ id: 7, opens: false }]);
        expect(icons()).toEqual([]);

        told({ id: 7, type: 1, isOwner: true, isAdmin: true, canMembersDecorate: true });

        expect(icons()).toEqual(['{"role":"owner"}', '{"type":"1"}', '{"decorate":""}']);
    });

    it('shows an admin theirs, and a stranger none', () => {
        mocks.store.room = room(7);
        render(<NavigatorRoomInfoPopupView />);
        told({ id: 7, type: 0, isOwner: false, isAdmin: true, canMembersDecorate: false });

        expect(icons()).toEqual(['{"role":"admin"}', '{"type":"0"}']);

        told({ id: 7, type: 2, isOwner: false, isAdmin: false, canMembersDecorate: false });

        expect(icons()).toEqual(['{"type":"2"}']);
    });

    it('does not take another group for it, and asks nothing for a room without one', () => {
        mocks.store.room = room(7);
        render(<NavigatorRoomInfoPopupView />);
        told({ id: 8, type: 1, isOwner: true });

        expect(icons()).toEqual([]);
        cleanup();
        mocks.send.mockClear();

        mocks.store.room = room(0);
        render(<NavigatorRoomInfoPopupView />);

        expect(mocks.send).not.toHaveBeenCalled();
    });
});
