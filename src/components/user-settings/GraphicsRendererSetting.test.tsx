/* @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ backend: 'webgl' }));

vi.mock('@octane/renderer', async (importOriginal) => ({
    ...(await importOriginal<Record<string, unknown>>()),
    GetRenderer: () => ({ name: mocks.backend })
}));

vi.mock('../../api', async () => ({
    ...(await vi.importActual<Record<string, unknown>>('../../api/octane/GraphicsRenderer')),
    localizeWithFallback: (_key: string, fallback: string) => fallback
}));

import { getGraphicsRenderer, setGraphicsRenderer } from '../../api/octane/GraphicsRenderer';
import { selectOption } from '../../test-utils/selectOption';
import { GraphicsRendererSetting } from './GraphicsRendererSetting';

describe('GraphicsRendererSetting', () => {
    beforeEach(() => {
        window.localStorage.clear();
        mocks.backend = 'webgl';
    });

    afterEach(cleanup);

    it('offers to apply a choice only once it differs, and keeps it for the reload', () => {
        render(<GraphicsRendererSetting />);

        expect(screen.queryByText('Apply and reload')).toBeNull();

        selectOption(screen.getByLabelText('Graphics renderer'), 'WebGPU (experimental)');

        expect(screen.getByText('Reloading will reconnect you to the hotel.')).toBeTruthy();
        expect(getGraphicsRenderer()).toBe('webgl');

        fireEvent.click(screen.getByText('Apply and reload'));

        expect(getGraphicsRenderer()).toBe('webgpu');
    });

    it('says what is used when the chosen renderer did not start', () => {
        setGraphicsRenderer('webgpu');
        render(<GraphicsRendererSetting />);

        expect(screen.getByText('WebGPU is unavailable. Using WebGL.')).toBeTruthy();
        cleanup();

        mocks.backend = 'canvas';
        render(<GraphicsRendererSetting />);

        expect(screen.getByText('Using Canvas 2D.')).toBeTruthy();
    });

    it('says nothing when the chosen renderer is at work', () => {
        render(<GraphicsRendererSetting />);

        expect(document.querySelector('.air-settings-other__graphics-status')).toBeNull();
    });
});
