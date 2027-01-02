import { type FC, useEffect, useState } from 'react';
import { LocalizeText, localizeWithFallback, WiredFurniType } from '../../../../api';
import { Text } from '../../../../common';
import { Checkbox } from '../../../../common/Checkbox';
import { NativeTextTree } from '../../../../common/native-text/NativeTextTree';
import { useWired } from '../../../../hooks';
import { type WiredSourceOption, WiredSourcesSelector } from '../WiredSourcesSelector';
import { WiredTriggerBaseView } from './WiredTriggerBaseView';

const FURNI_SOURCE_OPTIONS: WiredSourceOption[] = [
    { value: 100, label: 'wiredfurni.params.sources.furni.100' },
    { value: 200, label: 'wiredfurni.params.sources.furni.200' },
    { value: 0, label: 'wiredfurni.params.sources.furni.0' }
];

const normalizeFurniSource = (value: number) => (FURNI_SOURCE_OPTIONS.some((option) => option.value === value) ? value : 100);

export const WiredTriggerAvatarWalksOnFurniView: FC = () => {
    const { trigger = null, setIntParams = null, setSourceTypes = null } = useWired('trigger', 'setIntParams', 'setSourceTypes');
    const [furniSource, setFurniSource] = useState(100);
    const [eachStep, setEachStep] = useState(false);

    // AIR: one int param, whether every step over the furni counts; the furni source goes in the official source slot.
    const save = () => {
        setIntParams([eachStep ? 1 : 0]);
        setSourceTypes({ furni: [furniSource], users: [] });
    };

    useEffect(() => {
        setFurniSource(normalizeFurniSource(trigger?.furniSourceTypes?.[0] ?? 100));
        setEachStep(trigger?.intData?.[0] === 1);
    }, [trigger]);

    return (
        <NativeTextTree>
            <WiredTriggerBaseView
                hasSpecialInput={true}
                requiresFurni={WiredFurniType.STUFF_SELECTION_OPTION_BY_ID_BY_TYPE_OR_FROM_CONTEXT}
                save={save}
                footer={<WiredSourcesSelector showFurni={true} furniSource={furniSource} furniSources={FURNI_SOURCE_OPTIONS} onChangeFurni={setFurniSource} />}
            >
                <div className="flex flex-col gap-1">
                    <Text bold>{LocalizeText('wiredfurni.params.select_options')}</Text>
                    <label className="flex items-center gap-1">
                        <Checkbox checked={eachStep} onCheckedChange={(nextChecked) => setEachStep(nextChecked)} />
                        <Text>{localizeWithFallback('wiredfurni.params.walk_on.each_step', 'On each step, also from one tile of the furni to the next')}</Text>
                    </label>
                </div>
            </WiredTriggerBaseView>
        </NativeTextTree>
    );
};
