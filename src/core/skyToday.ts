// "Bầu trời hôm nay": Mặt Trời, Mặt Trăng và 5 hành tinh đang ở cung hoàng đạo nào, hành tinh nào nghịch hành,
// pha trăng và ngày trăng tròn / trăng non sắp tới. Thuần tính toán — không React, không DB.
// Vị trí lấy từ celestialBodies (astro.ts, không đổi số học); kinh độ hoàng đạo suy ngược từ RA/Dec.
import { celestialBodies, julianDay } from './astro';
import { moonPhase, type MoonPhase } from './moon';

const RD = Math.PI / 180;

/** 12 cung theo thứ tự từ 0° hoàng đạo; `key` khớp astroKey(chiem_tinh_hoc) trong tarot.db. */
export const SIGNS = [
  { key: 'bạch dương', vi: 'Bạch Dương', en: 'Aries', glyph: '♈', el: 'fire' },
  { key: 'kim ngưu', vi: 'Kim Ngưu', en: 'Taurus', glyph: '♉', el: 'earth' },
  { key: 'song tử', vi: 'Song Tử', en: 'Gemini', glyph: '♊', el: 'air' },
  { key: 'cự giải', vi: 'Cự Giải', en: 'Cancer', glyph: '♋', el: 'water' },
  { key: 'sư tử', vi: 'Sư Tử', en: 'Leo', glyph: '♌', el: 'fire' },
  { key: 'xử nữ', vi: 'Xử Nữ', en: 'Virgo', glyph: '♍', el: 'earth' },
  { key: 'thiên bình', vi: 'Thiên Bình', en: 'Libra', glyph: '♎', el: 'air' },
  { key: 'bọ cạp', vi: 'Bọ Cạp', en: 'Scorpio', glyph: '♏', el: 'water' },
  { key: 'nhân mã', vi: 'Nhân Mã', en: 'Sagittarius', glyph: '♐', el: 'fire' },
  { key: 'ma kết', vi: 'Ma Kết', en: 'Capricorn', glyph: '♑', el: 'earth' },
  { key: 'bảo bình', vi: 'Bảo Bình', en: 'Aquarius', glyph: '♒', el: 'air' },
  { key: 'song ngư', vi: 'Song Ngư', en: 'Pisces', glyph: '♓', el: 'water' },
] as const;

export type BodyId = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';

/** Thứ tự giống celestialBodies(): Mặt Trời, Mặt Trăng, Thủy, Kim, Hỏa, Mộc, Thổ. `key` khớp chiem_tinh_hoc. */
export const BODIES: readonly { id: BodyId; key: string; vi: string; en: string; glyph: string }[] = [
  { id: 'sun', key: 'mặt trời', vi: 'Mặt Trời', en: 'Sun', glyph: '☉' },
  { id: 'moon', key: 'mặt trăng', vi: 'Mặt Trăng', en: 'Moon', glyph: '☾' },
  { id: 'mercury', key: 'thủy tinh', vi: 'Sao Thủy', en: 'Mercury', glyph: '☿' },
  { id: 'venus', key: 'kim tinh', vi: 'Sao Kim', en: 'Venus', glyph: '♀' },
  { id: 'mars', key: 'hỏa tinh', vi: 'Sao Hỏa', en: 'Mars', glyph: '♂' },
  { id: 'jupiter', key: 'mộc tinh', vi: 'Sao Mộc', en: 'Jupiter', glyph: '♃' },
  { id: 'saturn', key: 'thổ tinh', vi: 'Sao Thổ', en: 'Saturn', glyph: '♄' },
];

export interface BodyPos {
  id: BodyId;
  /** Kinh độ hoàng đạo (độ, 0–360). */
  lon: number;
  /** Chỉ số trong SIGNS. */
  sign: number;
  /** Độ trong cung (0–30). */
  deg: number;
  /** Đang nghịch hành (Mặt Trời / Mặt Trăng luôn false). */
  retro: boolean;
}

export interface SkyToday {
  bodies: BodyPos[];
  moon: MoonPhase;
  /** Ngày (ước theo tháng giao hội trung bình, sai số tới ~nửa ngày — chỉ hiện ngày, không hiện giờ). */
  nextFull: Date;
  nextNew: Date;
}

const rev = (x: number) => ((x % 360) + 360) % 360;

/** RA/Dec (độ) → kinh độ hoàng đạo (độ) với độ nghiêng hoàng đạo ε (độ): nghịch đảo của eclToEq trong astro.ts. */
export function eclipticLon(raDeg: number, decDeg: number, oblDeg: number): number {
  const a = raDeg * RD, d = decDeg * RD, e = oblDeg * RD;
  return rev(Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a)) / RD);
}

/** Độ nghiêng hoàng đạo — cùng công thức celestialBodies dùng. */
function obliquity(jd: number): number {
  return 23.4393 - 3.563e-7 * (jd - 2451543.5);
}

function longitudes(jd: number): number[] {
  const obl = obliquity(jd);
  return celestialBodies(jd).map(b => eclipticLon(b.ra, b.dec, obl));
}

/** Hiệu kinh độ b − a trong khoảng (−180, 180]. */
function diff(a: number, b: number): number {
  const x = rev(b - a);
  return x > 180 ? x - 360 : x;
}

export function skyToday(date: Date): SkyToday {
  const jd = julianDay(date);
  const now = longitudes(jd), before = longitudes(jd - 1), after = longitudes(jd + 1);
  const bodies = BODIES.map((b, i): BodyPos => {
    const lon = now[i] as number;
    const sign = Math.floor(lon / 30) % 12;
    const planet = i >= 2;
    return { id: b.id, lon, sign, deg: lon - sign * 30, retro: planet && diff(before[i] as number, after[i] as number) < 0 };
  });
  const moon = moonPhase(date);
  const SYN = 29.530588853;
  const day = 86400000;
  const toNew = (1 - moon.frac) * SYN;
  const toFull = (moon.frac < 0.5 ? 0.5 - moon.frac : 1.5 - moon.frac) * SYN;
  return { bodies, moon, nextFull: new Date(date.getTime() + toFull * day), nextNew: new Date(date.getTime() + toNew * day) };
}

/** Tên/gợi ý pha trăng tiếng Anh, theo biểu tượng moonPhase() trả về (moon.ts chỉ có tiếng Việt). */
export const MOON_PHASE_EN: Record<string, { n: string; h: string }> = {
  '🌑': { n: 'New moon', h: 'Beginnings — plant new intentions.' },
  '🌒': { n: 'Waxing crescent', h: 'Nurture your plans with small actions.' },
  '🌓': { n: 'First quarter', h: 'Decide and push past obstacles.' },
  '🌔': { n: 'Waxing gibbous', h: 'Refine and keep going to the finish.' },
  '🌕': { n: 'Full moon', h: 'Peak energy — reflect and release.' },
  '🌖': { n: 'Waning gibbous', h: 'Gratitude; share what you have harvested.' },
  '🌗': { n: 'Last quarter', h: 'Let go of what no longer fits.' },
  '🌘': { n: 'Waning crescent', h: 'Rest and recover before the new cycle.' },
};
