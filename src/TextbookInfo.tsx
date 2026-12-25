import { SUBJECTS, SUBJECT_LABEL } from './curriculum';
import { textbookSource } from './textbooks';
import type { LearningState, Subject } from './types';

export function TextbookInfo({ state, subject }: { state: LearningState; subject?: Subject }) {
  return (
    <section className="panel textbook-info" aria-label="使用教材与来源">
      <h3>
        使用教材 · {state.grade}年级{state.term}
      </h3>
      {(subject ? [subject] : SUBJECTS).map((s) => {
        const book = textbookSource(state.grade, state.term, s);
        return (
          <div key={s} className="textbook-row">
            <strong>
              {SUBJECT_LABEL[s]}：{book.name}
            </strong>
            <>
              <p>{book.note}</p>
              {state.books[s] !== book.name && (
                <p>
                  家长设置的教材名称：{state.books[s]}；内置目录参照{book.name}，请核对适用性。
                </p>
              )}
              <a href={book.url} target="_blank" rel="noreferrer">
                查看来源：{book.source} ↗
              </a>
            </>
          </div>
        );
      })}
      {state.grade === 1 && state.term === '上册' && (!subject || subject === 'chinese') && (
        <p>
          一年级上册14个拼音课时可玩「拼音闯关」。在课程探险中选择 a o e
          等课时即可开始；认读时请跟着家长示范练习。
        </p>
      )}
      <small>
        一至六年级上下册共36册目录已填入本机；游戏为原创基础练习，语文练习字词取自目录标题，英语释义为学习用整理，尚未覆盖课文全文和所有教材题型。首次使用请按孩子实际课本核对版本与进度。来源链接需联网，练习可离线使用。
      </small>
    </section>
  );
}
