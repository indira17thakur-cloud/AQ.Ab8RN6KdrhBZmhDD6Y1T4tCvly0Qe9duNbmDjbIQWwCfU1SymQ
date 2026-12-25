import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  FolderTree,
  Moon,
  Sun,
  Volume2,
} from 'lucide-react';
import type { MentorLesson } from '../types/mentor';
import { calculateVerificationProgress } from '../utils/mentorLogic';

interface LessonWorkspaceProps {
  lesson: MentorLesson;
  isDark: boolean;
  isSaved: boolean;
  checkedSteps: Record<string, boolean>;
  isVoiceActive: boolean;
  onToggleTheme: () => void;
  onToggleSave: (lessonId: string) => void;
  onToggleStep: (stepId: string) => void;
  onStartReadAloud: () => void;
}

export function LessonWorkspace({
  lesson,
  isDark,
  isSaved,
  checkedSteps,
  isVoiceActive,
  onToggleTheme,
  onToggleSave,
  onToggleStep,
  onStartReadAloud,
}: LessonWorkspaceProps) {
  const [activeCodeIndex, setActiveCodeIndex] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const safeCodeIndex =
    activeCodeIndex < lesson.codeExamples.length ? activeCodeIndex : 0;
  const activeExample = lesson.codeExamples[safeCodeIndex];
  const progress = calculateVerificationProgress(lesson, checkedSteps);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="flex-1 min-w-0">
      {/* Workspace Action Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-5 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {lesson.platformLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{lesson.depth}</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.estimatedMinutes} min studio guide</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onStartReadAloud}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              isVoiceActive
                ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{isVoiceActive ? 'Reading Aloud' : 'Read Aloud'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(lesson.id)}
            aria-pressed={isSaved}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              isSaved
                ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isSaved ? 'Saved' : 'Save Note'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Lesson Canvas */}
      <div className="max-w-5xl mx-auto px-5 lg:px-8 py-8 space-y-10">
        {/* Hero Title */}
        <section className="space-y-3">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            {lesson.title}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {lesson.subtitle}
          </p>
        </section>

        {/* Project Structure (when present) */}
        {lesson.projectStructure && lesson.projectStructure.length > 0 && (
          <section
            aria-labelledby="project-structure-heading"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
              <FolderTree className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2
                id="project-structure-heading"
                className="font-display text-sm font-semibold"
              >
                Project Directory Layout
              </h2>
            </div>
            <pre className="font-mono text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-300 overflow-x-auto">
              {lesson.projectStructure.join('\n')}
            </pre>
          </section>
        )}

        {/* 01. Fundamentals & 02. Architecture Split */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                01. Fundamentals
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {lesson.fundamentals.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {lesson.fundamentals.summary}
              </p>
            </div>
            <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              {lesson.fundamentals.keyPoints.map((point, index) => (
                <li
                  key={index}
                  className="text-sm text-slate-700 dark:text-slate-300 flex items-start gap-2.5"
                >
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                02. Architecture
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {lesson.architecture.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {lesson.architecture.summary}
              </p>
            </div>
            <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              {lesson.architecture.keyPoints.map((point, index) => (
                <li
                  key={index}
                  className="text-sm text-slate-700 dark:text-slate-300 flex items-start gap-2.5"
                >
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        </section>

        {/* 03. Runnable Code Implementation */}
        {lesson.codeExamples.length > 0 && activeExample && (
          <section aria-labelledby="code-section-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  03. Runnable Implementation
                </div>
                <h2
                  id="code-section-heading"
                  className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100"
                >
                  Source Files & Voice-Ready Walkthrough
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {lesson.codeExamples.length}{' '}
                {lesson.codeExamples.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950 text-slate-100">
              {/* File Tabs */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900 border-b border-slate-800 overflow-x-auto">
                <div
                  role="tablist"
                  aria-label="Source code files"
                  className="flex items-center gap-1"
                >
                  {lesson.codeExamples.map((example, idx) => {
                    const active = idx === safeCodeIndex;
                    return (
                      <button
                        key={example.filename}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => setActiveCodeIndex(idx)}
                        className={`px-3 py-1.5 rounded-md font-mono text-xs whitespace-nowrap shrink-0 transition-colors duration-150 ${
                          active
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                        }`}
                      >
                        {example.filename}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(activeExample.code, `code-${activeExample.filename}`)
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                >
                  {copiedKey === `code-${activeExample.filename}` ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* File Explanation Subheader */}
              <div className="px-4 py-2.5 bg-slate-900/50 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>{activeExample.explanation}</span>
                <span className="font-mono text-slate-400 uppercase">
                  {activeExample.language}
                </span>
              </div>

              {/* Code Lines */}
              <div className="overflow-x-auto p-4 max-h-[540px] overflow-y-auto">
                <table className="w-full border-collapse font-mono text-[13px] leading-6">
                  <tbody>
                    {activeExample.code.split('\n').map((line, lineIdx) => (
                      <tr key={lineIdx} className="hover:bg-slate-900/60">
                        <td className="select-none pr-4 text-right text-slate-600 w-10 align-top tabular-nums">
                          {lineIdx + 1}
                        </td>
                        <td className="whitespace-pre text-slate-100">
                          {line || ' '}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* 04. Verification Steps */}
        <section aria-labelledby="verification-heading" className="space-y-4 pb-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                04. Verification Checklist
              </div>
              <h2
                id="verification-heading"
                className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100"
              >
                Build, Run & Confirm Behavior
              </h2>
            </div>

            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
              {progress.completed} of {progress.total} verified ({progress.percent}%)
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
            {lesson.verificationSteps.map((step, idx) => {
              const checked = Boolean(checkedSteps[step.id]);
              return (
                <div
                  key={step.id}
                  className="p-4 sm:p-5 flex items-start gap-4 transition-colors"
                >
                  <input
                    id={`verify-${step.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleStep(step.id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600 cursor-pointer"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <label
                      htmlFor={`verify-${step.id}`}
                      className={`block text-sm font-medium cursor-pointer ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {idx + 1}. {step.step}
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      <code className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 break-all">
                        {step.commandOrAction}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(step.commandOrAction, `cmd-${step.id}`)
                        }
                        className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                      >
                        {copiedKey === `cmd-${step.id}` ? 'Copied' : 'Copy'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Expected: {step.expectedOutcome}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
