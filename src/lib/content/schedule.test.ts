import { describe, expect, it } from 'vitest';

import { current, isLive, live } from './schedule';

const NOW = new Date('2026-11-29T12:00:00.000Z');

const win = (startsAt: string | null, endsAt: string | null) => ({ startsAt, endsAt });

describe('isLive', () => {
  it('treats an open window as always live', () => {
    expect(isLive(win(null, null), NOW)).toBe(true);
  });

  it('holds content back until its start', () => {
    expect(isLive(win('2026-12-01T00:00:00.000Z', null), NOW)).toBe(false);
    expect(isLive(win('2026-11-01T00:00:00.000Z', null), NOW)).toBe(true);
  });

  it('takes a finished promo down', () => {
    // The whole reason the schedule exists: a payday sale that ended on Sunday
    // must not still be on the homepage on Monday.
    expect(isLive(win(null, '2026-11-28T00:00:00.000Z'), NOW)).toBe(false);
    expect(isLive(win(null, '2026-12-05T00:00:00.000Z'), NOW)).toBe(true);
  });

  it('treats the end instant as over', () => {
    expect(isLive(win(null, '2026-11-29T12:00:00.000Z'), NOW)).toBe(false);
  });

  it('ignores a date it cannot parse rather than hiding the content', () => {
    expect(isLive(win('besok', null), NOW)).toBe(true);
    expect(isLive(win(null, 'akhir bulan'), NOW)).toBe(true);
  });
});

describe('live', () => {
  it('keeps only what is inside its window', () => {
    const items = [
      { id: 'a', ...win(null, null) },
      { id: 'b', ...win('2027-01-01T00:00:00.000Z', null) },
      { id: 'c', ...win(null, '2026-01-01T00:00:00.000Z') },
    ];
    expect(live(items, NOW).map((i) => i.id)).toEqual(['a']);
  });
});

describe('current', () => {
  it('is null when nothing is scheduled', () => {
    expect(current([], NOW)).toBeNull();
    expect(current([{ id: 'a', ...win('2027-01-01T00:00:00.000Z', null) }], NOW)).toBeNull();
  });

  it('prefers the promo that started most recently', () => {
    // Scheduling a second promo on top of a running one is how a merchandiser
    // says "replace it", so the newer start wins.
    const items = [
      { id: 'evergreen', ...win(null, null) },
      { id: 'payday', ...win('2026-11-25T00:00:00.000Z', '2026-12-02T00:00:00.000Z') },
      { id: 'older', ...win('2026-11-01T00:00:00.000Z', null) },
    ];
    expect(current(items, NOW)?.id).toBe('payday');
  });

  it('falls back to the evergreen one once the promo ends', () => {
    const items = [
      { id: 'evergreen', ...win(null, null) },
      { id: 'payday', ...win('2026-11-25T00:00:00.000Z', '2026-11-28T00:00:00.000Z') },
    ];
    expect(current(items, NOW)?.id).toBe('evergreen');
  });
});
