// Màn hình Yes/No (port từ witches_tarot.html L1106–1123, drawYesno L2178–2248, chips L4111).
// Logic một lượt ở yesnoDraw.ts; `deps` (rng, gọi AI) tiêm qua prop cho test, mặc định là thật.
// Bấm "Rút một lá" → xào đúng một vòng (~3,4s, tự dừng; bỏ qua khi giảm chuyển động) → xòe bánh xe bài úp (engines/wheel, chế độ tự chọn 1 lá) để người dùng tự bốc; lật xong mới phán quyết.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { aiCtx } from '../../app/aiCtx';
import { useApp } from '../../app/store';
import { IconLabel } from '../../components/Icon';
import { QuestionChips, type QuestionChip } from '../../components/QuestionChips';
import type { Card, Lang } from '../../core/types';
import { ensureAudio } from '../../engines/audio';
import { burstAt } from '../../engines/burst';
import { startShuffle } from '../../engines/shuffle';
import { startWheel } from '../../engines/wheel';
import { pickLang, useT } from '../../i18n/useT';
import { prefersReducedMotion } from '../../lib/media';
import { providerChain, providerReady } from '../../services/ai/chat';
import { aiAnswer, localAnswer, yesNoPool, type YesNoAnswer, type YesNoDeps } from './yesnoDraw';

const CHIPS: readonly QuestionChip[] = [
  { k: 'ynchip.opp', ico: 'wand', q: 'Tôi có nên nhận cơ hội / lời đề nghị này không?', qen: 'Should I take this opportunity / offer?' },
  { k: 'ynchip.rel', ico: 'rings', q: 'Mối quan hệ này có tương lai không?', qen: 'Does this relationship have a future?' },
  { k: 'ynchip.time', ico: 'hourglass', q: 'Bây giờ có phải thời điểm tốt để bắt đầu không?', qen: 'Is now a good time to begin?' },
  { k: 'ynchip.gut', ico: 'moon', q: 'Tôi có nên tin vào linh cảm của mình lúc này không?', qen: 'Should I trust my intuition right now?' },
  { k: 'ynchip.them', ico: 'eye', q: 'Người ấy có đang nghĩ về tôi không?', qen: 'Are they thinking about me?' },
];

// engine đọc/ghi style.display trực tiếp → hằng số để React không ghi đè khi render lại
const STATUS_STYLE: CSSProperties = { display: 'none', marginTop: 10 };
const HIDDEN: CSSProperties = { display: 'none' };

interface Result extends YesNoAnswer {
  /** Số thứ tự lượt rút: mỗi lượt bung hạt đúng một lần. */
  n: number;
  card: Card;
  rev: boolean;
  /** Ngôn ngữ lúc rút (tên chiều lá, "Đang hỏi AI…"). */
  lang: Lang;
}

