import { AddLinkEventTracker, type ILinkEventTracker, RemoveLinkEventTracker } from '@octane/renderer';
import { type FC, useEffect, useState } from 'react';
import { localizeWithFallback } from '../../../api';
import { OctaneCardContentView, OctaneCardHeaderView, OctaneCardView } from '../../../common';
import { NativeTextTree } from '../../../common/native-text/NativeTextTree';
import { useIsHandheld } from '../../../hooks/handheld/useHandheldLayout';
import { HandheldHelpPage, HandheldHelpSheet } from '../HandheldHelpParts';

interface LicensedPackage {
    name: string;
    version: string;
    license: string;
    text: string;
}

/** The official link of this window. */
export const LICENSES_LINK = 'toolbar/third-party-licenses';

const LicensesBody: FC = () => {
    const [packages, setPackages] = useState<LicensedPackage[]>(null);
    const [hasFailed, setHasFailed] = useState(false);
    const [selected, setSelected] = useState(0);

    // A quarter of a megabyte of license texts: only fetched when someone opens the window.
    useEffect(() => {
        let isGone = false;

        import('../../../assets/third-party-licenses.json').then((module) => !isGone && setPackages(module.default)).catch(() => !isGone && setHasFailed(true));

        return () => {
            isGone = true;
        };
    }, []);

    const label = localizeWithFallback('memenu.settings.licenses.select', 'Select a library');
    const text = hasFailed
        ? localizeWithFallback('memenu.settings.licenses.error', 'The licenses could not be loaded.')
        : (packages?.[selected]?.text ?? localizeWithFallback('memenu.settings.licenses.loading', 'Loading licenses...'));

    return (
        <div className="octane-licenses">
            <label className="octane-licenses__pick">
                <b>{label}</b>
                <select disabled={!packages} value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
                    {packages?.map(({ name, version, license }, index) => (
                        <option key={`${name}@${version}`} value={index}>{`${name} ${version} (${license})`}</option>
                    ))}
                </select>
            </label>
            {/* A new box for each library, so its text starts at the top. */}
            <pre key={selected} className="octane-licenses__text">
                {text}
            </pre>
        </div>
    );
};

/** "Third-party licenses" (official third_party_licenses): the packages this client is built with and their licenses. */
export const ThirdPartyLicensesView: FC = () => {
    const [isVisible, setIsVisible] = useState(false);
    const isHandheld = useIsHandheld();
    const title = localizeWithFallback('memenu.settings.other.licenses', 'Third-party licenses');

    useEffect(() => {
        const linkTracker: ILinkEventTracker = {
            linkReceived: (url: string) => {
                if (url === LICENSES_LINK) setIsVisible(true);
            },
            eventUrlPrefix: 'toolbar/'
        };

        AddLinkEventTracker(linkTracker);

        return () => RemoveLinkEventTracker(linkTracker);
    }, []);

    if (!isVisible) return null;

    const close = () => setIsVisible(false);

    return (
        <NativeTextTree>
            {isHandheld ? (
                <HandheldHelpSheet title={title} uniqueKey="third-party-licenses" onClose={close}>
                    <HandheldHelpPage>
                        <LicensesBody />
                    </HandheldHelpPage>
                </HandheldHelpSheet>
            ) : (
                <OctaneCardView className="octane-licenses-window" theme="primary-slim" uniqueKey="third-party-licenses">
                    <OctaneCardHeaderView headerText={title} onCloseClick={close} />
                    <OctaneCardContentView className="text-black">
                        <LicensesBody />
                    </OctaneCardContentView>
                </OctaneCardView>
            )}
        </NativeTextTree>
    );
};
