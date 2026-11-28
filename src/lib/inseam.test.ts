import { describe, expect, it } from 'vitest';

import { describeInseam, inchesToCm, inseamLabel, inseamLandmark } from './inseam';

describe('inchesToCm', () => {
  it('converts the lengths this brand actually sells', () => {
    expect(inchesToCm(3)).toBe(8);
    expect(inchesToCm(5)).toBe(13);
    expect(inchesToCm(7)).toBe(18);
  });
});

describe('inseamLandmark', () => {
  it('places the hem on the leg, not in the brand vocabulary', () => {
    expect(inseamLandmark(3, 'id')).toBe('setengah paha');
    expect(inseamLandmark(5, 'id')).toBe('atas lutut');
    expect(inseamLandmark(3, 'en')).toBe('mid-thigh');
    expect(inseamLandmark(5, 'en')).toBe('above the knee');
  });

  it('keeps the 3 and 5 inch lengths in different bands', () => {
    // If these collapsed, the switcher would describe the race short and the
    // training short identically, which is the one thing it exists to avoid.
    expect(inseamLandmark(3, 'id')).not.toBe(inseamLandmark(5, 'id'));
  });
});

describe('inseamLabel', () => {
  it('keeps the tailoring term in English and plain words in Indonesian', () => {
    expect(inseamLabel('en')).toBe('Inseam');
    expect(inseamLabel('id')).toBe('Panjang kaki');
  });
});

describe('describeInseam', () => {
  it('pairs the inches with centimetres and a landmark', () => {
    expect(describeInseam(3, 'id')).toBe('3" · ±8 cm · setengah paha');
    expect(describeInseam(5, 'en')).toBe('5" · ±13 cm · above the knee');
  });

  it('drops the landmark but never the centimetres when space is tight', () => {
    expect(describeInseam(3, 'id', { detail: false })).toBe('3" · ±8 cm');
  });

  it('says nothing when the listing states no inseam', () => {
    expect(describeInseam(null, 'id')).toBeNull();
  });
});
