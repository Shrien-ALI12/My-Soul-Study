import { trackActivity } from '../services/auditService.js';
import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, RotateCcw, Sparkles, Volume2, VolumeX, Heart, Check, Clock, CloudRain, Coffee, Waves, Bell } from 'lucide-react';
import confetti from 'canvas-confetti';

const TIMER_MODES = {
  focus: { label: 'جلسة تركيز 🎯', time: 25 * 60, points: 25 },
  shortBreak: { label: 'استراحة قصيرة ☕', time: 5 * 60, points: 5 },
  longBreak: { label: 'استراحة طويلة 💆‍♀️', time: 15 * 60, points: 15 }
};

export default function FocusTimerModal({ isOpen, onClose, onEarnPoints }) {
  const [mode, setMode] = useState('focus');
  const [timeLeft, setTimeLeft] = useState(TIMER_MODES.focus.time);
  const [isRunning, setIsRunning] = useState(false);
  const [ambientSound, setAmbientSound] = useState('none'); // 'none' | 'rain' | 'waves' | 'cafe'
  const [volume, setVolume] = useState(0.4);
  const [sessionFinished, setSessionFinished] = useState(false);
  const deadlineRef = useRef(null);
  const finishedRef = useRef(false);

  // Web Audio Context for offline sound generation
  const audioCtxRef = useRef(null);
  const noiseNodeRef = useRef(null);
  const gainNodeRef = useRef(null);

  // Initialize or update timer when mode changes
  useEffect(() => {
    deadlineRef.current = null;
    finishedRef.current = false;
    setTimeLeft(TIMER_MODES[mode].time);
    setIsRunning(false);
    setSessionFinished(false);
  }, [mode]);

  // Timer countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const tick = () => setTimeLeft(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('shery:resume', tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('shery:resume', tick);
    };
  }, [isRunning]);

  useEffect(() => {
    if (timeLeft === 0 && isRunning && !finishedRef.current) {
      finishedRef.current = true;
      deadlineRef.current = null;
      setIsRunning(false);
      setSessionFinished(true);
      trackActivity('action', { action: 'timer_completed', mode, durationSeconds: TIMER_MODES[mode].time }, { immediate: true });
      stopAmbientSound();
      playCompletionChime();
      confetti({ particleCount: 90, spread: 75 });
      if (onEarnPoints) onEarnPoints(TIMER_MODES[mode].points, mode, { title: TIMER_MODES[mode].label });
    }

  }, [isRunning, timeLeft]);

  const resetTimer = () => {
    deadlineRef.current = null;
    finishedRef.current = false;
    setIsRunning(false);
    setSessionFinished(false);
    setTimeLeft(TIMER_MODES[mode].time);
  };

  const toggleTimer = () => {
    if (isRunning) {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (!remaining) return;
      deadlineRef.current = null;
      setIsRunning(false);
    } else {
      const remaining = timeLeft || TIMER_MODES[mode].time;
      deadlineRef.current = Date.now() + remaining * 1000;
      finishedRef.current = false;
      setSessionFinished(false);
      setTimeLeft(remaining);
      setIsRunning(true);
    }
  };

  // Ambient sound synthesis using Web Audio API
  useEffect(() => {
    if (!isOpen) {
      stopAmbientSound();
    }
  }, [isOpen]);

  const startAmbientSound = (type) => {
    stopAmbientSound();
    if (type === 'none') return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      // Create white/pink noise buffer
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;

      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Pink noise filter approximation
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2) * 0.1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      noiseNodeRef.current = noise;

      // Filter based on sound type
      const filter = ctx.createBiquadFilter();
      if (type === 'rain') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, ctx.currentTime);
      } else if (type === 'waves') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(400, ctx.currentTime);
      } else if (type === 'cafe') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, ctx.currentTime);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume * 0.18, ctx.currentTime);
      gainNodeRef.current = gain;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (e) {
      console.warn("Web audio ambience error:", e);
    }
  };

  const stopAmbientSound = () => {
    try {
      if (noiseNodeRef.current) {
        noiseNodeRef.current.stop();
        noiseNodeRef.current.disconnect();
        noiseNodeRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    } catch (e) {}
  };

  const handleSelectAmbient = (type) => {
    setAmbientSound(type);
    if (type === 'none') {
      stopAmbientSound();
    } else {
      startAmbientSound(type);
    }
  };

  const playCompletionChime = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.4); // E5
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.8); // G5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.0);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.0);
    } catch (e) {}
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const totalTime = TIMER_MODES[mode].time;
  const progressPercent = ((totalTime - timeLeft) / totalTime) * 100;

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="تايمر التركيز والرواقان" className="modal-panel glass-card bg-white/95 rounded-3xl max-w-md w-full p-6 sm:p-8 border-2 border-pink-300 shadow-2xl relative text-center">
        
        {/* Close Button */}
        <button
          onClick={() => {
            stopAmbientSound();
            onClose();
          }}
          aria-label="إغلاق النافذة"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="mb-6">
          <span className="px-3 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200">
            Shery's Focus & Pomodoro 🌸
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-2">
            تايمر التركيز والرواقان اللي عملتهولك ⏳❤️
          </h3>
          <p className="text-xs text-rose-500 font-medium">
            25 دقيقة تركيز مع أصوات هدوء عشان تفرمي الميكانيزمات بروقان.. وأنا مستنيكي في البريك!
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-pink-50 rounded-2xl mb-6 border border-pink-100 text-xs font-bold">
          <button
            onClick={() => setMode('focus')}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'focus' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            25 د تركيز 🎯
          </button>
          <button
            onClick={() => setMode('shortBreak')}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'shortBreak' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            5 د بريك ☕
          </button>
          <button
            onClick={() => setMode('longBreak')}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'longBreak' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            15 د راحة 💆‍♀️
          </button>
        </div>

        {/* Circular Countdown Progress */}
        <div className="timer-dial relative mx-auto mb-6 flex items-center justify-center">
          <svg viewBox="0 0 224 224" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle
              cx="112"
              cy="112"
              r="98"
              stroke="var(--surface-raised)"
              strokeWidth="10"
              fill="transparent"
            />
            <circle
              cx="112"
              cy="112"
              r="98"
              stroke="url(#timerGrad)"
              strokeWidth="10"
              strokeDasharray={2 * Math.PI * 98}
              strokeDashoffset={2 * Math.PI * 98 * (1 - progressPercent / 100)}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-1000 ease-linear"
            />
            <defs>
              <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#f472b6" />
              </linearGradient>
            </defs>
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span dir="ltr" className="font-mono text-4xl sm:text-5xl font-black text-slate-800 tracking-tight">
              {formatTime(timeLeft)}
            </span>
            <span className="text-xs font-bold text-pink-600 mt-1 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {isRunning ? 'جاري التركيز...' : 'متوقف'}
            </span>
          </div>
        </div>

        {/* Finished Celebration Message */}
        {sessionFinished && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-100 to-pink-100 border border-emerald-300 mb-5 animate-bounce">
            <h4 className="text-sm font-black text-emerald-800">
              عاش يا دكتورة شيري! خلصتي الجلسة بنجاح 🎉
            </h4>
            <p className="text-xs text-emerald-700 mt-0.5">
              حصلتي على +{TIMER_MODES[mode].points} نقطة حب جديدة في رصيدك! ❤️
            </p>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          <button
            onClick={() => { trackActivity('action', { action: 'timer_reset', mode, remainingSeconds: timeLeft });resetTimer(); }}
            className="p-3 rounded-2xl bg-pink-50 hover:bg-pink-100 text-slate-600 hover:text-pink-600 transition-colors cursor-pointer"
            title="إعادة التايمر"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            onClick={() => { trackActivity('action', { action: isRunning ? 'timer_paused' : 'timer_started', mode, remainingSeconds: timeLeft });toggleTimer(); }}
            className="py-3 px-4 sm:px-8 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-sm sm:text-base shadow-md shadow-pink-200 transition-all hover:scale-105 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5 fill-white" />
                <span>إيقاف مؤقت</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-white mr-0.5" />
                <span>{timeLeft === TIMER_MODES[mode].time ? 'ابدأي المذاكرة 🌸' : 'استكمال'}</span>
              </>
            )}
          </button>
        </div>

        {/* Ambient Sounds Selector (100% Offline via Web Audio API) */}
        <div className="p-3.5 rounded-2xl bg-pink-50/60 border border-pink-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-pink-500" />
              <span>أصوات هدوء للمذاكرة:</span>
            </span>
            <span className="text-[10px] text-pink-600 font-semibold">تعمل أوفلاين 🎧</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-bold">
            <button
              onClick={() => handleSelectAmbient('none')}
              className={`py-1.5 px-2 rounded-xl transition-all cursor-pointer ${
                ambientSound === 'none' ? 'bg-pink-500 text-white' : 'bg-white text-slate-600 hover:bg-pink-100'
              }`}
            >
              بدون
            </button>
            <button
              onClick={() => handleSelectAmbient('rain')}
              className={`py-1.5 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
                ambientSound === 'rain' ? 'bg-pink-500 text-white' : 'bg-white text-slate-600 hover:bg-pink-100'
              }`}
            >
              <CloudRain className="w-3 h-3" />
              <span>مطر 🌧️</span>
            </button>
            <button
              onClick={() => handleSelectAmbient('waves')}
              className={`py-1.5 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
                ambientSound === 'waves' ? 'bg-pink-500 text-white' : 'bg-white text-slate-600 hover:bg-pink-100'
              }`}
            >
              <Waves className="w-3 h-3" />
              <span>أمواج 🌊</span>
            </button>
            <button
              onClick={() => handleSelectAmbient('cafe')}
              className={`py-1.5 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
                ambientSound === 'cafe' ? 'bg-pink-500 text-white' : 'bg-white text-slate-600 hover:bg-pink-100'
              }`}
            >
              <Coffee className="w-3 h-3" />
              <span>كافيه ☕</span>
            </button>
          </div>
        </div>

        {/* Bottom Loving Note */}
        <p className="mt-4 text-[11px] text-slate-400 font-medium">
          "ركزي يا شيري وكل ثانية بتذاكريها بتقربك من حلمك وحلمنا.. طارق معاكي دايماً ❤️"
        </p>

      </div>
    </div>
  );
}
