import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Heart, BookOpen, Award, GraduationCap, Flame, ArrowLeft, Lightbulb, Phone, RefreshCw } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import CourseCard from './components/CourseCard.jsx';
import CourseDetail from './components/CourseDetail.jsx';
import EmergencyHugModal from './components/EmergencyHugModal.jsx';
import EntertainmentModal from './components/EntertainmentModal.jsx';
import RewardsModal from './components/RewardsModal.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import ChatbotDrawer from './components/ChatbotDrawer.jsx';
import NotebookModal from './components/NotebookModal.jsx';
import VoiceNotesModal from './components/VoiceNotesModal.jsx';
import CloudSyncStatus from './components/CloudSyncStatus.jsx';
import { useCloudState, startCloudSync, ensureCloudSaved } from './services/cloudStore.js';
import { useVoiceNotes, uploadVoiceNote, deleteVoiceNote } from './services/voiceNotesService.js';
import FocusTimerModal from './components/FocusTimerModal.jsx';
import WelcomeLetterModal from './components/WelcomeLetterModal.jsx';
import GrowthTreeWidget from './components/GrowthTreeWidget.jsx';
import MasterScheduleModal from './components/MasterScheduleModal.jsx';
import ContactTarekModal from './components/ContactTarekModal.jsx';
import DirectMessages from './components/DirectMessages.jsx';
import LoveGateModal from './components/LoveGateModal.jsx';
import SmartAnnouncementModal from './components/SmartAnnouncementModal.jsx';
import HeroBanner from './components/HeroBanner.jsx';
import { INITIAL_COURSES } from './data/coursesData.js';
import { INITIAL_REWARDS, mergeRewards } from './data/rewardsData.js';
import { queueRewardPoints, submitRewardAction, flushRewardPoints } from './services/rewardsService.js';
import { LOVE_MESSAGES } from './data/loveMessagesData.js';
import { mergeDoctorCatalog, catalogAdditions } from './services/catalogService.js';
import { trackActivity, getAuditServerStatus, migrateLocalActivity } from './services/auditService.js';
import { sessionRevision, isCurrentSession, requireFreshLogin } from './services/sessionState.js';
import { initSessionTracker, setVisitorIdentity, getVisitorIdentity } from './services/activityTracker.js';
import { getPreferredTheme, applyTheme } from './services/themeService.js';
import { isAnnouncementSeen, markAnnouncementAsSeen } from './services/announcementService.js';
import { loadActiveExamSession } from './services/examProgressService.js';
import { clearPushKind } from './services/pushNotifications.js';

const STORAGE_KEY_COURSES = "shery_study_doctors_v2";
const LEGACY_STORAGE_KEY_COURSES = "shery_study_doctors_v1";
const STORAGE_KEY_POINTS = "shery_study_points_v2";
const STORAGE_KEY_POINTS_RESET = "shery_study_points_last_reset_v2";
const LEGACY_STORAGE_KEY_POINTS = "shery_study_points_v1";
const STORAGE_KEY_REWARDS = "shery_study_rewards_v1";
const STORAGE_KEY_NOTES = "shery_study_notes_v1";

const POINTS_RESET_INTERVAL_MS = 8 * 60 * 60 * 1000; // 8 hours in milliseconds

