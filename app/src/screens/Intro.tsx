// 入門各段的學習內容（#intro/1～6）。看完按「過關測驗」；已有基礎可直接考（逐段跳過）。
import type { ReactNode } from 'react';
import { ui } from '../store/ui';
import { introPassed } from '../store/progress';
import { STAGES, HIRA_WORDS, KATA_WORDS, RULES, PAIRS, ACCENT, NUMBERS, PARTICLES, LOAN, LOAN_READ, SOUND_CHANGE, CONFUSE, ONKUN, SHINJITAI, FALSE_FRIENDS, SKELETON, PARTICLE_ROLES, SURVIVAL, SPEED_WORDS } from '../content/intro';
import { KANA_ROWS, hiraToKata } from '../lib/romaji';
import { japaneseVoice, speak } from '../lib/speech';
import { SayButton } from '../components/common';
import { goIntro, startIntro } from '../session/actions';

const Say = ({ t, children }: { t: string; children?: ReactNode }) =>
  <button className="chip jp" data-say={t} aria-label={`播放 ${t} 的發音`} onClick={() => speak(t)}>{children ?? t}</button>;

function Words({ list }: { list: [string, string][] }) {
  return <span className="chips">{list.map(([w, zh]) => <Say key={w} t={w}>{w}<small style={{ fontWeight: 400, marginLeft: 4, fontSize: 13 }}>{zh}</small></Say>)}</span>;
}

function KanaStage({ kata }: { kata: boolean }) {
  const words = kata ? KATA_WORDS : HIRA_WORDS;
  return <>
    {kata && <section className="card"><p style={{ margin: 0 }}>片假名和平假名一一對應、發音相同，主要用來寫外來語。先從你已經認得的外來語下手：</p>
      <Words list={[['コーヒー', '咖啡'], ['テレビ', '電視'], ['タクシー', '計程車']]} /></section>}
    {KANA_ROWS.map(([k, r]) => {
      const cells = [...k].map((c, i) => [c, r.split(' ')[i]] as const).filter(([c]) => c.trim());
      const head = k[0];
      return <section className="card" key={k}>
        <div className="row between"><h2>{kata ? hiraToKata(head) : head} 行</h2></div>
        <div className="kana" style={{ marginTop: 6 }}>{cells.map(([c, ro]) => { const ch = kata ? hiraToKata(c) : c; return <button key={c} data-say={ch} aria-label={`${ch}（${ro}），播放發音`} onClick={() => speak(ch)}><b>{ch}</b><small>{ro}</small></button>; })}</div>
        {words[head] && <Words list={words[head]} />}
      </section>;
    })}
    <a className="btn ghost" href="#kana" data-go="kana">五十音總表・隨機 10 題練習</a>
    {kata ? <section className="card"><h2>易混字</h2><p style={{ margin: '4px 0' }}>シ／ツ、ソ／ン：點的排列和最後一筆方向不同（シ、ン 由下往上挑；ツ、ソ 由上往下）。ク／ケ、ワ／ウ、ノ／メ 也常認錯。過關測驗至少會出 4 題。</p>
      <div className="kana">{[...CONFUSE].map(c => <button key={c} data-say={c} onClick={() => speak(c)}><b>{c}</b></button>)}</div></section>
      : <p className="note">易混：ぬ／め、ね／れ／わ、る／ろ、さ／ち、は／ほ。</p>}
  </>;
}

function RulesStage() {
  return <>{RULES.map(r => <section className="card" key={r.name}><h2>{r.name}</h2><p style={{ margin: '4px 0' }}>{r.note}</p><Words list={r.words} /></section>)}
    <p className="note">過關測驗從 N5 單字裡挑含這些規則的字，用羅馬字打出讀音；長音「ー」打 -，促音把下一個子音打兩次。</p></>;
}

