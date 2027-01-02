import { GetRenderer } from '@octane/renderer';
import { type FC, useState } from 'react';
import { type GraphicsRenderer, getGraphicsRenderer, localizeWithFallback, setGraphicsRenderer } from '../../api';
import { BaseButton } from '../../common/BaseButton';
import { Select } from '../../common/Select';

/** What the client fell back to when the chosen renderer did not start. */
const fallbackText = (backend: string): string => {
    switch (backend) {
        case 'webgl':
            return localizeWithFallback('memenu.settings.graphics.fallback', 'WebGPU is unavailable. Using WebGL.');
        case 'webgpu':
            return localizeWithFallback('memenu.settings.graphics.fallback.webgpu', 'WebGL is unavailable. Using WebGPU.');
        default:
            return localizeWithFallback('memenu.settings.graphics.active.canvas', 'Using Canvas 2D.');
    }
};

/** AIR me_menu_sound_settings graphics_settings: what the rooms are drawn with, which takes a reload to change. */
export const GraphicsRendererSetting: FC = () => {
    const [current] = useState(getGraphicsRenderer);
    const [selected, setSelected] = useState<GraphicsRenderer>(current);
    const backend = GetRenderer()?.name;
    const label = localizeWithFallback('memenu.settings.graphics.renderer', 'Graphics renderer');
    const isChanged = selected !== current;
    let status = '';

    if (isChanged) status = localizeWithFallback('memenu.settings.graphics.reload', 'Reloading will reconnect you to the hotel.');
    else if (backend && backend !== current) status = fallbackText(backend);

    const apply = () => {
        if (setGraphicsRenderer(selected)) window.location.reload();
    };

    return (
        <div className="air-settings-other__graphics">
            <label className="air-settings-select-row">
                <span>{label}</span>
                <Select aria-label={label} value={selected} onChange={(event) => setSelected(event.target.value as GraphicsRenderer)}>
                    <option value="webgl">WebGL</option>
                    <option value="webgpu">{localizeWithFallback('memenu.settings.graphics.webgpu.experimental', 'WebGPU (experimental)')}</option>
                </Select>
            </label>
            {status && <p className="air-settings-other__graphics-status">{status}</p>}
            {isChanged && (
                <BaseButton className="air-settings-button" onClick={apply} type="button">
                    {localizeWithFallback('memenu.settings.graphics.apply', 'Apply and reload')}
                </BaseButton>
            )}
        </div>
    );
};
