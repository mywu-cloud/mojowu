// 入門 6 小段 i1～i6（0-1～0-5＋N5 預備；規格 docs/INTRO.md）。
// 不引入新資料來源：i3、i6 的題目從 N5 資料挑（LOADED.n5），其餘是自行撰寫的固定題庫。
// 不存成 FSRS 卡片，只記「哪幾段過關」（S.intro 位元）。例字、釋義尚未經日語教師校對（同 N5 資料）。
import { KANA_ROWS, hiraToKata, kataToHira, norm, loose, isKanaRight, toRomaji } from '../lib/romaji';
import { C, LOADED } from './load';
import type { Content } from './types';

export type IntroQ =
  | { t: 'type'; mode: 'romaji' | 'kana'; q: string; ask: string; ans: string; hint?: string }
  | { t: 'pick'; q: string; ask: string; opts: string[]; right: string; listen?: string };

export interface Stage {
  n: number;            // 1～6
  code: string;         // 0-1 … 0-5、N5 預備
  title: string;
  sub: string;
  goal: string;         // 過關條件（顯示用）
  total: number;        // 過關測驗題數
  pass: number;         // 答對幾題算過關
  make: () => IntroQ[];
}

/** S.intro 位元：第 n 段（i1～i6）＝1 << (n-1)。全部開放不鎖，N5 單元也不鎖（docs/INTRO.md §1）。 */
export const bit = (n: number) => 1 << (n - 1);
export const PREP = 6;

/** 各段最佳分數：只存本機（localStorage），不同步、不進 S */
const BEST_KEY = 'mojowu-intro-best';
export function bestScores(): Record<number, number> { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch { return {}; } }
export function saveBest(n: number, score: number) { try { const b = bestScores(); if (!(b[n] >= score)) { b[n] = score; localStorage.setItem(BEST_KEY, JSON.stringify(b)); } } catch { /* 無痕模式 */ } }

const rnd = <T,>(a: T[]) => [...a].sort(() => Math.random() - .5);
/** 隨機取 n 個；題庫不夠時才重複 */
const take = <T,>(a: T[], n: number) => { const out: T[] = []; while (out.length < n && a.length) out.push(...rnd(a)); return out.slice(0, n); };
/** N5 資料（App 啟動時已載入；測試或沒載入時回傳 undefined，改用固定題庫） */
const n5 = (): Content | undefined => LOADED.n5 || (C?.level === 'n5' ? C : undefined);

// ── 0-1／0-2 假名 ───────────────────────────────────
/** 清音 46 個：[平假名, 羅馬字] */
export const SEION = KANA_ROWS.flatMap(([k, r]) => [...k].map((c, i) => [c, r.split(' ')[i]] as const)).filter(([c, r]) => c.trim() && r !== '-');

/** 每行的例字：[假名, 中文]（行名用平假名） */
export const HIRA_WORDS: Record<string, [string, string][]> = {
  あ: [['あい', '愛'], ['いえ', '家'], ['うえ', '上面']],
  か: [['かお', '臉'], ['いけ', '池塘'], ['こえ', '聲音']],
  さ: [['すし', '壽司'], ['あさ', '早上'], ['せかい', '世界']],
  た: [['たかい', '高、貴'], ['つくえ', '書桌'], ['そと', '外面']],
  な: [['なつ', '夏天'], ['いぬ', '狗'], ['ねこ', '貓']],
  は: [['はな', '花'], ['ひと', '人'], ['ふね', '船']],
  ま: [['まち', '城鎮'], ['みみ', '耳朵'], ['むし', '蟲']],
  や: [['やま', '山'], ['ゆき', '雪'], ['よる', '晚上']],
  ら: [['さくら', '櫻花'], ['くるま', '車子'], ['いろ', '顏色']],
  わ: [['わたし', '我'], ['ほん', '書'], ['みせ を みる', '看店（を 是助詞）']],
};
export const KATA_WORDS: Record<string, [string, string][]> = {
  あ: [['アイス', '冰淇淋'], ['エア', '空氣（air）']],
  か: [['カメラ', '相機'], ['ケーキ', '蛋糕'], ['コーヒー', '咖啡']],
  さ: [['サラダ', '沙拉'], ['セーター', '毛衣'], ['スキー', '滑雪']],
  た: [['タクシー', '計程車'], ['テニス', '網球'], ['トマト', '番茄']],
  な: [['ナイフ', '刀子'], ['ネクタイ', '領帶'], ['ノート', '筆記本']],
  は: [['ホテル', '飯店'], ['ハム', '火腿'], ['ヘア', '頭髮（hair）']],
  ま: [['メモ', '便條'], ['ミルク', '牛奶'], ['マスク', '口罩']],
  や: [['タイヤ', '輪胎'], ['ユーロ', '歐元'], ['ヨット', '帆船']],
  ら: [['ラーメン', '拉麵'], ['レモン', '檸檬'], ['テレビ', '電視']],
  わ: [['ワイン', '葡萄酒'], ['パン', '麵包'], ['レストラン', '餐廳']],
};

