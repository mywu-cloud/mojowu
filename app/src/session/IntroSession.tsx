// 入門過關測驗（0-1～0-5、N5 預備）。題目一題一次，不寫 FSRS；結束時達標就記下該段過關。
import { useEffect, useRef, useState } from 'react';
import { ui, type Session } from '../store/ui';
import { STAGES } from '../content/intro';
import { toHira } from '../lib/romaji';
import { japaneseVoice, speak } from '../lib/speech';
import { CloseIcon, SayButton } from '../components/common';
import { goIntro, introCheck, introNext, introPick, quit, startIntro } from './actions';

type S = Extract<Session, { kind: 'intro' }>;

function Top({ s }: { s: S }) {
  return <div className="top"><button className="x" data-act="quit" aria-label="離開" onClick={quit}><CloseIcon /></button>
    <div className="bar"><i style={{ width: `${s.i / s.total * 100}%` }} /></div><span className="sub">{Math.min(s.i + 1, s.total)}/{s.total}</span></div>;
}

function Finish({ s }: { s: S }) {
  const st = STAGES[s.stage - 1], ok = s.score >= s.pass;
  return <>
    <div className="card pop" style={{ textAlign: 'center' }}>
      <div className="stamp" style={{ margin: '0 auto' }}>{s.score}/{s.total}</div>
      <h2 style={{ marginTop: 12 }}>{st.code === st.title ? st.title : `${st.code} ${st.title}`}{ok ? ' 過關！' : ' 還差一點'}</h2>
      <p className="sub">{ok ? (s.stage === 6 ? '入門全部完成！可以開始 N5 第 1 單元。' : '這一段完成了，可以往下一段。') : `答對 ${s.pass} 題才算過關。看一下錯的地方，再練一次。`}</p>
    </div>
    {s.wrongs.length > 0 && <section className="card"><h2>答錯的題目</h2><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{s.wrongs.map((w, i) => <li key={i}><span className="jp">{w.q}</span> → <b className="jp">{w.a}</b></li>)}</ul></section>}
    {ok && s.stage < 6 && <button className="primary" data-act="intronextstage" onClick={() => goIntro(s.stage + 1)}>下一段：{STAGES[s.stage].code === STAGES[s.stage].title ? STAGES[s.stage].title : `${STAGES[s.stage].code} ${STAGES[s.stage].title}`}</button>}
    {ok && s.stage === 6 && <a className="btn primary" href="#path" data-act="topath">到學習路徑，開始 N5</a>}
    <button className={ok ? 'ghost' : 'primary'} data-act="introagain" onClick={() => startIntro(s.stage)}>{ok ? '再考一次' : '再練一次'}</button>
    <button className="ghost" data-act="introback" onClick={() => goIntro(s.stage)}>回到學習內容</button>
  </>;
}

export function IntroSessionView({ s }: { s: S }) {
  const a = ui.answered;
  const [typed, setTyped] = useState('');
  const inp = useRef<HTMLInputElement>(null), next = useRef<HTMLButtonElement>(null);
  const q = s.queue[s.i];
  useEffect(() => { setTyped(''); }, [s.i]);
  useEffect(() => { if (a) next.current?.focus(); else inp.current?.focus(); }, [a, s.i]);
  useEffect(() => { if (q && q.t === 'pick' && q.listen && !a) speak(q.listen); }, [q, a]);
  if (s.i >= s.total) return <Finish s={s} />;

  const nextBtn = a && <button ref={next} className="indigo" data-act="next" onClick={introNext}>{s.i + 1 < s.total ? '繼續' : '看結果'}</button>;
  const fb = a && (a.ok ? <div className="fb ok pop"><b>答對了！</b></div>
    : <div className="fb bad pop"><b>正解：</b><span className="jp">{q.t === 'pick' ? q.right : q.ans}</span>
      {q.t === 'type' && <span style={{ float: 'right', marginTop: -10 }}><SayButton text={q.q} /></span>}
      {q.t === 'type' && q.hint && <div className="note" style={{ marginTop: 4 }}>{q.hint}</div>}</div>);

  if (q.t === 'pick') {
    const noVoice = q.listen && japaneseVoice() === 'no';
    return <>
      <Top s={s} />
      <div className="card" style={{ textAlign: 'center' }}>
        {q.listen
          ? <button className="primary" data-act="listen" onClick={() => speak(q.listen!)} style={{ margin: '6px auto' }}>▶ 再聽一次</button>
          : <div className="jp" style={{ fontSize: q.q.length > 6 ? 24 : 56, fontWeight: 700, lineHeight: 1.4 }}>{q.q}</div>}
        <p className="sub" style={{ margin: 0 }}>{q.ask}</p>
        {noVoice && <div className="warn" style={{ marginTop: 8 }}>這台裝置沒有日語語音，聽不到題目。這一段先跳過（不算過關），換一台有日語語音的裝置再考。</div>}
      </div>
      <div className="choices">{q.opts.map((o, i) => <button key={i} className={`choice jp ${a ? (o === q.right ? 'right' : a.pick === i ? 'wrong' : '') : ''}`} data-ipick={i} disabled={!!a} onClick={() => introPick(i)}>{o}</button>)}</div>
      {fb}<div style={{ flex: 1 }} />{nextBtn}
    </>;
  }
  const shown = a ? a.typed : typed;
  return <>
    <Top s={s} />
    <div className="card" style={{ textAlign: 'center' }}><span className="pill">{q.mode === 'romaji' ? '假名' : '單字'}</span>
      <div className="jp" style={{ fontSize: q.q.length > 4 ? 44 : 72, fontWeight: 700, lineHeight: 1.3 }}>{q.q}</div><p className="sub" style={{ margin: 0 }}>{q.ask}</p></div>
    <form id="af" onSubmit={e => { e.preventDefault(); if (a) introNext(); else introCheck(typed); }}>
      <label htmlFor="ans">{q.mode === 'romaji' ? '例：ka' : '例：ko-hi-＝コーヒー、kitte＝きって'}</label>
      <input ref={inp} type="text" id="ans" autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={!!a} value={shown} onChange={e => setTyped(e.target.value)} />
      <div id="pv" className="note jp" style={{ minHeight: 20 }}>{!a && q.mode === 'kana' ? toHira(typed) : ''}</div></form>
    {fb}<div style={{ flex: 1 }} />
    {a ? nextBtn : <button className="indigo" data-act="check" onClick={() => introCheck(typed)}>確認答案</button>}
  </>;
}
