import { describe, expect, it } from 'vitest';
import { astroKey } from './cards';
import { BODIES, eclipticLon, MOON_PHASE_EN, SIGNS, skyToday } from './skyToday';

// Số đối chiếu lấy từ PyEphem (kinh độ hoàng đạo theo xuân phân của ngày), không phải từ trí nhớ.
const REF_2026_12_05 = { sun: 253.36, moon: 213.85, mercury: 238.71, venus: 210.75, mars: 153.54, jupiter: 146.93, saturn: 7.95 };

describe('eclipticLon', () => {
  it('points on the ecliptic round-trip (0°, 90°, 180°, 270°)', () => {
    const e = 23.44;
    expect(eclipticLon(0, 0, e)).toBeCloseTo(0, 6);
    expect(eclipticLon(90, e, e)).toBeCloseTo(90, 6);
    expect(eclipticLon(180, 0, e)).toBeCloseTo(180, 6);
    expect(eclipticLon(270, -e, e)).toBeCloseTo(270, 6);
  });
});

describe('skyToday', () => {
  it('2026-12-05 12:00 UTC: longitudes within ~0.5° of PyEphem, signs right', () => {
    const s = skyToday(new Date(Date.UTC(2026, 11, 5, 12)));
    for (const b of s.bodies) {
      const ref = REF_2026_12_05[b.id];
      const err = Math.abs(((b.lon - ref + 540) % 360) - 180);
      expect(err, b.id).toBeLessThan(b.id === 'moon' ? 0.6 : 0.3);
      expect(b.sign, b.id).toBe(Math.floor(ref / 30));
    }
    const sun = s.bodies.find(b => b.id === 'sun')!;
    expect(SIGNS[sun.sign]!.vi).toBe('Nhân Mã');
    expect(SIGNS[s.bodies.find(b => b.id === 'moon')!.sign]!.vi).toBe('Bọ Cạp');
    // PyEphem: Sao Thổ nghịch hành, các hành tinh khác thuận
    expect(s.bodies.filter(b => b.retro).map(b => b.id)).toEqual(['saturn']);
  });

  it('Mercury retrograde 5–28 Aug 2024: retro on the 15th, direct on the 1st', () => {
    const merc = (d: Date) => skyToday(d).bodies.find(b => b.id === 'mercury')!;
    expect(merc(new Date(Date.UTC(2024, 7, 15, 5))).retro).toBe(true);
    expect(merc(new Date(Date.UTC(2024, 7, 1, 5))).retro).toBe(false);
  });

  it('Sun and Moon are never retrograde', () => {
    const s = skyToday(new Date(Date.UTC(2024, 7, 15, 5)));
    expect(s.bodies.slice(0, 2).every(b => !b.retro)).toBe(true);
  });

  it('next full / new moon within a day of PyEphem (24 Dec 01:28 UTC, 9 Dec 00:52 UTC)', () => {
    const s = skyToday(new Date(Date.UTC(2026, 11, 5)));
    expect(Math.abs(s.nextFull.getTime() - Date.UTC(2026, 11, 24, 1, 28))).toBeLessThan(86400000);
    expect(Math.abs(s.nextNew.getTime() - Date.UTC(2026, 11, 9, 0, 52))).toBeLessThan(86400000);
  });

  it('every moon phase emoji has an English name; sign/body keys match tarot.db astrology text', () => {
    for (const e of ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘']) expect(MOON_PHASE_EN[e]).toBeTruthy();
    expect(astroKey('Cung Bạch Dương.')).toBe(SIGNS[0].key);
    expect(astroKey('Thủy Tinh.')).toBe(BODIES[2]!.key);
  });
});
