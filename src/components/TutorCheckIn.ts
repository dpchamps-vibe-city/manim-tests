import { escapeHtml, renderLatexToHtml, renderMathInline } from '../engine/mathRender';
import type { TutorCheckpoint } from '../types/lesson';

function parseNumericToken(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '').replace(/\s+/g, '');
  if (!cleaned) return null;
  if (/^[+-]?\d+\/[+-]?\d+$/.test(cleaned)) {
    const [num, den] = cleaned.split('/').map(Number);
    if (den === 0) return null;
    return num / den;
  }
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function matchesNumericAnswer(input: string, accepted: string[]): boolean {
  const normInput = input.trim().toLowerCase().replace(/\s+/g, '');
  if (!normInput) return false;
  for (const ans of accepted) {
    const normAns = ans.trim().toLowerCase().replace(/\s+/g, '');
    if (normInput === normAns) return true;
    const vIn = parseNumericToken(normInput);
    const vAns = parseNumericToken(normAns);
    if (vIn !== null && vAns !== null && Math.abs(vIn - vAns) < 1e-6) {
      return true;
    }
  }
  return false;
}

export interface TutorCheckInCallbacks {
  solvedIds: Set<string>;
  onSolve: (checkpointId: string) => void;
  onListen: (audioSrc: string) => void;
}

export function mountTutorCheckIn(
  container: HTMLElement,
  checkpoints: TutorCheckpoint[],
  callbacks: TutorCheckInCallbacks,
) {
  if (!checkpoints.length) {
    container.innerHTML = '';
    container.hidden = true;
    return;
  }
  container.hidden = false;

  const attempts = new Map<string, { value: string; correct: boolean }>();
  const hintsOpen = new Set<string>();

  for (const cp of checkpoints) {
    if (callbacks.solvedIds.has(cp.id)) {
      attempts.set(cp.id, {
        value: cp.kind === 'choice' ? (cp.correctOptionId ?? '') : (cp.acceptedAnswers?.[0] ?? ''),
        correct: true,
      });
    }
  }

  const render = () => {
    container.innerHTML = `
      <div class="section-rule-heading">
        <span class="small-caps-label">Check your understanding</span>
      </div>
      <div class="question-stack">
        ${checkpoints
          .map((cp) => {
            const state = attempts.get(cp.id);
            const showHint = hintsOpen.has(cp.id);
            const feedback = state && !state.correct && cp.kind === 'numeric'
              ? Object.entries(cp.feedbackByAnswer ?? {}).find(([answer]) => matchesNumericAnswer(state.value, [answer]))?.[1]
              : undefined;
            return `
              <div class="question-block">
                <div class="question-head">
                  <p class="question-prompt">${renderMathInline(cp.prompt)}</p>
                  ${
                    cp.promptAudio
                      ? `<button type="button" class="text-link listen-btn" data-speak="${escapeHtml(cp.promptAudio.src)}">Listen</button>`
                      : ''
                  }
                </div>
                ${cp.promptLatex ? `<div class="question-math">${renderLatexToHtml(cp.promptLatex, true)}</div>` : ''}

                ${
                  cp.kind === 'numeric'
                    ? `
                      <form class="inline-numeric-form" data-num-form="${cp.id}">
                        <input
                          type="text"
                          class="underline-input"
                          name="answer"
                          value="${escapeHtml(state?.value ?? '')}"
                          placeholder="${escapeHtml(cp.inputPlaceholder ?? 'Answer')}"
                          autocomplete="off"
                          aria-label="Answer"
                        />
                        <button type="submit" class="quiet-btn">Check</button>
                      </form>
                    `
                    : `
                      <div class="choice-list">
                        ${(cp.options ?? [])
                          .map((opt) => {
                            const picked = state?.value === opt.id;
                            const cls =
                              picked && opt.id === cp.correctOptionId
                                ? 'is-correct'
                                : picked && opt.id !== cp.correctOptionId
                                  ? 'is-wrong'
                                  : '';
                            return `
                              <button type="button" class="choice-item ${cls}" data-cp-choice="${cp.id}" data-oid="${opt.id}">
                                <span class="choice-letter">${opt.id}</span>
                                <span>${opt.latex ? renderLatexToHtml(opt.latex, false) : renderMathInline(opt.label)}</span>
                              </button>
                            `;
                          })
                          .join('')}
                      </div>
                    `
                }

                <div class="question-foot">
                  <button type="button" class="text-link" data-cp-hint="${cp.id}">
                    ${showHint ? 'Hide hint' : 'Hint'}
                  </button>
                  ${
                    state
                      ? `<span class="feedback-inline ${state.correct ? 'is-ok' : 'is-no'}">${
                          state.correct
                            ? `Correct — ${renderMathInline(cp.explanation)}`
                            : renderMathInline(feedback ?? 'Not quite. Try again or use the hint.')
                        }</span>`
                      : ''
                  }
                </div>
                ${showHint ? `<p class="hint-line">${renderMathInline(cp.hint)}</p>` : ''}
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    container.querySelectorAll<HTMLButtonElement>('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => callbacks.onListen(btn.dataset.speak!));
    });

    container.querySelectorAll<HTMLButtonElement>('[data-cp-hint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cpHint!;
        if (hintsOpen.has(id)) hintsOpen.delete(id);
        else hintsOpen.add(id);
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-cp-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cpChoice!;
        const oid = btn.dataset.oid!;
        const cp = checkpoints.find((c) => c.id === id);
        if (!cp) return;
        const ok = oid === cp.correctOptionId;
        attempts.set(id, { value: oid, correct: ok });
        if (ok) callbacks.onSolve(id);
        render();
      });
    });

    container.querySelectorAll<HTMLFormElement>('[data-num-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = form.dataset.numForm!;
        const cp = checkpoints.find((c) => c.id === id);
        if (!cp) return;
        const raw = new FormData(form).get('answer')?.toString() ?? '';
        const ok = matchesNumericAnswer(raw, cp.acceptedAnswers ?? []);
        attempts.set(id, { value: raw, correct: ok });
        if (ok) callbacks.onSolve(id);
        render();
      });
    });
  };

  render();
}
