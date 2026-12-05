// "Bầu trời hôm nay": pha trăng, Mặt Trời / Mặt Trăng / 5 hành tinh đang ở cung nào, ai nghịch hành,
// và lá bài tương ứng (trường chiem_tinh_hoc của bộ đang chọn). Phần trời tính tại chỗ nên hiện ngay;
// phần lá bài chờ tarot.db, giữ sẵn chỗ để trang không bị xô khi DB về.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PATH_BY_MODE } from '../../app/modes';
import { useApp } from '../../app/store';
import { astroKey, cardText, isMajorCard } from '../../core/cards';
import { moonSvg } from '../../core/moon';
import { BODIES, MOON_PHASE_EN, SIGNS, skyToday, type BodyPos } from '../../core/skyToday';
import type { Card } from '../../core/types';
import { useT } from '../../i18n/useT';
import { BODY_THEME, RETRO_TIP, SIGN_THEME, TXT } from './skyTodayText';

const fill = (s: string, k: string, v: string | number) => s.replace('{' + k + '}', String(v));

/** Thời điểm đang xem: lấy lại khi quay về tab (để lâu qua ngày vẫn đúng). */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const on = () => { if (document.visibilityState !== 'hidden') setNow(new Date()); };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return now;
}

/** Lá của bộ đang chọn, gom theo khoá chiêm tinh ("nhân mã" → [Temperance, Knight of Wands]); Ẩn Chính trước. */
function useCardsByAstro(): Map<string, Card[]> | null {
  const db = useApp(s => s.db);
  const deck = useApp(s => s.deck);
  return useMemo(() => {
    if (!db || !deck) return null;
    const m = new Map<string, Card[]>();
    for (const c of db.query({ deck })) {
      const k = astroKey(c.chiem_tinh_hoc);
      if (!k) continue;
      const list = m.get(k) ?? [];
      list.push(c);
      m.set(k, list);
    }
    for (const list of m.values()) list.sort((a, b) => Number(isMajorCard(b)) - Number(isMajorCard(a)));
    return m;
  }, [db, deck]);
}