function ListenStage() {
  const v = japaneseVoice();
  const kinds = ['清濁', '長短', '促音'];
  const why: Record<string, string> = {
    清濁: '中文只分送氣／不送氣，不分清濁，所以か和が特別難聽出差別。が的聲帶會震動，摸喉嚨試試看。',
    長短: '長音多佔一拍。おばさん（阿姨）和おばあさん（奶奶）只差在「ば」有沒有拉長。',
    促音: 'っ是一拍停頓，不是沒有東西。きて是兩拍、きって是三拍。',
  };
  return <>
    {v === 'no' && <div className="warn">這台裝置沒有日語語音，這一段需要聽發音。先跳過（不算過關），換一台有日語語音的裝置再練。</div>}
    {kinds.map(k => <section className="card" key={k}><h2>{k === '長短' ? '長短音' : k === '促音' ? '促音有無' : '清音與濁音'}</h2><p style={{ margin: '4px 0' }}>{why[k]}</p>
      {PAIRS.filter(p => p.kind === k).map(({ pair: [a, b] }) => <div className="row" key={a[0]} style={{ gap: 6, marginTop: 6 }}><Say t={a[0]}>{a[0]}<small style={{ fontWeight: 400, marginLeft: 4, fontSize: 13 }}>{a[1]}</small></Say><span className="sub">／</span><Say t={b[0]}>{b[0]}<small style={{ fontWeight: 400, marginLeft: 4, fontSize: 13 }}>{b[1]}</small></Say></div>)}</section>)}
    <section className="card"><h2>高低重音</h2><p style={{ margin: '4px 0' }}>日文靠音高區分同音字。先知道有這回事，聽聽看：</p>
      {ACCENT.map(x => <div className="row" key={x.kana} style={{ gap: 6, marginTop: 6 }}><span className="jp" style={{ minWidth: 40 }}>{x.kana}</span><Say t={x.a[0]}>{x.a[0]}<small style={{ fontWeight: 400, marginLeft: 4, fontSize: 13 }}>{x.a[1]}</small></Say><Say t={x.b[0]}>{x.b[0]}<small style={{ fontWeight: 400, marginLeft: 4, fontSize: 13 }}>{x.b[1]}</small></Say></div>)}
      <p className="note" style={{ margin: '6px 0 0' }}>瀏覽器發音的音調不一定準，重音不列入過關題；之後換成真人錄音再加。</p></section>
  </>;
}

function ConventionStage() {
  return <>
    <section className="card"><h2>助詞的特殊讀法</h2>{PARTICLES.map(p => <div key={p.ch} className="row between" style={{ marginTop: 6 }}><span><b className="jp" style={{ fontSize: 20 }}>{p.ch}</b> 當助詞時唸 <b>{p.read}</b><br /><span className="jp">{p.ex}</span> <span className="sub">{p.zh}</span></span><SayButton text={p.ex} /></div>)}</section>
    <section className="card"><h2>外來語拼法</h2><p style={{ margin: '4px 0' }}>日文原本沒有的音，用小的ァィゥェォ組合：</p>
      {LOAN_READ.slice(0, 2).map(l => <div key={l.q} className="row between" style={{ marginTop: 4 }}><span><b className="jp">{l.q}</b> 唸 <b>{l.right}</b> <span className="note">（不是 {l.wrong}）</span></span><SayButton text={l.q} /></div>)}
      {LOAN.map(l => <div key={l.en} className="row between" style={{ marginTop: 4 }}><span><b className="jp">{l.right}</b> <span className="sub">{l.zh}（{l.en}）・{l.rule}</span></span><SayButton text={l.right} /></div>)}</section>
    <section className="card"><h2>數字</h2><div className="kana" style={{ marginTop: 6 }}>{NUMBERS.map(([n, a, b]) => <button key={n} data-say={a} onClick={() => speak(a)}><b style={{ fontFamily: 'inherit' }}>{n}</b><small className="jp">{a}{b ? `・${b}` : ''}</small></button>)}</div>
      <p style={{ margin: '8px 0 0' }}>十位數＝數字＋じゅう：40＝よんじゅう、47＝よんじゅうなな、15＝じゅうご。4、7、9 在十位和個位一般唸よん、なな、きゅう。</p>
      <h2 style={{ marginTop: 12 }}>音變</h2><p style={{ margin: '4px 0' }}>百、千前面的數字會讓發音改變：</p>
      {SOUND_CHANGE.map(([n, r, w]) => <div key={n} className="row between" style={{ marginTop: 4 }}><span><b>{n}</b> <b className="jp">{r}</b> <span className="note">（不是 {w}）</span></span><SayButton text={r} /></div>)}</section>
  </>;
}

