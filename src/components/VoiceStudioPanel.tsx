import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type {
  MentorLesson,
  VoicePersona,
  VoiceSettings,
} from '../types/mentor';
import { buildVoiceSegments } from '../utils/mentorLogic';

interface VoiceStudioPanelProps {
  lesson: MentorLesson;
  settings: VoiceSettings;
  isOpen: boolean;
  onUpdateSettings: (next: VoiceSettings) => void;
  onActiveChange: (active: boolean) => void;
  onClose: () => void;
}

const PERSONAS: { id: VoicePersona; description: string }[] = [
  { id: 'Kore', description: 'Balanced' },
  { id: 'Puck', description: 'Energetic' },
  { id: 'Charon', description: 'Calm' },
  { id: 'Fenrir', description: 'Steady' },
  { id: 'Zephyr', description: 'Clear' },
];

const RATES = [0.9, 1.0, 1.15, 1.3];

export function VoiceStudioPanel({
  lesson,
  settings,
  isOpen,
  onUpdateSettings,
  onActiveChange,
  onClose,
}: VoiceStudioPanelProps) {
  const segments = useMemo(() => buildVoiceSegments(lesson), [lesson]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playbackState, setPlaybackState] = useState<
    'idle' | 'loading' | 'playing' | 'paused'
  >('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const playbackSessionRef = useRef(0);

  const stopPlayback = () => {
    playbackSessionRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setPlaybackState('idle');
    onActiveChange(false);
  };

  useEffect(() => {
    setCurrentIndex(0);
    stopPlayback();
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  useEffect(() => {
    return () => {
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playSegment = async (index: number) => {
    if (index < 0 || index >= segments.length) {
      stopPlayback();
      return;
    }

    stopPlayback();
    const session = playbackSessionRef.current;
    const segment = segments[index];
    setCurrentIndex(index);
    setErrorMsg(null);
    onActiveChange(true);

    const modulatedRate = settings.autoModulate
      ? Number((settings.rate * segment.rateMultiplier).toFixed(2))
      : settings.rate;

    if (settings.engine === 'browser') {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setErrorMsg('Browser speech synthesis is unavailable in this environment.');
        setPlaybackState('idle');
        onActiveChange(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(segment.text);
      utterance.rate = Math.min(2, Math.max(0.6, modulatedRate));
      utterance.pitch = settings.autoModulate ? segment.pitch : 1.0;

      utterance.onstart = () => {
        if (playbackSessionRef.current !== session) return;
        setPlaybackState('playing');
      };

      utterance.onend = () => {
        if (playbackSessionRef.current !== session) return;
        if (index + 1 < segments.length) {
          window.setTimeout(() => {
            if (playbackSessionRef.current === session) {
              void playSegment(index + 1);
            }
          }, segment.pauseMs);
        } else {
          setPlaybackState('idle');
          onActiveChange(false);
        }
      };

      utterance.onerror = () => {
        if (playbackSessionRef.current !== session) return;
        setPlaybackState('idle');
        onActiveChange(false);
      };

      setPlaybackState('playing');
      window.speechSynthesis.speak(utterance);
      return;
    }

    // Gemini TTS engine via /api/tts
    setPlaybackState('loading');
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: segment.text,
          voice: settings.persona,
          style: settings.autoModulate
            ? segment.speechStyle
            : 'Clear, steady instructional narrator',
        }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };

      if (!response.ok || !data.audioBase64) {
        throw new Error(
          data.error || 'Gemini voice synthesis failed. Try Browser Voice.'
        );
      }

      if (playbackSessionRef.current !== session) return;

      const audio = new Audio(
        `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
      );
      audio.playbackRate = modulatedRate;
      audioRef.current = audio;

      audio.onended = () => {
        if (playbackSessionRef.current !== session) return;
        if (index + 1 < segments.length) {
          window.setTimeout(() => {
            if (playbackSessionRef.current === session) {
              void playSegment(index + 1);
            }
          }, segment.pauseMs);
        } else {
          setPlaybackState('idle');
          onActiveChange(false);
        }
      };

      audio.onerror = () => {
        if (playbackSessionRef.current !== session) return;
        setErrorMsg('Unable to play synthesized audio clip.');
        setPlaybackState('idle');
        onActiveChange(false);
      };

      await audio.play();
      if (playbackSessionRef.current === session) {
        setPlaybackState('playing');
      }
    } catch (err: unknown) {
      if (controller.signal.aborted || playbackSessionRef.current !== session) {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to generate voice audio.';
      setErrorMsg(message);
      setPlaybackState('idle');
      onActiveChange(false);
    }
  };

  const handlePlayPause = () => {
    if (playbackState === 'playing') {
      if (settings.engine === 'gemini' && audioRef.current) {
        audioRef.current.pause();
        setPlaybackState('paused');
      } else if (
        settings.engine === 'browser' &&
        'speechSynthesis' in window
      ) {
        window.speechSynthesis.pause();
        setPlaybackState('paused');
      }
      return;
    }

    if (playbackState === 'paused') {
      if (settings.engine === 'gemini' && audioRef.current) {
        void audioRef.current.play();
        setPlaybackState('playing');
      } else if (
        settings.engine === 'browser' &&
        'speechSynthesis' in window
      ) {
        window.speechSynthesis.resume();
        setPlaybackState('playing');
      }
      return;
    }

    void playSegment(currentIndex);
  };

  if (!isOpen) return null;

  const activeSegment = segments[currentIndex] || segments[0];

  return (
    <aside
      aria-label="Voice modulation and read-aloud studio"
      className="w-full xl:w-96 shrink-0 border-t xl:border-t-0 xl:border-l border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/80 flex flex-col xl:h-[calc(100vh-3.5rem)] xl:sticky xl:top-14"
    >
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Voice Read-Aloud Studio
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close voice studio"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-5 overflow-y-auto flex-1">
        {/* Engine & Modulation Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Speech Engine</span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {segments.length} modulated segments
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Select voice engine"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800"
          >
            <button
              role="tab"
              type="button"
              aria-selected={settings.engine === 'gemini'}
              onClick={() =>
                onUpdateSettings({ ...settings, engine: 'gemini' })
              }
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors ${
                settings.engine === 'gemini'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Gemini Studio TTS
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={settings.engine === 'browser'}
              onClick={() =>
                onUpdateSettings({ ...settings, engine: 'browser' })
              }
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors ${
                settings.engine === 'browser'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Browser Speech
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="voice-persona-select"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Voice Persona
              </label>
              <select
                id="voice-persona-select"
                value={settings.persona}
                disabled={settings.engine !== 'gemini'}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    persona: e.target.value as VoicePersona,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-50"
              >
                {PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} ({p.description})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="voice-rate-select"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Base Cadence
              </label>
              <select
                id="voice-rate-select"
                value={settings.rate}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    rate: Number(e.target.value),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 tabular-nums"
              >
                {RATES.map((r) => (
                  <option key={r} value={r}>
                    {r.toFixed(2)}x speed
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
            <span className="text-xs text-slate-700 dark:text-slate-300">
              Auto-modulate cadence for code & verification
            </span>
            <input
              type="checkbox"
              checked={settings.autoModulate}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  autoModulate: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
            />
          </label>
        </div>

        {/* Transport Controls */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-blue-600 dark:text-blue-400">
              {activeSegment?.sectionLabel}
            </span>
            <span>
              {currentIndex + 1} / {segments.length}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 line-clamp-3">
            {activeSegment?.text}
          </p>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void playSegment(Math.max(0, currentIndex - 1))}
                disabled={currentIndex === 0}
                aria-label="Previous spoken section"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handlePlayPause}
                disabled={playbackState === 'loading'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors disabled:opacity-60"
              >
                {playbackState === 'playing' ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : playbackState === 'loading' ? (
                  <span>Synthesizing...</span>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{playbackState === 'paused' ? 'Resume' : 'Play'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  void playSegment(
                    Math.min(segments.length - 1, currentIndex + 1)
                  )
                }
                disabled={currentIndex >= segments.length - 1}
                aria-label="Next spoken section"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={stopPlayback}
              disabled={playbackState === 'idle'}
              aria-label="Stop playback"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200 space-y-2"
            >
              <p>{errorMsg}</p>
              {settings.engine === 'gemini' && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ ...settings, engine: 'browser' });
                    setErrorMsg(null);
                  }}
                  className="font-medium underline hover:no-underline"
                >
                  Switch to Browser Speech Synthesis
                </button>
              )}
            </div>
          )}
        </div>

        {/* Modulated Cue List */}
        <div className="space-y-2">
          <h3 className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Modulated Narration Queue
          </h3>
          <ul className="space-y-1.5">
            {segments.map((seg, idx) => {
              const isCurrent = idx === currentIndex;
              return (
                <li key={seg.id}>
                  <button
                    type="button"
                    onClick={() => void playSegment(idx)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      isCurrent
                        ? 'bg-white dark:bg-slate-950 border-blue-200 dark:border-blue-900 text-slate-900 dark:text-slate-100'
                        : 'bg-transparent border-slate-200/70 dark:border-slate-800/70 text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-medium tabular-nums">
                      <span
                        className={
                          isCurrent
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {seg.sectionLabel}
                      </span>
                      <span>
                        {seg.rateMultiplier.toFixed(2)}x cadence
                      </span>
                    </div>
                    <p className="mt-1 text-xs line-clamp-2 leading-relaxed">
                      {seg.text}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
}
