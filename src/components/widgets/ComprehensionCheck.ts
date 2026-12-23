import { renderLatexToHtml, renderMathInline } from '../../engine/mathRender';
import type { QuizQuestion } from '../../types/lesson';

export interface QuizHooks {
  solvedIds: Set<string>;
  onSolveQuestion: (questionId: string) => void;
}

export function mountComprehensionCheck(
  container: HTMLElement,
  config: { questions: QuizQuestion[] },
  hooks: QuizHooks,
) {
  const answers = new Map<string, string>();
  const hintsOpen = new Set<string>();

  for (const q of config.questions) {
    if (hooks.solvedIds.has(q.id)) {
      answers.set(q.id, q.correctOptionId);
    }
  }

  const render = () => {
    container.innerHTML = `
      <div class="question-stack">
        ${config.questions
          .map((q, idx) => {
            const chosen = answers.get(q.id);
            const isCorrect = chosen === q.correctOptionId;
            const showHint = hintsOpen.has(q.id);
            return `
              <div class="question-block">
                <p class="question-prompt">
                  <span class="question-idx">${idx + 1}.</span>
                  ${renderMathInline(q.prompt)}
                </p>
                ${q.promptLatex ? `<div class="question-math">${renderLatexToHtml(q.promptLatex, true)}</div>` : ''}

                <div class="choice-list">
                  ${q.options
                    .map((opt) => {
                      const picked = chosen === opt.id;
                      const cls =
                        picked && opt.id === q.correctOptionId
                          ? 'is-correct'
                          : picked && opt.id !== q.correctOptionId
                            ? 'is-wrong'
                            : '';
                      return `
                        <button type="button" class="choice-item ${cls}" data-qid="${q.id}" data-oid="${opt.id}">
                          <span class="choice-letter">${opt.id}</span>
                          <span>${opt.latex ? renderLatexToHtml(opt.latex, false) : renderMathInline(opt.label)}</span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>

                <div class="question-foot">
                  <button type="button" class="text-link" data-hint="${q.id}">
                    ${showHint ? 'Hide hint' : 'Hint'}
                  </button>
                  ${
                    chosen
                      ? `<span class="feedback-inline ${isCorrect ? 'is-ok' : 'is-no'}">${
                          isCorrect
                            ? `Correct — ${renderMathInline(q.explanation)}`
                            : 'Not quite. Try another choice or open the hint.'
                        }</span>`
                      : ''
                  }
                </div>
                ${showHint ? `<p class="hint-line">${renderMathInline(q.hint)}</p>` : ''}
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    container.querySelectorAll<HTMLButtonElement>('.choice-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid!;
        const oid = btn.dataset.oid!;
        const q = config.questions.find((item) => item.id === qid);
        answers.set(qid, oid);
        if (q && oid === q.correctOptionId) {
          hooks.onSolveQuestion(qid);
        }
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-hint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.hint!;
        if (hintsOpen.has(qid)) hintsOpen.delete(qid);
        else hintsOpen.add(qid);
        render();
      });
    });
  };

  render();
}
