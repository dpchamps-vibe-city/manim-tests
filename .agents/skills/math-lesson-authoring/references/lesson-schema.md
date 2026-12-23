# Interactive Teaching Plan Schema

## `public/lessons/manifest.json`

Lists all compiled lessons available in the static app:

```json
{
  "lessons": [
    {
      "slug": "binomial-coefficient",
      "title": "Binomial Coefficients",
      "subtitle": "From Choosing Subsets to Pascal's Triangle and Newton's Series",
      "level": "High School / Undergraduate Combinatorics",
      "estimatedMinutes": 12,
      "beatCount": 5,
      "sourceLabel": "Wikipedia: Binomial coefficient",
      "sourceUrl": "https://en.wikipedia.org/wiki/Binomial_coefficient",
      "planPath": "lessons/binomial-coefficient/plan.json",
      "poster": "lessons/binomial-coefficient/video/02-pascals-triangle.png"
    }
  ]
}
```

## `public/lessons/<slug>/plan.json`

```ts
interface InteractiveTeachingPlan {
  slug: string;
  title: string;
  subtitle: string;
  level: string;
  estimatedMinutes: number;
  source: {
    label: string;
    url?: string;
    rawLessonPlanPath: string; // e.g. "lessons/binomial-coefficient/lesson-plan.md"
  };
  learningObjectives: string[];
  audio: {
    ttsVoice: string;          // "alba"
    ttsEngine: string;         // "Pocket TTS (24 kHz mono WAV)"
    musicEngine: string;       // "ACE Music V1 Flash"
    sfxEngine?: string;        // "Sony Woosh-Flow (48 kHz mono WAV, trimmed)"
    sfx?: {
      click?: string;
      transition?: string;
      correct?: string;
      wrong?: string;
      missionComplete?: string;
    };
    underscore: {
      src: string;             // "lessons/<slug>/audio/music/underscore.mp3"
      title: string;
      prompt: string;
      seed?: number | null;
      sessionId?: string;
      baseVolume: number;      // e.g. 0.24 when idle
      duckedVolume: number;    // e.g. 0.065 while Alba speaks
    };
    completionSting?: {
      src: string;
      title: string;
      prompt: string;
      seed?: number | null;
      sessionId?: string;
    };
  };
  beats: Array<{
    id: string;
    index: number;
    chapterLabel: string;
    title: string;
    summary: string;
    narration: {
      voice: string;           // "alba"
      src: string;             // "lessons/<slug>/audio/voice/01-intro.wav"
      durationSeconds: number;
      transcript: string;
    };
    visualization: {
      engine: string;          // "Manim Community"
      sceneName: string;
      src: string;             // "lessons/<slug>/video/01-subset-choice.mp4" (with muxed Sony Woosh SFX)
      poster: string;          // "lessons/<slug>/video/01-subset-choice.png"
      durationSeconds: number;
      sfxCueCount?: number;
      caption: string;
    };
    equations: Array<{
      label: string;
      latex: string;
      note?: string;
    }>;
    keyTakeaways: string[];
    checkpoints?: Array<{      // Per-beat Socratic / predictive questions asked during the lesson!
      id: string;
      eyebrow: string;
      kind: 'choice' | 'numeric';
      prompt: string;
      promptLatex?: string;
      promptAudio?: { voice: string; src: string; durationSeconds: number };
      options?: Array<{ id: string; label: string; latex?: string }>;
      correctOptionId?: string;
      acceptedAnswers?: string[];
      inputPlaceholder?: string;
      hint: string;
      explanation: string;
      explanationLatex?: string;
    }>;
    widget:
      | { type: 'subset-explorer'; title: string; subtitle: string; mission?: { id: string; prompt: string; successMessage: string }; config: { initialN: number; initialK: number; maxN: number } }
      | { type: 'pascals-triangle'; title: string; subtitle: string; mission?: { id: string; prompt: string; successMessage: string }; config: { rows: number; initialHighlight: [number, number] } }
      | { type: 'formula-workbench'; title: string; subtitle: string; mission?: { id: string; prompt: string; successMessage: string }; config: { initialN: number; initialK: number } }
      | { type: 'binomial-expander'; title: string; subtitle: string; mission?: { id: string; prompt: string; successMessage: string }; config: { initialN: number; maxN: number; initialX: number; initialY: number } }
      | { type: 'comprehension-check'; title: string; subtitle: string; config: { questions: QuizQuestion[] } };
  }>;
}
```
