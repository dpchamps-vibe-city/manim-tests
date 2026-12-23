import { AudioDirector, type AudioState } from '../engine/audioDirector';
import { escapeHtml, renderLatexToHtml, renderMathInline } from '../engine/mathRender';
import type { InteractiveTeachingPlan, LessonManifestEntry, TeachingBeat } from '../types/lesson';
import { SourcePlanDrawer } from './SourcePlanDrawer';
import { mountTutorCheckIn } from './TutorCheckIn';
import { mountBinomialExpander } from './widgets/BinomialExpander';
import { mountComprehensionCheck } from './widgets/ComprehensionCheck';
import { mountFormulaWorkbench } from './widgets/FormulaWorkbench';
import { mountPascalsTriangleLab } from './widgets/PascalsTriangleLab';
import { mountPathBoard, type WidgetHooks } from './widgets/PathBoard';
import { mountPhotoBooth } from './widgets/PhotoBooth';
import { mountSubsetExplorer } from './widgets/SubsetExplorer';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function beatQuestionIds(beat: TeachingBeat): string[] {
  const ids: string[] = [];
  for (const cp of beat.checkpoints ?? []) ids.push(cp.id);
  if (beat.widget.type === 'comprehension-check') {
    for (const q of beat.widget.config.questions) ids.push(q.id);
  }
  return ids;
}

export class LessonPlayer {
  private root: HTMLElement;
  private plan: InteractiveTeachingPlan;
  private manifest: LessonManifestEntry[];
  private onSelectLesson: (slug: string) => void;
  private director: AudioDirector;
  private drawer: SourcePlanDrawer;
  private currentBeatIdx = 0;
  private solvedIds = new Set<string>();
  private transcriptOpen = false;
  private videoEl: HTMLVideoElement | null = null;
  private unsubscribeAudio: (() => void) | null = null;
  private keyHandler: (e: KeyboardEvent) => void;