function PrepStage() {
  return <>
    <section className="card"><h2>1. 漢字橋樑</h2>
      <p style={{ margin: '4px 0' }}>字義你已經會了，要學的是讀音。同一個字通常有兩種讀法：<b>音讀</b>（從中文傳過去的音，片假名標示）和<b>訓讀</b>（日本原有的詞，平假名標示）。</p>
      {ONKUN.map(x => <div key={x.ch} className="row" style={{ gap: 10, marginTop: 6 }}><span className="jp" style={{ fontSize: 30, fontWeight: 700 }}>{x.ch}</span><span>音讀 <Say t={x.on.split('・')[0]}>{x.on}</Say>　訓讀 <Say t={x.kun}>{x.kun}</Say><br /><span className="note jp">{x.ex}</span></span></div>)}
      <h2 style={{ marginTop: 14 }}>新字體</h2><p style={{ margin: '4px 0' }}>日本用簡化過的「新字體」，有的和繁體不同：</p>
      <div className="chips">{SHINJITAI.map(([t, s]) => <span key={t} className="pill" style={{ fontSize: 18 }}>{t} → <b className="jp">{s}</b></span>)}</div>
      <h2 style={{ marginTop: 14 }}>和製漢語陷阱</h2><p style={{ margin: '4px 0' }}>字和中文一樣，意思卻不同。先打預防針：</p>
      {FALSE_FRIENDS.map(([jp, rd, mean, wrong]) => <div key={jp} className="row between" style={{ marginTop: 4 }}><span><b className="jp">{jp}</b> <span className="sub">{rd}</span>　＝ <b>{mean}</b> <span className="note">（不是{wrong}）</span></span><SayButton text={rd} /></div>)}
    </section>
    <section className="card"><h2>2. 句子骨架</h2><p style={{ margin: '4px 0' }}>日文的語順是「主詞＋受詞＋動詞」，<b>動詞放最後</b>；名詞後面接<b>助詞</b>標出它在句中的角色。</p>
      {SKELETON.map(x => <div key={x.jp} style={{ marginTop: 8 }}><div className="row between"><span className="jp" style={{ fontSize: 18 }}>{x.jp}</span><SayButton text={x.jp} /></div><span className="sub">{x.zh}・{x.note}</span></div>)}
      <h2 style={{ marginTop: 14 }}>常用助詞</h2><div className="chips">{PARTICLE_ROLES.map(([p, r]) => <span key={p} className="pill"><b className="jp">{p}</b> {r}</span>)}</div>
      <p style={{ margin: '8px 0 0' }}>です／ます是禮貌體，對陌生人、長輩都用這個。N5 先學禮貌體。</p></section>
    <section className="card"><h2>3. 生存用語 60 個</h2><p style={{ margin: '4px 0' }}>學完就能開口。點一下聽發音。</p>
      {SURVIVAL.map(g => <div key={g.group} style={{ marginTop: 8 }}><b>{g.group}</b><br /><Words list={g.list} /></div>)}</section>
    <section className="card"><h2>4. 假名讀速練習</h2><p style={{ margin: '4px 0' }}>看到片假名外來語，3 秒內唸出來，再點一下對答案（不列入過關題）：</p>
      <span className="chips">{SPEED_WORDS.map(w => <Say key={w} t={w} />)}</span></section>
  </>;
}

export function Intro() {
  const n = ui.stage, st = STAGES[n - 1];
  const body = n === 1 ? <KanaStage kata={false} /> : n === 2 ? <KanaStage kata /> : n === 3 ? <RulesStage /> : n === 4 ? <ListenStage /> : n === 5 ? <ConventionStage /> : <PrepStage />;
  const start = <button className="primary" data-act="introtest" onClick={() => startIntro(n)}>過關測驗（{st.total} 題）</button>;
  return <>
    <div className="row"><a className="btn ghost" href="#path" style={{ minHeight: 44, padding: '0 14px' }} aria-label="返回學習路徑">← 路徑</a></div>
    <div><span className="sub">入門 {n}/6{st.code !== st.title ? `・${st.code}` : ''}</span><h1>{st.title}{introPassed(n) && <span className="pill" style={{ marginLeft: 8, verticalAlign: 'middle' }}>已過關</span>}</h1>
      <p className="sub" style={{ margin: 0 }}>{st.sub}</p><p className="note" style={{ margin: '4px 0 0' }}>過關條件：{st.goal}。已經會的話，可以直接考。</p></div>
    {start}
    {body}
    {start}
    <div className="row between">
      {n > 1 ? <button className="ghost" data-act="introprev" onClick={() => goIntro(n - 1)}>← {STAGES[n - 2].title}</button> : <span />}
      {n < 6 && <button className="ghost" data-act="intronext" onClick={() => goIntro(n + 1)}>{STAGES[n].title} →</button>}
    </div>
  </>;
}
