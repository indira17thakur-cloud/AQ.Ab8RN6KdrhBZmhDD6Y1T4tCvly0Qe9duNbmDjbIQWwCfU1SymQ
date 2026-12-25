import { useState } from 'react';
import { X } from 'lucide-react';
import type {
  DepthLevel,
  MentorLesson,
  PlatformTrack,
  PlatformTrackId,
} from '../types/mentor';
import {
  normalizeMentorLesson,
  validatePromptInput,
} from '../utils/mentorLogic';

interface AskMentorModalProps {
  isOpen: boolean;
  tracks: PlatformTrack[];
  initialTrackId: PlatformTrackId;
  onClose: () => void;
  onLessonCreated: (lesson: MentorLesson) => void;
}

const STARTER_PROMPTS: { trackId: PlatformTrackId; label: string; prompt: string }[] = [
  {
    trackId: 'ios',
    label: 'SwiftUI NavigationStack + Deep Links',
    prompt:
      'Show a clean SwiftUI NavigationStack router pattern with type-safe Route enums and unit testable state.',
  },
  {
    trackId: 'android',
    label: 'Compose Material 3 Bottom Sheet + Room',
    prompt:
      'Build a Jetpack Compose Material 3 ModalBottomSheet paired with a Kotlin Room Flow repository and verification steps.',
  },
  {
    trackId: 'aiml',
    label: 'Mojo Matrix Kernel vs Python',
    prompt:
      'Explain tiled matrix multiplication in Mojo using SIMD and show how to verify numerical parity with Python.',
  },
  {
    trackId: 'embedded',
    label: 'STM32 DMA UART Ring Buffer',
    prompt:
      'Design an interrupt-safe STM32 HAL DMA UART ring buffer in C with oscilloscope/serial verification steps.',
  },
];

export function AskMentorModal({
  isOpen,
  tracks,
  initialTrackId,
  onClose,
  onLessonCreated,
}: AskMentorModalProps) {
  const [trackId, setTrackId] = useState<PlatformTrackId>(initialTrackId);
  const [depth, setDepth] = useState<DepthLevel>('architecture');
  const [prompt, setPrompt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validatePromptInput(prompt);
    if (!validation.valid) {
      setError(validation.error || 'Please enter a valid coding prompt.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: validation.trimmed,
          trackId,
          depth,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        lesson?: unknown;
        error?: string;
      };

      if (!response.ok || !data.lesson) {
        throw new Error(
          data.error || 'Unable to generate lesson. Please try again.'
        );
      }

      const normalized = normalizeMentorLesson(data.lesson, trackId, depth);
      onLessonCreated(normalized);
      setPrompt('');
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to connect to Creator AI.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-mentor-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2
              id="ask-mentor-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Ask Creator AI
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generates a structured breakdown from fundamentals to architecture, runnable code, verification steps, and voice narration.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Creator AI dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="mentor-track-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Platform Track
              </label>
              <select
                id="mentor-track-select"
                value={trackId}
                onChange={(e) => setTrackId(e.target.value as PlatformTrackId)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {tracks.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Explanation Depth
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {(['fundamentals', 'production', 'architecture'] as DepthLevel[]).map(
                  (lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDepth(lvl)}
                      className={`py-1.5 text-xs font-medium capitalize rounded-md transition-colors ${
                        depth === lvl
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {lvl}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="mentor-prompt-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              What do you want to build, debug, or architect?
            </label>
            <textarea
              id="mentor-prompt-input"
              rows={4}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Example: Build a SwiftUI offline-first task manager using SwiftData and @Observable with XCTest verification..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Quick starter topics
            </div>
            <div className="flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setTrackId(item.trackId);
                    setPrompt(item.prompt);
                    setError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-60"
            >
              {submitting ? 'Generating Studio Guide...' : 'Generate Lesson'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
