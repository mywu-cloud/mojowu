// 入門 6 小段 i1～i6（docs/INTRO.md §6）：內容完整性、出題、判分、過關位元、S.kana 相容、同步。
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import { setContent, expand } from '../src/content/load';
import { S, replaceState, defaultState } from '../src/store/state';
import { introPassed, introDone, introNextStage } from '../src/store/progress';
import { toRomaji } from '../src/lib/romaji';
import { ui } from '../src/store/ui';
import { startIntro, introCheck, introPick, introNext, quit } from '../src/session/actions';
import { STAGES, SEION, SURVIVAL, RULES, PAIRS, CONFUSE, FEATURES, rulePool, numKana, introRight, bit, PREP, type IntroQ } from '../src/content/intro';
import { createApp } from '../../functions/_lib/app';
import { makeD1, seedUser } from './helpers/d1';
import type { RawData } from '../src/content/types';

const raw: RawData = { u: [[1, 'A']], k: [['k001', '一', 1, '一', '一', ['イチ'], []]], v: [], g: [] };
const N5 = expand(JSON.parse(fs.readFileSync(new URL('../../public/data/n5.json', import.meta.url), 'utf8')), 'n5');
beforeEach(() => { setContent(N5); replaceState(defaultState()); quit(); try { localStorage.clear(); } catch { /* node */ } });

/** 一題的正確作答 */
const solve = (q: IntroQ) => q.t === 'type' ? (q.mode === 'romaji' ? q.ans : toRomaji(q.ans)!) : q.opts.indexOf(q.right);

function runStage(n: number, wrong = 0) {
  startIntro(n);
  const s = ui.session!; expect(s.kind).toBe('intro');
  for (let i = 0; s.kind === 'intro' && i < s.total; i++) {
    const q = s.queue[s.i], a = solve(q);
    if (q.t === 'type') introCheck(i < wrong ? 'zzz' : a as string);
    else introPick(i < wrong ? (a as number + 1) % q.opts.length : a as number);
    expect(ui.answered?.ok).toBe(i >= wrong);
    introNext();
  }
  return s;
}

