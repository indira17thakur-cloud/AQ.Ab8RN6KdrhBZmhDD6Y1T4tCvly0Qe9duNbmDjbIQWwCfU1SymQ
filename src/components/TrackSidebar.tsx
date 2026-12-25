import { Search, X } from 'lucide-react';
import type { MentorLesson, PlatformTrack, TrackCategory } from '../types/mentor';

interface TrackSidebarProps {
  tracks: PlatformTrack[];
  lessons: MentorLesson[];
  selectedLessonId: string;
  categoryFilter: 'all' | TrackCategory;
  searchQuery: string;
  savedLessonIds: string[];
  showSavedOnly: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectCategory: (category: 'all' | TrackCategory) => void;
  onSearchChange: (query: string) => void;
  onSelectLesson: (lessonId: string) => void;
}

const CATEGORY_TABS: { id: 'all' | TrackCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'flagship', label: 'Flagship' },
  { id: 'core', label: 'Core' },
  { id: 'hardware', label: 'Hardware' },
];

export function TrackSidebar({
  tracks,
  lessons,
  selectedLessonId,
  categoryFilter,
  searchQuery,
  savedLessonIds,
  showSavedOnly,
  mobileOpen,
  onCloseMobile,
  onSelectCategory,
  onSearchChange,
  onSelectLesson,
}: TrackSidebarProps) {
  const visibleLessons = showSavedOnly
    ? lessons.filter((l) => savedLessonIds.includes(l.id))
    : lessons;

  const content = (
    <div className="flex flex-col h-full bg-slate-50/80 dark:bg-slate-900/70 border-r border-slate-200 dark:border-slate-800">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between lg:hidden">
          <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Tracks & Lessons
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close curriculum navigator"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <label htmlFor="track-search" className="sr-only">
            Search languages, platforms, or lessons
          </label>
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            id="track-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search Swift, Compose, Mojo..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter curriculum by track tier"
          className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectCategory(tab.id)}
                className={`py-1.5 px-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors duration-150 ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        {tracks.length === 0 || visibleLessons.length === 0 ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {showSavedOnly
                ? 'No saved lessons yet'
                : 'No matching tracks found'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {showSavedOnly
                ? 'Bookmark any lesson or generate a custom topic with Ask Mentor.'
                : 'Try clearing the search box or switching back to All tracks.'}
            </p>
          </div>
        ) : (
          tracks.map((track) => {
            const trackLessons = visibleLessons.filter(
              (l) => l.trackId === track.id
            );
            if (trackLessons.length === 0) return null;

            return (
              <section key={track.id} className="space-y-1.5">
                <div className="px-2 flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {track.name}
                  </h2>
                  {track.category === 'flagship' && (
                    <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 shrink-0">
                      Flagship
                    </span>
                  )}
                </div>

                <p className="px-2 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {track.languages}
                </p>

                <ul className="space-y-1 pt-1">
                  {trackLessons.map((lesson) => {
                    const isSelected = lesson.id === selectedLessonId;
                    const isSaved = savedLessonIds.includes(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson.id);
                            onCloseMobile();
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                            isSelected
                              ? 'bg-white dark:bg-slate-950 border-blue-200 dark:border-blue-900/70 text-slate-900 dark:text-slate-100'
                              : 'bg-transparent border-transparent hover:bg-white/70 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="text-sm font-medium leading-snug line-clamp-2">
                            {lesson.title}
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span className="capitalize">{lesson.depth}</span>
                            <span aria-hidden="true">·</span>
                            <span>{lesson.estimatedMinutes} min</span>
                            {isSaved && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-blue-600 dark:text-blue-400 font-medium">
                                  Saved
                                </span>
                              </>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent navigator */}
      <aside
        aria-label="Curriculum tracks and lessons"
        className="hidden lg:block w-72 shrink-0 h-[calc(100vh-3.5rem)] sticky top-14"
      >
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile curriculum navigator"
            className="relative z-10 w-80 max-w-[85vw] h-full"
          >
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
