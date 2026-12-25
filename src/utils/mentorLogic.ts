import type {
  DepthLevel,
  MentorLesson,
  PlatformTrack,
  PlatformTrackId,
  TrackCategory,
  VoiceSegment,
} from '../types/mentor';

export interface TrackFilterOptions {
  category: 'all' | TrackCategory;
  query: string;
}

export interface VerificationProgress {
  completed: number;
  total: number;
  percent: number;
}

export interface PromptValidationResult {
  valid: boolean;
  trimmed: string;
  error?: string;
}

/**
 * Cleans markdown syntax and code punctuation so text flows naturally
 * when spoken aloud by TTS engines or browser speech synthesis.
 */
export function sanitizeForSpeech(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/#{1,6}\s*/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s*->\s*/g, ' to ')
    .replace(/\s*::\s*/g, ' dot ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converts a structured MentorLesson into modulated spoken segments.
 * Each section gets tuned pacing and speech style cues for clarity.
 */
export function buildVoiceSegments(lesson: MentorLesson): VoiceSegment[] {
  const segments: VoiceSegment[] = [];

  segments.push({
    id: `${lesson.id}-intro`,
    sectionLabel: 'Overview',
    text: sanitizeForSpeech(
      `${lesson.platformLabel}. ${lesson.title}. ${lesson.subtitle}.`
    ),
    rateMultiplier: 1.0,
    pitch: 1.02,
    pauseMs: 450,
    speechStyle: 'Clear, welcoming senior engineering mentor introducing the topic.',
  });

  const fundamentalsBody = [
    lesson.fundamentals.summary,
    ...lesson.fundamentals.keyPoints,
  ]
    .map(sanitizeForSpeech)
    .filter(Boolean)
    .join('. ');

  if (fundamentalsBody) {
    segments.push({
      id: `${lesson.id}-fundamentals`,
      sectionLabel: 'Fundamentals',
      text: sanitizeForSpeech(
        `Section one, Fundamentals. ${lesson.fundamentals.title}. ${fundamentalsBody}`
      ),
      rateMultiplier: 0.98,
      pitch: 1.0,
      pauseMs: 500,
      speechStyle: 'Measured, articulate teaching cadence emphasizing core concepts.',
    });
  }

  const architectureBody = [
    lesson.architecture.summary,
    ...lesson.architecture.keyPoints,
  ]
    .map(sanitizeForSpeech)
    .filter(Boolean)
    .join('. ');

  if (architectureBody) {
    segments.push({
      id: `${lesson.id}-architecture`,
      sectionLabel: 'Architecture',
      text: sanitizeForSpeech(
        `Section two, Architecture. ${lesson.architecture.title}. ${architectureBody}`
      ),
      rateMultiplier: 0.96,
      pitch: 0.98,
      pauseMs: 500,
      speechStyle: 'Structured, deliberate architectural explanation.',
    });
  }

  if (lesson.voiceScript.length > 0) {
    lesson.voiceScript.forEach((line, index) => {
      const cleaned = sanitizeForSpeech(line);
      if (cleaned) {
        segments.push({
          id: `${lesson.id}-walkthrough-${index}`,
          sectionLabel: `Code Walkthrough ${index + 1}`,
          text: cleaned,
          rateMultiplier: 0.93,
          pitch: 0.99,
          pauseMs: 550,
          speechStyle: 'Calm, slightly slower technical narration for code comprehension.',
        });
      }
    });
  } else if (lesson.codeExamples.length > 0) {
    const codeSummary = lesson.codeExamples
      .map((ex) => `${ex.filename}: ${ex.explanation}`)
      .map(sanitizeForSpeech)
      .join('. ');
    segments.push({
      id: `${lesson.id}-code`,
      sectionLabel: 'Code Walkthrough',
      text: `Section three, Runnable Code. ${codeSummary}`,
      rateMultiplier: 0.93,
      pitch: 0.99,
      pauseMs: 550,
      speechStyle: 'Calm, slightly slower technical narration for code comprehension.',
    });
  }

  if (lesson.verificationSteps.length > 0) {
    const verificationText = lesson.verificationSteps
      .map(
        (step, idx) =>
          `Step ${idx + 1}: ${step.step}. Expected outcome: ${step.expectedOutcome}`
      )
      .map(sanitizeForSpeech)
      .join('. ');

    segments.push({
      id: `${lesson.id}-verification`,
      sectionLabel: 'Verification',
      text: `Section four, Verification Checklist. ${verificationText}`,
      rateMultiplier: 0.97,
      pitch: 1.01,
      pauseMs: 400,
      speechStyle: 'Crisp, actionable checklist delivery.',
    });
  }

  return segments;
}

/**
 * Filters tracks and lessons by category and search query while preserving
 * flagship track priority ordering (iOS and Android first).
 */
export function filterTracksAndLessons(
  tracks: PlatformTrack[],
  lessons: MentorLesson[],
  options: TrackFilterOptions
): { tracks: PlatformTrack[]; lessons: MentorLesson[] } {
  const normalizedQuery = options.query.trim().toLowerCase();

  const matchingTracks = tracks.filter((track) => {
    if (options.category !== 'all' && track.category !== options.category) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      track.name.toLowerCase().includes(normalizedQuery) ||
      track.languages.toLowerCase().includes(normalizedQuery) ||
      track.summary.toLowerCase().includes(normalizedQuery)
    );
  });

  const matchingLessons = lessons.filter((lesson) => {
    const parentTrack = tracks.find((t) => t.id === lesson.trackId);
    if (
      options.category !== 'all' &&
      parentTrack &&
      parentTrack.category !== options.category
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      lesson.title.toLowerCase().includes(normalizedQuery) ||
      lesson.subtitle.toLowerCase().includes(normalizedQuery) ||
      lesson.platformLabel.toLowerCase().includes(normalizedQuery) ||
      lesson.codeExamples.some(
        (ex) =>
          ex.language.toLowerCase().includes(normalizedQuery) ||
          ex.filename.toLowerCase().includes(normalizedQuery)
      )
    );
  });

  // Keep tracks that either match directly or have matching lessons when searching
  const trackIdsWithMatchingLessons = new Set(
    matchingLessons.map((l) => l.trackId)
  );

  const visibleTracks = tracks.filter((track) => {
    if (options.category !== 'all' && track.category !== options.category) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      matchingTracks.some((t) => t.id === track.id) ||
      trackIdsWithMatchingLessons.has(track.id)
    );
  });

  return {
    tracks: visibleTracks,
    lessons: matchingLessons,
  };
}

