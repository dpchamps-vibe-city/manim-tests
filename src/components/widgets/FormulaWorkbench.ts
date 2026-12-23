import { renderLatexToHtml, renderMathInline } from '../../engine/mathRender';
import type { BeatWidget } from '../../types/lesson';
import type { WidgetHooks } from './PathBoard';

type WorkbenchConfig = Extract<BeatWidget, { type: 'formula-workbench' }>['config'];

function fillSeats(people: number, seats: number) {
  const factors = Array.from({ length: seats }, (_, i) => people - i);
  const count = factors.reduce((a, b) => a * b, 1);
  const product = factors.length > 1 ? `${factors.join(' \\times ')} = ` : '';
  return { count, latex: product + count };
}

function pairDiagram(n: number) {
  // Each row represents one person on the left. Fold a repeated seating onto its twin.
  const dots = [];
  for (let left = 0; left < n; left++) {
    for (let right = 0; right < n; right++) {
      if (left === right) continue;
      const repeated = left > right;
      const x = repeated ? right : right - 1;
      const movement = `translate(${(left - 1 - right) * 16}px, ${(right - left) * 16}px)`;
      dots.push(`<circle cx="${x * 16 + 8}" cy="${left * 16 + 8}" r="3.4"
        fill="var(--${repeated ? 'terracotta' : 'slate'})" ${repeated ? `data-fold="${movement}"` : ''} />`);
    }
  }
  return `<svg class="pair-diagram" aria-hidden="true" viewBox="0 0 ${(n - 1) * 16} ${n * 16}">${dots.join('')}</svg>`;
}

export function mountFormulaWorkbench(container: HTMLElement, config: WorkbenchConfig, hooks?: WidgetHooks) {
  const { printLimit } = config;
  const pairs = printLimit !== undefined;
  let missionDone = Boolean(hooks?.missionCompleted);
  container.innerHTML = `
    <div class="controls-row">
      <label class="inline-slider">
        <span>People: <strong id="fw-people"></strong></span>
        <input type="range" id="fw-n" class="hairline-range" min="${pairs ? 2 : 1}" max="10" value="${config.initialN}" />
      </label>
      ${pairs ? '<label><input type="checkbox" id="fw-both" /> Keep both poses</label>' : `
        <label class="inline-slider">
          <span>Seats: <strong id="fw-seats"></strong></span>
          <input type="range" id="fw-k" class="hairline-range" min="0" max="${config.initialN}" value="${config.initialK}" />
        </label>`}
    </div>
    <div class="workbench-result" aria-live="polite"></div>
  `;
  const people = container.querySelector<HTMLInputElement>('#fw-n')!;
  const seats = container.querySelector<HTMLInputElement>('#fw-k');
  const both = container.querySelector<HTMLInputElement>('#fw-both');
  const result = container.querySelector<HTMLElement>('.workbench-result')!;
  const render = () => {
    const n = people.valueAsNumber;
    if (seats) seats.max = String(n);
    const k = seats?.valueAsNumber ?? 2;
    container.querySelector('#fw-people')!.textContent = String(n);
    if (seats) container.querySelector('#fw-seats')!.textContent = String(k);

    const orders = fillSeats(n, k);
    const repeats = fillSeats(k, k);
    const groups = orders.count / repeats.count;
    const quotient = `\\binom{${n}}{${k}} = ${orders.count} \\div ${repeats.count} = ${groups}`;

    if (both && printLimit !== undefined) {
      const prints = both.checked ? orders.count : groups;
      const difference = printLimit - prints;
      const remaining = difference < 0 ? `${-difference} short` : `${difference} left`;
      if (result.dataset.people !== String(n)) {
        result.dataset.people = String(n);
        result.innerHTML = `<div class="pair-result">${pairDiagram(n)}<div class="pair-total"></div></div>`;
      }
      result.querySelectorAll<SVGCircleElement>('[data-fold]').forEach((dot) => {
        dot.style.transform = both.checked ? 'none' : dot.dataset.fold!;
        dot.style.opacity = both.checked ? '1' : '0';
      });
      result.querySelector('.pair-total')!.innerHTML = `
        ${renderLatexToHtml(both.checked ? orders.latex : quotient, true)}
        <p>${prints} ${prints === 1 ? 'photo' : 'photos'} · ${remaining}</p>`;
      return;
    }

    if (hooks?.mission && !missionDone && n === 6 && k === 4) {
      missionDone = true;
      hooks.onMissionComplete?.(hooks.mission.id);
    }
    const rows = [
      ['Fill the seats', orders.latex],
      ['Orders of one group', repeats.latex],
      ['Different groups', quotient],
    ];
    result.innerHTML = rows.map(([name, formula]) => `
      <div class="formula-row">
        <span class="formula-row-name">${name}</span>
        <div>${renderLatexToHtml(formula, false)}</div>
      </div>`).join('');
    if (k === 0 || k === n) {
      result.innerHTML += `<p class="equation-caption">${k === 0 ? 'Choosing nobody gives one empty group.' : 'Everyone gets in. Only the seating order can change.'}</p>`;
    }
    if (hooks?.mission) {
      const message = missionDone ? hooks.mission.successMessage : hooks.mission.prompt;
      result.innerHTML += `<p class="quiet-mission ${missionDone ? 'is-done' : ''}">${missionDone ? '✓ ' : 'Try: '}${renderMathInline(message)}</p>`;
    }
  };
  people.addEventListener('input', render);
  seats?.addEventListener('input', render);
  both?.addEventListener('change', render);
  render();
}
