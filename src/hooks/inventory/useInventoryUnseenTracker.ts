import { UnseenItemsEvent, UnseenResetCategoryComposer, UnseenResetItemsComposer } from '@octane/renderer';
import { useCallback, useMemo, useRef, useState } from 'react';
import { createSharedFieldsHook, registerSharedHook } from '@/state/useSharedHook';
import { getInventoryIconUnseenCount, SendMessageComposer } from '../../api';
import { useMessageEvent } from '../events';

const sendResetCategoryMessage = (category: number) => SendMessageComposer(new UnseenResetCategoryComposer(category));
const sendResetItemsMessage = (category: number, itemIds: number[]) => SendMessageComposer(new UnseenResetItemsComposer(category, ...itemIds));

const useInventoryUnseenTrackerState = () => {
    const [unseenItems, setUnseenItems] = useState<Map<number, number[]>>(new Map());
    const unseenItemsRef = useRef(unseenItems);

    const getCount = useCallback((category: number) => unseenItems.get(category)?.length || 0, [unseenItems]);

    // Only what the inventory shows: the habbicon picker's unseen icons (category 8) used to show here too,
    // a count on the inventory icon that nothing in the inventory marked or cleared.
    const getFullCount = useMemo(() => getInventoryIconUnseenCount(getCount), [getCount]);

    // Every change is worked out from the latest map and committed once. Inside a state updater the packets were sent
    // when React ran it, and the answer of a reset was given before that.
    const commit = useCallback((next: Map<number, number[]>) => {
        unseenItemsRef.current = next;
        setUnseenItems(next);
    }, []);

    const resetCategory = useCallback(
        (category: number) => {
            if (!unseenItemsRef.current.has(category)) return false;

            const next = new Map(unseenItemsRef.current);

            next.delete(category);
            commit(next);
            sendResetCategoryMessage(category);

            return true;
        },
        [commit]
    );

    const removeIds = useCallback(
        (category: number, itemIds: number[]) => {
            const existing = unseenItemsRef.current.get(category);

            if (!existing?.some((id) => itemIds.includes(id))) return;

            // The array is replaced, as the map before still holds it.
            commit(
                new Map(unseenItemsRef.current).set(
                    category,
                    existing.filter((id) => !itemIds.includes(id))
                )
            );
        },
        [commit]
    );

    const resetItems = useCallback(
        (category: number, itemIds: number[]) => {
            if (!unseenItemsRef.current.has(category)) return false;

            removeIds(category, itemIds);
            sendResetItemsMessage(category, itemIds);

            return true;
        },
        [removeIds]
    );

    // Read from the latest map: the packet that brings an item comes right behind the one that says it is new, before
    // the next render. A new function whenever the map changes, so that whoever draws by it is drawn again.
    const isUnseen = useMemo(() => {
        void unseenItems;

        return (category: number, itemId: number) => unseenItemsRef.current.get(category)?.includes(itemId) ?? false;
    }, [unseenItems]);

    const removeUnseen = useCallback((category: number, itemId: number) => removeIds(category, [itemId]), [removeIds]);

    useMessageEvent<UnseenItemsEvent>(UnseenItemsEvent, (event) => {
        const parser = event.getParser();
        const next = new Map(unseenItemsRef.current);

        for (const category of parser.categories) next.set(category, [...new Set([...(next.get(category) ?? []), ...parser.getItemsByCategory(category)])]);

        commit(next);
    });

    return { getCount, getFullCount, resetCategory, resetItems, isUnseen, removeUnseen };
};

export const useInventoryUnseenTracker = createSharedFieldsHook(useInventoryUnseenTrackerState);

registerSharedHook(useInventoryUnseenTrackerState);
