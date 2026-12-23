import { escapeHtml } from '../engine/mathRender';
import type { InteractiveTeachingPlan } from '../types/lesson';

export class SourcePlanDrawer {
  private overlay: HTMLDivElement;
  private rawMarkdown: string | null = null;
  private activeTab: 'source' | 'compiled' = 'source';
  private plan: InteractiveTeachingPlan;

  constructor(plan: InteractiveTeachingPlan) {
    this.plan = plan;
    this.overlay = document.createElement('div');
    this.overlay.className = 'drawer-overlay';
    this.overlay.hidden = true;
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', 'Source Lesson Plan');
    document.body.appendChild(this.overlay);

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });
  }

  async open(tab: 'source' | 'compiled' = 'source') {
    this.activeTab = tab;
    this.overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    this.render();

    if (this.rawMarkdown === null) {
      try {
        const res = await fetch(this.plan.source.rawLessonPlanPath);
        this.rawMarkdown = res.ok ? await res.text() : 'Unable to load source lesson plan.';
      } catch {
        this.rawMarkdown = 'Unable to load source lesson plan.';
      }
      this.render();
    }
  }

  close() {
    this.overlay.hidden = true;
    document.body.style.overflow = '';
  }

  destroy() {
    this.close();
    this.overlay.remove();
  }

  private render() {
    const content =
      this.activeTab === 'source'
        ? this.rawMarkdown ?? 'Loading…'
        : JSON.stringify(this.plan, null, 2);

    this.overlay.innerHTML = `
      <div class="drawer-panel">
        <header class="drawer-header">
          <div class="drawer-tabs">
            <button type="button" class="text-tab ${this.activeTab === 'source' ? 'is-active' : ''}" data-dtab="source">Lesson Plan (.md)</button>
            <button type="button" class="text-tab ${this.activeTab === 'compiled' ? 'is-active' : ''}" data-dtab="compiled">Compiled Plan (.json)</button>
          </div>
          <button type="button" class="text-link" id="drawer-close">Close</button>
        </header>
        <div class="drawer-meta">
          ${
            this.plan.source.url
              ? `<a href="${escapeHtml(this.plan.source.url)}" target="_blank" rel="noreferrer">${escapeHtml(this.plan.source.label)} ↗</a>`
              : `<span>${escapeHtml(this.plan.source.label)}</span>`
          }
          <span class="meta-muted">Narrator: ${escapeHtml(this.plan.audio.ttsVoice)} · Visuals: Manim</span>
        </div>
        <div class="drawer-body">
          <pre class="code-viewer">${escapeHtml(content)}</pre>
        </div>
      </div>
    `;

    this.overlay.querySelector('#drawer-close')?.addEventListener('click', () => this.close());
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-dtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.dtab as 'source' | 'compiled';
        this.render();
      });
    });
  }
}
