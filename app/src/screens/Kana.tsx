import { KANA_ROWS, hiraToKata } from '../lib/romaji';
import { startKana } from '../session/actions';
import { speak } from '../lib/speech';
import { IntroList } from '../components/IntroList';

export function Kana() {
  const cells = KANA_ROWS.flatMap(([k, r]) => [...k].map((c, i) => c.trim()
    ? <button key={k + i} data-say={c} aria-label={`${c}（${r.split(' ')[i]}），播放發音`} onClick={() => speak(c)}><b>{c}</b><small>{hiraToKata(c)}・{r.split(' ')[i]}</small></button>
    : <div key={k + i} style={{ visibility: 'hidden' }} />));
  return <>
    <h1>入門</h1><p className="sub" style={{ margin: 0 }}>五十音到 N5 之間分成 6 小段，全部開放，建議依序。會的段落可以直接做過關測驗。</p>
    <IntroList />
    <h2 style={{ marginTop: 8 }}>五十音表・綜合練習</h2><p className="sub" style={{ margin: 0 }}>平假名與片假名對照，點任一格可以聽發音。「綜合練習」平假名、片假名混合隨機出 10 題。</p>
    <button className="primary" data-act="kana" onClick={startKana}>綜合練習</button>
    <div className="kana">{cells}</div>
  </>;
}
