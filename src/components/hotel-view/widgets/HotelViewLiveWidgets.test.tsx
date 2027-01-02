import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    sent: [] as { constructor: unknown; getMessageArray: () => unknown[] }[],
    links: [] as string[],
    handlers: new Map<unknown, Set<(event: unknown) => void>>(),
    quests: { request: null as unknown, answer: null as unknown }
}));

vi.mock('../../../hooks/events', async () => {
    const { useEffect, useRef } = await import('react');

    return {
        useUiEvent: () => {},
        useMessageEvent: (type: unknown, handler: (event: unknown) => void) => {
            const latest = useRef(handler);

            latest.current = handler;

            useEffect(() => {
                const call = (event: unknown) => latest.current(event);
                const handlers = mocks.handlers.get(type) ?? new Set();

                handlers.add(call);
                mocks.handlers.set(type, handlers);

                return () => {
                    handlers.delete(call);
                };
            }, [type]);
        }
    };
});
vi.mock('../../../hooks', async () => {
    const { useState } = await import('react');

    return {
        ...(await import('../../../hooks/hotel-view')),
        useUserDataSnapshot: () => ({ figure: '' }),
        useQuests: () => {
            const [dailyQuest, setDailyQuest] = useState<unknown>(null);

            mocks.quests.answer = setDailyQuest;

            return { dailyQuest, requestDailyQuest: mocks.quests.request, acceptQuest: vi.fn(), cancelDailyQuest: vi.fn() };
        }
    };
});
vi.mock('../../../common', () => ({ LayoutAvatarImageView: () => null, LayoutBadgeImageView: () => null }));
vi.mock('../../../api', () => ({
    localizeWithFallback: (_key: string, fallback: string, names: string[] = [], values: string[] = []) =>
        (names ?? []).reduce((text, name, index) => text.replace(`%${name}%`, values?.[index] ?? ''), fallback),
    GetConfigurationValue: (_key: string, fallback: unknown) => fallback,
    getQuestName: () => 'The quest',
    getQuestImageUrl: () => '',
    LocalizeBadgeName: (code: string) => code,
    GetUserProfile: vi.fn(),
    SendMessageComposer: (composer: never) => mocks.sent.push(composer)
}));
vi.mock('@octane/renderer', () => {
    const named = (names: string[]) => Object.fromEntries(names.map((name) => [name, class {}]));

    return {
        ...named([
            'CommunityGoalEarnedPrizesMessageEvent',
            'CommunityGoalHallOfFameMessageEvent',
            'CommunityGoalProgressMessageEvent',
            'CommunityGoalVoteMessageComposer',
            'CommunityGoalVoteMessageEvent',
            'CurrentTimingCodeMessageEvent',
            'ForwardToACompetitionRoomMessageComposer',
            'ForwardToSomeRoomMessageComposer',
            'GetCommunityGoalEarnedPrizesMessageComposer',
            'GetCommunityGoalHallOfFameMessageComposer',
            'GetCommunityGoalProgressMessageComposer',
            'GetCurrentTimingCodeMessageComposer',
            'GetLimitedOfferAppearingNextComposer',
            'LimitedOfferAppearingNextMessageEvent',
            'RedeemCommunityGoalPrizeMessageComposer'
        ]),
        CreateLinkEvent: (link: string) => mocks.links.push(link),
        GetSessionDataManager: () => ({ getProductData: () => null, getFloorItemDataByName: () => null, getWallItemDataByName: () => null })
    };
});

import {
    CommunityGoalEarnedPrizesMessageEvent,
    CommunityGoalHallOfFameMessageEvent,
    CommunityGoalProgressMessageEvent,
    GetCommunityGoalHallOfFameMessageComposer,
    GetLimitedOfferAppearingNextComposer,
    LimitedOfferAppearingNextMessageEvent,
    RedeemCommunityGoalPrizeMessageComposer
} from '@octane/renderer';
import { NEXT_LIMITED_RARE_REFRESH_MS } from '../../../api/hotel-view/LandingViewWidgets';
import { REDEEM_MIN_INTERVAL_MS, REDEEM_TIMEOUT_MS } from '../../../hooks/hotel-view/useCommunityGoalEarnedPrizes';
import { HALL_OF_FAME_RETRY_MS } from '../../../hooks/hotel-view/useCommunityGoalHallOfFame';
import { HotelViewCompetitionPrizesWidget } from './HotelViewCompetitionPrizesWidget';
import { HotelViewDailyQuestWidget } from './HotelViewDailyQuestWidget';
import { HotelViewHallOfFameWidget } from './HotelViewHallOfFameWidget';
import { HotelViewNextLimitedRareWidget } from './HotelViewNextLimitedRareWidget';

const quests = mocks.quests as { request: ReturnType<typeof vi.fn>; answer: (value: unknown) => void };
const answer = (type: unknown, parser: unknown) =>
    act(() => {
        for (const handler of mocks.handlers.get(type) ?? []) handler({ getParser: () => parser });
    });
