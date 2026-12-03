import { trackActivity } from '../services/auditService.js';
import { resolveMediaUrl } from '../services/apiTransport.js';
import { clearPushKind } from '../services/pushNotifications.js';
import React, { useState, useRef, useEffect } from 'react';
import { X, Mic, Play, Pause, Heart, Sparkles, Volume2, RotateCcw, Clock } from 'lucide-react';

export default function VoiceNotesModal({ isOpen, onClose, voiceNotes = [] }) {
  const [playingId, setPlayingId] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const playAttempt = useRef(0);

  useEffect(() => {
    if (isOpen) { window.dispatchEvent(new Event('shery:voices-refresh')); void clearPushKind('voices'); }
    else { audioRef.current?.pause(); setPlayingId(null); setProgress(0); setError(''); }
    return () => { playAttempt.current++; audioRef.current?.pause(); };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePlayPause = async note => {
    const attempt = ++playAttempt.current;
    const audio = audioRef.current;
    if (!audio) return;
    setError('');
    if (playingId === note.id) {
      audio.pause(); setPlayingId(null); return;
    }
    if (!note.audioUrl) { setError('ملف التسجيل مش متاح حالياً.'); return; }
    try {
      const url = await resolveMediaUrl(note.audioUrl);
      if (attempt !== playAttempt.current) return;
      if (audio.dataset.noteId !== note.id || audio.src !== url) {
        const sameNote = audio.dataset.noteId === note.id;
        const position = sameNote ? audio.currentTime : 0;
        audio.pause(); audio.src = url; audio.dataset.noteId = note.id;
        if (position) audio.currentTime = position;
        if (!sameNote) setProgress(0);
      }
      await audio.play(); setPlayingId(note.id);
      trackActivity('action', { action: 'voice_note_played', noteId: note.id, title: note.title });
    } catch { if (attempt === playAttempt.current) { setPlayingId(null); setError('تعذر تشغيل الفويس. راجعي الاتصال وحاولي مرة تانية.'); } }
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
      {/* Hidden audio element */}
      <audio ref={audioRef} onEnded={() => { setPlayingId(null); setProgress(0); }}
        onTimeUpdate={() => { const audio = audioRef.current; if (audio?.duration) setProgress(audio.currentTime / audio.duration * 100); }}
        onError={() => { setPlayingId(null); setError('تعذر تحميل التسجيل. افتحي القسم تاني أو راجعي الاتصال.'); }} />

      <div role="dialog" aria-modal="true" aria-label="رسائل طارق الصوتية" className="modal-panel glass-card bg-white/95 rounded-3xl max-w-lg w-full p-6 sm:p-8 border-2 border-pink-300 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-pink-400 to-rose-300 mx-auto flex items-center justify-center text-white mb-3 shadow-lg shadow-pink-200 animate-float">
            <Mic className="w-8 h-8" />
          </div>
          <span className="px-3 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200">
            Tarek's Voice Notes 🎙️❤️
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-2">
            رسائلي الصوتية ليكي يا روحي 🎙️❤️
          </h3>
          <p className="text-xs text-rose-500 font-medium mt-1">
            اسمعي صوتي وتشجيعي ليكي في أي لحظة تحسي فيها بضغط أو توحشيني
          </p>
        </div>

        {error && <p role="alert" className="mb-4 p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error}</p>}
        {/* Voice Notes List */}
        <div className="space-y-4">
          {voiceNotes.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-pink-50/40 rounded-2xl border border-pink-100">
              <Mic className="w-10 h-10 text-pink-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">لا توجد تسجيلات مضافة بعد</h4>
              <p className="text-xs text-slate-400 mt-1">
                الباشمهندس طارق يقدر يرفع تسجيلات بصوته الحقيقي من لوحة التحكم في أي وقت!
              </p>
            </div>
          ) : (
            voiceNotes.map((note) => {
              const isPlaying = playingId === note.id;

              return (
                <div
                  key={note.id}
                  className={`p-3 sm:p-5 rounded-2xl border transition-all ${
                    isPlaying
                      ? 'bg-gradient-to-br from-pink-50 to-rose-100/70 border-pink-400 shadow-md scale-101'
                      : 'bg-white border-pink-200/80 hover:border-pink-300 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-lg bg-pink-100 text-pink-700 text-xs font-bold">
                          {note.category || 'تشجيع وحب'}
                        </span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {note.durationText || 'رسالة صوتية'}
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-slate-800">
                        {note.title}
                      </h4>
                    </div>

                    <button
                      onClick={() => handlePlayPause(note)}
                      aria-label={`${isPlaying ? 'إيقاف' : 'تشغيل'} ${note.title}`}
                      className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white flex items-center justify-center shadow-md shadow-pink-200 transition-all hover:scale-105 cursor-pointer shrink-0"
                    >
                      {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white mr-0.5" />}
                    </button>
                  </div>

                  {/* Audio Waveform animation & progress bar */}
                  {isPlaying ? (
                    <div className="space-y-2 pt-2 border-t border-pink-200/60 animate-fadeIn">
                      <div className="flex items-center justify-center gap-1.5 h-6">
                        <span className="w-1 bg-pink-500 rounded-full animate-[bounce_0.6s_infinite]" />
                        <span className="w-1 bg-pink-400 rounded-full animate-[bounce_0.8s_infinite]" />
                        <span className="w-1 bg-pink-600 rounded-full animate-[bounce_0.5s_infinite]" />
                        <span className="w-1 bg-rose-400 rounded-full animate-[bounce_0.7s_infinite]" />
                        <span className="w-1 bg-pink-500 rounded-full animate-[bounce_0.9s_infinite]" />
                        <span className="w-1 bg-rose-500 rounded-full animate-[bounce_0.6s_infinite]" />
                      </div>

                      <div className="w-full h-1.5 bg-pink-200/80 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-pink-600 rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <p className="text-center text-xs text-pink-700 font-bold italic mt-1">
                        "طارق بيقولك: أنا فخور بيكي يا روحي وسامع دقات قلبي بتدعيلك في كل لحظة! ❤️"
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 line-clamp-1 italic">
                      "{note.previewText || 'رسالة حب وتشجيع مسجلة من الباشمهندس طارق'}"
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-400 font-medium">
          الصوت متسجل بحب خصيصاً عشان يفكرك إنك مش لوحدك أبداً في مشوار الماجستير 💕
        </div>

      </div>
    </div>
  );
}