/**
 * Computes completion counts and percentage for a lesson's verification checklist.
 */
export function calculateVerificationProgress(
  lesson: MentorLesson,
  checkedStepIds: Record<string, boolean>
): VerificationProgress {
  const total = lesson.verificationSteps.length;
  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }
  const completed = lesson.verificationSteps.filter(
    (step) => Boolean(checkedStepIds[step.id])
  ).length;
  const percent = Math.round((completed / total) * 100);
  return { completed, total, percent };
}

/**
 * Validates user prompt text before sending to /api/mentor.
 */
export function validatePromptInput(rawPrompt: string): PromptValidationResult {
  const trimmed = rawPrompt.trim();
  if (!trimmed) {
    return {
      valid: false,
      trimmed,
      error: 'Enter a coding topic, bug, or architecture question to ask Creator AI.',
    };
  }
  if (trimmed.length < 6) {
    return {
      valid: false,
      trimmed,
      error: 'Please enter at least 6 characters so Creator AI has enough context.',
    };
  }
  if (trimmed.length > 2000) {
    return {
      valid: false,
      trimmed,
      error: 'Prompt is too long. Please keep questions under 2,000 characters.',
    };
  }
  return { valid: true, trimmed };
}

/**
 * Normalizes a structured JSON response from the mentor API into a safe MentorLesson.
 */
export function normalizeMentorLesson(
  payload: unknown,
  fallbackTrack: PlatformTrackId,
  fallbackDepth: DepthLevel
): MentorLesson {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Mentor response was empty or invalid.');
  }

  const raw = payload as Record<string, unknown>;
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : '';
  const subtitle =
    typeof raw.subtitle === 'string' && raw.subtitle.trim()
      ? raw.subtitle.trim()
      : 'Structured engineering breakdown';

  if (!title) {
    throw new Error('Mentor response did not include a valid lesson title.');
  }

  const normalizeSection = (
    val: unknown,
    defaultTitle: string
  ): { title: string; summary: string; keyPoints: string[] } => {
    const obj = (val && typeof val === 'object' ? val : {}) as Record<string, unknown>;
    const keyPoints = Array.isArray(obj.keyPoints)
      ? obj.keyPoints.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      : [];
    return {
      title:
        typeof obj.title === 'string' && obj.title.trim()
          ? obj.title.trim()
          : defaultTitle,
      summary:
        typeof obj.summary === 'string' && obj.summary.trim()
          ? obj.summary.trim()
          : 'Core engineering concepts and modern best practices.',
      keyPoints,
    };
  };

  const codeExamples = Array.isArray(raw.codeExamples)
    ? raw.codeExamples
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          filename:
            typeof item.filename === 'string' && item.filename.trim()
              ? item.filename.trim()
              : `Example${idx + 1}.txt`,
          language:
            typeof item.language === 'string' && item.language.trim()
              ? item.language.trim()
              : 'text',
          explanation:
            typeof item.explanation === 'string' && item.explanation.trim()
              ? item.explanation.trim()
              : 'Runnable implementation example.',
          code: typeof item.code === 'string' ? item.code : '',
        }))
        .filter((ex) => ex.code.trim().length > 0)
    : [];

  const lessonId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const verificationSteps = Array.isArray(raw.verificationSteps)
    ? raw.verificationSteps
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          id: `${lessonId}-step-${idx + 1}`,
          step:
            typeof item.step === 'string' && item.step.trim()
              ? item.step.trim()
              : `Verify step ${idx + 1}`,
          commandOrAction:
            typeof item.commandOrAction === 'string' && item.commandOrAction.trim()
              ? item.commandOrAction.trim()
              : 'Run project tests',
          expectedOutcome:
            typeof item.expectedOutcome === 'string' && item.expectedOutcome.trim()
              ? item.expectedOutcome.trim()
              : 'All checks pass with zero errors.',
        }))
    : [];

  const voiceScript = Array.isArray(raw.voiceScript)
    ? raw.voiceScript.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];

  const projectStructure = Array.isArray(raw.projectStructure)
    ? raw.projectStructure.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : undefined;

  return {
    id: lessonId,
    trackId: fallbackTrack,
    platformLabel:
      typeof raw.platformLabel === 'string' && raw.platformLabel.trim()
        ? raw.platformLabel.trim()
        : fallbackTrack.toUpperCase(),
    title,
    subtitle,
    depth: fallbackDepth,
    estimatedMinutes:
      typeof raw.estimatedMinutes === 'number' && raw.estimatedMinutes > 0
        ? Math.min(45, Math.round(raw.estimatedMinutes))
        : 8,
    projectStructure,
    fundamentals: normalizeSection(raw.fundamentals, 'Core Principles'),
    architecture: normalizeSection(raw.architecture, 'System Architecture'),
    codeExamples,
    verificationSteps,
    voiceScript,
    createdAt: new Date().toISOString(),
    isCustom: true,
  };
}
