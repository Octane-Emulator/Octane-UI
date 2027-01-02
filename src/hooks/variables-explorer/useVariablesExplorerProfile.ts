import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { explorerErrorMessage, type VariablesWebApiClient, type WebApiProfile } from '../../api';
import type { ExplorerHolderTarget } from '../../components/variables-explorer/VariablesExplorer.helpers';

const fetchProfile = (client: VariablesWebApiClient, target: ExplorerHolderTarget): Promise<WebApiProfile> => {
    if (target.scope === 'global') return client.getGlobalProfile();
    if ('username' in target) return client.getUserProfileByName(target.username);

    return client.getProfile(target.scope, target.kind, target.entityId);
};

/** The variables of one holder (user, pet, bot, furni or the room) and a way to write them. */
export const useVariablesExplorerProfile = (client: VariablesWebApiClient, target: ExplorerHolderTarget) => {
    const [profile, setProfile] = useState<WebApiProfile | null>(null);
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);
    const requestId = useRef(0);
    // Counts the holders shown, so a write that ends late does not show its holder's variables under the next one.
    const shownHolder = useRef(0);

    const reload = async () => {
        const id = ++requestId.current;

        try {
            const result = await fetchProfile(client, target);

            if (id !== requestId.current) return;

            setProfile(result ?? null);
            setStatus('');
        } catch (error) {
            if (id !== requestId.current) return;

            setStatus(explorerErrorMessage(error));
        }
    };

    const onTargetChange = useEffectEvent(() => {
        shownHolder.current++;
        setProfile(null);
        void reload();
    });

    useEffect(() => onTargetChange(), [client, target]);

    /** Runs a write; a returned profile replaces the shown one, otherwise the profile is read again. */
    const write = async (action: () => Promise<WebApiProfile | unknown>): Promise<boolean> => {
        if (busy) return false;

        const holder = shownHolder.current;

        setBusy(true);

        try {
            const result = await action();

            if (holder !== shownHolder.current) return true;

            if (result && typeof result === 'object' && 'variables' in result) {
                requestId.current++;
                setProfile(result as WebApiProfile);
                setStatus('');
            } else {
                // Says itself whether it went well.
                await reload();
            }

            return true;
        } catch (error) {
            if (holder === shownHolder.current) setStatus(explorerErrorMessage(error));

            return false;
        } finally {
            setBusy(false);
        }
    };

    return { profile, status, setStatus, busy, reload, write };
};
