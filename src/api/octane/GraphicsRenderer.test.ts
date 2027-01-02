/* @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalStorageKeys } from '../utils/LocalStorageKeys';
import { type GraphicsRenderer, getGraphicsRenderer, setGraphicsRenderer, startWithGraphicsRenderer } from './GraphicsRenderer';

const STARTING = LocalStorageKeys.GRAPHICS_RENDERER_STARTING;

describe('GraphicsRenderer', () => {
    beforeEach(() => window.localStorage.clear());

    it('is WebGL until the player chooses WebGPU', async () => {
        const start = vi.fn(async (renderer: GraphicsRenderer) => renderer);

        expect(getGraphicsRenderer()).toBe('webgl');
        expect(await startWithGraphicsRenderer(start)).toBe('webgl');

        setGraphicsRenderer('webgpu');

        expect(await startWithGraphicsRenderer(start)).toBe('webgpu');
        expect(window.localStorage.getItem(STARTING)).toBeNull();
    });

    it('goes back to WebGL after a WebGPU start that never came to an end', async () => {
        const start = vi.fn(async (renderer: GraphicsRenderer) => renderer);

        setGraphicsRenderer('webgpu');
        void startWithGraphicsRenderer(() => new Promise(() => undefined));

        expect(window.localStorage.getItem(STARTING)).toBe('1');
        expect(await startWithGraphicsRenderer(start)).toBe('webgl');
        expect(getGraphicsRenderer()).toBe('webgl');
        expect(window.localStorage.getItem(STARTING)).toBeNull();
    });

    it('takes a start that fails for one that came to an end', async () => {
        setGraphicsRenderer('webgpu');

        await expect(startWithGraphicsRenderer(() => Promise.reject(new Error('no renderer')))).rejects.toThrow('no renderer');
        expect(window.localStorage.getItem(STARTING)).toBeNull();
        expect(getGraphicsRenderer()).toBe('webgpu');
    });
});
