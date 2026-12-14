// 解鎖與排程查詢（見 docs/LEARNING.md §2）。
import { C } from '../content/load';
import type { Item } from '../content/types';
import { S } from './state';
import { NOW } from '../lib/date';
import { bit } from '../content/intro';

export const learned = (id: string) => !!S.cards[id];
export const kanjiReady = (id: string) => !!(S.cards[id] && S.cards[id].ok);
/** 單字要等它用到的 N5 漢字都答對過才解鎖 */
export const available = (it: Item) => it.type !== 'v' || it.req.every(kanjiReady);
export const unitItems = (n: number): Item[] => [...C.K, ...C.V, ...C.G].filter(it => it.unit === n);
export const unitDone = (n: number) => unitItems(n).every(it => learned(it.id));
export const currentUnit = () => (C.UNITS.find(u => !unitDone(u.n)) || C.UNITS.at(-1)!).n;
export const unitOpen = (n: number) => n === 1 || unitDone(n - 1);
export const HEAVY_K = 20;  // 「建議兩週」：漢字數 ≥ 20，且 ≥ 該級每單元平均的 1.8 倍（目前只有 N5 單元 2：28 字）
export const unitHeavy = (n: number) => {
  const k = unitItems(n).filter(i => i.type === 'k').length;
  return k >= HEAVY_K && k >= 1.8 * C.K.length / C.UNITS.length;
};

const ORDER = { k: 0, v: 1, g: 2 } as const;
export function nextNew(n: number, max = 5): Item[] {
  return unitItems(n).filter(it => !learned(it.id) && available(it)).sort((a, b) => ORDER[a.type] - ORDER[b.type]).slice(0, max);
}
export const dueList = (): Item[] => Object.entries(S.cards).filter(([, c]) => c.due! <= NOW()).map(([id]) => C.ITEMS[id]).filter(Boolean);
export const count = (arr: Item[]) => arr.filter(it => learned(it.id)).length;

/** 入門第 n 段是否過關 */
export const introPassed = (n: number) => !!(S.intro & bit(n));
/** 畫面顯示用：舊的假名練習過關（S.kana＝1）的人，i1、i2 顯示為完成，但不寫入位元（docs/INTRO.md §3） */
export const introDone = (n: number) => introPassed(n) || (n <= 2 && S.kana >= 1);
/** 建議下一步：第一個還沒完成的小段；全部完成回傳 0 */
export const introNextStage = () => [1, 2, 3, 4, 5, 6].find(n => !introDone(n)) || 0;
