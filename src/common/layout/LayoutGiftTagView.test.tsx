/* @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('./LayoutAvatarImageView', () => ({ LayoutAvatarImageView: () => <i /> }));

import { LayoutGiftTagView } from './LayoutGiftTagView';

afterEach(cleanup);

it('opens the sender from the picture and from the name', () => {
    const onSenderClick = vi.fn();

    render(<LayoutGiftTagView figure="hd-180-1" message="hi" userName="Henk" onSenderClick={onSenderClick} />);

    const buttons = screen.getAllByRole('button');

    expect(buttons).toHaveLength(2);
    for (const button of buttons) fireEvent.click(button);
    expect(onSenderClick).toHaveBeenCalledTimes(2);
});

it('stays a plain card in the gift wrapping preview', () => {
    render(<LayoutGiftTagView figure="hd-180-1" message="hi" userName="Henk" />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
});

it('draws the card with the message on it', () => {
    const { container } = render(<LayoutGiftTagView figure="hd-180-1" message="hi" userName="Henk" />);

    expect(container.querySelector<HTMLImageElement>('.octane-gift-card__image')?.src).toContain('gift-card-blank');
    expect(container.querySelector('.octane-gift-card__message')?.textContent).toBe('hi');
    expect(container.querySelector('.octane-gift-card__staff')).toBeNull();
});

it('draws a staff gift on the staff card, with the staff star', () => {
    const { container } = render(<LayoutGiftTagView staff message="hi" />);

    expect(container.querySelector<HTMLImageElement>('.octane-gift-card__image')?.src).toContain('gift-card-staff');
    expect(container.querySelectorAll('.octane-gift-card__sender img')).toHaveLength(2);
});

it('hides who sent a gift without a name', () => {
    const { container } = render(<LayoutGiftTagView message="hi" />);

    expect(container.querySelector<HTMLImageElement>('.octane-gift-card__sender img')?.src).toContain('incognito');
});
