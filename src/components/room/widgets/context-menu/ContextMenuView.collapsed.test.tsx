import { RoomObjectCategory } from '@octane/renderer';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('../../../../api', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../../../../api')>()),
    AddAnimationTickerCallback: () => () => {},
    GetRoomSession: () => ({ roomId: 1 }),
    GetRoomObjectBounds: () => null,
    GetRoomObjectScreenLocation: () => null
}));

import { ContextMenuView } from './ContextMenuView';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const open = (props: { category?: number; collapsable?: boolean } = {}) => {
    cleanup();

    return render(
        <ContextMenuView category={RoomObjectCategory.UNIT} collapsable objectId={1} onClose={() => {}} userType={1} {...props}>
            <p>Dance</p>
        </ContextMenuView>
    );
};

it('stays collapsed in the next menu, and open again once it was opened', () => {
    const first = open();

    expect(first.queryByText('Dance')).not.toBeNull();
    fireEvent.click(first.container.querySelector('.octane-context-menu-footer') as Element);
    expect(first.queryByText('Dance')).toBeNull();

    const next = open();

    expect(next.queryByText('Dance')).toBeNull();
    fireEvent.click(next.container.querySelector('.octane-context-menu-footer') as Element);

    expect(open().queryByText('Dance')).not.toBeNull();
});

it('leaves a menu without a footer and the menus of furni open', () => {
    window.localStorage.setItem('habbo.avatarContextMenu.collapsed', 'true');

    const plain = open({ collapsable: false });

    expect(plain.queryByText('Dance')).not.toBeNull();
    expect(plain.container.querySelector('.menu-hidden')).toBeNull();
    expect(open({ category: RoomObjectCategory.FLOOR }).queryByText('Dance')).not.toBeNull();
});
