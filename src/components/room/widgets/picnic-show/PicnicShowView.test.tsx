/* @vitest-environment jsdom */
import { act, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ roomId: 7 }));

vi.mock('../../../../api', () => ({ GetConfigurationValue: (_key: string, fallback: unknown) => fallback, SendMessageComposer: vi.fn() }));
vi.mock('../../../../common', () => ({ WidgetErrorBoundary: ({ children }: { children: unknown }) => children }));
vi.mock('../../../../hooks', () => ({ useRoom: () => ({ roomSession: { roomId: state.roomId } }) }));
vi.mock('./PicnicShowStageView', () => ({
    PicnicShowStageView: ({ stop, short, getTime }: { stop: { city: string }; short: boolean; getTime: () => number }) => (
        <p>{`${stop.city} ${short} ${getTime() >= 5000}`}</p>
    )
}));

const { PicnicShowView } = await import('./PicnicShowView');
const { receivePicnicShow, usePicnicShowStore } = await import('../../../../hooks/rooms/widgets/picnicShowStore');

beforeEach(() => usePicnicShowStore.getState().stop());

it('plays the show of this room from where it is, and not that of another', async () => {
    const view = render(<PicnicShowView />);

    act(() => receivePicnicShow(8, 'tokyo', 5000));
    expect(view.container.textContent).toBe('');

    act(() => receivePicnicShow(7, 'rome', 5000));
    expect(await screen.findByText('Rome false true')).toBeTruthy();

    act(() => receivePicnicShow(7, 'stop', 0));
    expect(view.container.textContent).toBe('');
});
