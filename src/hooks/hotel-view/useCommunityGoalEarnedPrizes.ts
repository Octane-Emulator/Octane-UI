import {
    CommunityGoalEarnedPrizesMessageEvent,
    GetCommunityGoalEarnedPrizesMessageComposer,
    type PrizeData,
    RedeemCommunityGoalPrizeMessageComposer
} from '@octane/renderer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SendMessageComposer } from '../../api';
import { useMessageEvent } from '../events';

/** The server drops a redeem within a second of the one before it without an answer, so the client spaces them out. */
export const REDEEM_MIN_INTERVAL_MS = 1100;

/** How long a redeem waits for its answer before the button works again. */
export const REDEEM_TIMEOUT_MS = 15000;

/**
 * The prizes of finished community goals (GetCommunityGoalEarnedPrizes 2688 ->
 * CommunityGoalEarnedPrizes 3319) and their redeem (RedeemCommunityGoalPrize 90, answered with the
 * list that is left). The redeem buttons stay disabled until that answer.
 */
export const useCommunityGoalEarnedPrizes = () => {
    const [prizes, setPrizes] = useState<PrizeData[]>([]);
    const [redeeming, setRedeeming] = useState(0);
    const sentAtRef = useRef(0);

    useMessageEvent<CommunityGoalEarnedPrizesMessageEvent>(CommunityGoalEarnedPrizesMessageEvent, (event) => {
        setPrizes(event.getParser()?.prizes ?? []);
        setRedeeming(0);
    });

    const redeem = useCallback((communityGoalId: number) => {
        setRedeeming(communityGoalId);
    }, []);

    useEffect(() => {
        if (!redeeming) return;

        const send = window.setTimeout(
            () => {
                sentAtRef.current = Date.now();
                SendMessageComposer(new RedeemCommunityGoalPrizeMessageComposer(redeeming));
            },
            Math.max(0, sentAtRef.current + REDEEM_MIN_INTERVAL_MS - Date.now())
        );
        const giveUp = window.setTimeout(() => setRedeeming(0), REDEEM_TIMEOUT_MS);

        return () => {
            window.clearTimeout(send);
            window.clearTimeout(giveUp);
        };
    }, [redeeming]);

    useEffect(() => {
        SendMessageComposer(new GetCommunityGoalEarnedPrizesMessageComposer());
    }, []);

    return { prizes, redeeming, redeem };
};
