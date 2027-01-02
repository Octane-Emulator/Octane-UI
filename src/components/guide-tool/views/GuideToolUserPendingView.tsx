import { GuideSessionRequesterCancelsMessageComposer } from '@octane/renderer';
import type { FC } from 'react';
import { FriendlyTime, LocalizeText, SendMessageComposer } from '../../../api';
import userPendingImage from '../../../assets/images/guide-tool/user-pending.png';
import { Button, Text } from '../../../common';
import { NativeTextTree } from '../../../common/native-text/NativeTextTree';
import { useIsHandheld } from '../../../hooks/handheld/useHandheldLayout';
import { guideRequestTitle, guideRequestTypeText } from './guideRequestTexts';
import { HandheldGuidePendingPage } from './HandheldGuideToolPages';

interface GuideToolUserPendingViewProps {
    helpRequestDescription: string;
    helpRequestAverageTime: number;
    requestType: number;
}

export const GuideToolUserPendingView: FC<GuideToolUserPendingViewProps> = (props) => {
    const { helpRequestDescription = null, helpRequestAverageTime = 0, requestType = 1 } = props;

    const cancelRequest = () => SendMessageComposer(new GuideSessionRequesterCancelsMessageComposer());
    const isHandheld = useIsHandheld();

    const waitingText = LocalizeText('guide.help.request.user.pending.info.waiting', ['waitingtime'], [FriendlyTime.format(helpRequestAverageTime)]);

    if (isHandheld)
        return <HandheldGuidePendingPage description={helpRequestDescription} requestType={requestType} waitingText={waitingText} onCancel={cancelRequest} />;

    return (
        <NativeTextTree>
            <div className="flex flex-col">
                <div className="octane-card-panel flex items-end gap-2 p-2">
                    <img alt="" className="octane-guide-tool__picture" draggable={false} src={userPendingImage} />
                    <div className="flex min-w-0 flex-col self-start">
                        <Text bold className="octane-guide-tool__heading-2">
                            {guideRequestTitle(requestType)}
                        </Text>
                        <Text variant="muted">{guideRequestTypeText(requestType)}</Text>
                        <Text textBreak wrap>
                            {helpRequestDescription}
                        </Text>
                    </div>
                </div>
                <div className="flex flex-col gap-1">
                    <Text bold className="octane-guide-tool__heading-1">
                        {LocalizeText('guide.help.request.user.pending.info.title')}
                    </Text>
                    <Text>{LocalizeText('guide.help.request.user.pending.info.message')}</Text>
                    <Text>{waitingText}</Text>
                </div>
                <Button variant="danger" onClick={cancelRequest}>
                    {LocalizeText('guide.help.request.user.pending.cancel.button')}
                </Button>
            </div>
        </NativeTextTree>
    );
};
