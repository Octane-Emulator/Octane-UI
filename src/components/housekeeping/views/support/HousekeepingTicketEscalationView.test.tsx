import { GetLocalizationManager } from '@octane/renderer';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HousekeepingApi } from '../../../../api';
import { HousekeepingTicketEscalationView } from './HousekeepingTicketEscalationView';

vi.mock('../../../../hooks', () => ({
    useHousekeeping: () => ({ isActionPending: false }),
    useHousekeepingConfirm: () => vi.fn()
}));

const ticket = { issueId: 9, reportedUserId: 7, reportedUserName: 'Rude' } as never;
const list = (rows: string[][], ok = true) => ({ listKey: '', targetId: 7, ok, message: '', columns: [], rows });
const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

const check = async () => {
    render(<HousekeepingTicketEscalationView ticket={ticket} />);
    fireEvent.click(screen.getByRole('button'));
    await flush();
};

describe('HousekeepingTicketEscalationView', () => {
    beforeEach(() => {
        vi.mocked(GetLocalizationManager).mockImplementation(
            () =>
                ({
                    getValue: (key: string) => key,
                    getValueWithParameters: (key: string, _names: string[], values: string[]) => [key, ...(values ?? [])].join(' ')
                }) as never
        );
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it('counts every punishment, those of the staff window included', async () => {
        const requestList = vi.spyOn(HousekeepingApi, 'requestList').mockImplementation(async (key) => (key === 'user.punishments' ? list([['3']]) : list([])));

        await check();

        expect(screen.getByText('housekeeping.support.escalation.history Rude 3')).toBeInTheDocument();
        expect(requestList).toHaveBeenCalledTimes(1);
    });

    it('counts the sanctions on an emulator that has no such list', async () => {
        vi.spyOn(HousekeepingApi, 'requestList').mockImplementation(async (key) => (key === 'user.sanctions' ? list([['1'], ['2']]) : list([], false)));

        await check();

        expect(screen.getByText('housekeeping.support.escalation.history Rude 2')).toBeInTheDocument();
    });

    it('says so when neither can be read', async () => {
        vi.spyOn(HousekeepingApi, 'requestList').mockResolvedValue(list([], false));

        await check();

        expect(screen.getByText('housekeeping.list.failed')).toBeInTheDocument();
    });
});