const sentOf = (type: unknown) => mocks.sent.filter((composer) => composer.constructor === type);
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('hotel view live widgets', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        mocks.sent.length = 0;
        mocks.links.length = 0;
        mocks.handlers.clear();
        quests.request = vi.fn();
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    describe('next limited rare', () => {
        const rare = (appearsInSeconds: number, pageId = -1, offerId = -1) =>
            answer(LimitedOfferAppearingNextMessageEvent, { appearsInSeconds, pageId, offerId, productType: '' });

        it('does not flood the server while the rare is more than a month away', () => {
            render(<HotelViewNextLimitedRareWidget fallback={null} title="" body="" />);
            expect(sentOf(GetLimitedOfferAppearingNextComposer)).toHaveLength(1);

            const timers = vi.spyOn(window, 'setTimeout');

            rare(30 * 86400);
            // A browser fires a timer longer than 2^31 ms at once.
            expect(timers.mock.calls.filter(([, delay]) => Number(delay) >= 2 ** 31)).toEqual([]);
            timers.mockRestore();
            wait(1000);
            expect(sentOf(GetLimitedOfferAppearingNextComposer)).toHaveLength(1);
            wait(NEXT_LIMITED_RARE_REFRESH_MS);
            expect(sentOf(GetLimitedOfferAppearingNextComposer)).toHaveLength(2);
        });

        it('asks once more when the countdown ends', () => {
            render(<HotelViewNextLimitedRareWidget fallback={null} title="" body="" />);
            rare(5);
            wait(5900);
            expect(sentOf(GetLimitedOfferAppearingNextComposer)).toHaveLength(1);
            wait(200);
            expect(sentOf(GetLimitedOfferAppearingNextComposer)).toHaveLength(2);
        });

        it('opens the catalogue when the hotel set no page and no offer', () => {
            render(<HotelViewNextLimitedRareWidget fallback={null} title="" body="" />);
            rare(-1, 0, 0);

            fireEvent.click(screen.getByRole('button', { name: 'Open catalogue' }));
            expect(mocks.links).toEqual(['catalog/open']);
        });
    });

    describe('competition prizes', () => {
        const prize = (communityGoalId: number) => ({
            communityGoalId,
            communityGoalCode: `goal${communityGoalId}`,
            userRank: 1,
            rewardCode: 'A',
            badge: false,
            localizedName: 'Cup'
        });

        it('shows only the prize levels that somebody can win', () => {
            render(<HotelViewCompetitionPrizesWidget fallback={null} />);
            answer(CommunityGoalProgressMessageEvent, {
                data: { goalCode: 'summer', rewardUserLimits: [1, 9], hasGoalExpired: false, personalContributionRank: 0, personalContributionScore: 0 }
            });

            expect(screen.getByText('Rank 1')).toBeInTheDocument();
            expect(screen.getByText('Ranks 2-10')).toBeInTheDocument();
            expect(screen.queryByText('#3')).toBeNull();
        });

        it('redeems a second prize no sooner than the server listens, and never keeps the buttons dead', () => {
            render(<HotelViewCompetitionPrizesWidget fallback={null} />);
            answer(CommunityGoalEarnedPrizesMessageEvent, { prizes: [prize(1), prize(2)] });

            fireEvent.click(screen.getAllByRole('button')[0]);
            wait(0);
            expect(sentOf(RedeemCommunityGoalPrizeMessageComposer)).toHaveLength(1);

            wait(200);
            answer(CommunityGoalEarnedPrizesMessageEvent, { prizes: [prize(2)] });
            fireEvent.click(screen.getByRole('button'));
            wait(200);
            expect(sentOf(RedeemCommunityGoalPrizeMessageComposer)).toHaveLength(1);
            wait(REDEEM_MIN_INTERVAL_MS);
            expect(sentOf(RedeemCommunityGoalPrizeMessageComposer)).toHaveLength(2);

            expect(screen.getByRole('button')).toBeDisabled();
            wait(REDEEM_TIMEOUT_MS);
            expect(screen.getByRole('button')).toBeEnabled();
        });
    });

    it('asks for a hall of fame again until it is there', () => {
        render(<HotelViewHallOfFameWidget fallback={null} title="" goalCode="summer" />);
        expect(sentOf(GetCommunityGoalHallOfFameMessageComposer)).toHaveLength(1);
        wait(HALL_OF_FAME_RETRY_MS);
        expect(sentOf(GetCommunityGoalHallOfFameMessageComposer)).toHaveLength(2);

        answer(CommunityGoalHallOfFameMessageEvent, { data: { goalCode: 'summer', hof: [] } });
        wait(HALL_OF_FAME_RETRY_MS * 3);
        expect(sentOf(GetCommunityGoalHallOfFameMessageComposer)).toHaveLength(2);
    });

    it('shows the hard quests of the day when no easy one is left', () => {
        render(<HotelViewDailyQuestWidget fallback={null} />);
        expect(quests.request.mock.calls).toEqual([[true, 0]]);

        act(() => quests.answer({ quest: null, easyQuestCount: 0, hardQuestCount: 2 }));
        expect(quests.request.mock.calls).toEqual([
            [true, 0],
            [false, 0]
        ]);

        act(() => quests.answer({ quest: null, easyQuestCount: 0, hardQuestCount: 0 }));
        expect(quests.request).toHaveBeenCalledTimes(2);
        expect(screen.getByText('All done!')).toBeInTheDocument();
    });
});
