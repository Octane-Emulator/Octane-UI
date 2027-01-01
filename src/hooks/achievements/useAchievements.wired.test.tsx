/* @vitest-environment jsdom */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const events = vi.hoisted(() => new Map<string, (event: unknown) => void>());

vi.mock('@octane/renderer', async (importOriginal) => {
    const named = (name: string) => Object.assign(class {}, { event: name });
    return {
        ...(await importOriginal<Record<string, unknown>>()),
        AchievementData: { STATE_ARCHIVED: 2, STATE_CONTROLLED_BY_WIRED: 4 },
        AchievementEvent: named('achievement'),
        AchievementsScoreEvent: named('score'),
        AuthenticatedEvent: named('authenticated'),
        RequestAchievementsMessageComposer: class {},
        RoomSessionEvent: { ENDED: 'ended' },
        AchievementsEvent: named('achievements'),
        WiredEnvironmentEvent: named('environment')
    };
});
vi.mock('../events', () => ({
    useMessageEvent: (type: { event?: string }, handler: (event: unknown) => void) => {
        if (type?.event) events.set(type.event, handler);
    },
    useOctaneEvent: () => {}
}));
vi.mock('../../api', async () => ({
    AchievementCategory: (await import('../../api/achievements/AchievementCategory')).AchievementCategory,
    AchievementUtilities: (await import('../../api/achievements/AchievementUtilities')).AchievementUtilities,
    isAchievementOfRoom: (await import('../../api/achievements/AchievementDisplay')).isAchievementOfRoom,
    GetConfigurationList: () => [],
    SendMessageComposer: () => {}
}));
vi.mock('@/state/useSharedHook', () => ({ createSharedFieldsHook: (hook: unknown) => hook, registerSharedHook: () => {} }));

const { useAchievements } = await import('./useAchievements');

const achievement = (achievementId: number, name: string, level: number, category = 'wired_games') => ({
    achievementId,
    badgeId: `ACH_${name}${level}`,
    code: name.replace(/\d+$/, ''),
    level,
    levelCount: 3,
    category,
    state: 1,
    unseen: 0
});
const tell = (event: string, parser: unknown) => act(() => events.get(event)({ getParser: () => parser }));
const here = (enabledAchievements: string[]) => tell('environment', { enabledAchievements });

describe('the achievements of wired games', () => {
    afterEach(cleanup);

    it('are those of the room, whether it sends their whole names or those without WF_', () => {
        const hook = renderHook(() => (useAchievements as unknown as () => ReturnType<typeof useAchievements>)());
        const shown = () => hook.result.current.visibleAchievements.map((entry) => entry.achievementId);
        const all = [
            achievement(1, 'WF_Tag', 1),
            achievement(2, 'WF_Race2', 3),
            achievement(3, 'WF_Else', 1),
            achievement(4, 'MyGame', 2),
            achievement(5, 'Login', 1, 'identity')
        ];
        tell('achievements', { achievements: all, defaultCategory: '' });
        act(() => hook.result.current.setSelectedCategoryCode('wired_games'));
        expect(hook.result.current.hasWiredAchievements).toBe(false);

        here(['WF_Tag', 'WF_Race2', 'MyGame']);
        expect(shown()).toEqual([1, 2, 4]);
        here(['Tag', 'Race2']);
        expect(shown()).toEqual([1, 2]);
        expect(hook.result.current.hasWiredAchievements).toBe(true);
        // The button of the room opens this window, which would be empty.
        here(['Login']);
        expect(shown()).toEqual([]);
        expect(hook.result.current.hasWiredAchievements).toBe(false);
    });
});
