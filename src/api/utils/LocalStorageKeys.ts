export const LocalStorageKeys = {
    CATALOG_PLACE_MULTIPLE_OBJECTS: 'catalogPlaceMultipleObjects',
    CATALOG_SKIP_PURCHASE_CONFIRMATION: 'catalogSkipPurchaseConfirmation',
    CATALOG_GRID_DENSITY: 'catalogGridDensity',
    CATALOG_SHOW_TILE_PRICES: 'catalogShowTilePrices',
    CHAT_WINDOW_ENABLED: 'chatWindowEnabled',
    CHAT_TRANSLATION_SETTINGS: 'chatTranslationSettings',
    KEYBOARD_MOVEMENT: 'keyboardMovement',
    AVATAR_CLICK_THROUGH: 'avatarClickThrough',
    ROOM_WHEEL_ZOOM: 'roomWheelZoom',
    /** What the player wants the rooms drawn with: 'webgl' or 'webgpu'. */
    GRAPHICS_RENDERER: 'graphicsRenderer',
    /** Set while WebGPU starts; still there at the next start, it took the page down. */
    GRAPHICS_RENDERER_STARTING: 'graphicsRendererStarting',
    /** The keyboard layout the Wired UI keyboard window maps W/A/S/D through (0 QWERTY, 1 AZERTY, 2 QWERTZ). */
    WIRED_UI_KEYBOARD_LAYOUT: 'wiredUiKeyboardLayout'
};
