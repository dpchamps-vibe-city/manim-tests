export interface LessonManifestEntry {
  slug: string;
  title: string;
  subtitle: string;
  level: string;
  estimatedMinutes: number;
  beatCount: number;
  sourceLabel: string;
  sourceUrl?: string;
  planPath: string;
  poster: string;
}

export interface LessonManifest {
  lessons: LessonManifestEntry[];
}

export interface EquationItem {
  label: string;
  latex: string;
  note?: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  promptLatex?: string;
  options: Array<{
    id: string;
    label: string;
    latex?: string;
  }>;
  correctOptionId: string;
  hint: string;
  explanation: string;
  explanationLatex?: string;
}

export interface TutorCheckpoint {
  id: string;
  eyebrow: string;
  kind: 'choice' | 'numeric';
  prompt: string;
  promptLatex?: string;
  promptAudio?: {
    voice: string;
    src: string;
    durationSeconds: number;
  };
  options?: Array<{
    id: string;
    label: string;
    latex?: string;
  }>;
  correctOptionId?: string;
  acceptedAnswers?: string[];
  feedbackByAnswer?: Record<string, string>;
  inputPlaceholder?: string;
  hint: string;
  explanation: string;
  explanationLatex?: string;
}

export interface LabMission {
  id: string;
  prompt: string;
  successMessage: string;
}

export type BeatWidget =
  | {
      type: 'photo-booth';
      title: string;
      subtitle: string;
      config: { mode: 'album' | 'coins' };
    }
  | {
      type: 'path-board';
      title: string;
      subtitle: string;
      mission?: LabMission;
      config: { initialRows: number; maxRows: number; initialRights: number };
    }
  | {
      type: 'subset-explorer';
      title: string;
      subtitle: string;
      mission?: LabMission;
      config: { initialN: number; initialK: number; maxN: number };
    }
  | {
      type: 'pascals-triangle';
      title: string;
      subtitle: string;
      mission?: LabMission;
      config: { rows: number; initialHighlight: [number, number] };
    }
  | {
      type: 'formula-workbench';
      title: string;
      subtitle: string;
      mission?: LabMission;
      config: { initialN: number; initialK: number; printLimit?: number };
    }
  | {
      type: 'binomial-expander';
      title: string;
      subtitle: string;
      mission?: LabMission;
      config: { initialN: number; maxN: number; initialX: number; initialY: number };
    }
  | {
      type: 'comprehension-check';
      title: string;
      subtitle: string;
      config: { questions: QuizQuestion[] };
    };

export interface TeachingBeat {
  id: string;
  index: number;
  chapterLabel: string;
  title: string;
  summary: string;
  narration: {
    voice: string;
    src: string;
    durationSeconds: number;
    transcript: string;
  };
  visualization: {
    engine: string;
    sceneName: string;
    src: string;
    poster: string;
    durationSeconds: number;
    caption: string;
  };
  equations: EquationItem[];
  keyTakeaways: string[];
  aside?: { title: string; paragraphs: string[] };
  checkpoints?: TutorCheckpoint[];
  widget: BeatWidget;
}

export interface InteractiveTeachingPlan {
  slug: string;
  title: string;
  subtitle: string;
  level: string;
  estimatedMinutes: number;
  source: {
    label: string;
    url?: string;
    rawLessonPlanPath: string;
  };
  learningObjectives: string[];
  exploreBeforeNotes?: boolean;
  audio: {
    ttsVoice: string;
    ttsEngine: string;
    musicEngine: string;
    underscore: {
      src: string;
      title: string;
      prompt: string;
      seed?: number | null;
      sessionId?: string;
      defaultEnabled?: boolean;
      baseVolume: number;
      duckedVolume: number;
    };
  };
  beats: TeachingBeat[];
}