function formatTimeRemaining(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours} س و ${minutes} د`;
  }
  const seconds = totalSeconds % 60;
  return `${minutes} د و ${seconds} ث`;
}

function getInitialPoints() {
  try {
    const now = Date.now();
    const lastResetStr = localStorage.getItem(STORAGE_KEY_POINTS_RESET);
    const lastReset = lastResetStr ? Number(lastResetStr) : null;

    if (!lastReset || (now - lastReset) >= POINTS_RESET_INTERVAL_MS) {
      localStorage.setItem(STORAGE_KEY_POINTS, '0');
      localStorage.setItem(STORAGE_KEY_POINTS_RESET, now.toString());
      return 0;
    }

    const saved = localStorage.getItem(STORAGE_KEY_POINTS);
    return saved ? Math.max(0, Number(saved)) : 0;
  } catch {
    return 0;
  }
}

const INITIAL_NOTES = [];

export default function App() {
  // Load state from localStorage or initial seed
  const [courses, setCourses] = useCloudState('courses', () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COURSES) || localStorage.getItem(LEGACY_STORAGE_KEY_COURSES);
      return mergeDoctorCatalog(saved ? JSON.parse(saved) : null);
    } catch {
      return INITIAL_COURSES;
    }
  }, { legacyKeys: [STORAGE_KEY_COURSES, LEGACY_STORAGE_KEY_COURSES], adminOnly: true, serialize: catalogAdditions, restore: mergeDoctorCatalog });

  const [progressData, , progressSync] = useCloudState('progress', () => {
    const points = getInitialPoints();
    try { return { points, resetAt: Number(localStorage.getItem(STORAGE_KEY_POINTS_RESET)) || Date.now() }; }
    catch { return { points, resetAt: Date.now() }; }
  }, { legacyKeys: [STORAGE_KEY_POINTS] });
  const points = progressData.points;
  const cyclePending = useRef(false);
  const [rewardSyncError, setRewardSyncError] = useState('');
  useEffect(() => {
    const listener = event => setRewardSyncError(event.detail);
    window.addEventListener('shery:reward-sync', listener);
    return () => window.removeEventListener('shery:reward-sync', listener);
  }, []);

  const [timeUntilReset, setTimeUntilReset] = useState(() => {
    try {
      const now = Date.now();
      const lastReset = Number(localStorage.getItem(STORAGE_KEY_POINTS_RESET)) || now;
      const remaining = Math.max(0, (lastReset + POINTS_RESET_INTERVAL_MS) - now);
      return formatTimeRemaining(remaining);
    } catch {
      return '8 ساعات';
    }
  });

  const [rewards] = useCloudState('rewards', () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REWARDS);
      return saved ? JSON.parse(saved) : INITIAL_REWARDS;
    } catch {
      return INITIAL_REWARDS;
    }
  }, { legacyKeys: [STORAGE_KEY_REWARDS], restore: mergeRewards });

  const [notes, setNotes] = useCloudState('notes', () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_NOTES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(n => n?.id !== 'note-1' && n?.id !== 'note-2');
        }
      }
      return INITIAL_NOTES;
    } catch {
      return INITIAL_NOTES;
    }
  }, { legacyKeys: [STORAGE_KEY_NOTES] });

  const { notes: voiceNotes } = useVoiceNotes();

  // Navigation & Modals state
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [autoOpenExam, setAutoOpenExam] = useState(false);
  const [isHugOpen, setIsHugOpen] = useState(false);
  const [isEntertainmentOpen, setIsEntertainmentOpen] = useState(false);
  const [isRewardsOpen, setIsRewardsOpen] = useState(false);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [isVoiceNotesOpen, setIsVoiceNotesOpen] = useState(false);
  const [isFocusTimerOpen, setIsFocusTimerOpen] = useState(false);
  const [isWelcomeLetterOpen, setIsWelcomeLetterOpen] = useState(() => {
    return !localStorage.getItem('shery_welcome_letter_seen');
  });
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  useEffect(() => { if (isRewardsOpen) void clearPushKind('rewards'); }, [isRewardsOpen]);
  const [announcement] = useCloudState('announcement', () => {
    try { return JSON.parse(localStorage.getItem('shery_cached_announcement_v1') || 'null'); } catch { return null; }
  }, { legacyKeys: ['shery_cached_announcement_v1'], adminOnly: true });
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [isGateOpen, setIsGateOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    try { return !sessionStorage.getItem('shery_study_gate_unlocked'); } catch { return true; }
  });

  const [isDarkMode, setIsDarkMode] = useState(() => getPreferredTheme() === 'dark');

  useEffect(() => {
    applyTheme(isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(prev => !prev);
  const [loveMessageIndex, setLoveMessageIndex] = useState(() => {
    return Math.floor(Math.random() * LOVE_MESSAGES.length);
  });

  // Chatbot & Split View state
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [chatbotPrompt, setChatbotPrompt] = useState(null);
  const [isSplitView, setIsSplitView] = useState(false);
  const [activeLecture, setActiveLecture] = useState(null);
  const hasAutoResumedExamRef = useRef(false);

  useEffect(() => {
    const back = event => {
      // Click the existing close control so nested screens keep their own
      // confirmation and save behavior.
      const panels = [...document.querySelectorAll('.modal-backdrop, [role="dialog"][aria-modal="true"]')]
        .filter(panel => panel.getClientRects().length)
        .sort((a, b) => (Number(getComputedStyle(a.closest('.modal-backdrop') || a).zIndex) || 0) -
          (Number(getComputedStyle(b.closest('.modal-backdrop') || b).zIndex) || 0));
      const panel = panels.at(-1);
      if (panel) {
        const close = panel.querySelector('.modal-close, button[aria-label^="إغلاق"], button[title^="إغلاق"]');
        if (close) { event.preventDefault(); close.click(); }
        return;
      }
      if (isChatbotOpen) {
        event.preventDefault(); setIsChatbotOpen(false); setIsSplitView(false);
      } else if (selectedCourse) {
        event.preventDefault(); setSelectedCourse(null); setActiveLecture(null);
        setIsSplitView(false); setAutoOpenExam(false);
      }
    };
    window.addEventListener('shery:android-back', back);
    return () => window.removeEventListener('shery:android-back', back);
  }, [selectedCourse, isChatbotOpen]);

  // Restore any interrupted exam session automatically after unlock/reload
  useEffect(() => {
    if (isGateOpen || hasAutoResumedExamRef.current || selectedCourse) return;
    const savedExam = loadActiveExamSession();
    if (!savedExam?.doctorId || savedExam.examState !== 'running') return;
    const targetCourse = courses.find(c => c.id === savedExam.doctorId);
    if (!targetCourse) return;
    hasAutoResumedExamRef.current = true;
    const targetLecture = targetCourse.lectures?.find(l => l.id === savedExam.lectureId) || targetCourse.lectures?.[0] || null;
    setSelectedCourse(targetCourse);
    setActiveLecture(targetLecture);
    setAutoOpenExam(true);
  }, [isGateOpen, courses, selectedCourse]);

  // Check for smart platform announcement when gate is unlocked
  useEffect(() => {
    const openNotification = () => {
      if (isGateOpen) return;
      const kind = sessionStorage.getItem('toty_pending_notification');
      if (!kind) return;
      sessionStorage.removeItem('toty_pending_notification');
      if (kind === 'messages') setIsMessagesOpen(true);
      else if (kind === 'announcement') setIsAnnouncementOpen(true);
      else if (kind === 'voices') setIsVoiceNotesOpen(true);
      else if (kind === 'rewards') setIsRewardsOpen(true);
    };
    window.addEventListener('shery:notification-open', openNotification);
    openNotification();
    return () => window.removeEventListener('shery:notification-open', openNotification);
  }, [isGateOpen]);

  useEffect(() => {
    if (isGateOpen) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('messages') === 'open') {
      setIsMessagesOpen(true);
      url.searchParams.delete('messages');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }, [isGateOpen]);
  useEffect(() => {
    if (isGateOpen) return;
    if (!announcement?.id || !announcement.headline || !announcement.message || isAnnouncementSeen(announcement.id)) return;
    const timer = setTimeout(() => setIsAnnouncementOpen(true), 800);
    return () => clearTimeout(timer);
  }, [isGateOpen, announcement?.id]);

  // Keep touch scrolling inside the active dialog or floating conversation.
  const hasOverlay = isGateOpen || isAnnouncementOpen || isHugOpen || isEntertainmentOpen || isRewardsOpen ||
    isNotebookOpen || isVoiceNotesOpen || isFocusTimerOpen || isWelcomeLetterOpen || isScheduleOpen || isAdminOpen || isContactOpen ||
    isMessagesOpen || (isChatbotOpen && !isSplitView);

  useEffect(() => {
    if (!hasOverlay) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const viewport = window.visualViewport;
    const rootStyle = document.documentElement.style;
    const heightProperty = '--study-viewport-height';
    const topProperty = '--study-viewport-top';
    const previousHeight = rootStyle.getPropertyValue(heightProperty);
    const previousTop = rootStyle.getPropertyValue(topProperty);
    const resizeOverlay = () => {
      if (!viewport) return;
      rootStyle.setProperty(heightProperty, `${viewport.height}px`);
      rootStyle.setProperty(topProperty, `${viewport.offsetTop}px`);
    };
    resizeOverlay();
    viewport?.addEventListener('resize', resizeOverlay);
    viewport?.addEventListener('scroll', resizeOverlay);
    return () => {
      document.body.style.overflow = previousOverflow;
      viewport?.removeEventListener('resize', resizeOverlay);
      viewport?.removeEventListener('scroll', resizeOverlay);
      if (previousHeight) rootStyle.setProperty(heightProperty, previousHeight);
      else rootStyle.removeProperty(heightProperty);
      if (previousTop) rootStyle.setProperty(topProperty, previousTop);
      else rootStyle.removeProperty(topProperty);
    };
  }, [hasOverlay]);

  useEffect(() => {
    const requireLogin = () => setIsGateOpen(true);
    window.addEventListener('shery:auth-required', requireLogin);
    return () => window.removeEventListener('shery:auth-required', requireLogin);
  }, []);

  useEffect(() => {
    let active = true;
    const ready = event => { void startCloudSync(event.detail); migrateLocalActivity(); };
    const resume = async () => {
      if (isGateOpen) return;
      const revision = sessionRevision();
      try {
        const status = await getAuditServerStatus();
        if (!active || !isCurrentSession(revision)) return;
        if (status.sessionAuthenticated) { await startCloudSync(status.visitor); migrateLocalActivity(); }
        else requireFreshLogin(revision);
      } catch { /* Cached study material stays available; pending writes stay local. */ }
    };
    const online = () => { void resume(); };
    window.addEventListener('shery:session-ready', ready);
    window.addEventListener('online', online);
    window.addEventListener('focus', online);
    void resume();
    return () => { active = false; window.removeEventListener('shery:session-ready', ready); window.removeEventListener('online', online); window.removeEventListener('focus', online); };
  }, [isGateOpen]);

  // Start activity tracking only after a visitor has entered the study area.
  useEffect(() => {
    if (isGateOpen) return;
    let cleanup, identity;
    const start = event => {
      const visitor = event?.detail;
      if (visitor?.id) {
        setVisitorIdentity({ ...visitor, label: visitor.role === 'tarek' ? 'الباشمهندس طارق' : 'دكتورة شيرين' });
        if (identity === visitor.id && cleanup) return;
        identity = visitor.id;
      }
      cleanup?.();
      cleanup = initSessionTracker();
    };
    start({ detail: getVisitorIdentity() });
    window.addEventListener('shery:cloud-ready', start);
    return () => { window.removeEventListener('shery:cloud-ready', start); cleanup?.(); };
  }, [isGateOpen]);

  // Automatic 8-hour points reset and countdown updater
  useEffect(() => {
    const updatePointsCycle = () => {
      try {
        const now = Date.now();
        const lastReset = progressData.resetAt || now;
        const elapsed = now - lastReset;

        if (elapsed >= POINTS_RESET_INTERVAL_MS && progressSync.hydrated) {
          // 8 hours cycle completed! Reset points to 0
          if (!cyclePending.current) {
            cyclePending.current = true;
            void submitRewardAction({ action: 'cycle', id: crypto.randomUUID() })
              .catch(error => setRewardSyncError(error.message))
              .finally(() => { cyclePending.current = false; });
          }
          setTimeUntilReset(formatTimeRemaining(POINTS_RESET_INTERVAL_MS));
        } else {
          const remaining = POINTS_RESET_INTERVAL_MS - elapsed;
          setTimeUntilReset(formatTimeRemaining(remaining));
        }
      } catch (e) {
        console.error("Points cycle error:", e);
      }
    };

    updatePointsCycle();
    const interval = setInterval(updatePointsCycle, 10000); // sync every 10 seconds

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        updatePointsCycle();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [progressData.resetAt, progressSync.hydrated]);

  // Points handlers
  const handleEarnPoints = (amount, source, context = {}) => {
    queueRewardPoints(amount, source, context);
  };

  const handleManualResetPoints = () => {
    void submitRewardAction({ action: 'reset', id: crypto.randomUUID() }).catch(error => setRewardSyncError(error.message));
  };

  const handleClaimReward = (rewardId, id) => submitRewardAction({ action: 'claim', rewardId, id });

  // Notes handlers
  const handleAddNote = (newNote) => {
    trackActivity("note", { action: "add", note: newNote });
    setNotes((prev) => [newNote, ...prev]);
  };

  const handleDeleteNote = (noteId) => {
    trackActivity("note", { action: "delete", noteId, title: notes.find(note => note.id === noteId)?.title });
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  // Server confirmation is required before a recording is published.
  const handleAddVoiceNote = newNote => uploadVoiceNote(newNote, newNote.file, newNote.onProgress);
  const handleDeleteVoiceNote = id => deleteVoiceNote(id);

  // Chatbot helpers
  const handleAskChatbot = (promptText) => {
    setChatbotPrompt(promptText);
    setIsChatbotOpen(true);
  };

  const handleToggleSplitView = () => {
    setIsSplitView((prev) => {
      const next = !prev;
      if (next) setIsChatbotOpen(true);
      return next;
    });
  };

  // Admin content handlers
  const handleAddLecture = (courseId, lecture) => {
    trackActivity("action", { action: "file_added", doctorId: courseId, file: lecture });
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id === courseId) {
          const updated = {
            ...c,
            lectures: [lecture, ...(c.lectures || [])]
          };
          if (selectedCourse?.id === courseId) setSelectedCourse(updated);
          return updated;
        }
        return c;
      })
    );
    return ensureCloudSaved('courses');
  };

  const handleAddQuestions = (courseId, newQuestions) => {
    trackActivity("action", { action: "questions_added", doctorId: courseId, questions: newQuestions });
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id === courseId) {
          const updated = {
            ...c,
            questions: [...(c.questions || []), ...newQuestions]
          };
          if (selectedCourse?.id === courseId) setSelectedCourse(updated);
          return updated;
        }
        return c;
      })
    );
    return ensureCloudSaved('courses');
  };

  const handleAddSummary = (courseId, summary) => {
    trackActivity("action", { action: "summary_added", doctorId: courseId, summary });
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id === courseId) {
          const updated = {
            ...c,
            summaries: [summary, ...(c.summaries || [])]
          };
          if (selectedCourse?.id === courseId) setSelectedCourse(updated);
          return updated;
        }
        return c;
      })
    );
    return ensureCloudSaved('courses');
  };

  const handleAddFlashcard = (courseId, flashcard) => {
    trackActivity("action", { action: "flashcard_added", doctorId: courseId, flashcard });
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id === courseId) {
          const updated = {
            ...c,
            flashcards: [flashcard, ...(c.flashcards || [])]
          };
          if (selectedCourse?.id === courseId) setSelectedCourse(updated);
          return updated;
        }
        return c;
      })
    );
    return ensureCloudSaved('courses');
  };

  return (
    <div className="app-shell min-h-screen bg-gradient-to-b from-rose-50/70 via-pink-50/30 to-white dark:from-slate-950 dark:via-purple-950/40 dark:to-slate-950 text-slate-800 dark:text-slate-100 pb-20 selection:bg-pink-200 dark:selection:bg-pink-900 transition-colors duration-300">

      {/* Top Navigation */}
      <CloudSyncStatus visible={!isGateOpen} />
      <Navbar
        points={points}
        notesCount={notes.length}
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
        onOpenRewards={() => setIsRewardsOpen(true)}
        onOpenEntertainment={() => setIsEntertainmentOpen(true)}
        onOpenEmergencyHug={() => setIsHugOpen(true)}
        onOpenNotebook={() => setIsNotebookOpen(true)}
        onOpenVoiceNotes={() => setIsVoiceNotesOpen(true)}
        onOpenFocusTimer={() => setIsFocusTimerOpen(true)}
        onOpenSchedule={() => setIsScheduleOpen(true)}
        onOpenWelcomeLetter={() => setIsWelcomeLetterOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenContact={() => setIsContactOpen(true)}
        hasAnnouncement={Boolean(announcement)}
        onOpenAnnouncement={() => setIsAnnouncementOpen(true)}
        onGoHome={() => {
          setActiveLecture(null);
          setSelectedCourse(null);
          setIsSplitView(false);
        }}
        activeView={selectedCourse ? 'detail' : 'home'}
      />

      {/* Main Content Area */}
      <div className={`study-workspace ${isSplitView ? 'study-workspace--split' : ''}`}>
        <main id="study-content" className="study-content w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-8">
          {!selectedCourse ? (
            /* HOME SCREEN: HERO & COURSES GRID */
            <div className="space-y-8 animate-fadeIn">

              {/* Romantic & Supportive Hero Banner matching user design */}
              <HeroBanner
                loveMessage={LOVE_MESSAGES[loveMessageIndex]}
                onRefreshLoveMessage={() => setLoveMessageIndex((prev) => (prev + 1) % LOVE_MESSAGES.length)}
                onOpenContact={() => setIsContactOpen(true)}
                onOpenWelcomeLetter={() => setIsWelcomeLetterOpen(true)}
                isDarkMode={isDarkMode}
              />

              {/* Shery's Study Growth Tree Widget */}
              <GrowthTreeWidget points={points} notesCount={notes.length} timeUntilReset={timeUntilReset} />

              {rewardSyncError && <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                {rewardSyncError} <button className="font-bold underline" onClick={() => void flushRewardPoints().catch(() => {})}>إعادة مزامنة النقاط</button>
              </div>}

              {/* Courses Section Title */}
              <div className="flex items-center justify-between pt-4">
                <div>
                  <h2 className="text-lg sm:text-2xl font-black text-slate-800 flex flex-wrap items-center gap-2">
                    <span>الدكاترة ومحاضراتهم</span>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-pink-100 text-pink-700 font-bold">
                      {courses.length} دكاترة
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-pink-700/80 font-medium mt-0.5">
                    كل دكتور تحته ملفاته، وكل ملف له ملخصه وكروت مراجعته وأسئلته 🌸
                  </p>
                </div>
              </div>

              {/* 6 Courses Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {courses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    onSelectCourse={(c, openExam = false) => {
                      setSelectedCourse(c);
                      setActiveLecture(c.lectures?.[0] || null);
                      setAutoOpenExam(openExam);
                    }}
                  />
                ))}
              </div>

            </div>
          ) : (
            /* COURSE DETAIL VIEW */
            <CourseDetail
              key={selectedCourse.id}
              course={selectedCourse}
              autoOpenExam={autoOpenExam}
              onExamClose={() => setAutoOpenExam(false)}
              onBack={() => {
                setActiveLecture(null);
                setSelectedCourse(null);
                setIsSplitView(false);
                setAutoOpenExam(false);
              }}
              onEarnPoints={handleEarnPoints}
              onAskChatbot={handleAskChatbot}
              isSplitView={isSplitView}
              onToggleSplitView={handleToggleSplitView}
              onLectureChange={setActiveLecture}
            />
          )}
        </main>

        {isSplitView && (
          <div className="flex flex-wrap justify-center gap-3 px-3 py-4 lg:hidden">
            <a href="#study-content" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-pink-700 border border-pink-200">الرجوع للمحاضرة ↑</a>
            <a href="#study-chat" className="rounded-xl bg-pink-500 px-4 py-3 text-sm font-bold text-white">الانتقال للشات ↓</a>
          </div>
        )}

        {/* Floating or Split AI Study Companion Chatbot */}
        <ChatbotDrawer
          activeCourse={selectedCourse}
          activeLecture={activeLecture}
          isOpen={isChatbotOpen}
          onClose={() => {
            setIsChatbotOpen(false);
            if (isSplitView) setIsSplitView(false);
          }}
          onOpen={() => setIsChatbotOpen(true)}
          externalPrompt={chatbotPrompt}
          onClearExternalPrompt={() => setChatbotPrompt(null)}
          isSplitView={isSplitView}
          onSaveNote={(noteData) => {
            handleAddNote({
              id: `note-${Date.now()}`,
              title: noteData.title,
              content: noteData.content,
              courseId: noteData.courseId,
              fileId: noteData.fileId,
              fileTitle: noteData.fileTitle,
              courseCode: noteData.courseCode,
              date: new Date().toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', year: 'numeric' })
            });
          }}
          onOpenVoiceNotes={() => setIsVoiceNotesOpen(true)}
        />

      </div>

      {/* Modals */}
      <EmergencyHugModal
        isOpen={isHugOpen}
        onClose={() => setIsHugOpen(false)}
        onOpenVoiceNotes={() => setIsVoiceNotesOpen(true)}
      />

      <EntertainmentModal
        isOpen={isEntertainmentOpen}
        onClose={() => setIsEntertainmentOpen(false)}
        onEarnPoints={handleEarnPoints}
      />

      <RewardsModal
        isOpen={isRewardsOpen}
        onClose={() => setIsRewardsOpen(false)}
        points={points}
        rewards={rewards}
        onClaimReward={handleClaimReward}
      />

      <NotebookModal
        isOpen={isNotebookOpen}
        onClose={() => setIsNotebookOpen(false)}
        notes={notes}
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
        courses={courses}
      />

      <VoiceNotesModal
        isOpen={isVoiceNotesOpen}
        onClose={() => setIsVoiceNotesOpen(false)}
        voiceNotes={voiceNotes}
      />

      <FocusTimerModal
        isOpen={isFocusTimerOpen}
        onClose={() => setIsFocusTimerOpen(false)}
        onEarnPoints={handleEarnPoints}
      />

      <WelcomeLetterModal
        isOpen={isWelcomeLetterOpen}
        onClose={() => setIsWelcomeLetterOpen(false)}
      />

      <MasterScheduleModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        courses={courses}
      />

      <AdminDashboard
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        onOpenMessages={() => setIsMessagesOpen(true)}
        courses={courses}
        points={points}
        onResetPoints={handleManualResetPoints}
        timeUntilReset={timeUntilReset}
        onAddLecture={handleAddLecture}
        onAddQuestions={handleAddQuestions}
        onAddSummary={handleAddSummary}
        onAddFlashcard={handleAddFlashcard}
        voiceNotes={voiceNotes}
        onAddVoiceNote={handleAddVoiceNote}
        onDeleteVoiceNote={handleDeleteVoiceNote}
      />

      <ContactTarekModal
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
      />
      <DirectMessages visible={!isGateOpen} isOpen={isMessagesOpen}
        onOpen={() => setIsMessagesOpen(true)} onClose={() => setIsMessagesOpen(false)}
        onOpenContact={() => { setIsMessagesOpen(false); setIsContactOpen(true); }} />

      <LoveGateModal
        isOpen={isGateOpen}
        onUnlock={() => {
          try { sessionStorage.setItem('shery_study_gate_unlocked', 'true'); } catch {}
          setIsGateOpen(false);
        }}
      />

      <SmartAnnouncementModal
        isOpen={isAnnouncementOpen}
        onClose={() => {
          if (announcement?.id) markAnnouncementAsSeen(announcement.id);
          setIsAnnouncementOpen(false);
        }}
        announcement={announcement}
      />

    </div>
  );
}
