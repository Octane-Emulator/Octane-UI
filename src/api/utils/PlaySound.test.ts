/* @vitest-environment jsdom */
import { expect, it, vi } from 'vitest';

const sent = vi.hoisted(() => vi.fn());

vi.mock('../events', () => ({ DispatchMainEvent: sent }));

import { PlaySound } from './PlaySound';

it('plays sounds from the first tap on, also when a window keeps its taps to itself', () => {
    const button = document.body.appendChild(document.createElement('button'));

    button.addEventListener('click', (event) => event.stopPropagation());

    PlaySound('credits');
    expect(sent).not.toHaveBeenCalled();

    button.click();
    PlaySound('credits');
    expect(sent).toHaveBeenCalledOnce();
});
