import { useEffect, useMemo, useState } from 'react';
import { CURATED_LESSONS, PLATFORM_TRACKS } from './data/curriculum';
import type {
  MentorLesson,
  TrackCategory,
  VoiceSettings,
} from './types/mentor';
import { filterTracksAndLessons } from './utils/mentorLogic';
import { TopBar, type StudioViewMode } from './components/TopBar';
import { TrackSidebar } from './components/TrackSidebar';
import { LessonWorkspace } from './components/LessonWorkspace';
import { VoiceStudioPanel } from './components/VoiceStudioPanel';
import { AskMentorModal } from './components/AskMentorModal';

const STORAGE_KEYS = {
  theme: 'creator-ai-theme',
  customLessons: 'creator-ai-custom-lessons',
  savedIds: 'creator-ai-saved-ids',
  checkedSteps: 'creator-ai-checked-steps',
  voiceSettings: 'creator-ai-voice-settings',
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  const [customLessons, setCustomLessons] = useState<MentorLesson[]>(() =>
    loadJsonStorage<MentorLesson[]>(STORAGE_KEYS.customLessons, [])
  );
  const [savedLessonIds, setSavedLessonIds] = useState<string[]>(() =>
    loadJsonStorage<string[]>(STORAGE_KEYS.savedIds, [
      'ios-swiftui-mvvm-starter',
      'android-compose-m3-template',
    ])
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() =>
    loadJsonStorage<Record<string, boolean>>(STORAGE_KEYS.checkedSteps, {})
  );
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() =>
    loadJsonStorage<VoiceSettings>(STORAGE_KEYS.voiceSettings, {
      persona: 'Kore',
      rate: 1.0,
      autoModulate: true,
      engine: 'gemini',
    })
  );

  const [activeNav, setActiveNav] = useState<StudioViewMode>('flagship');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TrackCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    CURATED_LESSONS[0].id
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

  const allLessons = useMemo(
    () => [...customLessons, ...CURATED_LESSONS],
    [customLessons]
  );

  const { tracks: visibleTracks, lessons: visibleLessons } = useMemo(
    () =>
      filterTracksAndLessons(PLATFORM_TRACKS, allLessons, {
        category: categoryFilter,
        query: searchQuery,
      }),
    [allLessons, categoryFilter, searchQuery]
  );

  const activeLesson = useMemo(() => {
    return (
      allLessons.find((l) => l.id === selectedLessonId) ||
      visibleLessons[0] ||
      CURATED_LESSONS[0]
    );
  }, [allLessons, selectedLessonId, visibleLessons]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.customLessons,
        JSON.stringify(customLessons)
      );
    } catch {
      // Ignore storage errors
    }
  }, [customLessons]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.savedIds,
        JSON.stringify(savedLessonIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [savedLessonIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.checkedSteps,
        JSON.stringify(checkedSteps)
      );
    } catch {
      // Ignore storage errors
    }
  }, [checkedSteps]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.voiceSettings,
        JSON.stringify(voiceSettings)
      );
    } catch {
      // Ignore storage errors
    }
  }, [voiceSettings]);

  const handleSelectNav = (mode: StudioViewMode) => {
    setActiveNav(mode);
    if (mode === 'flagship') {
      setCategoryFilter('flagship');
      const firstFlagship = allLessons.find(
        (l) => l.trackId === 'ios' || l.trackId === 'android'
      );
      if (firstFlagship) setSelectedLessonId(firstFlagship.id);
    } else if (mode === 'all') {
      setCategoryFilter('all');
    } else if (mode === 'saved') {
      setCategoryFilter('all');
    } else if (mode === 'voice') {
      setVoicePanelOpen(true);
    }
  };

  const handleToggleSave = (lessonId: string) => {
    setSavedLessonIds((prev) =>
      prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId]
    );
  };

  const handleToggleStep = (stepId: string) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  const handleLessonCreated = (lesson: MentorLesson) => {
    setCustomLessons((prev) => [lesson, ...prev]);
    setSavedLessonIds((prev) =>
      prev.includes(lesson.id) ? prev : [lesson.id, ...prev]
    );
    setCategoryFilter('all');
    setSearchQuery('');
    setActiveNav('all');
    setSelectedLessonId(lesson.id);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <TopBar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        onOpenComposer={() => setComposerOpen(true)}
        onToggleMobileMenu={() => setMobileSidebarOpen(true)}
      />

      <main className="flex-1 flex flex-col xl:flex-row">
        <div className="flex flex-1 min-w-0">
          <TrackSidebar
            tracks={visibleTracks}
            lessons={visibleLessons}
            selectedLessonId={activeLesson.id}
            categoryFilter={categoryFilter}
            searchQuery={searchQuery}
            savedLessonIds={savedLessonIds}
            showSavedOnly={activeNav === 'saved'}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onSelectCategory={(cat) => {
              setCategoryFilter(cat);
              if (activeNav === 'saved') setActiveNav('all');
            }}
            onSearchChange={setSearchQuery}
            onSelectLesson={(id) => setSelectedLessonId(id)}
          />

          <LessonWorkspace
            lesson={activeLesson}
            isDark={isDark}
            isSaved={savedLessonIds.includes(activeLesson.id)}
            checkedSteps={checkedSteps}
            isVoiceActive={isVoiceActive}
            onToggleTheme={() => setIsDark((d) => !d)}
            onToggleSave={handleToggleSave}
            onToggleStep={handleToggleStep}
            onStartReadAloud={() => setVoicePanelOpen((open) => !open)}
          />
        </div>

        <VoiceStudioPanel
          lesson={activeLesson}
          settings={voiceSettings}
          isOpen={voicePanelOpen}
          onUpdateSettings={setVoiceSettings}
          onActiveChange={setIsVoiceActive}
          onClose={() => setVoicePanelOpen(false)}
        />
      </main>

      <AskMentorModal
        isOpen={composerOpen}
        tracks={PLATFORM_TRACKS}
        initialTrackId={activeLesson.trackId}
        onClose={() => setComposerOpen(false)}
        onLessonCreated={handleLessonCreated}
      />
    </div>
  );
}
