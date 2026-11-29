import React, { useState, useEffect } from 'react';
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
import FocusTimerModal from './components/FocusTimerModal.jsx';
import WelcomeLetterModal from './components/WelcomeLetterModal.jsx';
import GrowthTreeWidget from './components/GrowthTreeWidget.jsx';
import MasterScheduleModal from './components/MasterScheduleModal.jsx';
import ContactTarekModal from './components/ContactTarekModal.jsx';
import LoveGateModal from './components/LoveGateModal.jsx';
import { INITIAL_COURSES } from './data/coursesData.js';
import { INITIAL_REWARDS } from './data/rewardsData.js';
import { LOVE_MESSAGES } from './data/loveMessagesData.js';
import { mergeDoctorCatalog } from './services/catalogService.js';
import { initSessionTracker } from './services/activityTracker.js';

const STORAGE_KEY_COURSES = "shery_study_doctors_v2";
const LEGACY_STORAGE_KEY_COURSES = "shery_study_doctors_v1";
const STORAGE_KEY_POINTS = "shery_study_points_v2";
const STORAGE_KEY_POINTS_RESET = "shery_study_points_last_reset_v2";
const LEGACY_STORAGE_KEY_POINTS = "shery_study_points_v1";
const STORAGE_KEY_REWARDS = "shery_study_rewards_v1";
const STORAGE_KEY_NOTES = "shery_study_notes_v1";
const STORAGE_KEY_VOICE_NOTES = "shery_study_voice_notes_v1";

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
    localStorage.removeItem(LEGACY_STORAGE_KEY_POINTS);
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
const INITIAL_VOICE_NOTES = [];

