// 入門 6 小段的格子（路徑頁 N5 分頁、#kana 入門頁共用）。全部開放；標出「建議下一步」與最佳分數。
import { STAGES, bestScores } from '../content/intro';
import { introDone, introNextStage } from '../store/progress';
import { goIntro } from '../session/actions';

export const stageName = (n: number) => { const st = STAGES[n - 1]; return st.code === st.title ? st.title : `${st.code} ${st.title}`; };

export function IntroList() {
  const best = bestScores(), next = introNextStage();
  return <div className="introgrid">{STAGES.map(st => {
    const done = introDone(st.n), now = st.n === next;
    return <button key={st.n} className="unit" data-intro={st.n} onClick={() => goIntro(st.n)} aria-label={`入門 ${stageName(st.n)}${done ? '，已過關' : now ? '，建議下一步' : ''}`}>
      <span className={`dot ${done ? 'done' : now ? 'now' : ''}`}>{st.n === 6 ? '預' : st.code.slice(2)}</span>
      <span style={{ flex: 1, minWidth: 0 }}><b>{stageName(st.n)}</b><br />
        <span className="sub">{done ? '已過關' : now ? '建議下一步' : '未開始'}{best[st.n] !== undefined ? `・最佳 ${best[st.n]}/${st.total}` : ''}</span></span>
    </button>;
  })}</div>;
}
