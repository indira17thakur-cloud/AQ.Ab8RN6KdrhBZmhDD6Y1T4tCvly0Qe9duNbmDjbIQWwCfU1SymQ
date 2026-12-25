import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVoiceSegments,
  calculateVerificationProgress,
  filterTracksAndLessons,
  normalizeMentorLesson,
  sanitizeForSpeech,
  validatePromptInput,
} from './mentorLogic';
import type { MentorLesson, PlatformTrack } from '../types/mentor';

const sampleTracks: PlatformTrack[] = [
  {
    id: 'ios',
    name: 'iOS · Swift & SwiftUI',
    languages: 'Swift 6, SwiftUI, Xcode',
    category: 'flagship',
    summary: 'Flagship Apple mobile development',
  },
  {
    id: 'android',
    name: 'Android · Kotlin & Compose',
    languages: 'Kotlin, Jetpack Compose, Material 3',
    category: 'flagship',
    summary: 'Flagship Android declarative UI',
  },
  {
    id: 'embedded',
    name: 'Hardware & Embedded',
    languages: 'ESP32, Arduino Uno, STM32, RPi, FPGA',
    category: 'hardware',
    summary: 'Microcontrollers and RTL',
  },
];

const sampleLesson: MentorLesson = {
  id: 'ios-mvvm-1',
  trackId: 'ios',
  platformLabel: 'iOS · SwiftUI',
  title: 'MVVM Starter with Observation',
  subtitle: 'Clean unidirectional data flow for iOS',
  depth: 'architecture',
  estimatedMinutes: 10,
  fundamentals: {
    title: 'Value vs Reference State',
    summary: 'Use `@Observable` for `ViewModel` classes and structs for **models**.',
    keyPoints: ['Keep views declarative', 'Isolate async side effects'],
  },
  architecture: {
    title: 'MVVM Layering',
    summary: 'Views bind to ViewModel -> Services handle persistence.',
    keyPoints: ['Test ViewModels without UI'],
  },
  codeExamples: [
    {
      filename: 'TaskListView.swift',
      language: 'swift',
      explanation: 'SwiftUI view observing view state.',
      code: 'struct TaskListView: View { var body: some View { Text("Hello") } }',
    },
  ],
  verificationSteps: [
    {
      id: 'v1',
      step: 'Run Swift Testing suite',
      commandOrAction: 'Cmd+U in Xcode',
      expectedOutcome: 'All ViewModel tests pass.',
    },
    {
      id: 'v2',
      step: 'Check SwiftUI Preview',
      commandOrAction: 'Option+Cmd+P',
      expectedOutcome: 'Light and dark previews render cleanly.',
    },
  ],
  voiceScript: ['First, notice how the ViewModel owns loading and error states.'],
  createdAt: '2026-12-16T00:00:00Z',
};

test('sanitizeForSpeech strips markdown formatting and symbols cleanly', () => {
  const cleaned = sanitizeForSpeech(
    'Use `@Observable` with **SwiftUI** -> clean `View::body` updates.'
  );
  assert.equal(cleaned, 'Use @Observable with SwiftUI to clean View dot body updates.');
});

test('buildVoiceSegments creates modulated segments in logical order', () => {
  const segments = buildVoiceSegments(sampleLesson);
  assert.equal(segments.length, 5);
  assert.deepEqual(
    segments.map((s) => s.sectionLabel),
    ['Overview', 'Fundamentals', 'Architecture', 'Code Walkthrough 1', 'Verification']
  );
  assert.ok(segments[3].rateMultiplier < segments[0].rateMultiplier);
  assert.equal(segments[1].text.includes('`'), false);
});

test('filterTracksAndLessons filters by category and search query', () => {
  const flagship = filterTracksAndLessons(sampleTracks, [sampleLesson], {
    category: 'flagship',
    query: '',
  });
  assert.equal(flagship.tracks.length, 2);
  assert.equal(flagship.lessons.length, 1);

  const fpgaSearch = filterTracksAndLessons(sampleTracks, [sampleLesson], {
    category: 'all',
    query: 'fpga',
  });
  assert.equal(fpgaSearch.tracks.length, 1);
  assert.equal(fpgaSearch.tracks[0].id, 'embedded');
  assert.equal(fpgaSearch.lessons.length, 0);
});

test('calculateVerificationProgress computes accurate completion percentage', () => {
  assert.deepEqual(calculateVerificationProgress(sampleLesson, {}), {
    completed: 0,
    total: 2,
    percent: 0,
  });
  assert.deepEqual(calculateVerificationProgress(sampleLesson, { v1: true }), {
    completed: 1,
    total: 2,
    percent: 50,
  });
  assert.deepEqual(calculateVerificationProgress(sampleLesson, { v1: true, v2: true }), {
    completed: 2,
    total: 2,
    percent: 100,
  });
});

test('validatePromptInput rejects empty or overly short prompts', () => {
  assert.equal(validatePromptInput('   ').valid, false);
  assert.equal(validatePromptInput('hi').valid, false);
  assert.equal(validatePromptInput('Explain SwiftUI NavigationStack').valid, true);
});

test('normalizeMentorLesson parses valid structured payload and assigns defaults', () => {
  const normalized = normalizeMentorLesson(
    {
      title: 'ESP32 Timer Interrupts',
      subtitle: 'Deterministic sampling with FreeRTOS',
      fundamentals: {
        title: 'ISR Constraints',
        summary: 'Keep interrupt handlers short.',
        keyPoints: ['Use IRAM_ATTR', 'Defer work via queue'],
      },
      architecture: {
        title: 'Producer Consumer Pipeline',
        summary: 'Timer ISR pushes to FreeRTOS queue.',
        keyPoints: ['Avoid dynamic allocation inside ISR'],
      },
      codeExamples: [
        {
          filename: 'main.cpp',
          language: 'cpp',
          explanation: 'Timer setup with queue dispatch.',
          code: 'void IRAM_ATTR onTimer() {}',
        },
      ],
      verificationSteps: [
        {
          step: 'Flash and monitor serial output',
          commandOrAction: 'pio device monitor -b 115200',
          expectedOutcome: 'Samples print every 100ms.',
        },
      ],
      voiceScript: ['The timer ISR signals a FreeRTOS task without blocking.'],
    },
    'embedded',
    'production'
  );

  assert.equal(normalized.trackId, 'embedded');
  assert.equal(normalized.depth, 'production');
  assert.equal(normalized.isCustom, true);
  assert.equal(normalized.codeExamples.length, 1);
  assert.equal(normalized.verificationSteps.length, 1);
});
