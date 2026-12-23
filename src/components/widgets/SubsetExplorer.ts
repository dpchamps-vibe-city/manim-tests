import { renderLatexToHtml, renderMathInline } from '../../engine/mathRender';
import type { LabMission } from '../../types/lesson';

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  const m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) r = (r * (n - m + i)) / i;
  return Math.round(r);
}

function generateSubsets(n: number, k: number): number[][] {
  const result: number[][] = [];
  const current: number[] = [];
  function backtrack(start: number) {
    if (current.length === k) {
      result.push([...current]);
      return;
    }
    for (let i = start; i <= n - (k - current.length) + 1; i++) {
      current.push(i);
      backtrack(i + 1);
      current.pop();
    }
  }
  backtrack(1);
  return result;
}

export interface WidgetHooks {
  mission?: LabMission;
  missionCompleted?: boolean;
  onMissionComplete?: (missionId: string) => void;
}

export function mountSubsetExplorer(
  container: HTMLElement,
  config: { initialN: number; initialK: number; maxN: number },
  hooks?: WidgetHooks,
) {
  let n = config.initialN;
  let k = config.initialK;
  let selected = new Set<number>([1, 2].filter((x) => x <= n).slice(0, k));
  let missionDone = Boolean(hooks?.missionCompleted);

  const checkMission = () => {
    if (!hooks?.mission || missionDone) return;
    if (n === 5 && k === 3 && selected.size === 3 && !selected.has(2)) {
      missionDone = true;
      hooks.onMissionComplete?.(hooks.mission.id);
    }
  };

  const render = () => {
    checkMission();
    const total = comb(n, k);
    const subsets = generateSubsets(n, k);
    const selectedSorted = Array.from(selected).sort((a, b) => a - b);
    const matchesK = selectedSorted.length === k;
    const bitstring = Array.from({ length: n }, (_, idx) => (selected.has(idx + 1) ? '1' : '0')).join('');

    container.innerHTML = `
      <div class="controls-row">
        <label class="inline-slider">
          <span>n = <strong>${n}</strong></span>
          <input type="range" id="sub-n" class="hairline-range" min="1" max="${config.maxN}" value="${n}" />
        </label>
        <label class="inline-slider">
          <span>k = <strong>${k}</strong></span>
          <input type="range" id="sub-k" class="hairline-range" min="0" max="${n}" value="${k}" />
        </label>
        <div class="inline-formula">${renderLatexToHtml(`\\binom{${n}}{${k}} = ${total}`, false)}</div>
      </div>

      <div class="token-strip">
        <div class="token-row">
          ${Array.from({ length: n }, (_, idx) => {
            const val = idx + 1;
            const active = selected.has(val);
            return `
              <button
                type="button"
                class="ink-token ${active ? 'is-selected' : ''}"
                data-token="${val}"
                aria-pressed="${active}"
              >
                <span class="token-val">${val}</span>
                <span class="token-bit">${active ? '1' : '0'}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="token-status">
          <span>{${selectedSorted.join(', ')}}</span>
          <span class="dot-sep">·</span>
          <span class="mono-muted">${bitstring}</span>
          <span class="dot-sep">·</span>
          <span class="${matchesK ? 'text-sage' : 'text-muted'}">
            ${matchesK ? `valid ${k}-subset` : `choose ${k} (${selectedSorted.length} chosen)`}
          </span>
        </div>
      </div>

      <div class="subset-list">
        ${subsets
          .map((sub) => {
            const key = sub.join(',');
            const isMatch = matchesK && key === selectedSorted.join(',');
            const bits = Array.from({ length: n }, (_, idx) => (sub.includes(idx + 1) ? '1' : '0')).join('');
            return `
              <button type="button" class="subset-item ${isMatch ? 'is-active' : ''}" data-subset="${key}">
                <span class="subset-set">{${sub.join(', ')}}</span>
                <span class="subset-bits">${bits}</span>
              </button>
            `;
          })
          .join('')}
      </div>

      ${
        hooks?.mission
          ? `<p class="quiet-mission ${missionDone ? 'is-done' : ''}">${
              missionDone ? '✓ ' : 'Try: '
            }${renderMathInline(missionDone ? hooks.mission.successMessage : hooks.mission.prompt)}</p>`
          : ''
      }
    `;

    container.querySelector<HTMLInputElement>('#sub-n')?.addEventListener('input', (e) => {
      n = Number((e.target as HTMLInputElement).value);
      if (k > n) k = n;
      selected = new Set(Array.from(selected).filter((v) => v <= n));
      render();
    });

    container.querySelector<HTMLInputElement>('#sub-k')?.addEventListener('input', (e) => {
      k = Number((e.target as HTMLInputElement).value);
      render();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-token]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.token);
        if (selected.has(val)) selected.delete(val);
        else selected.add(val);
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-subset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.subset!;
        selected = raw ? new Set(raw.split(',').map(Number)) : new Set();
        render();
      });
    });
  };

  render();
}
