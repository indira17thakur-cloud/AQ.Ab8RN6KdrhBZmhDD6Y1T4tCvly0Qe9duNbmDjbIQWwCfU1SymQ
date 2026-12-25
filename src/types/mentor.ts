export type PlatformTrackId =
  | 'ios'
  | 'android'
  | 'web'
  | 'linux'
  | 'backend'
  | 'aiml'
  | 'embedded';

export type TrackCategory = 'flagship' | 'core' | 'hardware';

export type DepthLevel = 'fundamentals' | 'production' | 'architecture';

export type VoicePersona = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface PlatformTrack {
  id: PlatformTrackId;
  name: string;
  languages: string;
  category: TrackCategory;
  summary: string;
}

export interface LessonSection {
  title: string;
  summary: string;
  keyPoints: string[];
}

export interface CodeExample {
  filename: string;
  language: string;
  explanation: string;
  code: string;
}

export interface VerificationStep {
  id: string;
  step: string;
  commandOrAction: string;
  expectedOutcome: string;
}

export interface MentorLesson {
  id: string;
  trackId: PlatformTrackId;
  platformLabel: string;
  title: string;
  subtitle: string;
  depth: DepthLevel;
  estimatedMinutes: number;
  projectStructure?: string[];
  fundamentals: LessonSection;
  architecture: LessonSection;
  codeExamples: CodeExample[];
  verificationSteps: VerificationStep[];
  voiceScript: string[];
  createdAt: string;
  isCustom?: boolean;
}

export interface VoiceSegment {
  id: string;
  sectionLabel: string;
  text: string;
  rateMultiplier: number;
  pitch: number;
  pauseMs: number;
  speechStyle: string;
}

export interface VoiceSettings {
  persona: VoicePersona;
  rate: number;
  autoModulate: boolean;
  engine: 'gemini' | 'browser';
}
