// Lời diễn giải ngắn cho "Bầu trời hôm nay" (VI/EN). Nghĩa LÁ BÀI không viết ở đây — lấy từ tarot.db theo bộ đang chọn.
import type { BodyId } from '../../core/skyToday';

type Txt = { vi: string; en: string };

/** Chủ đề của từng cung (theo thứ tự SIGNS). */
export const SIGN_THEME: readonly Txt[] = [
  { vi: 'dám bắt đầu, hành động thẳng thắn và nhanh', en: 'bold starts, direct and quick action' },
  { vi: 'chậm mà chắc, chăm lo thân thể, tiền bạc và sự ổn định', en: 'slow and steady — body, money and stability' },
  { vi: 'tò mò, trò chuyện, học hỏi và kết nối', en: 'curiosity, conversation, learning and connection' },
  { vi: 'nhà, gia đình và nhu cầu được che chở', en: 'home, family and the need to feel safe' },
  { vi: 'tự tin thể hiện, sáng tạo và trái tim rộng mở', en: 'confident self-expression, creativity, a generous heart' },
  { vi: 'sắp xếp, chăm chút chi tiết và sức khoẻ thường ngày', en: 'order, careful detail and everyday health' },
  { vi: 'cân bằng, công bằng và các mối quan hệ', en: 'balance, fairness and relationships' },
  { vi: 'chiều sâu, sự thật bị che giấu và chuyển hoá', en: 'depth, hidden truths and transformation' },
  { vi: 'mở rộng tầm nhìn, đi xa, triết lý và niềm tin', en: 'wider horizons, travel, philosophy and faith' },
  { vi: 'kỷ luật, trách nhiệm và mục tiêu dài hạn', en: 'discipline, responsibility and long-term goals' },
  { vi: 'ý tưởng mới, cộng đồng và tự do khác biệt', en: 'fresh ideas, community and the freedom to differ' },
  { vi: 'trực giác, mộng mơ, thấu cảm và buông bỏ', en: 'intuition, dreams, empathy and letting go' },
];

/** Thiên thể chi phối điều gì. */
export const BODY_THEME: Record<BodyId, Txt> = {
  sun: { vi: 'bản ngã, sức sống, mục đích', en: 'self, vitality, purpose' },
  moon: { vi: 'cảm xúc, trực giác, nhu cầu', en: 'emotions, intuition, needs' },
  mercury: { vi: 'suy nghĩ, giao tiếp, giấy tờ', en: 'thinking, communication, paperwork' },
  venus: { vi: 'tình yêu, cái đẹp, giá trị', en: 'love, beauty, values' },
  mars: { vi: 'hành động, ý chí, xung đột', en: 'action, drive, conflict' },
  jupiter: { vi: 'may mắn, phát triển, niềm tin', en: 'luck, growth, faith' },
  saturn: { vi: 'giới hạn, kỷ luật, bài học', en: 'limits, discipline, lessons' },
};

/** Lời khuyên khi hành tinh nghịch hành. */
export const RETRO_TIP: Record<BodyId, Txt> = {
  sun: { vi: '', en: '' },
  moon: { vi: '', en: '' },
  mercury: { vi: 'đọc kỹ trước khi ký, kiểm tra lại tin nhắn và lịch hẹn', en: 'read before you sign, double-check messages and plans' },
  venus: { vi: 'xem lại điều mình thật sự trân trọng; chậm quyết định chuyện tình cảm, tiền bạc', en: 'revisit what you truly value; go slow on love and money decisions' },
  mars: { vi: 'năng lượng hướng vào trong; tránh nóng vội, làm lại việc dang dở', en: 'energy turns inward; avoid rushing, finish old tasks' },
  jupiter: { vi: 'phát triển bên trong hơn là mở rộng ra ngoài', en: 'grow inwardly rather than expand outward' },
  saturn: { vi: 'rà lại cam kết và nền móng, sửa chỗ còn lỏng', en: 'review commitments and foundations, fix what is loose' },
};

export const TXT = {
  head: { vi: '☾︎ Bầu trời hôm nay', en: '☾︎ Today’s sky' },
  sunIn: { vi: 'Mặt Trời ở', en: 'Sun in' },
  moonIn: { vi: 'Mặt Trăng ở', en: 'Moon in' },
  season: { vi: 'Mùa {s}: ', en: '{s} season: ' },
  mood: { vi: 'Cảm xúc hôm nay nghiêng về ', en: 'Today’s mood leans toward ' },
  illum: { vi: 'sáng', en: 'lit' },
  age: { vi: 'Ngày thứ {n} của chu kỳ trăng', en: 'Day {n} of the lunar cycle' },
  nextFull: { vi: 'Trăng tròn tới', en: 'Next full moon' },
  nextNew: { vi: 'Trăng non tới', en: 'Next new moon' },
  retro: { vi: 'nghịch hành', en: 'retrograde' },
  retroHead: { vi: '℞ Đang nghịch hành', en: '℞ Retrograde now' },
  planets: { vi: 'Các hành tinh', en: 'The planets' },
  cards: { vi: 'Lá tương ứng', en: 'Matching cards' },
  open: { vi: 'Mở lá {c} ở Tra cứu', en: 'Open {c} in Browse' },
  loading: { vi: 'Đang tải bộ bài…', en: 'Loading the deck…' },
  note: {
    vi: 'Vị trí tính ngay trên máy bạn (sai số vài phút cung); ngày trăng tròn/non là ước lượng. Lá tương ứng theo trường chiêm tinh của bộ {d} (hệ Golden Dawn).',
    en: 'Positions are computed on your device (to a few arcminutes); full/new moon dates are estimates. Matching cards follow the astrology field of the {d} deck (Golden Dawn system).',
  },
} satisfies Record<string, Txt>;