/** `slots`: số ô giữ chỗ khi DB chưa về (cung có thể có 2 lá ở bộ Witches: Ẩn Chính + lá hoàng gia). */
function CardLinks({ cards, ready, slots = 1 }: { cards: Card[] | undefined; ready: boolean; slots?: number }) {
  const { pick, lang } = useT();
  const cardEn = useApp(s => s.cardEn);
  const deck = useApp(s => s.deck);
  const setBrowse = useApp(s => s.setBrowse);
  const navigate = useNavigate();
  if (!ready) {
    return <div className="sk-cards">{Array.from({ length: slots }, (_, i) => <span key={i} className="sk-card sk-skel" aria-hidden="true" />)}</div>;
  }
  if (!cards?.length) return null;
  const open = (c: Card) => {
    // listKey của Tra cứu là `${deck}|${category}|${query}` → khớp thì Tra cứu chọn đúng lá này
    setBrowse({ deck, category: 'all', query: '', picked: { key: `${deck}|all|`, id: c.id } });
    navigate(PATH_BY_MODE.browse);
  };
  return (
    <div className="sk-cards">
      {cards.map(c => {
        const kw = cardText(c, lang, cardEn).tu_khoa?.split(/[,;.]/).slice(0, 3).map(s => s.trim()).filter(Boolean).join(' · ');
        return (
          <button key={c.id} type="button" className="sk-card" onClick={() => open(c)} title={fill(pick(TXT.open), 'c', c.ten)}>
            {c.image_url
              ? <img src={c.image_url} alt="" width={44} height={73} loading="lazy" decoding="async" />
              : <span className="sk-noimg" aria-hidden="true">✦</span>}
            <span className="sk-card-txt">
              <b>{c.ten}</b>
              {kw && <small>{kw}</small>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SignLabel({ b }: { b: BodyPos }) {
  const { pick } = useT();
  const s = SIGNS[b.sign]!;
  return <span className={'sk-sign el-' + s.el}>{s.glyph}︎ {pick(s)} <small>{Math.floor(b.deg)}°</small></span>;
}

export function SkyToday() {
  const { pick, lang } = useT();
  const deck = useApp(s => s.deck);
  const dbFailed = useApp(s => s.dbStatus === 'error');
  const now = useNow();
  const sky = useMemo(() => skyToday(now), [now]);
  const byAstro = useCardsByAstro();
  const ready = !!byAstro || dbFailed;
  const cardsFor = (key: string) => byAstro?.get(key);

  const locale = lang === 'en' ? 'en-GB' : 'vi-VN';
  const longDate = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'numeric' });

  const m = sky.moon;
  const phase = lang === 'en' ? MOON_PHASE_EN[m.e] ?? { n: m.n, h: m.h } : { n: m.n, h: m.h };
  const svg = useMemo(() => moonSvg(m.frac, 'sk-moon-svg'), [m.frac]);
  const [sun, moon, ...planets] = sky.bodies as [BodyPos, BodyPos, ...BodyPos[]];
  const retros = planets.filter(p => p.retro);
  const meta = (id: BodyPos['id']) => BODIES.find(b => b.id === id)!;

  return (
    <section className="sky-today" aria-labelledby="skyTodayHead">
      <div className="sk-top">
        <h3 id="skyTodayHead">{pick(TXT.head)}</h3>
        <span className="time">{longDate}</span>
      </div>

      <div className="sk-moon">
        {/* SVG do code sinh từ một số (pha trăng), không có dữ liệu người dùng */}
        <span className="sk-moon-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="sk-moon-body">
          <div className="sk-phase">{phase.n} <span className="sk-pill">{m.illum}% {pick(TXT.illum)}</span></div>
          <p className="sk-hint">{phase.h}</p>
          <div className="time">{fill(pick(TXT.age), 'n', m.age)}</div>
          <div className="sk-next">
            <span>🌕︎ {pick(TXT.nextFull)} <b>≈ {shortDate(sky.nextFull)}</b></span>
            <span>🌑︎ {pick(TXT.nextNew)} <b>≈ {shortDate(sky.nextNew)}</b></span>
          </div>
        </div>
      </div>

      <div className="sk-grid">
        <article className="sk-tile">
          <div className="sk-tile-head"><span className="sk-glyph">☉︎</span> {pick(TXT.sunIn)} <SignLabel b={sun} /></div>
          <p>{fill(pick(TXT.season), 's', pick(SIGNS[sun.sign]!))}{pick(SIGN_THEME[sun.sign]!)}.</p>
          <CardLinks cards={cardsFor(SIGNS[sun.sign]!.key)} ready={ready} slots={2} />
        </article>
        <article className="sk-tile">
          <div className="sk-tile-head"><span className="sk-glyph">☾︎</span> {pick(TXT.moonIn)} <SignLabel b={moon} /></div>
          <p>{pick(TXT.mood)}{pick(SIGN_THEME[moon.sign]!)}.</p>
          <CardLinks cards={cardsFor(SIGNS[moon.sign]!.key)} ready={ready} slots={2} />
        </article>
      </div>

      {retros.length > 0 && (
        <div className="sk-retro" role="note">
          <b>{pick(TXT.retroHead)}</b>
          <ul>
            {retros.map(p => (
              <li key={p.id}>{meta(p.id).glyph}︎ <b>{pick(meta(p.id))}</b>: {pick(RETRO_TIP[p.id])}.</li>
            ))}
          </ul>
        </div>
      )}

      <h4 className="sk-sub">{pick(TXT.planets)}</h4>
      <ul className="sk-planets">
        {planets.map(p => (
          <li key={p.id} className="sk-planet">
            <div className="sk-planet-main">
              <span className="sk-glyph">{meta(p.id).glyph}︎</span>
              <span className="sk-planet-name">
                <b>{pick(meta(p.id))}</b>
                <small>{pick(BODY_THEME[p.id])}</small>
              </span>
              <span className="sk-planet-sign">
                <SignLabel b={p} />
                {p.retro && <span className="sk-pill sk-rx" title={pick(TXT.retro)}>℞</span>}
              </span>
            </div>
            <CardLinks cards={cardsFor(meta(p.id).key)} ready={ready} />
          </li>
        ))}
      </ul>

      <p className="sk-note">{fill(pick(TXT.note), 'd', deck ?? '—')}</p>
    </section>
  );
}
