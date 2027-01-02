import { LocalStorageKeys } from '../utils/LocalStorageKeys';

export type GraphicsRenderer = 'webgl' | 'webgpu';

/** What the player chose to have the rooms drawn with (Me menu, other settings); WebGL unless they chose otherwise. */
export const getGraphicsRenderer = (): GraphicsRenderer => {
    try {
        return window.localStorage.getItem(LocalStorageKeys.GRAPHICS_RENDERER) === 'webgpu' ? 'webgpu' : 'webgl';
    } catch {
        return 'webgl';
    }
};

/** Keeps the choice for the next start; false where the browser keeps nothing. */
export const setGraphicsRenderer = (renderer: GraphicsRenderer): boolean => {
    try {
        window.localStorage.setItem(LocalStorageKeys.GRAPHICS_RENDERER, renderer);

        return true;
    } catch {
        return false;
    }
};

/**
 * Starts the renderer with the player's choice. A WebGPU start that took the page down the last time is not tried again:
 * the setting to change it back is inside the client.
 */
export const startWithGraphicsRenderer = async <T>(start: (renderer: GraphicsRenderer) => Promise<T>): Promise<T> => {
    if (getGraphicsRenderer() === 'webgl') return start('webgl');

    const key = LocalStorageKeys.GRAPHICS_RENDERER_STARTING;

    if (window.localStorage.getItem(key)) {
        window.localStorage.removeItem(key);
        setGraphicsRenderer('webgl');

        return start('webgl');
    }

    try {
        window.localStorage.setItem(key, '1');
    } catch {
        // Storage full: started without the safeguard.
    }

    try {
        return await start('webgpu');
    } finally {
        window.localStorage.removeItem(key);
    }
};