/** 片假名易混字：i2 每次至少出 4 題 */
export const CONFUSE = 'シツソンクケワウノメ';
function kanaQs(kata: boolean, n: number): IntroQ[] {
  const q = ([c, r]: readonly [string, string]): IntroQ => ({ t: 'type', mode: 'romaji', q: kata ? hiraToKata(c) : c, ask: '輸入羅馬拼音', ans: r });
  if (!kata) return take(SEION, n).map(q);
  const hard = SEION.filter(([c]) => CONFUSE.includes(hiraToKata(c))), rest = SEION.filter(x => !hard.includes(x));
  return rnd([...take(hard, 4), ...take(rest, n - 4)]).map(q);
}

// ── 0-3 變化規則 ─────────────────────────────────────
export const RULES: { name: string; note: string; words: [string, string][] }[] = [
  { name: '濁音・半濁音', note: '右上加兩點（゛）變濁音：か→が、さ→ざ、た→だ、は→ば。加小圈（゜）變半濁音：は→ぱ。', words: [['かぎ', '鑰匙'], ['ぶた', '豬'], ['でんわ', '電話'], ['えんぴつ', '鉛筆'], ['かばん', '包包'], ['ひざ', '膝蓋']] },
  { name: '拗音', note: 'い段假名＋小的ゃ・ゅ・ょ，合成一拍：き＋ゃ＝きゃ（kya）、し＋ゃ＝しゃ（sha）。', words: [['しゃしん', '照片'], ['おちゃ', '茶'], ['りょこう', '旅行'], ['びょういん', '醫院'], ['じゃま', '打擾'], ['ぎゅうにゅう', '牛奶']] },
  { name: '促音', note: '小的っ（ッ）不發音，停頓一拍，下一個子音打兩次：きって＝kitte。', words: [['きって', '郵票'], ['ざっし', '雜誌'], ['がっこう', '學校'], ['いっしょ', '一起'], ['ちょっと', '一下、有點']] },
  { name: '長音', note: '母音拉長一拍。平假名寫成あ・い・う（お段加う、え段加い），片假名用「ー」。打字時「ー」打 -。', words: [['おかあさん', '媽媽'], ['おにいさん', '哥哥'], ['せんせい', '老師'], ['とうきょう', '東京'], ['コーヒー', '咖啡'], ['ラーメン', '拉麵']] },
];

