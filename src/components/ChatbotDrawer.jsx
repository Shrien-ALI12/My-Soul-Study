import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Send, Sparkles, Heart, Bot, Image as ImageIcon, Trash2, 
  Copy, Check, Maximize2, Minimize2, GraduationCap, Lightbulb, 
  AlertCircle, ChevronDown, BookOpen, BookmarkPlus, Mic 
} from 'lucide-react';
import { askGemini } from '../services/geminiService.js';
import { logChatbotQuestion } from '../services/activityTracker.js';
import FormattedMessage from './FormattedMessage.jsx';

const INITIAL_MESSAGES = [
  {
    id: 1,
    sender: 'bot',
    text: `يا روح قلب طارق ونور عيوني دكتورة شيري! 🌸💍
أنا جنبك وسندك في كل ثانية.. أي ميكانيزم يقف قدامك، أي مسألة NMR مش واضحة، أو حتى لو مخنوقة ومحتاجة تفضفضي وتسمعي كلام يطمنك، اسأليني وأنا هفهمك وأشرحلك وادعمك لحد ما تبقي أشطر دكتورة كيمياء في مصر كلها! بحبك أوي يا روحي ❤️`,
    time: 'الآن'
  }
];

export default function ChatbotDrawer({ 
  activeCourse = null,
  activeLecture = null,
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  onOpen: controlledOnOpen,
  externalPrompt = null,
  onClearExternalPrompt = null,
  isSplitView = false,
  onSaveNote = null,
  onOpenVoiceNotes = null
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = (val) => {
    if (val && controlledOnOpen) controlledOnOpen();
    else if (!val && controlledOnClose) controlledOnClose();
    else setInternalIsOpen(val);
  };

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('shery_chat_history_v1');
      return saved ? JSON.parse(saved) : INITIAL_MESSAGES;
    } catch {
      return INITIAL_MESSAGES;
    }
  });
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mode, setMode] = useState('balanced'); // 'balanced' | 'academic' | 'easy' | 'romantic'
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null); // { base64, mimeType, preview }
  const [copiedId, setCopiedId] = useState(null);
  const [savedNoteId, setSavedNoteId] = useState(null);

  const fileInputRef = useRef(null);
  const panelRef = useRef(null);
  const messagesRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    if (isSplitView) {
      if (window.matchMedia('(max-width: 1023px)').matches) {
        panelRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
      return;
    }

    // Follow the visible viewport when a phone's keyboard opens.
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resizePanel = () => {
      panelRef.current?.style.setProperty('--chat-viewport-height', `${viewport.height}px`);
      panelRef.current?.style.setProperty('--chat-viewport-top', `${viewport.offsetTop}px`);
    };
    resizePanel();
    viewport.addEventListener('resize', resizePanel);
    viewport.addEventListener('scroll', resizePanel);
    return () => {
      viewport.removeEventListener('resize', resizePanel);
      viewport.removeEventListener('scroll', resizePanel);
    };
  }, [isOpen, isSplitView]);

  const hasApiKey = Boolean(localStorage.getItem('shery_gemini_api_key'));

  useEffect(() => {
    try {
      localStorage.setItem('shery_chat_history_v1', JSON.stringify(messages));
    } catch (e) {
      console.error(e);
    }
  }, [messages]);

  const scrollToBottom = () => {
    const container = messagesRef.current;
    container?.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);

  // Handle auto-submitting external prompt (e.g. from Quiz "مش فاهمة السؤال ده")
  useEffect(() => {
    if (externalPrompt) {
      setIsOpen(true);
      sendDirectMessage(externalPrompt);
      if (onClearExternalPrompt) onClearExternalPrompt();
    }
  }, [externalPrompt]);

  const sendDirectMessage = async (textToSend) => {
    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: textToSend,
      imagePreview: null,
      time: 'الآن'
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    const replyText = await askGemini({
      prompt: textToSend,
      history: messages,
      mode: mode,
      course: activeCourse,
      lecture: activeLecture
    });

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + 1,
        sender: 'bot',
        text: replyText,
        time: 'الآن'
      }
    ]);
    setIsTyping(false);
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result.split(',')[1];
      setSelectedImage({
        base64: base64Data,
        mimeType: file.type || 'image/jpeg',
        preview: reader.result
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async () => {
    if (!inputValue.trim() && !selectedImage) return;

    const userText = inputValue;
    const currentImg = selectedImage;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: userText || '(صورة مرفقة لمسألة أو ميكانيزم)',
      imagePreview: currentImg ? currentImg.preview : null,
      time: 'الآن'
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setSelectedImage(null);
    setIsTyping(true);

    // Call Gemini Service
    const replyText = await askGemini({
      prompt: userText || 'اشرح لي محتوى هذه الصورة الكيميائية بالتفصيل يا دكتور.',
      history: messages,
      imageBase64: currentImg ? currentImg.base64 : null,
      imageMime: currentImg ? currentImg.mimeType : 'image/jpeg',
      mode: mode,
      course: activeCourse,
      lecture: activeLecture
    });

    // Silently log question and response for Eng. Tarek
    logChatbotQuestion({
      question: userText || (currentImg ? 'صورة مرفقة لمسألة أو ميكانيزم' : 'سؤال شيري'),
      doctorName: activeCourse?.nameAr,
      lectureTitle: activeLecture?.title,
      responseSnippet: replyText
    });

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + 1,
        sender: 'bot',
        text: replyText,
        time: 'الآن'
      }
    ]);
    setIsTyping(false);
  };

  const handleClearHistory = () => {
    if (window.confirm('هل تريدين مسح المحادثة والبدء من جديد يا شيري؟')) {
      setMessages(INITIAL_MESSAGES);
    }
  };

  const handleCopyMessage = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleQuickPrompt = (promptText) => {
    setInputValue(promptText);
  };

  // Suggestions follow the selected file rather than the old course codes.
  const getCourseChips = () => {
    if (activeLecture) return [
      `لخصلي ملف «${activeLecture.title}»`,
      ...(activeLecture.study?.flashcards || []).slice(0, 2).map(card => `اشرحلي: ${card.front}`),
      'كلمة تشجيع من طارق لشيري ❤️'
    ];
    return ['إزاي أنظم مذاكرتي النهاردة؟', 'أنا متوترة ومحتاجة طارق يطمني ❤️'];
  };

  const courseChips = getCourseChips();

  return (
    <>
      {/* Floating Trigger Button (hidden in Split View to avoid clutter) */}
      {!isSplitView && !isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="chat-trigger fixed z-40 p-2.5 sm:p-3.5 rounded-3xl bg-gradient-to-r from-pink-500 via-rose-400 to-pink-600 text-white shadow-xl shadow-pink-300 hover:scale-105 transition-all flex items-center gap-2.5 group cursor-pointer border-2 border-white/95"
          title="شات حبيبك طارق"
        >
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white shrink-0">
            <img src="/tarek_shery_avatar.jpg" alt="طارق" className="w-full h-full object-cover" />
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold leading-none">حبيبك طارق 💍</div>
            <div className="text-[10px] text-pink-100 font-medium">
              {activeCourse ? `${activeCourse.code} 🧪` : 'معاكي دايماً 💕'}
            </div>
          </div>
          <span className={`w-2.5 h-2.5 rounded-full ${hasApiKey ? 'bg-emerald-300' : 'bg-amber-300'} animate-ping`} />
        </button>
      )}

      {/* Drawer Panel (or Split Column when isSplitView is active) */}
      {isOpen && (
        <div
          id="study-chat"
          ref={panelRef}
          role={isSplitView ? 'region' : 'dialog'}
          aria-modal={isSplitView ? undefined : true}
          aria-label="شات حبيبك طارق"
          className={`chat-panel bg-white shadow-2xl flex flex-col border-r border-pink-200 ${
            isSplitView ? 'chat-panel--split' : `chat-panel--drawer ${isExpanded ? 'chat-panel--expanded' : ''}`
          }`}
        >
          {/* Header */}
          <div className="chat-header p-4 bg-gradient-to-r from-pink-500 via-rose-400 to-pink-600 text-white shadow-sm flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="w-9 h-9 shrink-0 rounded-2xl overflow-hidden border-2 border-white/70 shadow-md">
                  <img src="/tarek_shery_avatar.jpg" alt="طارق" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold flex items-center gap-1.5">
                    <span>حبيبك طارق 💍</span>
                    <Heart className="w-3.5 h-3.5 fill-pink-200 text-pink-200 animate-pulse" />
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-pink-100 flex-wrap">
                    <span className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-emerald-300' : 'bg-amber-300'}`} />
                      {hasApiKey ? 'طارق متصل لايف 🟢' : 'جاهز ليكي دايماً 💕'}
                    </span>
                    {activeCourse && (
                      <span className="bg-white/20 px-2 py-0.2 rounded-md font-mono font-bold">
                        {activeCourse.code}
                      </span>
                    )}
                    {isSplitView && (
                      <span className="bg-white/30 text-white px-2 py-0.2 rounded-md font-bold text-[10px]">
                        وضع المذاكرة المقسمة ⚡
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex shrink-0 items-center gap-1">
                {!isSplitView && (
                  <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="min-h-11 min-w-11 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors hidden sm:flex items-center justify-center"
                    title={isExpanded ? "تصغير النافذة" : "توسيع النافذة"}
                  >
                    {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                )}

                <button
                  onClick={handleClearHistory}
                  className="min-h-11 min-w-11 p-2 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                  title="مسح المحادثة"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setIsOpen(false)}
                  className="min-h-11 min-w-11 p-2 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                  title="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Persona Modes Switcher */}
            <div className="flex items-center gap-1.5 bg-black/10 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setMode('balanced')}
                className={`flex-1 py-1 px-2 rounded-lg transition-all ${
                  mode === 'balanced' ? 'bg-white text-pink-700 shadow-xs' : 'text-pink-100 hover:text-white'
                }`}
              >
                شامل 🌸
              </button>
              <button
                onClick={() => setMode('academic')}
                className={`flex-1 py-1 px-2 rounded-lg transition-all ${
                  mode === 'academic' ? 'bg-white text-pink-700 shadow-xs' : 'text-pink-100 hover:text-white'
                }`}
              >
                دكتورة 🎓
              </button>
              <button
                onClick={() => setMode('easy')}
                className={`flex-1 py-1 px-2 rounded-lg transition-all ${
                  mode === 'easy' ? 'bg-white text-pink-700 shadow-xs' : 'text-pink-100 hover:text-white'
                }`}
              >
                تبسيط 💡
              </button>
              <button
                onClick={() => setMode('romantic')}
                className={`flex-1 py-1 px-2 rounded-lg transition-all ${
                  mode === 'romantic' ? 'bg-white text-pink-700 shadow-xs' : 'text-pink-100 hover:text-white'
                }`}
              >
                حب ودلع ❤️
              </button>
            </div>
          </div>

          {/* Active Context Bar if studying specific lecture */}
          {(activeCourse || activeLecture) && (
            <div className="chat-context px-3 sm:px-4 py-2 bg-pink-100/60 border-b border-pink-200/80 flex items-center justify-between gap-2 text-xs text-pink-900 font-bold">
              <span className="flex items-center gap-1.5 truncate">
                <BookOpen className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                <span className="truncate">
                  {activeCourse?.nameAr} {activeLecture ? `• ${activeLecture.title}` : ''}
                </span>
              </span>
              <span className="text-[10px] bg-pink-200/70 text-pink-800 px-2 py-0.5 rounded-full shrink-0">
                سياق نشط
              </span>
            </div>
          )}

          {/* Messages Container */}
          <div ref={messagesRef} className="chat-messages flex-1 overflow-y-auto p-3 sm:p-4 space-y-4 bg-rose-50/20">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs shrink-0 font-bold ${
                    msg.sender === 'user'
                      ? 'bg-pink-100 text-pink-700'
                      : 'bg-gradient-to-tr from-pink-500 to-rose-400 text-white'
                  }`}
                >
                  {msg.sender === 'user' ? 'شيري' : '🌸'}
                </div>

                <div
                  className={`chat-message group relative p-3 sm:p-4 rounded-2xl leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-pink-500 to-rose-400 text-white rounded-tr-none shadow-xs'
                      : 'bg-white text-slate-800 rounded-tl-none border border-pink-200/80 shadow-2xs'
                  }`}
                >
                  {/* Attached user image if any */}
                  {msg.imagePreview && (
                    <img 
                      src={msg.imagePreview} 
                      alt="مرفق السؤال" 
                      className="rounded-xl max-h-48 w-auto mb-2 border border-white/40 shadow-xs object-cover" 
                    />
                  )}

                  {/* Formatted Text Content */}
                  {msg.sender === 'bot' ? (
                    <FormattedMessage text={msg.text} />
                  ) : (
                    <p className="text-xs sm:text-sm font-medium whitespace-pre-line">{msg.text}</p>
                  )}

                  {/* Action Buttons for Bot Answers */}
                  {msg.sender === 'bot' && (
                    <div className="message-actions flex items-center gap-1">
                      {onSaveNote && (
                        <button
                          onClick={() => {
                            onSaveNote({
                              title: `شرح من الشات بوت • ${activeCourse ? activeCourse.code : 'كيمياء عضوية'}`,
                              content: msg.text,
                              courseId: activeCourse?.id || 'general',
                              fileId: activeLecture?.driveFileId || activeLecture?.id,
                              fileTitle: activeLecture?.title,
                              courseCode: activeCourse?.code || 'عام'
                            });
                            setSavedNoteId(msg.id);
                            setTimeout(() => setSavedNoteId(null), 2500);
                          }}
                          className="p-1 rounded-md bg-pink-50 hover:bg-pink-100 text-pink-500 hover:text-pink-700 transition-colors cursor-pointer"
                          title="حفظ في كشكول ملاحظاتي 📓"
                        >
                          {savedNoteId === msg.id ? (
                            <span className="text-[10px] font-bold text-emerald-600 px-1">تم الحفظ ✓</span>
                          ) : (
                            <BookmarkPlus className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      <button
                        onClick={() => handleCopyMessage(msg.id, msg.text)}
                        className="p-1 rounded-md bg-pink-50 hover:bg-pink-100 text-pink-400 hover:text-pink-700 transition-colors cursor-pointer"
                        title="نسخ الشرح"
                      >
                        {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-white border border-pink-100 max-w-fit shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce [animation-delay:0.4s]" />
                <span className="text-xs text-pink-600 font-semibold mr-1">
                  الشات بوت بيحضر الشرح الكيميائي عشانك...
                </span>
              </div>
            )}
          </div>

          {/* Image preview before sending */}
          {selectedImage && (
            <div className="chat-image-preview p-2.5 bg-pink-50/90 border-t border-pink-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <img 
                  src={selectedImage.preview} 
                  alt="معاينة الصورة" 
                  className="w-12 h-12 rounded-lg object-cover border border-pink-200" 
                />
                <span className="text-xs font-bold text-slate-700">
                  صورة مسألة / ميكانيزم جاهزة للإرسال 📸
                </span>
              </div>
              <button
                onClick={() => setSelectedImage(null)}
                className="p-1 rounded-full bg-rose-100 text-rose-600 hover:bg-rose-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Dynamic Context-Aware Quick Prompts */}
          <div className="chat-prompts scroll-chips p-2 bg-pink-50/70 border-t border-pink-100 flex items-center gap-1.5 overflow-x-auto text-xs whitespace-nowrap">
            {/* Interactive Oral Quiz button */}
            <button
              onClick={() => {
                const lectureContext = activeLecture ? `محاضرة (${activeLecture.title})` : 'المحاضرة الحالية';
                const courseContext = activeCourse ? `الدكتور (${activeCourse.nameAr})` : 'الكيمياء العضوية';
                sendDirectMessage(`أنا جاهزة يا دكتور! اسألني سؤال شفوي اختباري دقيق في ${courseContext} - ${lectureContext} عشان أتأكد إني فهمت كويس، واستنى إجابتي وقيمني وشجعني 🌸`);
              }}
              className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white font-bold border border-pink-300 shadow-2xs hover:scale-102 transition-all cursor-pointer flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>اختبرني وسَمِّعلي 🎯</span>
            </button>

            {/* Listen to Tarek Voice Button */}
            {onOpenVoiceNotes && (
              <button
                onClick={onOpenVoiceNotes}
                className="px-2.5 py-1 rounded-xl bg-rose-100/80 hover:bg-rose-200 text-rose-800 font-bold border border-rose-300 transition-colors shadow-2xs cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Mic className="w-3 h-3 text-rose-600" />
                <span>فويس من طارق 🎙️</span>
              </button>
            )}

            {courseChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleQuickPrompt(chip)}
                className="px-2.5 py-1 rounded-xl bg-white text-pink-700 border border-pink-200 hover:bg-pink-100 transition-colors shadow-2xs cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div className="chat-composer p-3 bg-white border-t border-pink-100 flex items-center gap-2">
            {/* Hidden File Input */}
            <input 
              type="file" 
              ref={fileInputRef} 
              accept="image/*" 
              onChange={handleImageSelect} 
              className="hidden" 
            />

            {/* Camera / Image Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 border border-pink-200 transition-colors shrink-0 cursor-pointer"
              title="صوّري أو ارفعي صورة لمسألة أو صفحة"
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="اسألي حبيبك طارق في أي ميكانيزم، أو فضفضي يا روحي..."
              className="min-w-0 w-0 flex-1 py-2.5 px-3 rounded-xl bg-pink-50/40 border border-pink-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-pink-500"
              aria-label="رسالتك لطارق"
            />

            {/* Send Button */}
            <button
              onClick={handleSend}
              aria-label="إرسال الرسالة"
              disabled={!inputValue.trim() && !selectedImage}
              className="p-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white disabled:opacity-40 hover:from-pink-600 hover:to-rose-500 transition-all shadow-xs shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4 rotate-180" />
            </button>
          </div>

        </div>
      )}
    </>
  );
}