export function YesNo({ deps = {} }: { deps?: YesNoDeps }) {
  const { t, lang } = useT();
  const db = useApp(s => s.db);
  const deck = useApp(s => s.deck);
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Result | null>(null);
  const qRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [shuffling, setShuffling] = useState(false);
  const orbitRef = useRef<HTMLDivElement>(null);
  const shuffleRef = useRef<{ stop(): void } | null>(null);
  const fanRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<{ cancel(): void } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const drawId = useRef(0);
  // câu hỏi mới nhất — đọc lúc lá được lật (sau khi người dùng chạm chọn)
  const qLatest = useRef(q);
  useLayoutEffect(() => { qLatest.current = q; });

  // rời màn hình: huỷ bánh xe và lượt hỏi AI đang chạy
  useEffect(() => () => { shuffleRef.current?.stop(); wheelRef.current?.cancel(); abortRef.current?.abort(); drawId.current++; }, []);
  // bung hạt sau khi ảnh lá bài đã vẽ (mỗi lần rút một lá mới)
  const drawNo = res?.n;
  useEffect(() => {
    if (drawNo != null) burstAt(imgRef.current, 16);
  }, [drawNo]);

  const hideWheel = () => {
    if (fanRef.current) fanRef.current.style.display = 'none';
    if (statusRef.current) statusRef.current.style.display = 'none';
  };

  /** Dừng êm khung xào (không mở bánh xe). */
  const stopShuffle = () => {
    shuffleRef.current?.stop();
    shuffleRef.current = null;
    const orbit = orbitRef.current;
    if (orbit) { orbit.classList.remove('on'); orbit.innerHTML = ''; }
    setShuffling(false);
  };

  /** "Rút một lá": huỷ lượt cũ, xào một vòng rồi tự mở bánh xe (giảm chuyển động: mở ngay). */
  function ask() {
    const orbit = orbitRef.current, status = statusRef.current;
    if (!db || !orbit || !status || shuffleRef.current) return;
    ensureAudio(); // cử chỉ người dùng: đánh thức AudioContext
    wheelRef.current?.cancel();
    wheelRef.current = null;
    abortRef.current?.abort();
    drawId.current++;
    setRes(null);
    hideWheel();
    if (prefersReducedMotion()) { openWheel(); return; }
    status.textContent = pickLang(lang, { vi: '✦ Đang xào bài… giữ câu hỏi trong tâm trí.', en: '✦ Shuffling… hold your question in mind.' });
    status.style.display = 'block';
    orbit.classList.add('on');
    setShuffling(true);
    shuffleRef.current = startShuffle(orbit, db.count(deck ?? '') || 78, {
      cycles: 1,
      onDone: () => { stopShuffle(); openWheel(); },
    });
    orbit.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }

  /** Xòe bánh xe bài úp để người dùng tự chạm chọn một lá. */
  function openWheel() {
    const fan = fanRef.current, status = statusRef.current;
    if (!db || !fan || !status) return;
    const rows = db.query({ deck });
    const pool = yesNoPool(rows, deps.rng);
    if (!pool.length) return;
    status.style.display = 'block';
    const reduce = prefersReducedMotion();
    const wheel = startWheel(fan, {
      pool,
      n: 1,
      auto: false,
      lang,
      reduce,
      onStatus: text => { status.textContent = text; },
      onDone: cards => {
        if (wheelRef.current !== wheel) return;
        wheelRef.current = null;
        const c = cards[0];
        if (!c) return;
        hideWheel();
        void reveal(c, c.orientation === 'nguoc');
      },
      reshufflePool: () => yesNoPool(rows, deps.rng),
    });
    wheelRef.current = wheel;
    fan.scrollIntoView?.({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }

  /** Lá đã lật: phán quyết theo chiều lá, hoặc hỏi AI nếu đã cấu hình. */
  async function reveal(card: Card, rev: boolean) {
    const app = useApp.getState();
    abortRef.current?.abort();
    const my = ++drawId.current; // cũng là số thứ tự lượt rút
    const base = { n: my, card, rev, lang };
    const settings = app.aiSettings;
    if (!providerChain(settings).some(p => providerReady(p, settings))) {
      setRes({ ...base, ...localAnswer(card, rev, lang, app.cardEn) });
      return;
    }
    setRes({ ...base, verdict: '…', cls: 'maybe', why: { kind: 'loading' } });
    const ac = new AbortController();
    abortRef.current = ac;
    const answer = await aiAnswer(qLatest.current.trim(), card, rev, app.cardEn, aiCtx(card.deck || '', ac.signal), deps);
    if (answer && my === drawId.current) setRes({ ...base, ...answer });
  }

  const r = res;
  return (
    <div className="panel">
      <h3 style={{ marginTop: 0 }}>{t('yesno.head')}</h3>
      <div className="ai-hint" style={{ marginBottom: '12px' }}>{t('yesno.hint')}</div>
      <div className="yesno-ask">
        <input id="yesnoQ" type="text" ref={qRef} placeholder={t('yesno.ph')} value={q}
          onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask(); }} />
        <button className="btn-primary" id="yesnoBtn" data-ico="card" disabled={shuffling} onClick={ask}><IconLabel icon="card" text={t('yesno.btn')} /></button>
      </div>
      <QuestionChips id="ynChips" chips={CHIPS} onPick={question => { setQ(question); qRef.current?.focus(); }} />
      {/* Bánh xe & dòng trạng thái do engine điều khiển trực tiếp trên DOM (React chỉ dựng div rỗng) */}
      <div id="ynOrbit" className="riffle" ref={orbitRef}></div>
      <div className="ai-hint" id="ynPickStatus" style={STATUS_STYLE} ref={statusRef}></div>
      <div id="ynFan" className="fan" style={HIDDEN} ref={fanRef}></div>
      <div id="yesnoResult" className={'yesno-result' + (r ? ' show' : '')}>
        {r && (
          <>
            <div className={'yn-verdict ' + r.cls} id="ynVerdict">{r.verdict}</div>
            {r.card.image_url && (
              <img ref={imgRef} src={r.card.image_url} className={r.rev ? 'rev' : ''} alt={r.card.ten}
                onClick={() => useApp.getState().openLightbox(r.card.image_url as string, r.rev)} />
            )}
            <div className="yn-card-name">
              {r.card.ten}{r.rev ? pickLang(r.lang, { vi: ' (ngược)', en: ' (reversed)' }) : pickLang(r.lang, { vi: ' (xuôi)', en: ' (upright)' })}
            </div>
            <div className="yn-why" id="ynWhy">
              {r.why.kind === 'loading' && <><span className="spinner"></span> {pickLang(r.lang, { vi: 'Đang hỏi AI…', en: 'Asking AI…' })}</>}
              {r.why.kind === 'text' && r.why.text}
              {r.why.kind === 'html' && <span dangerouslySetInnerHTML={{ __html: r.why.html }} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
