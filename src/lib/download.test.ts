import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveBlob } from './download';

// jsdom has no URL.createObjectURL, so we add (and later remove) simple fakes.
const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };

afterEach(() => {
  URL.createObjectURL = original.create;
  URL.revokeObjectURL = original.revoke;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('saveBlob', () => {
  it('clicks a temporary download link with the right file name, then cleans up', () => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => 'blob:fake-url');
    URL.revokeObjectURL = vi.fn();
    let clicked: HTMLAnchorElement | null = null;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked = this;
    });

    saveBlob(new Blob(['a,b']), 'attendance-report-2026-03.csv');

    const link = clicked as HTMLAnchorElement | null;
    expect(link?.download).toBe('attendance-report-2026-03.csv');
    expect(link?.href).toBe('blob:fake-url');
    expect(document.querySelector('a[download]')).toBeNull(); // the link is removed again

    vi.advanceTimersByTime(1000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake-url');
  });
});