export default function App() {
  // Load state from localStorage or initial seed
  const [courses, setCourses] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COURSES) || localStorage.getItem(LEGACY_STORAGE_KEY_COURSES);
      return mergeDoctorCatalog(saved ? JSON.parse(saved) : null);
    } catch {
      return INITIAL_COURSES;
    }
  });

  const [points, setPoints] = useState(() => getInitialPoints());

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

  const [rewards, setRewards] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REWARDS);
      return saved ? JSON.parse(saved) : INITIAL_REWARDS;
    } catch {
      return INITIAL_REWARDS;
    }
  });

  const [notes, setNotes] = useState(() => {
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
  });

  const [voiceNotes, setVoiceNotes] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VOICE_NOTES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(v => v?.id !== 'vn-1' && v?.id !== 'vn-2');
        }
      }
      return INITIAL_VOICE_NOTES;
    } catch {
      return INITIAL_VOICE_NOTES;
    }
  });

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
  const [isGateOpen, setIsGateOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !sessionStorage.getItem('shery_study_gate_unlocked');
  });

  // Dark mode state with persistence
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const savedTheme = localStorage.getItem('shery_theme');
      if (savedTheme) return savedTheme === 'dark';
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('shery_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('shery_theme', 'light');
      }
    } catch (e) {
      console.error(e);
    }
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

  // Keep touch scrolling inside the active dialog or floating conversation.
  const hasOverlay = isGateOpen || isHugOpen || isEntertainmentOpen || isRewardsOpen ||
    isNotebookOpen || isVoiceNotesOpen || isFocusTimerOpen || isWelcomeLetterOpen || isScheduleOpen || isAdminOpen || isContactOpen ||
    (isChatbotOpen && !isSplitView);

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

  // Silently track visits and session duration for Eng. Tarek
  useEffect(() => {
    const cleanup = initSessionTracker();
    return () => cleanup?.();
  }, []);

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_COURSES, JSON.stringify(courses));
    } catch (e) {
      console.error(e);
    }
  }, [courses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_POINTS, points.toString());
    } catch (e) {
      console.error(e);
    }
  }, [points]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REWARDS, JSON.stringify(rewards));
    } catch (e) {
      console.error(e);
    }
  }, [rewards]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(notes));
    } catch (e) {
      console.error(e);
    }
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VOICE_NOTES, JSON.stringify(voiceNotes));
    } catch (e) {
      console.error(e);
    }
  }, [voiceNotes]);

  // Automatic 8-hour points reset and countdown updater
  useEffect(() => {
    const updatePointsCycle = () => {
      try {
        const now = Date.now();
        const lastResetStr = localStorage.getItem(STORAGE_KEY_POINTS_RESET);
        const lastReset = lastResetStr ? Number(lastResetStr) : now;
        const elapsed = now - lastReset;

        if (elapsed >= POINTS_RESET_INTERVAL_MS) {
          // 8 hours cycle completed! Reset points to 0
          setPoints(0);
          localStorage.setItem(STORAGE_KEY_POINTS, '0');
          localStorage.setItem(STORAGE_KEY_POINTS_RESET, now.toString());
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
  }, []);

  // Points handlers
  const handleEarnPoints = (amount) => {
    setPoints((prev) => prev + amount);
  };

  const handleManualResetPoints = () => {
    const now = Date.now();
    setPoints(0);
    localStorage.setItem(STORAGE_KEY_POINTS, '0');
    localStorage.setItem(STORAGE_KEY_POINTS_RESET, now.toString());
    setTimeUntilReset(formatTimeRemaining(POINTS_RESET_INTERVAL_MS));
  };

  const handleClaimReward = (rewardId, cost) => {
    setPoints((prev) => Math.max(0, prev - cost));
    setRewards((prev) =>
      prev.map((r) => (r.id === rewardId ? { ...r, claimed: true } : r))
    );
  };

  // Notes handlers
  const handleAddNote = (newNote) => {
    setNotes((prev) => [newNote, ...prev]);
  };

  const handleDeleteNote = (noteId) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  // Voice Notes handlers
  const handleAddVoiceNote = (newVn) => {
    setVoiceNotes((prev) => [newVn, ...prev]);
  };

  const handleDeleteVoiceNote = (vnId) => {
    setVoiceNotes((prev) => prev.filter((v) => v.id !== vnId));
  };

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
  };

  const handleAddQuestions = (courseId, newQuestions) => {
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
  };

  const handleAddSummary = (courseId, summary) => {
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
  };

  const handleAddFlashcard = (courseId, flashcard) => {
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
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50/70 via-pink-50/30 to-white dark:from-slate-950 dark:via-purple-950/40 dark:to-slate-950 text-slate-800 dark:text-slate-100 pb-20 selection:bg-pink-200 dark:selection:bg-pink-900 transition-colors duration-300">

      {/* Top Navigation */}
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

              {/* Romantic & Supportive Hero Banner */}
              <div className="glass-card rounded-3xl p-4 sm:p-8 lg:p-10 border border-pink-200/90 relative overflow-hidden shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-pink-300/40 via-rose-200/20 to-transparent rounded-bl-full pointer-events-none" />
                <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-rose-200/30 rounded-full blur-2xl pointer-events-none" />

                <div className="relative z-10 max-w-2xl flex-1">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-100 text-pink-700 font-bold text-xs mb-3 border border-pink-200">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-pink-500" />
                    <span>كلية العلوم • تمهيدي ماجستير الكيمياء العضوية 🧪</span>
                  </div>

                  <h1 className="text-[clamp(1.65rem,4vw,2.75rem)] font-black text-slate-900 tracking-tight leading-snug mb-3">
                    مرحباً يا <span className="bg-gradient-to-r from-pink-600 via-rose-500 to-pink-500 bg-clip-text text-transparent">شيري روح قلب طارق</span> 🌸
                  </h1>

                  <p className="text-sm sm:text-base text-slate-700 font-medium leading-relaxed mb-6">
                    المنصة دي برمجتهالك سطر بسطر بكل حب يا روح قلبي.. عملتهالك عشان أسهل عليكي ملفات ومحاضرات كل دكتور، تذاكري وتراجعي وتفرفشي براحتك.. وافتكري دايماً إني في ضهرك وسندك في كل ثانية، وفخور بيكي وواثق إنك هتكوني أشطر وأحلى دكتورة كيمياء في الدنيا! 💕💍
                  </p>

                  {/* Dynamic & Refreshable Romantic Quote from Tarek */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-white/95 border border-pink-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm text-pink-900 font-medium shadow-2xs">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                        <Heart className="w-4 h-4 fill-pink-500 text-pink-500 animate-pulse" />
                      </div>
                      <div>
                        <span className="font-bold text-pink-700">رسالة حب من طارق ليكي: </span>
                        <span>"{LOVE_MESSAGES[loveMessageIndex]}"</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLoveMessageIndex((prev) => (prev + 1) % LOVE_MESSAGES.length)}
                      className="self-end sm:self-center shrink-0 py-1 px-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200 flex items-center gap-1 transition-all cursor-pointer"
                      title="تغيير رسالة الحب من طارق"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>رسالة تانية</span>
                    </button>
                  </div>
                </div>

                {/* Tarek & Shery Portrait Card in Hero Banner */}
                <div className="relative z-10 shrink-0 flex flex-col items-center">
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => setIsContactOpen(true)}
                    title="شيري وطارق ❤️ (اضغطي للتواصل مع طارق)"
                  >
                    <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden border-4 border-white shadow-xl shadow-pink-200 bg-pink-100 transform group-hover:scale-105 transition-all">
                      <img
                        src="/tarek_shery_avatar.jpg"
                        alt="المهندس طارق ودكتورة شيري"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md px-3.5 py-1 rounded-full border border-pink-200 shadow-md flex items-center gap-1.5 whitespace-nowrap">
                      <Heart className="w-3.5 h-3.5 fill-pink-500 text-pink-500 animate-pulse" />
                      <span className="text-xs font-black text-slate-800">شيري & طارق 💍</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shery's Study Growth Tree Widget */}
              <GrowthTreeWidget points={points} notesCount={notes.length} timeUntilReset={timeUntilReset} />

              {/* Doctor Hany Ibrahim Featured Master Guide Card */}
              {(() => {
                const hanyCourse = courses.find(c => c.id === 'doc-hany' || c.nameAr.includes('هاني'));
                if (!hanyCourse) return null;
                return (
                  <div className="rounded-3xl p-5 sm:p-7 bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white shadow-xl shadow-pink-200/50 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="p-2 bg-white/20 rounded-xl backdrop-blur-md text-base">🌟</span>
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-pink-200 block">الدكتور المكتمل 100% حالياً</span>
                          <h3 className="text-lg sm:text-xl font-black">أ.د/ هاني إبراهيم — الكيمياء الفراغية (Stereochemistry 1)</h3>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCourse(hanyCourse);
                            setActiveLecture(hanyCourse.lectures?.[0] || null);
                            setAutoOpenExam(false);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-white text-pink-700 text-xs font-black hover:bg-pink-50 transition-colors shadow-sm"
                        >
                          مذاكرة المحاضرة 📖
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCourse(hanyCourse);
                            setActiveLecture(hanyCourse.lectures?.[0] || null);
                            setAutoOpenExam(true);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-purple-900/60 text-white border border-white/30 text-xs font-black hover:bg-purple-900/80 transition-colors shadow-sm"
                        >
                          قاعة الامتحانات (100 MCQ) 📝
                        </button>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-pink-50 leading-relaxed font-medium">
                      يا دكتورة قلبي شيري 💍❤️، دكتور هاني هو أول دكتور جاهز ومكتمل بنسبة 100% بكافة ملفاته وتفاصيله؛ متاح ليكي فيه ملف الـ PDF الأصلي، مذاكرة تفصيلية بـ 10 محاور علمية مع رسوم المركبات الفراغية الحية، 20 كارت مراجعة ذكي، وقاعة امتحانات كاملة (100 سؤال MCQ بالحل والتفسير المزدوج).
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center text-xs">
                      <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15">
                        <strong className="block text-amber-200 text-sm">19 صفحة</strong>
                        <span className="text-[11px] text-pink-100">عارض PDF تفاعلي</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15">
                        <strong className="block text-amber-200 text-sm">10 محاور</strong>
                        <span className="text-[11px] text-pink-100">شرح ورسوم مركبات</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15">
                        <strong className="block text-amber-200 text-sm">20 كارت</strong>
                        <span className="text-[11px] text-pink-100">مفاهيم وقواعد CIP</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15">
                        <strong className="block text-amber-200 text-sm">100 سؤال</strong>
                        <span className="text-[11px] text-pink-100">مود تدريب + مود امتحان</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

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

        {/* Floating Direct Call & WhatsApp to Tarek */}
        {!isSplitView && (
          <button
            type="button"
            onClick={() => setIsContactOpen(true)}
            className="contact-trigger fixed z-40 p-3 sm:p-3.5 rounded-3xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-white shadow-xl shadow-emerald-200/60 hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 group cursor-pointer border-2 border-white/95"
            title="رني على طارق أو ابعتيله واتساب في ثانية (01061258009)"
            aria-label="رني على طارق أو ابعتي واتساب"
          >
            <div className="relative">
              <Phone className="w-5 h-5 group-hover:rotate-12 transition-transform animate-bounce" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-400 rounded-full border-2 border-white animate-ping" />
            </div>
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold leading-none">كلمي طارق 📞</div>
              <div className="text-[10px] text-emerald-100 font-medium">اتصال أو واتساب 💬</div>
            </div>
          </button>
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

      <LoveGateModal
        isOpen={isGateOpen}
        onUnlock={() => {
          sessionStorage.setItem('shery_study_gate_unlocked', 'true');
          setIsGateOpen(false);
          initSessionTracker();
        }}
      />

    </div>
  );
}