describe('內容', () => {
  it('清音 46 個、生存用語 60 個', () => {
    expect(SEION).toHaveLength(46);
    expect(SURVIVAL.flatMap(g => g.list)).toHaveLength(60);
  });
  it('i3 題庫（N5 資料）：每個字都打得出來，四種規則都有足夠的字', () => {
    const pool = rulePool(N5);
    expect(pool.length).toBeGreaterThan(50);
    for (const w of pool) expect(introRight({ t: 'type', mode: 'kana', q: w, ask: '', ans: w }, toRomaji(w)!), w).toBe(true);
    for (const [name, f] of Object.entries(FEATURES)) expect(pool.filter(f).length, name).toBeGreaterThanOrEqual(5);
    for (const w of RULES.flatMap(r => r.words.map(x => x[0]))) expect(introRight({ t: 'type', mode: 'kana', q: w, ask: '', ans: w }, toRomaji(w)!), w).toBe(true);
  });
  it('i3 每次出題：促音、長音、拗音、濁音各至少 2 題', () => {
    for (let k = 0; k < 30; k++) {
      const qs = STAGES[2].make().map(q => q.q);
      for (const [name, f] of Object.entries(FEATURES)) expect(qs.filter(f).length, name).toBeGreaterThanOrEqual(2);
    }
  });
  it('i2 易混字至少 4 題；i4 三類都有', () => {
    for (let k = 0; k < 30; k++) {
      expect(STAGES[1].make().filter(q => CONFUSE.includes(q.q)).length).toBeGreaterThanOrEqual(4);
      const heard = STAGES[3].make().map(q => (q.t === 'pick' ? q.listen : '')!);
      for (const kind of ['清濁', '長短', '促音']) expect(heard.some(h => PAIRS.some(p => p.kind === kind && p.pair.some(x => x[0] === h))), kind).toBe(true);
    }
  });
  it('i6：新字體、和製漢語的正解與 N5 資料一致', () => {
    const trad = new Map(N5.K.map(k => [k.trad, k.ch])), ff = new Map(N5.V.filter(v => v.ff).map(v => [v.ex.split(';')[0], v.zh]));
    for (let k = 0; k < 30; k++) for (const q of STAGES[5].make()) {
      if (q.t !== 'pick') continue;
      if (q.ask.includes('新字體')) expect(trad.get(q.q)).toBe(q.right);
      if (q.ask.includes('和製漢語')) expect(ff.get(q.q)).toBe(q.right);
    }
  });
  it('沒載入 N5 資料時改用固定題庫', () => {
    setContent(expand(raw, 'n4'));
    for (const st of STAGES) expect(st.make()).toHaveLength(st.total);
  });
  it('長音沒打、促音沒打都算錯；直接打假名也可以', () => {
    const q = (w: string) => ({ t: 'type' as const, mode: 'kana' as const, q: w, ask: '', ans: w });
    expect(introRight(q('コーヒー'), 'kohi')).toBe(false);
    expect(introRight(q('きって'), 'kite')).toBe(false);
    expect(introRight(q('おばあさん'), 'obasan')).toBe(false);
    expect(introRight(q('コーヒー'), 'コーヒー')).toBe(true);
    expect(introRight(q('とうきょう'), 'とうきょう')).toBe(true);
  });
  it('羅馬字題：shi／si 都對', () => {
    expect(introRight({ t: 'type', mode: 'romaji', q: 'し', ask: '', ans: 'shi' }, 'si')).toBe(true);
    expect(introRight({ t: 'type', mode: 'romaji', q: 'し', ask: '', ans: 'shi' }, 'sa')).toBe(false);
  });
  it('辨音題每組兩個字不同', () => { for (const { pair } of PAIRS) expect(pair[0][0]).not.toBe(pair[1][0]); });
  it('數字讀法', () => {
    expect(numKana(14)).toBe('じゅうよん'); expect(numKana(40)).toBe('よんじゅう'); expect(numKana(47)).toBe('よんじゅうなな');
    expect(numKana(99)).toBe('きゅうじゅうきゅう'); expect(numKana(10)).toBe('じゅう'); expect(numKana(100)).toBe('ひゃく');
  });
  it.each(STAGES.map(s => [s.n, s]))('第 %i 段：題數正確、沒有重複題、選擇題選項不重複且含正解', (_, st) => {
    for (let k = 0; k < 30; k++) {
      const qs = st.make();
      expect(qs).toHaveLength(st.total);
      expect(new Set(qs.map(q => q.q + q.ask + (q.t === 'pick' ? q.listen ?? '' : ''))).size).toBe(qs.length);
      for (const q of qs) if (q.t === 'pick') {
        expect(q.opts).toContain(q.right);
        expect(new Set(q.opts).size).toBe(q.opts.length);
        expect(q.opts.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe('過關測驗', () => {
  it.each(STAGES.map(s => [s.n]))('第 %i 段全對 → 過關', n => {
    const s = runStage(n);
    expect(s.kind === 'intro' && s.score).toBe(STAGES[n - 1].total);
    expect(introPassed(n)).toBe(true);
    expect(S.intro).toBe(bit(n));
  });
  it('未達門檻不記過關；之前過關的不會被取消', () => {
    runStage(1, 2);                       // 10 題錯 2 → 8 < 9
    expect(introPassed(1)).toBe(false);
    runStage(1); expect(introPassed(1)).toBe(true);
    runStage(1, 5); expect(introPassed(1)).toBe(true);
  });
  it('可以跳段直接考（逐段跳過）', () => { runStage(5); expect(S.intro).toBe(bit(5)); });
  it('平假名＋片假名都過關 → S.kana＝1（相容舊欄位）', () => {
    runStage(1); expect(S.kana).toBe(0);
    runStage(2); expect(S.kana).toBe(1);
  });
  it('最佳分數存本機', async () => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k), clear: () => m.clear() });
    const { bestScores } = await import('../src/content/intro');
    runStage(3, 1); runStage(3, 3);
    expect(bestScores()[3]).toBe(9);
    vi.unstubAllGlobals();
  });
  it('做完記一次學習天', () => { runStage(2); expect(S.streak).toBe(1); });
});

describe('畫面狀態', () => {
  it('舊的假名練習過關（kana＝1）：i1、i2 顯示完成，但不寫入位元', () => {
    S.kana = 1;
    expect(introDone(1)).toBe(true); expect(introDone(2)).toBe(true); expect(introDone(3)).toBe(false);
    expect(S.intro).toBe(0); expect(introNextStage()).toBe(3);
  });
  it('建議下一步＝第一個未完成；全部完成回傳 0', () => {
    expect(introNextStage()).toBe(1);
    runStage(1); runStage(3); expect(introNextStage()).toBe(2);
    S.intro = 63; expect(introNextStage()).toBe(0);
  });
  it('全部開放：不必依序，也不影響 N5 單元', async () => {
    const { unitOpen } = await import('../src/store/progress');
    expect(unitOpen(1)).toBe(true);
    runStage(PREP); expect(introPassed(PREP)).toBe(true); expect(introPassed(1)).toBe(false);
  });
});

describe('同步 intro', () => {
  const app = createApp();
  const meta = (o: object = {}) => ({ streak: 0, lastDay: '', kana: 0, log: {}, target: 0.9, targetAt: 0, ...o });
  const call = async (DB: ReturnType<typeof makeD1>, tok: string, m: object) => {
    const r = await app.request('https://mojowu.app/api/sync', { method: 'POST', body: JSON.stringify({ since: 0, cards: {}, reviews: [], meta: meta(m) }), headers: { 'content-type': 'application/json', authorization: `Bearer ${tok}` } }, { DB });
    return { status: r.status, j: await r.json() as { meta: { intro?: number }; error?: string } };
  };
  it('取聯集（兩台裝置各過不同段）', async () => {
    const DB = makeD1(), { token } = await seedUser(DB);
    expect((await call(DB, token, { intro: 0b000011 })).j.meta.intro).toBe(0b000011);
    expect((await call(DB, token, { intro: 0b100000 })).j.meta.intro).toBe(0b100011);
    expect((await call(DB, token, {})).j.meta.intro).toBe(0b100011);   // 舊版 App 沒送 intro
  });
  it('超出範圍 → 400', async () => {
    const DB = makeD1(), { token } = await seedUser(DB);
    expect((await call(DB, token, { intro: 64 })).status).toBe(400);
    expect((await call(DB, token, { intro: 1.5 })).status).toBe(400);
  });
  it('0003 還沒執行：其他照常同步，intro 照用戶端的值回傳', async () => {
    const DB = makeD1(['0001_accounts.sql', '0002_sync.sql']), { token } = await seedUser(DB);
    const r = await call(DB, token, { intro: 5, streak: 2, lastDay: '2026-12-14' });
    expect(r.status).toBe(200);
    expect(r.j.meta).toMatchObject({ intro: 5, streak: 2 });
  });
});
