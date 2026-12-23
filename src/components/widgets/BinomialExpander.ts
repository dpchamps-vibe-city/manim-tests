import { renderLatexToHtml, renderMathInline } from '../../engine/mathRender';
import type { WidgetHooks } from './PathBoard';

function comb(n: number, k: number): number {
  let r = 1;
  const m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) r = (r * (n - m + i)) / i;
  return Math.round(r);
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : Number(n.toFixed(4)).toString();
}

export function mountBinomialExpander(
  container: HTMLElement,
  config: { initialN: number; maxN: number; initialX: number; initialY: number },
  hooks?: WidgetHooks,
) {
  let n = config.initialN;
  let a = config.initialX;
  let b = config.initialY;
  let focusedK = Math.min(2, n);
  let missionDone = Boolean(hooks?.missionCompleted);

  const checkMission = () => {
    if (!hooks?.mission || missionDone) return;
    // Mission: try the fair coin preset (a = 0.5, b = 0.5, n >= 8) to watch the bell curve emerge!
    if (n >= 8 && Math.abs(a - 0.5) < 1e-6 && Math.abs(b - 0.5) < 1e-6) {
      missionDone = true;
      hooks.onMissionComplete?.(hooks.mission.id);
    }
  };

  const render = () => {
    checkMission();
    if (focusedK > n) focusedK = Math.floor(n / 2);

    const terms = Array.from({ length: n + 1 }, (_, k) => {
      const c = comb(n, k);
      const aPow = n - k;
      const bPow = k;
      const value = c * Math.pow(a, aPow) * Math.pow(b, bPow);
      const aPart = aPow === 0 ? '' : aPow === 1 ? 'a' : `a^{${aPow}}`;
      const bPart = bPow === 0 ? '' : bPow === 1 ? 'b' : `b^{${bPow}}`;
      const coeffPart = c === 1 && (aPart || bPart) ? '' : String(c);
      return {
        k,
        c,
        aPow,
        bPow,
        value,
        symbolic: `${coeffPart}${aPart}${bPart}` || '1',
      };
    });

    const total = Math.pow(a + b, n);
    const maxAbs = Math.max(1e-9, ...terms.map((t) => Math.abs(t.value)));
    const showFullSymbolic = n <= 6;
    const fullLatex = showFullSymbolic
      ? `(a + b)^{${n}} = ${terms.map((t) => t.symbolic).join(' + ')}`
      : `(a + b)^{${n}} = \\sum_{k=0}^{${n}} \\binom{${n}}{k} a^{${n}-k} b^{k}`;
    const active = terms[focusedK];

    container.innerHTML = `
      <div class="controls-row">
        <label class="inline-slider">
          <span>Rows n = <strong>${n}</strong></span>
          <input type="range" id="be-n" class="hairline-range" min="1" max="${config.maxN}" value="${n}" />
        </label>
        <label class="inline-slider">
          <span>Left (a) = <strong>${fmt(a)}</strong></span>
          <input type="range" id="be-a" class="hairline-range" min="-2" max="2" step="0.5" value="${a}" />
        </label>
        <label class="inline-slider">
          <span>Right (b) = <strong>${fmt(b)}</strong></span>
          <input type="range" id="be-b" class="hairline-range" min="-2" max="2" step="0.5" value="${b}" />
        </label>
      </div>

      <div class="preset-links">
        <button type="button" class="text-link" data-be="4,1,1">(1 + 1)⁴ = 16 paths</button>
        <span class="dot-sep">·</span>
        <button type="button" class="text-link" data-be="5,1,-1">(1 − 1)⁵ = 0</button>
        <span class="dot-sep">·</span>
        <button type="button" class="text-link" data-be="10,0.5,0.5">Fair coin (½ + ½)¹⁰</button>
      </div>

      <div class="equation-entry">
        <div class="equation-display">${renderLatexToHtml(fullLatex, true)}</div>
        <p class="equation-caption">
          (${fmt(a)} + ${fmt(b)})<sup>${n}</sup> = <strong>${fmt(total)}</strong>
        </p>
      </div>

      <div class="term-columns">
        ${terms
          .map((t) => {
            const pct = Math.max(4, Math.round((Math.abs(t.value) / maxAbs) * 100));
            const neg = t.value < 0;
            return `
              <button type="button" class="term-col ${t.k === focusedK ? 'is-active' : ''}" data-k="${t.k}">
                <div class="term-bar-well">
                  <div class="term-bar ${neg ? 'is-neg' : ''}" style="height: ${pct}%"></div>
                </div>
                <span class="term-sym">${n <= 6 ? renderLatexToHtml(t.symbolic, false) : `k=${t.k}`}</span>
                <span class="term-val">${fmt(t.value)}</span>
              </button>
            `;
          })
          .join('')}
      </div>

      <p class="term-detail">
        ${renderLatexToHtml(
          `${active.c}\\,a^{${active.aPow}} b^{${active.bPow}} = ${active.c} \\cdot (${fmt(a)})^{${active.aPow}} (${fmt(b)})^{${active.bPow}} = ${fmt(active.value)}`,
          false,
        )}
        <span class="text-muted"> — ${active.c} ${active.c === 1 ? 'path steps' : 'paths step'} left ${active.aPow}× and right ${active.bPow}×.</span>
      </p>

      ${
        hooks?.mission
          ? `<p class="quiet-mission ${missionDone ? 'is-done' : ''}">${
              missionDone ? '✓ ' : 'Try: '
            }${renderMathInline(missionDone ? hooks.mission.successMessage : hooks.mission.prompt)}</p>`
          : ''
      }
    `;

    container.querySelector<HTMLInputElement>('#be-n')?.addEventListener('input', (e) => {
      n = Number((e.target as HTMLInputElement).value);
      render();
    });
    container.querySelector<HTMLInputElement>('#be-a')?.addEventListener('input', (e) => {
      a = Number((e.target as HTMLInputElement).value);
      render();
    });
    container.querySelector<HTMLInputElement>('#be-b')?.addEventListener('input', (e) => {
      b = Number((e.target as HTMLInputElement).value);
      render();
    });
    container.querySelectorAll<HTMLButtonElement>('[data-be]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [pn, pa, pb] = btn.dataset.be!.split(',').map(Number);
        n = pn;
        a = pa;
        b = pb;
        focusedK = Math.floor(n / 2);
        render();
      });
    });
    container.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((btn) => {
      btn.addEventListener('click', () => {
        focusedK = Number(btn.dataset.k);
        render();
      });
    });
  };

  render();
}