  constructor(
    root: HTMLElement,
    plan: InteractiveTeachingPlan,
    manifest: LessonManifestEntry[],
    onSelectLesson: (slug: string) => void,
  ) {
    this.root = root;
    this.plan = plan;
    this.manifest = manifest;
    this.onSelectLesson = onSelectLesson;
    this.drawer = new SourcePlanDrawer(plan);
    this.director = new AudioDirector(plan);

    this.renderShell();
    this.unsubscribeAudio = this.director.subscribe((state) => this.syncAudioUi(state));
    this.goToBeat(0);

    this.keyHandler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        void this.togglePlay();
      } else if (e.key === 'ArrowRight') {
        if (this.currentBeatIdx < this.plan.beats.length - 1) this.goToBeat(this.currentBeatIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        if (this.currentBeatIdx > 0) this.goToBeat(this.currentBeatIdx - 1);
      }
    };
    window.addEventListener('keydown', this.keyHandler);
  }

  destroy() {
    window.removeEventListener('keydown', this.keyHandler);
    this.unsubscribeAudio?.();
    this.director.destroy();
    this.drawer.destroy();
  }

  private markSolved(id: string) {
    this.solvedIds.add(id);
    this.renderNav();
  }

  private renderShell() {
    this.root.innerHTML = `
      <div class="page">
        <header class="site-header">
          <div class="header-left">
            ${
              this.manifest.length > 1
                ? `
                  <select id="lesson-select" class="lesson-select" aria-label="Lesson">
                    ${this.manifest
                      .map(
                        (entry) =>
                          `<option value="${escapeHtml(entry.slug)}" ${entry.slug === this.plan.slug ? 'selected' : ''}>${escapeHtml(entry.title)}</option>`,
                      )
                      .join('')}
                  </select>
                `
                : `<span class="site-title">${escapeHtml(this.plan.title)}</span>`
            }
          </div>

          <nav class="chapter-nav" id="chapter-nav" aria-label="Sections"></nav>

          <div class="header-right">
            <button type="button" id="ambient-toggle" class="text-link" aria-pressed="false">Ambient: Off</button>
            <span class="dot-sep" aria-hidden="true">·</span>
            <button type="button" id="source-open" class="text-link">Source</button>
          </div>
        </header>

        <article class="essay">
          <header class="chapter-header">
            <div class="chapter-index" id="chapter-index"></div>
            <h1 id="chapter-title"></h1>
            <p class="chapter-lead" id="chapter-summary"></p>
          </header>

          <figure class="manim-figure">
            <video id="beat-video" playsinline muted preload="metadata"></video>
            <div class="player-strip">
              <button type="button" id="play-btn" class="play-circle" aria-label="Play narration and animation">
                <span id="play-icon">▶</span>
              </button>
              <input type="range" id="scrubber" class="hairline-range" min="0" max="100" step="0.1" value="0" aria-label="Playback position" />
              <span class="time-readout" id="time-readout">0:00 / 0:00</span>
              <button type="button" id="speed-btn" class="text-link">1×</button>
              <button type="button" id="replay-btn" class="text-link">Replay</button>
              <button type="button" id="transcript-btn" class="text-link">Transcript</button>
            </div>
            <p class="transcript-body" id="transcript-body" hidden></p>
          </figure>

          <section class="notes-block">
            <div id="equations-host" class="equations-stack"></div>
            <ul id="takeaways-host" class="prose-notes"></ul>
            <div id="aside-host"></div>
          </section>

          <section class="explore-block" id="explore-block">
            <div class="section-rule-heading">
              <span class="small-caps-label" id="lab-label">Explore</span>
            </div>
            <p class="explore-lead" id="lab-subtitle"></p>
            <div id="lab-mount"></div>
          </section>

          <section class="checkin-block" id="checkin-mount" hidden></section>

          <footer class="chapter-footer">
            <button type="button" id="prev-btn" class="pager-link"></button>
            <button type="button" id="next-btn" class="pager-link"></button>
          </footer>
        </article>
      </div>
    `;

    // A prediction should be possible before the worked answer is on screen.
    if (this.plan.exploreBeforeNotes) {
      const notes = this.root.querySelector('.notes-block')!;
      this.root.querySelector('#explore-block')!.after(notes);
    }
    this.videoEl = this.root.querySelector<HTMLVideoElement>('#beat-video');

    this.root.querySelector<HTMLSelectElement>('#lesson-select')?.addEventListener('change', (e) => {
      this.onSelectLesson((e.target as HTMLSelectElement).value);
    });
    this.root.querySelector('#ambient-toggle')?.addEventListener('click', () => {
      this.director.toggleMusic();
    });
    this.root.querySelector('#source-open')?.addEventListener('click', () => {
      void this.drawer.open('source');
    });
    this.root.querySelector('#play-btn')?.addEventListener('click', () => {
      void this.togglePlay();
    });
    this.videoEl?.addEventListener('click', () => {
      void this.togglePlay();
    });
    this.root.querySelector('#replay-btn')?.addEventListener('click', () => {
      this.director.seekVoice(0);
      if (this.videoEl) {
        this.videoEl.currentTime = 0;
        void this.videoEl.play().catch(() => {});
      }
      if (!this.director.getState().voicePlaying) {
        void this.director.toggleVoice();
      }
    });
    this.root.querySelector('#speed-btn')?.addEventListener('click', () => {
      const rate = this.director.cyclePlaybackRate();
      if (this.videoEl) this.videoEl.playbackRate = rate;
    });
    this.root.querySelector('#transcript-btn')?.addEventListener('click', () => {
      this.transcriptOpen = !this.transcriptOpen;
      const el = this.root.querySelector<HTMLElement>('#transcript-body');
      const btn = this.root.querySelector<HTMLElement>('#transcript-btn');
      if (el) el.hidden = !this.transcriptOpen;
      if (btn) btn.classList.toggle('is-active', this.transcriptOpen);
    });
    this.root.querySelector<HTMLInputElement>('#scrubber')?.addEventListener('input', (e) => {
      const sec = Number((e.target as HTMLInputElement).value);
      this.director.seekVoice(sec);
      if (this.videoEl && Number.isFinite(this.videoEl.duration)) {
        this.videoEl.currentTime = Math.min(sec, Math.max(0, this.videoEl.duration - 0.1));
      }
    });
    this.root.querySelector('#prev-btn')?.addEventListener('click', () => {
      if (this.currentBeatIdx > 0) this.goToBeat(this.currentBeatIdx - 1);
    });
    this.root.querySelector('#next-btn')?.addEventListener('click', () => {
      if (this.currentBeatIdx < this.plan.beats.length - 1) this.goToBeat(this.currentBeatIdx + 1);
    });
  }

  private async togglePlay() {
    const playing = await this.director.toggleVoice();
    if (this.videoEl) {
      if (playing) {
        if (this.videoEl.ended) this.videoEl.currentTime = 0;
        this.videoEl.playbackRate = this.director.getState().playbackRate;
        void this.videoEl.play().catch(() => {});
      } else {
        this.videoEl.pause();
      }
    }
  }

  private goToBeat(index: number) {
    this.currentBeatIdx = Math.max(0, Math.min(index, this.plan.beats.length - 1));
    const beat = this.plan.beats[this.currentBeatIdx];

    this.renderNav();
    this.renderBeat(beat);
    this.director.loadBeatNarration(beat.narration.src);

    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.poster = beat.visualization.poster;
      this.videoEl.src = beat.visualization.src;
      this.videoEl.currentTime = 0;
      this.videoEl.playbackRate = this.director.getState().playbackRate;
      this.videoEl.load();
    }

    const prevBtn = this.root.querySelector<HTMLButtonElement>('#prev-btn');
    const nextBtn = this.root.querySelector<HTMLButtonElement>('#next-btn');
    if (prevBtn) {
      const prevBeat = this.plan.beats[this.currentBeatIdx - 1];
      prevBtn.hidden = !prevBeat;
      prevBtn.textContent = prevBeat ? `← ${prevBeat.title}` : '';
    }
    if (nextBtn) {
      const nextBeat = this.plan.beats[this.currentBeatIdx + 1];
      nextBtn.hidden = !nextBeat;
      nextBtn.textContent = nextBeat ? `${nextBeat.title} →` : '';
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private renderNav() {
    const nav = this.root.querySelector('#chapter-nav');
    if (!nav) return;
    nav.innerHTML = this.plan.beats
      .map((b, idx) => {
        const active = idx === this.currentBeatIdx;
        const qIds = beatQuestionIds(b);
        const solved = qIds.length > 0 && qIds.every((id) => this.solvedIds.has(id));
        return `
          <button
            type="button"
            class="chapter-num ${active ? 'is-active' : ''} ${solved ? 'is-done' : ''}"
            data-idx="${idx}"
            title="${escapeHtml(b.title)}"
            aria-current="${active ? 'step' : 'false'}"
          >
            ${ROMAN[idx] ?? b.index}
          </button>
        `;
      })
      .join('');

    nav.querySelectorAll<HTMLButtonElement>('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.goToBeat(Number(btn.dataset.idx)));
    });
  }

  private renderBeat(beat: TeachingBeat) {
    const roman = ROMAN[beat.index - 1] ?? String(beat.index);
    const idxEl = this.root.querySelector('#chapter-index');
    if (idxEl) idxEl.textContent = `${roman} · ${beat.chapterLabel}`;

    const titleEl = this.root.querySelector('#chapter-title');
    if (titleEl) titleEl.textContent = beat.title;

    const sumEl = this.root.querySelector('#chapter-summary');
    if (sumEl) sumEl.innerHTML = renderMathInline(beat.summary);

    const trEl = this.root.querySelector<HTMLElement>('#transcript-body');
    if (trEl) {
      trEl.textContent = beat.narration.transcript;
      trEl.hidden = !this.transcriptOpen;
    }

    const eqHost = this.root.querySelector('#equations-host');
    if (eqHost) {
      eqHost.innerHTML = beat.equations
        .map(
          (eq) => `
            <div class="equation-entry">
              <div class="equation-display">${renderLatexToHtml(eq.latex, true)}</div>
              ${eq.note ? `<p class="equation-caption">${renderMathInline(eq.note)}</p>` : ''}
            </div>
          `,
        )
        .join('');
    }

    const notesHost = this.root.querySelector('#takeaways-host');
    if (notesHost) {
      notesHost.innerHTML = beat.keyTakeaways.map((t) => `<li>${renderMathInline(t)}</li>`).join('');
    }

    const aside = this.root.querySelector('#aside-host');
    if (aside) {
      aside.innerHTML = beat.aside ? `
        <details class="lesson-aside">
          <summary>${escapeHtml(beat.aside.title)}</summary>
          ${beat.aside.paragraphs.map((p) => `<p>${renderMathInline(p)}</p>`).join('')}
        </details>` : '';
    }

    const labLabel = this.root.querySelector('#lab-label');
    const labSub = this.root.querySelector('#lab-subtitle');
    const labMount = this.root.querySelector<HTMLElement>('#lab-mount');
    if (labLabel) {
      labLabel.textContent = beat.widget.type === 'comprehension-check' ? 'Review questions' : `Explore · ${beat.widget.title}`;
    }
    if (labSub) labSub.innerHTML = renderMathInline(beat.widget.subtitle);
    if (labMount) {
      labMount.innerHTML = '';
      if (beat.widget.type === 'comprehension-check') {
        mountComprehensionCheck(labMount, beat.widget.config, {
          solvedIds: this.solvedIds,
          onSolveQuestion: (qid) => this.markSolved(qid),
        });
      } else if (beat.widget.type === 'photo-booth') {
        mountPhotoBooth(labMount, beat.widget.config.mode);
      } else {
        const mission = beat.widget.mission;
        const hooks: WidgetHooks = {
          mission,
          missionCompleted: mission ? this.solvedIds.has(mission.id) : false,
          onMissionComplete: (missionId) => this.markSolved(missionId),
        };
        switch (beat.widget.type) {
          case 'path-board':
            mountPathBoard(labMount, beat.widget.config, hooks);
            break;
          case 'subset-explorer':
            mountSubsetExplorer(labMount, beat.widget.config, hooks);
            break;
          case 'pascals-triangle':
            mountPascalsTriangleLab(labMount, beat.widget.config, hooks);
            break;
          case 'formula-workbench':
            mountFormulaWorkbench(labMount, beat.widget.config, hooks);
            break;
          case 'binomial-expander':
            mountBinomialExpander(labMount, beat.widget.config, hooks);
            break;
        }
      }
    }

    const checkinHost = this.root.querySelector<HTMLElement>('#checkin-mount');
    if (checkinHost) {
      mountTutorCheckIn(checkinHost, beat.checkpoints ?? [], {
        solvedIds: this.solvedIds,
        onSolve: (cpId) => this.markSolved(cpId),
        onListen: (src) => {
          this.videoEl?.pause();
          void this.director.togglePromptAudio(src);
        },
      });
    }
  }

  private syncAudioUi(state: AudioState) {
    const playIcon = this.root.querySelector('#play-icon');
    if (playIcon) playIcon.textContent = state.voicePlaying ? '❚❚' : '▶';

    const beat = this.plan.beats[this.currentBeatIdx];
    const total = state.voiceDuration || beat.narration.durationSeconds;
    const scrubber = this.root.querySelector<HTMLInputElement>('#scrubber');
    if (scrubber) {
      scrubber.max = String(total || 1);
      scrubber.value = String(Math.min(state.voiceCurrentTime, total));
    }

    const timeEl = this.root.querySelector('#time-readout');
    if (timeEl) {
      timeEl.textContent = `${formatTime(state.voiceCurrentTime)} / ${formatTime(total)}`;
    }

    const speedBtn = this.root.querySelector('#speed-btn');
    if (speedBtn) speedBtn.textContent = `${state.playbackRate}×`;

    const ambientBtn = this.root.querySelector<HTMLButtonElement>('#ambient-toggle');
    if (ambientBtn) {
      ambientBtn.textContent = state.musicEnabled ? 'Ambient: On' : 'Ambient: Off';
      ambientBtn.setAttribute('aria-pressed', String(state.musicEnabled));
      ambientBtn.classList.toggle('is-active', state.musicEnabled);
    }
  }
}
