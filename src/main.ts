import 'katex/dist/katex.min.css';
import './styles.css';

import { LessonPlayer } from './components/LessonPlayer';
import type { InteractiveTeachingPlan, LessonManifest } from './types/lesson';

let activePlayer: LessonPlayer | null = null;

async function boot() {
  const app = document.querySelector<HTMLElement>('#app');
  if (!app) return;

  app.innerHTML = `<div class="boot-screen">Loading interactive teaching plan…</div>`;

  try {
    const manifestRes = await fetch('lessons/manifest.json');
    if (!manifestRes.ok) throw new Error(`Failed to load lessons/manifest.json (${manifestRes.status})`);
    const manifest = (await manifestRes.json()) as LessonManifest;
    if (!manifest.lessons.length) throw new Error('No lessons registered in manifest.json.');

    const loadSlug = async (slug: string) => {
      const entry = manifest.lessons.find((l) => l.slug === slug) ?? manifest.lessons[0];
      const planRes = await fetch(entry.planPath);
      if (!planRes.ok) throw new Error(`Failed to load ${entry.planPath} (${planRes.status})`);
      const plan = (await planRes.json()) as InteractiveTeachingPlan;

      activePlayer?.destroy();
      window.location.hash = entry.slug;
      document.title = `${plan.title} — Teach & Learn Math`;
      activePlayer = new LessonPlayer(app, plan, manifest.lessons, (nextSlug) => {
        void loadSlug(nextSlug);
      });
    };

    const initialSlug = window.location.hash.replace(/^#/, '') || manifest.lessons[0].slug;
    await loadSlug(initialSlug);
  } catch (err) {
    app.innerHTML = `
      <div class="boot-screen is-error">
        <h1>Could not load lesson</h1>
        <p>${err instanceof Error ? err.message : String(err)}</p>
      </div>
    `;
  }
}

void boot();