/** 讀音的特徵（i3 出題用） */
export const FEATURES: Record<string, (r: string) => boolean> = {
  濁音: r => /[がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ]/.test(kataToHira(r)),
  拗音: r => /[ゃゅょ]/.test(kataToHira(r)),
  促音: r => /っ/.test(kataToHira(r)),
  長音: r => { const h = kataToHira(r).replace(/っ/g, ''); return /ー/.test(h) || loose(h) !== h; },
};
const mora = (r: string) => kataToHira(r).replace(/[ゃゅょぁぃぅぇぉ]/g, '').length;
/** N5 單字中可當 i3 題目的讀音（純假名、2～5 拍、至少一種特徵） */
export function rulePool(c = n5()): string[] {
  if (!c) return [];
  const rds = c.V.map(v => v.rd.split(';')[0].replace(/\(.*?\)|（.*?）/g, '').trim());
  return [...new Set(rds)].filter(r => /^[ぁ-んァ-ヶー]+$/.test(r) && mora(r) >= 2 && mora(r) <= 5 && Object.values(FEATURES).some(f => f(r))
    && (x => x !== null && introRight({ t: 'type', mode: 'kana', q: r, ask: '', ans: r }, x))(toRomaji(r)));   // 一定打得出來（排除ん＋母音、ティ等）
}
function rulesQs(n = 10): IntroQ[] {
  let pool = rulePool();
  if (pool.length < 20) pool = RULES.flatMap(r => r.words.map(w => w[0]));
  const pick = new Set<string>();
  for (const f of Object.values(FEATURES)) for (const w of take(pool.filter(x => f(x) && !pick.has(x)), 2)) pick.add(w);   // 每種特徵至少 2 題
  for (const w of rnd(pool)) { if (pick.size >= n) break; pick.add(w); }
  return rnd([...pick]).slice(0, n).map(w => ({ t: 'type', mode: 'kana', q: w, ask: '輸入讀音（羅馬字）', ans: w,
    hint: FEATURES.促音(w) ? 'っ 要把下一個子音打兩次，例：kitte' : FEATURES.長音(w) ? 'ー 打 -；お段長音多寫成う（とう＝tou）' : FEATURES.拗音(w) ? 'きゃ＝kya、しゃ＝sha、ちゃ＝cha' : '濁音：が＝ga、ざ＝za、だ＝da、ば＝ba；半濁音ぱ＝pa' }));
}

// ── 0-4 發音辨音 ─────────────────────────────────────
/** 一組「只差一點」的字：[[假名, 中文], [假名, 中文]] */
export const PAIRS: { kind: string; pair: [[string, string], [string, string]] }[] = [
  ...(['かが', 'きぎ', 'ただ', 'とど', 'さざ', 'ぱば', 'ぷぶ'].map(([a, b]) => ({ kind: '清濁', pair: [[a, ''], [b, '']] as [[string, string], [string, string]] }))),
  { kind: '清濁', pair: [['かき', '柿子'], ['かぎ', '鑰匙']] },
  { kind: '清濁', pair: [['てんき', '天氣'], ['でんき', '電燈、電']] },
  { kind: '清濁', pair: [['たいがく', '退學'], ['だいがく', '大學']] },
  { kind: '清濁', pair: [['ふた', '蓋子'], ['ぶた', '豬']] },
  { kind: '清濁', pair: [['すし', '壽司'], ['すじ', '筋']] },
  { kind: '清濁', pair: [['パン', '麵包'], ['バン', '廂型車']] },
  { kind: '長短', pair: [['おばさん', '阿姨'], ['おばあさん', '奶奶']] },
  { kind: '長短', pair: [['おじさん', '叔叔'], ['おじいさん', '爺爺']] },
  { kind: '長短', pair: [['ゆき', '雪'], ['ゆうき', '勇氣']] },
  { kind: '長短', pair: [['ビル', '大樓'], ['ビール', '啤酒']] },
  { kind: '長短', pair: [['とり', '鳥'], ['とおり', '大街']] },
  { kind: '長短', pair: [['ここ', '這裡'], ['こうこう', '高中']] },
  { kind: '長短', pair: [['びよういん', '美容院'], ['びょういん', '醫院']] },
  { kind: '促音', pair: [['きて', '來（て形）'], ['きって', '郵票']] },
  { kind: '促音', pair: [['おと', '聲音'], ['おっと', '丈夫']] },
  { kind: '促音', pair: [['さか', '坡道'], ['さっか', '作家']] },
  { kind: '促音', pair: [['まくら', '枕頭'], ['まっくら', '一片漆黑']] },
  { kind: '促音', pair: [['かこ', '過去'], ['かっこ', '括號']] },
];
/** 高低重音：同音不同調。只放在學習頁聽，不列入過關題（瀏覽器發音的音調不夠可靠）。 */
export const ACCENT: { kana: string; a: [string, string]; b: [string, string] }[] = [
  { kana: 'はし', a: ['橋', '橋'], b: ['箸', '筷子'] },
  { kana: 'あめ', a: ['雨', '雨'], b: ['飴', '糖果'] },
  { kana: 'かみ', a: ['神', '神'], b: ['紙', '紙'] },
];

