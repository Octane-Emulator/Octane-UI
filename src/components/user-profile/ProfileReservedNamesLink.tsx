import { GetReservedNamesComposer, type IReservedName, NameChangeBoughtEvent, ReleaseReservedNameComposer, ReservedNamesEvent } from '@octane/renderer';
import { type FC, useEffect, useState } from 'react';
import { localizeWithFallback, SendMessageComposer } from '../../api';
import { OctaneCardContentView, OctaneCardHeaderView, OctaneCardView } from '../../common';
import { BaseButton } from '../../common/BaseButton';
import { useMessageEvent, useNotificationActions } from '../../hooks';

/**
 * "Reserved names" on the player's own profile, while the hotel keeps old names for players
 * (users.name_change.reserved_names) or one is still kept: a window to see them and to release one.
 */
export const ProfileReservedNamesLink: FC<{ className: string }> = ({ className }) => {
    const [kept, setKept] = useState<{ max: number; names: IReservedName[] }>(null);
    const [isOpen, setIsOpen] = useState(false);
    const { showConfirm = null } = useNotificationActions();
    const title = localizeWithFallback('namechange.reserved.title', 'Reserved names');

    useEffect(() => {
        SendMessageComposer(new GetReservedNamesComposer());
    }, []);

    useMessageEvent<ReservedNamesEvent>(ReservedNamesEvent, (event) => {
        const parser = event.getParser();

        if (parser) setKept({ max: parser.max, names: parser.names });
    });

    // No place for another old name: the names to choose from are what the player needs now.
    useMessageEvent<NameChangeBoughtEvent>(NameChangeBoughtEvent, (event) => {
        if (event.getParser()?.result === 6) setIsOpen(true);
    });

    if (!kept || (kept.max <= 0 && !kept.names.length)) return null;

    const count = String(kept.names.length);
    const max = String(Math.max(kept.max, kept.names.length));

    const release = ({ id, name }: IReservedName) =>
        showConfirm(
            localizeWithFallback('namechange.reserved.confirm', `Release ${name}? Another Habbo can take it then.`, ['name'], [name]),
            () => SendMessageComposer(new ReleaseReservedNameComposer(id)),
            null,
            null,
            null,
            title
        );

    return (
        <>
            <BaseButton className={className} type="button" onClick={() => setIsOpen(!isOpen)}>
                {localizeWithFallback('namechange.reserved.link', `Reserved names (${count} / ${max})`, ['count', 'max'], [count, max])}
            </BaseButton>
            {isOpen && (
                <OctaneCardView className="octane-change-username octane-reserved-names" theme="primary-slim" uniqueKey="reserved-names">
                    <OctaneCardHeaderView headerText={title} onCloseClick={() => setIsOpen(false)} />
                    <OctaneCardContentView className="text-black">
                        <p>
                            {localizeWithFallback('namechange.reserved.info', 'Your old name stays reserved for you. Releasing it lets another Habbo use it.')}
                        </p>
                        {!kept.names.length && (
                            <p className="octane-reserved-names__none">{localizeWithFallback('namechange.reserved.none', 'You have no reserved names.')}</p>
                        )}
                        <ul className="octane-reserved-names__list">
                            {kept.names.map((entry) => (
                                <li key={entry.id} className="octane-reserved-names__name">
                                    <b>{entry.name}</b>
                                    <BaseButton className="habbo-btn-secondary" type="button" onClick={() => release(entry)}>
                                        {localizeWithFallback('namechange.reserved.release', 'Release name')}
                                    </BaseButton>
                                </li>
                            ))}
                        </ul>
                    </OctaneCardContentView>
                </OctaneCardView>
            )}
        </>
    );
};
