/* @vitest-environment jsdom */

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ ticket: null as unknown }));

vi.mock('../../../hooks', () => ({ useHelp: () => ({ pendingBullyTicket: mocks.ticket, setPendingBullyTicket: () => undefined }) }));
vi.mock('../../../common', () => ({
    Button: () => null,
    LayoutAvatarImageView: () => null,
    OctaneCardContentView: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    OctaneCardHeaderView: () => null,
    OctaneCardView: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}));

import { PendingBullyReportView } from './PendingBullyReportView';

const pictureOf = (type: number, isGuide = false) => {
    mocks.ticket = { type, isGuide, secondsAgo: 5, otherPartyName: 'Bo', otherPartyFigure: '', roomName: '', description: '' };
    render(<PendingBullyReportView />);

    const source = document.querySelector('.octane-guardian-feedback__illustration')?.getAttribute('src') ?? '';

    cleanup();

    return source;
};

describe('PendingBullyReportView', () => {
    afterEach(cleanup);

    it('has the picture of each kind of request', () => {
        expect(pictureOf(0)).toContain('pending-tour');
        expect(pictureOf(2)).toContain('pending-tour');
        expect(pictureOf(1)).toContain('pending-question');
        expect(pictureOf(1, true)).toContain('pending-question');
        expect(pictureOf(3)).toContain('bully');
    });
});
