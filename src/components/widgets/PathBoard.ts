import { renderLatexToHtml, renderMathInline } from '../../engine/mathRender';
import type { LabMission } from '../../types/lesson';

export interface WidgetHooks {
  mission?: LabMission;
  missionCompleted?: boolean;
  onMissionComplete?: (missionId: string) => void;
}

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  const m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) r = (r * (n - m + i)) / i;
  return Math.round(r);
}

function allPathsTo(rows: number, rights: number): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  function dfs(step: number, rUsed: number) {
    if (step === rows) {
      if (rUsed === rights) out.push([...cur]);
      return;
    }
    const left = rows - step;
    if (rUsed + left - 1 >= rights) {
      cur.push(0);
      dfs(step + 1, rUsed);
      cur.pop();
    }
    if (rUsed < rights) {
      cur.push(1);
      dfs(step + 1, rUsed + 1);
      cur.pop();
    }
  }
  dfs(0, 0);
  return out;
}

export function mountPathBoard(
  container: HTMLElement,
  config: { initialRows: number; maxRows: number; initialRights: number },
  hooks?: WidgetHooks,
) {
  let rows = config.initialRows;
  let activeRights = config.initialRights;
  let customSteps: number[] = Array.from({ length: rows }, (_, i) => (i < activeRights ? 1 : 0));
  let missionDone = Boolean(hooks?.missionCompleted);

  const checkMission = () => {
    if (!hooks?.mission || missionDone) return;
    // Mission: try the 5-row board and inspect the bucket with 2 rights (10 paths).
    if (rows === 5 && activeRights === 2) {
      missionDone = true;
      hooks.onMissionComplete?.(hooks.mission.id);
    }
  };

  const render = () => {
    checkMission();
    const width = 560;
    const height = 250;
    const topY = 26;
    const dy = (height - 76) / rows;
    const dx = Math.min(76, (width - 110) / rows);

    const pos = (r: number, c: number): [number, number] => [
      width / 2 + (c - r / 2) * dx,
      topY + r * dy,
    ];

    const matchingPaths = allPathsTo(rows, activeRights);
    const total = comb(rows, activeRights);

    // Build SVG polylines for all paths reaching activeRights.
    const toPoints = (steps: number[]) => {
      const pts: string[] = [];
      let c = 0;
      const [x0, y0] = pos(0, 0);
      pts.push(`${x0.toFixed(1)},${y0.toFixed(1)}`);
      for (let r = 0; r < steps.length; r++) {
        c += steps[r];
        const [x, y] = pos(r + 1, c);
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    const gridEdges: string[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c <= r; c++) {
        const [x0, y0] = pos(r, c);
        const [xl, yl] = pos(r + 1, c);
        const [xr, yr] = pos(r + 1, c + 1);
        gridEdges.push(`<line x1="${x0}" y1="${y0}" x2="${xl}" y2="${yl}" class="pb-edge" />`);
        gridEdges.push(`<line x1="${x0}" y1="${y0}" x2="${xr}" y2="${yr}" class="pb-edge" />`);
      }
    }

    const pegs: string[] = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= r; c++) {
        const [x, y] = pos(r, c);
        const isTarget = r === rows && c === activeRights;
        pegs.push(
          `<circle cx="${x}" cy="${y}" r="${isTarget ? 5.5 : 3.2}" class="${isTarget ? 'pb-peg-target' : 'pb-peg'}" />`,
        );
      }
    }

    const bundleLines = matchingPaths
      .map((p) => `<polyline points="${toPoints(p)}" class="pb-bundle" />`)
      .join('');

    const customLine = `<polyline points="${toPoints(customSteps)}" class="pb-active-path" />`;
    const customRights = customSteps.reduce((a, b) => a + b, 0);

    container.innerHTML = `
      <div class="controls-row">
        <label class="inline-slider">
          <span>Rows (steps) = <strong>${rows}</strong></span>
          <input type="range" id="pb-rows" class="hairline-range" min="2" max="${config.maxRows}" value="${rows}" />
        </label>
        <div class="inline-formula">
          ${renderLatexToHtml(`\\binom{${rows}}{${activeRights}} = ${total}`, false)}
          <span class="pb-plain">(${total} ${total === 1 ? 'path' : 'paths'})</span>
        </div>
      </div>

      <div class="pathboard-wrap">
        <svg viewBox="0 0 ${width} ${height}" class="pathboard-svg" role="img" aria-label="Interactive Left and Right pegboard">
          ${gridEdges.join('')}
          ${bundleLines}
          ${customLine}
          ${pegs.join('')}
        </svg>

        <div class="bucket-row" style="grid-template-columns: repeat(${rows + 1}, minmax(0, 1fr))">
          ${Array.from({ length: rows + 1 }, (_, c) => {
            const cnt = comb(rows, c);
            const active = c === activeRights;
            return `
              <button type="button" class="bucket-btn ${active ? 'is-active' : ''}" data-bucket="${c}">
                <span class="bucket-count">${cnt}</span>
                <span class="bucket-sub">${c} right</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="step-picker">
        <span class="step-picker-label">Walk a single route (click to flip L / R):</span>
        <div class="step-chips">
          ${customSteps
            .map(
              (s, idx) => `
                <button type="button" class="step-chip ${s === 1 ? 'is-right' : ''}" data-flip="${idx}">
                  ${s === 1 ? 'R' : 'L'}
                </button>
              `,
            )
            .join('')}
        </div>
        <span class="step-picker-note">lands at <strong>${customRights} right</strong></span>
      </div>

      ${
        hooks?.mission
          ? `<p class="quiet-mission ${missionDone ? 'is-done' : ''}">${
              missionDone ? '✓ ' : 'Try: '
            }${renderMathInline(missionDone ? hooks.mission.successMessage : hooks.mission.prompt)}</p>`
          : ''
      }
    `;

    container.querySelector<HTMLInputElement>('#pb-rows')?.addEventListener('input', (e) => {
      rows = Number((e.target as HTMLInputElement).value);
      if (activeRights > rows) activeRights = rows;
      customSteps = Array.from({ length: rows }, (_, i) => (i < activeRights ? 1 : 0));
      render();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-bucket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRights = Number(btn.dataset.bucket);
        // Set custom route to one canonical route landing in that bucket.
        customSteps = Array.from({ length: rows }, (_, i) => (i < activeRights ? 1 : 0));
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-flip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.flip);
        customSteps[idx] = customSteps[idx] === 1 ? 0 : 1;
        activeRights = customSteps.reduce((a, b) => a + b, 0);
        render();
      });
    });
  };

  render();
}
