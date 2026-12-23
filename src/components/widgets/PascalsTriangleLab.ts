import { renderLatexToHtml, renderMathInline } from '../../engine/mathRender';
import type { WidgetHooks } from './PathBoard';

type TriangleMode = 'pascal' | 'symmetry' | 'row-sum' | 'hockey-stick';

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  const m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) r = (r * (n - m + i)) / i;
  return Math.round(r);
}

export function mountPascalsTriangleLab(
  container: HTMLElement,
  config: { rows: number; initialHighlight: [number, number] },
  hooks?: WidgetHooks,
) {
  let mode: TriangleMode = 'pascal';
  let activeN = config.initialHighlight[0];
  let activeK = config.initialHighlight[1];
  let missionDone = Boolean(hooks?.missionCompleted);

  const checkMission = () => {
    if (!hooks?.mission || missionDone) return;
    if (mode === 'pascal' && activeN === 6 && (activeK === 2 || activeK === 4)) {
      missionDone = true;
      hooks.onMissionComplete?.(hooks.mission.id);
    }
  };

  const render = () => {
    checkMission();
    const val = comb(activeN, activeK);

    const roleOf = (n: number, k: number): string => {
      if (mode === 'pascal') {
        if (n === activeN && k === activeK) return 'role-target';
        if (activeN > 0 && n === activeN - 1 && k === activeK - 1) return 'role-a';
        if (activeN > 0 && n === activeN - 1 && k === activeK) return 'role-b';
        return '';
      }
      if (mode === 'symmetry') {
        if (n === activeN && k === activeK) return 'role-target';
        if (n === activeN && k === activeN - activeK) return 'role-a';
        return '';
      }
      if (mode === 'row-sum') {
        if (n === activeN) return k % 2 === 0 ? 'role-a' : 'role-b';
        return '';
      }
      const effK = activeK === 0 ? 1 : activeK;
      const effN = Math.max(activeN, effK);
      if (n === effN && k === effK) return 'role-target';
      if (n >= effK - 1 && n < effN && k === effK - 1) return 'role-a';
      return '';
    };

    let readoutLatex = '';
    let readoutCaption = '';
    if (mode === 'pascal') {
      if (activeK === 0 || activeK === activeN) {
        readoutLatex = `\\binom{${activeN}}{${activeK}} = 1`;
        readoutCaption = 'Along the outer edge, only one straight route reaches this peg.';
      } else {
        const left = comb(activeN - 1, activeK - 1);
        const right = comb(activeN - 1, activeK);
        readoutLatex = `${left} + ${right} = ${val}`;
        readoutCaption = `${left} routes arrive from up-left and ${right} arrive from up-right.`;
      }
    } else if (mode === 'symmetry') {
      const mirrorK = activeN - activeK;
      readoutLatex = `\\binom{${activeN}}{${activeK}} = \\binom{${activeN}}{${mirrorK}} = ${val}`;
      readoutCaption = `Flipping every Left and Right step pairs ${activeK} rights with ${mirrorK} rights.`;
    } else if (mode === 'row-sum') {
      const entries = Array.from({ length: activeN + 1 }, (_, k) => comb(activeN, k));
      readoutLatex = `${entries.join(' + ')} = 2^{${activeN}} = ${2 ** activeN}`;
      readoutCaption = `After ${activeN} forks, there are ${2 ** activeN} total routes across this row.`;
    } else {
      const effK = activeK === 0 ? 1 : activeK;
      const effN = Math.max(activeN, effK);
      const bladeNums = Array.from({ length: effN - effK + 1 }, (_, i) => comb(effK - 1 + i, effK - 1));
      readoutLatex = `${bladeNums.join(' + ')} = ${comb(effN, effK)}`;
      readoutCaption = 'Adding down any straight diagonal lands on the number just below and across.';
    }

    container.innerHTML = `
      <div class="text-tabs" role="tablist">
        <button type="button" class="text-tab ${mode === 'pascal' ? 'is-active' : ''}" data-mode="pascal">Traffic from above</button>
        <button type="button" class="text-tab ${mode === 'symmetry' ? 'is-active' : ''}" data-mode="symmetry">Mirror symmetry</button>
        <button type="button" class="text-tab ${mode === 'row-sum' ? 'is-active' : ''}" data-mode="row-sum">Row totals</button>
        <button type="button" class="text-tab ${mode === 'hockey-stick' ? 'is-active' : ''}" data-mode="hockey-stick">Diagonal sum</button>
      </div>

      <div class="pascal-readout">
        <div>${renderLatexToHtml(readoutLatex, true)}</div>
        <p class="equation-caption">${readoutCaption}</p>
      </div>

      <div class="pascal-triangle" aria-label="Interactive Pascal's Triangle">
        ${Array.from({ length: config.rows }, (_, n) => {
          return `
            <div class="pascal-row">
              <span class="pascal-idx">row ${n}</span>
              <div class="pascal-cells">
                ${Array.from({ length: n + 1 }, (_, k) => {
                  const v = comb(n, k);
                  const role = roleOf(n, k);
                  return `
                    <button
                      type="button"
                      class="pascal-num ${role}"
                      data-n="${n}"
                      data-k="${k}"
                      title="Row ${n}, position ${k}: ${v}"
                    >${v}</button>
                  `;
                }).join('')}
              </div>
              <span class="pascal-sum">${2 ** n}</span>
            </div>
          `;
        }).join('')}
      </div>

      ${
        hooks?.mission
          ? `<p class="quiet-mission ${missionDone ? 'is-done' : ''}">${
              missionDone ? '✓ ' : 'Try: '
            }${renderMathInline(missionDone ? hooks.mission.successMessage : hooks.mission.prompt)}</p>`
          : ''
      }
    `;

    container.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode as TriangleMode;
        if (mode === 'hockey-stick' && activeK === 0) {
          activeN = Math.max(activeN, 4);
          activeK = 2;
        }
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('.pascal-num').forEach((cell) => {
      cell.addEventListener('click', () => {
        activeN = Number(cell.dataset.n);
        activeK = Number(cell.dataset.k);
        render();
      });
    });
  };

  render();
}