function listenQs(n: number): IntroQ[] {
  const by = (k: string) => PAIRS.filter(p => p.kind === k);
  const picked = [...take(by('清濁'), 3), ...take(by('長短'), 3), ...take(by('促音'), 3)];   // 三類都要有
  picked.push(...take(PAIRS.filter(p => !picked.includes(p)), n - picked.length));
  return rnd(picked).map(({ pair }) => {
    const [a, b] = pair, say = Math.random() < .5 ? a : b;
    const label = (x: [string, string]) => x[1] ? `${x[0]}（${x[1]}）` : x[0];
    return { t: 'pick', q: '', ask: '聽發音，選出聽到的字', opts: rnd([label(a), label(b)]), right: label(say), listen: say[0] };
  });
}

// ── 0-5 書寫慣例 ─────────────────────────────────────
const DIG = ['ゼロ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
/** 1～99 的標準讀法（4＝よん、7＝なな、9＝きゅう） */
export function numKana(n: number): string {
  if (n === 100) return 'ひゃく';
  const t = Math.floor(n / 10), o = n % 10;
  return (t ? (t > 1 ? DIG[t] : '') + 'じゅう' : '') + (o ? DIG[o] : t ? '' : DIG[0]);
}
export const NUMBERS: [string, string, string][] = [
  ['0', 'ゼロ', 'れい'], ['1', 'いち', ''], ['2', 'に', ''], ['3', 'さん', ''], ['4', 'よん', 'し'], ['5', 'ご', ''],
  ['6', 'ろく', ''], ['7', 'なな', 'しち'], ['8', 'はち', ''], ['9', 'きゅう', 'く'], ['10', 'じゅう', ''], ['100', 'ひゃく', ''],
];
export const PARTICLES: { ch: string; read: string; ex: string; zh: string }[] = [
  { ch: 'は', read: 'wa', ex: 'わたしは がくせいです。', zh: '我是學生。' },
  { ch: 'へ', read: 'e', ex: 'がっこうへ いきます。', zh: '去學校。' },
  { ch: 'を', read: 'o', ex: 'みずを のみます。', zh: '喝水。' },
];
export const LOAN: { en: string; zh: string; right: string; wrong: string[]; rule: string }[] = [
  { en: 'party', zh: '派對', right: 'パーティー', wrong: ['パーテー', 'パアティイ'], rule: 'ティ：テ＋小ィ' },
  { en: 'café', zh: '咖啡廳', right: 'カフェ', wrong: ['カヘ', 'カフエ'], rule: 'ファ行：フ＋小ァィェォ' },
  { en: 'fork', zh: '叉子', right: 'フォーク', wrong: ['ホーク', 'フオーク'], rule: 'フォ：フ＋小ォ' },
  { en: 'Disney', zh: '迪士尼', right: 'ディズニー', wrong: ['デズニー', 'ジズニー'], rule: 'ディ：デ＋小ィ' },
  { en: 'file', zh: '檔案', right: 'ファイル', wrong: ['ハイル', 'フアイル'], rule: 'ファ：フ＋小ァ' },
  { en: 'Vietnam', zh: '越南', right: 'ベトナム', wrong: ['ヴェトナン', 'ベトナン'], rule: 'v 多半寫成バ行' },
];

function numberQ(not: string[] = []): IntroQ {
  let n = 11 + Math.floor(Math.random() * 89);
  while (n % 10 === Math.floor(n / 10) || n % 10 === 0 || not.includes(String(n))) n = 11 + Math.floor(Math.random() * 89);   // 避開 22、30 這種對調後一樣或沒有個位的
  const swap = (n % 10) * 10 + Math.floor(n / 10), near = n + 10 > 99 ? n - 10 : n + 10;
  const right = numKana(n);
  return { t: 'pick', q: String(n), ask: '日文怎麼說？', right, opts: rnd([right, numKana(swap), numKana(near)]) };
}
/** 數字音變：[數字, 正確, 常見錯誤] */
export const SOUND_CHANGE: [string, string, string][] = [['300', 'さんびゃく', 'さんひゃく'], ['600', 'ろっぴゃく', 'ろくひゃく'], ['800', 'はっぴゃく', 'はちひゃく'], ['3000', 'さんぜん', 'さんせん']];
/** 外來語讀法 */
export const LOAN_READ: { q: string; ask: string; right: string; wrong: string }[] = [
  { q: 'ティ', ask: '怎麼唸？', right: 'ti', wrong: 'chi' },
  { q: 'ファ', ask: '怎麼唸？', right: 'fa', wrong: 'ha' },
  { q: 'パーティー', ask: '「ー」表示什麼？', right: '前一個音拉長一拍', wrong: '停頓一拍' },
];
const pick2 = (q: string, ask: string, right: string, wrong: string[]): IntroQ => ({ t: 'pick', q, ask, right, opts: rnd([right, ...wrong]) });
function conventionQs(): IntroQ[] {
  const ps = PARTICLES.map(p => pick2(p.ex, `句中助詞「${p.ch}」怎麼唸？`, p.read, [p.ch === 'は' ? 'ha' : p.ch === 'へ' ? 'he' : 'wa']));
  const lr = take(LOAN_READ, 1).map(l => pick2(l.q, l.ask, l.right, [l.wrong]));
  const ls = take(LOAN, 2).map(l => pick2(`${l.zh}（${l.en}）`, '正確的片假名寫法是？', l.right, l.wrong));
  const sc = take(SOUND_CHANGE, 2).map(([n, r, w]) => pick2(n, '日文怎麼說？', r, [w]));
  const n1 = numberQ();
  return [...ps, ...lr, ...ls, ...sc, n1, numberQ([n1.q])];
}

// ── N5 預備 ──────────────────────────────────────────
export const ONKUN: { ch: string; on: string; kun: string; ex: string }[] = [
  { ch: '山', on: 'サン', kun: 'やま', ex: '富士山（ふじさん）／山（やま）' },
  { ch: '人', on: 'ジン・ニン', kun: 'ひと', ex: '日本人（にほんじん）／あの人（ひと）' },
  { ch: '水', on: 'スイ', kun: 'みず', ex: '水曜日（すいようび）／水（みず）' },
];
/** N5 資料裡新字體與繁體不同的字（content: trad ≠ ch） */
export const SHINJITAI: [string, string][] = [['國', '国'], ['學', '学'], ['圓', '円'], ['來', '来'], ['氣', '気'], ['萬', '万'], ['讀', '読']];
/** 和製漢語：[日文, 讀音, 日文意思, 中文容易誤會成] */
export const FALSE_FRIENDS: [string, string, string, string][] = [
  ['手紙', 'てがみ', '信件', '衛生紙'], ['切手', 'きって', '郵票', '切斷手'], ['新聞', 'しんぶん', '報紙', '新聞報導'],
  ['大丈夫', 'だいじょうぶ', '沒關係', '男子漢'], ['先生', 'せんせい', '老師、醫生', '先生（男士）'], ['丈夫', 'じょうぶ', '堅固、健康', '老公'], ['机', 'つくえ', '書桌', '機器'],
];
export const SKELETON: { jp: string; zh: string; note: string }[] = [
  { jp: 'わたしは パンを たべます。', zh: '我 吃 麵包。', note: '動詞放最後：主題（は）→ 受詞（を）→ 動詞' },
  { jp: 'あした がっこうへ いきます。', zh: '明天 去 學校。', note: '方向用へ（或に），時間詞放前面' },
  { jp: 'これは ほんです。', zh: '這是書。', note: '名詞句：A は B です' },
  { jp: 'コーヒーを のみません。', zh: '不喝咖啡。', note: '否定：ます → ません' },
];
export const PARTICLE_ROLES: [string, string][] = [['は', '主題（「至於～」）'], ['が', '主語、新資訊'], ['を', '動作的對象'], ['に', '時間點、目的地、對象'], ['で', '動作地點、手段'], ['の', '「的」'], ['か', '句尾變疑問']];

/** 生存用語 60 個：[日文, 中文]，分 6 組 */
export const SURVIVAL: { group: string; list: [string, string][] }[] = [
  { group: '寒暄', list: [['おはようございます', '早安'], ['こんにちは', '午安、你好'], ['こんばんは', '晚安（見面時）'], ['おやすみなさい', '晚安（睡前）'], ['さようなら', '再見'], ['はじめまして', '初次見面'], ['よろしくおねがいします', '請多指教'], ['おげんきですか', '你好嗎？'], ['じゃあ、また', '那再見囉'], ['ひさしぶり', '好久不見']] },
  { group: '回應', list: [['はい', '是、好'], ['いいえ', '不、不是'], ['そうです', '是的'], ['ちがいます', '不對'], ['わかりました', '我知道了'], ['わかりません', '我不懂'], ['だいじょうぶです', '沒關係、沒問題'], ['ええと', '嗯…（思考時）'], ['ほんとうですか', '真的嗎？'], ['いいですね', '不錯耶']] },
  { group: '禮貌', list: [['ありがとうございます', '謝謝'], ['どういたしまして', '不客氣'], ['すみません', '不好意思、對不起'], ['ごめんなさい', '對不起'], ['おねがいします', '麻煩你了'], ['どうぞ', '請（用）'], ['いただきます', '開動了'], ['ごちそうさまでした', '謝謝招待（吃完）'], ['しつれいします', '打擾了'], ['おじゃまします', '打擾了（進別人家）']] },
  { group: '問路・購物', list: [['〜はどこですか', '～在哪裡？'], ['トイレはどこですか', '廁所在哪裡？'], ['えきはどこですか', '車站在哪裡？'], ['いくらですか', '多少錢？'], ['これをください', '請給我這個'], ['これはなんですか', '這是什麼？'], ['カードはつかえますか', '可以刷卡嗎？'], ['みぎ', '右'], ['ひだり', '左'], ['まっすぐ', '直走'], ['ちかい', '近'], ['とおい', '遠']] },
  { group: '時間・數量', list: [['いまなんじですか', '現在幾點？'], ['〜じ', '～點'], ['〜ふん', '～分'], ['きょう', '今天'], ['あした', '明天'], ['きのう', '昨天'], ['ひとつ', '一個'], ['ふたつ', '兩個']] },
  { group: '餐廳・求助', list: [['メニューをください', '請給我菜單'], ['おみずをください', '請給我水'], ['おかいけいおねがいします', '麻煩結帳'], ['おいしい', '好吃'], ['ゆっくりおねがいします', '請說慢一點'], ['もういちどおねがいします', '請再說一次'], ['たすけて', '救命'], ['えいごはだいじょうぶですか', '可以說英文嗎？'], ['ちょっとまってください', '請等一下'], ['もしもし', '喂（電話）']] },
];

export const SPEED_WORDS = ['テレビ', 'タクシー', 'ホテル', 'カメラ', 'コーヒー', 'ケーキ', 'ラーメン', 'メニュー', 'トイレ', 'レストラン', 'スマホ', 'パソコン', 'アイス', 'ノート', 'バス'];

/** 句子骨架固定題：[題目, 正解, 錯誤選項] */
export const SKELETON_QS: [string, string, string[]][] = [
  ['日文的動詞放在句子哪裡？', '句尾', ['句首', '主詞後面']],
  ['「は」標示什麼？', '主題', ['動作的對象', '地點']],
  ['句尾加「か」表示？', '疑問', ['過去', '否定']],
  ['「です」的作用？', '禮貌的斷定（是）', ['過去式', '疑問']],
  ['「我 喝 水」的日文語順？', 'わたしは みずを のみます。', ['わたしは のみます みずを。', 'のみます わたしは みずを。']],
  ['在圖書館讀書：としょかん＿ べんきょうします', 'で', ['を', 'の']],
];
/** i6 漢字橋樑（4 題：音訓 1、新字體 1、和製漢語 2），題目從 N5 資料挑，沒載入時用固定題庫 */
function bridgeQs(): IntroQ[] {
  const c = n5(), qs: IntroQ[] = [];
  const both = c ? c.K.filter(k => k.on.length && k.kun.length) : [];
  if (both.length >= 3) {
    const k = take(both, 1)[0], kun = k.kun[0].split('.')[0].replace(/-/g, ''), on = k.on[0];
    const other = take(both.filter(x => x !== k), 1)[0].kun[0].split('.')[0].replace(/-/g, '');
    qs.push(pick2(k.ch, '訓讀（日本原有的讀法）是？', kun, [...new Set([on, other])].filter(x => x !== kun)));
  } else { const o = take(ONKUN, 1)[0]; qs.push(pick2(o.ch, '訓讀（日本原有的讀法）是？', o.kun, [o.on.split('・')[0]])); }
  const sj: [string, string][] = c ? c.K.filter(k => k.trad !== k.ch).map(k => [k.trad, k.ch]) : SHINJITAI;
  for (const [t, s] of take(sj.length >= 3 ? sj : SHINJITAI, 1)) qs.push(pick2(t, '這個字在日文的新字體是？', s, take(sj.filter(x => x[1] !== s).map(x => x[1]), 2)));
  const ff: [string, string][] = c ? c.V.filter(v => v.ff).map(v => [v.ex.split(';')[0], v.zh]) : FALSE_FRIENDS.map(x => [x[0], x[2]]);
  const pool = ff.length >= 4 ? ff : FALSE_FRIENDS.map(x => [x[0], x[2]] as [string, string]);
  for (const [jp, zh] of take(pool, 2)) qs.push(pick2(jp, '日文的意思是？（和製漢語）', zh, [...new Set(take(pool.filter(x => x[1] !== zh), 2).map(x => x[1]))]));
  return qs;
}
function prepQs(): IntroQ[] {
  const sk = take(SKELETON_QS, 3).map(([q, r, w]) => pick2(q, '', r, w));
  const flat = SURVIVAL.flatMap(g => g.list).filter(([jp]) => !jp.startsWith('〜'));
  const sv = take(flat, 3).map(([jp, zh]) => pick2(jp, '意思是？', zh, [...new Set(take(flat.filter(x => x[1] !== zh), 2).map(x => x[1]))]));
  return [...bridgeQs(), ...sk, ...sv];
}

export const STAGES: Stage[] = [
  { n: 1, code: '0-1', title: '平假名', sub: '清音 46 個，一行一行學，每行配幾個真實單字', goal: '看假名打羅馬字，10 題答對 9', total: 10, pass: 9, make: () => kanaQs(false, 10) },
  { n: 2, code: '0-2', title: '片假名', sub: '清音 46 個，從外來語切入（コーヒー、テレビ、タクシー）；易混字特別練', goal: '看假名打羅馬字，10 題答對 9（易混字至少 4 題）', total: 10, pass: 9, make: () => kanaQs(true, 10) },
  { n: 3, code: '0-3', title: '變化規則', sub: '濁音・半濁音、拗音、促音、長音', goal: 'N5 單字打讀音，10 題答對 8', total: 10, pass: 8, make: () => rulesQs(10) },
  { n: 4, code: '0-4', title: '發音辨音', sub: '清濁音、長短音、促音、高低重音——台灣學習者最常卡的地方', goal: '聽音二選一，10 題答對 8', total: 10, pass: 8, make: () => listenQs(10) },
  { n: 5, code: '0-5', title: '書寫慣例', sub: '助詞は・へ・を的讀法、外來語拼法、數字與音變', goal: '選擇題 10 題答對 8', total: 10, pass: 8, make: conventionQs },
  { n: 6, code: 'N5 預備', title: 'N5 預備', sub: '漢字橋樑、句子骨架、生存用語 60 個', goal: '選擇題 10 題答對 8（漢字橋樑 4、句子骨架 3、生存用語 3）', total: 10, pass: 8, make: prepQs },
];

/** 打字題對不對：romaji 模式比羅馬字（shi／si 皆可），kana 模式把打的羅馬字或假名轉成平假名再比 */
export function introRight(q: Extract<IntroQ, { t: 'type' }>, typed: string): boolean {
  if (q.mode === 'romaji') return isKanaRight(q.ans, typed);
  const t = norm(typed);
  return !!t && t === kataToHira(q.ans).replace(/\s/g, '');
}
