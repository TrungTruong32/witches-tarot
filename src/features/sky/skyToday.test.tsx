import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeDb, sqlJs } from '../../../tests/fixtures/makeDb';
import { initialState, useApp } from '../../app/store';
import type { Card } from '../../core/types';
import { openCardsDb, type CardsDb } from '../../services/cardsDb';
import { SkyToday } from './SkyToday';

const W = 'Witches Tarot';
const R = 'Rider-Waite';
let id = 1;
const mk = (deck: string, bo: string, so: string, ten: string, chiem_tinh_hoc?: string): Card => ({
  id: id++, deck, bo, so, ten, chiem_tinh_hoc, y_nghia_xuoi: 'x', nghia_nguoc: 'y', tu_khoa: `kw ${ten}, hai, ba, bốn`,
});
const CARDS = [
  mk(W, 'Bo Wands', 'Knight', 'Knight of Wands', 'Cung Nhân Mã.'),
  mk(W, 'Bo An Chinh', 'XIV', 'Temperance', 'Cung Nhân Mã.'),
  mk(W, 'Bo An Chinh', 'XIII', 'Death', 'Cung Bọ Cạp.'),
  mk(W, 'Bo An Chinh', 'XXI', 'The World', 'Thổ Tinh.'),
  mk(W, 'Bo Cups', '2', 'Two of Cups'),
  mk(R, 'Bo An Chinh', 'XIV', 'Temperance RW', 'Nhân Mã'),
];

let db: CardsDb;
beforeAll(async () => { db = openCardsDb(await makeDb(CARDS), await sqlJs()); });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // 5/12/2026 19:00 giờ VN: Mặt Trời ở Nhân Mã, Trăng ở Bọ Cạp, Sao Thổ nghịch hành (đối chiếu PyEphem)
  vi.setSystemTime(new Date(Date.UTC(2026, 11, 5, 12)));
  useApp.setState({ ...initialState(), db, decks: db.decks(), deck: W, dbStatus: 'ready', lang: 'vi' });
});
afterEach(() => vi.useRealTimers());

let path = '';
function Where() { path = useLocation().pathname; return null; }
const renderToday = () => render(<MemoryRouter initialEntries={['/bau-troi']}><SkyToday /><Where /></MemoryRouter>);

describe('SkyToday', () => {
  it('shows Sun/Moon signs, retrograde Saturn and matching cards of the current deck only (majors first)', () => {
    const { container } = renderToday();
    const tiles = container.querySelectorAll('.sk-tile');
    expect(tiles[0]!.textContent).toContain('Nhân Mã');
    expect([...tiles[0]!.querySelectorAll('.sk-card b')].map(b => b.textContent)).toEqual(['Temperance', 'Knight of Wands']);
    expect(tiles[1]!.textContent).toContain('Bọ Cạp');
    expect(tiles[1]!.querySelector('.sk-card b')!.textContent).toBe('Death');
    expect(container.querySelector('.sk-retro')!.textContent).toContain('Sao Thổ');
    expect(container.textContent).not.toContain('Temperance RW');
    // từ khoá rút gọn còn ba ý đầu
    expect(tiles[1]!.querySelector('.sk-card small')!.textContent).toBe('kw Death · hai · ba');
  });

  it('clicking a card opens it in Browse with that card picked', () => {
    renderToday();
    fireEvent.click(screen.getByTitle('Mở lá Death ở Tra cứu'));
    expect(path).toBe('/tra-cuu');
    const death = CARDS.find(c => c.ten === 'Death')!;
    expect(useApp.getState().browse).toMatchObject({ deck: W, category: 'all', query: '', picked: { key: `${W}|all|`, id: death.id } });
  });

  it('keeps a placeholder while tarot.db loads; English labels follow the language', () => {
    useApp.setState({ db: null, dbStatus: 'loading', lang: 'en' });
    const { container } = renderToday();
    expect(container.querySelectorAll('.sk-skel').length).toBeGreaterThan(0);
    expect(container.textContent).toContain('Sun in');
    expect(container.textContent).toContain('Sagittarius');
    act(() => { useApp.setState({ db, dbStatus: 'ready' }); });
    expect(container.querySelectorAll('.sk-skel').length).toBe(0);
  });
});
