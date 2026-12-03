import { EMAIL_PRESETS } from '../data/emailPresets.js';
import React, { useState, useEffect } from 'react';
import { X, Lock, Upload, Plus, FileText, HelpCircle, Sparkles, Check, Download, AlertCircle, Trash2, Key, Bot, ExternalLink, Mic, Play, Pause, Heart, Clock, RotateCcw, Eye, MessageSquare, History, Search, RefreshCw, Mail, Send, Cloud, Globe, Megaphone } from 'lucide-react';
import AuditLogPanel from './AuditLogPanel.jsx';
import { useVoiceNotes, importLegacyVoiceNotes } from '../services/voiceNotesService.js';
import { useCloudState } from '../services/cloudStore.js';
import { getEmailConfig, saveEmailConfig, getSentEmailLogs, sendCustomSystemMessage, sendAutomaticExamReport, buildSystemEmailHtml, getEmailServerStatus, emailTextToHtml } from '../services/emailService.js';
import { authorizeVisitor, getAuditServerStatus } from '../services/auditService.js';
import { publishAnnouncementToServer } from '../services/announcementService.js';



function DoctorFileSelect({ courses, doctorId, fileId, onDoctorChange, onFileChange }) {
  const doctor = courses.find(item => item.id === doctorId);
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    <label className="block text-xs font-bold text-slate-700">الدكتور:
      <select aria-label="الدكتور صاحب الملف" value={doctorId} onChange={event => onDoctorChange(event.target.value)} className="mt-1.5 w-full p-2.5 rounded-xl border border-pink-200 bg-white">
        {courses.map(item => <option key={item.id} value={item.id}>{item.nameAr}</option>)}
      </select>
    </label>
    <label className="block text-xs font-bold text-slate-700">الملف المرتبط بالمذاكرة:
      <select aria-label="الملف المرتبط بالمذاكرة" required value={fileId} onChange={event => onFileChange(event.target.value)} className="mt-1.5 w-full p-2.5 rounded-xl border border-pink-200 bg-white">
        <option value="">{doctor?.lectures?.length ? 'اختار الملف' : 'أضف ملفاً للدكتور أولاً'}</option>
        {doctor?.lectures?.map(file => <option key={file.id} value={file.driveFileId || file.id}>{file.title}</option>)}
      </select>
    </label>
  </div>;
}

export default function AdminDashboard({ 
  isOpen, 
  onClose, 
  courses, 
  points = 0,
  onResetPoints,
  timeUntilReset,
  onAddLecture, 
  onAddQuestions, 
  onAddSummary,
  onAddFlashcard,
  voiceNotes = [],
  onAddVoiceNote,
  onDeleteVoiceNote,
  onExportData,
  onImportData
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  useEffect(() => {
    const ready = event => setIsAuthenticated(Boolean(event.detail?.admin));
    const expired = () => setIsAuthenticated(false);
    window.addEventListener('shery:session-ready', ready);
    window.addEventListener('shery:cloud-ready', ready);
    window.addEventListener('shery:auth-required', expired);
    return () => { window.removeEventListener('shery:session-ready', ready); window.removeEventListener('shery:cloud-ready', ready); window.removeEventListener('shery:auth-required', expired); };
  }, []);
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState(false);
  const [activeTab, setActiveTab] = useState('pdf'); // 'pdf' | 'json-questions' | 'manual-question' | 'summary' | 'backup'
  const [contentBusy, setContentBusy] = useState(false);
  const [contentError, setContentError] = useState('');
  const runContent = async (event, handler) => {
    event?.preventDefault();
    if (contentBusy) return;
    setContentBusy(true); setContentError('');
    try { await handler(event); } catch (error) { setContentError(error.message); }
    finally { setContentBusy(false); }
  };

  // PDF Form state
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || '');
  const [jsonFileId, setJsonFileId] = useState('');
  const [lectureTitle, setLectureTitle] = useState('');
  const [lecturePdfUrl, setLecturePdfUrl] = useState('');
  const [lectureFileType, setLectureFileType] = useState('PDF');
  const [lectureFileName, setLectureFileName] = useState('');
  const [pdfSuccess, setPdfSuccess] = useState(false);

  // JSON Questions state
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [jsonSuccess, setJsonSuccess] = useState(false);

  // Manual Question state
  const [qCourseId, setQCourseId] = useState(courses[0]?.id || '');
  const [qFileId, setQFileId] = useState('');
  const [manualQuestion, setManualQuestion] = useState('');
  const [option0, setOption0] = useState('');
  const [option1, setOption1] = useState('');
  const [option2, setOption2] = useState('');
  const [option3, setOption3] = useState('');
  const [correctOption, setCorrectOption] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [tarekNote, setTarekNote] = useState('');
  const [manualSuccess, setManualSuccess] = useState(false);

  // Summary / Flashcard state
  const [summaryCourseId, setSummaryCourseId] = useState(courses[0]?.id || '');
  const [summaryFileId, setSummaryFileId] = useState('');
  const [contentType, setContentType] = useState('flashcard'); // 'flashcard' | 'capsule'
  const [fcFront, setFcFront] = useState('');
  const [fcBack, setFcBack] = useState('');
  const [fcHint, setFcHint] = useState('');
  const [capTitle, setCapTitle] = useState('');
  const [capContent, setCapContent] = useState('');
  const [summarySuccess, setSummarySuccess] = useState(false);

  // Voice Notes state
  const [vnTitle, setVnTitle] = useState('');
  const [vnCategory, setVnCategory] = useState('تشجيع ودعم');
  const [vnAudioUrl, setVnAudioUrl] = useState('');
  const [vnPreviewText, setVnPreviewText] = useState('');
  const [vnSuccess, setVnSuccess] = useState(false);
  const [vnAudioFile, setVnAudioFile] = useState(null);
  const [vnError, setVnError] = useState('');
  const [vnUploading, setVnUploading] = useState(false);
  const [vnProgress, setVnProgress] = useState(0);
  const [vnDuration, setVnDuration] = useState(0);
  const [vnDraftId, setVnDraftId] = useState(() => `vn-${crypto.randomUUID()}`);
  const voiceMigration = useVoiceNotes();

  const handleAudioUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 25 * 1024 * 1024) { setVnError('حجم الملف أكبر من ٢٥ ميجا. اختار ملفاً أصغر.'); e.target.value = ''; return; }
      setVnError(''); setVnAudioFile(file); setVnAudioUrl(''); setVnDuration(0);
      const url = URL.createObjectURL(file), audio = new Audio(url);
      const clear = () => URL.revokeObjectURL(url);
      audio.onloadedmetadata = () => { if (Number.isFinite(audio.duration)) setVnDuration(Math.round(audio.duration)); clear(); };
      audio.onerror = clear;
      if (!vnTitle) {
        setVnTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleAddVoiceNoteSubmit = async (e) => {
    e.preventDefault();
    if (vnUploading) return;
    setVnSuccess(false); setVnError('');
    if (!vnTitle.trim() || (!vnAudioFile && !vnAudioUrl.trim())) { setVnError('اكتب عنواناً واختار ملف صوت أو رابطاً مباشراً.'); return; }
    setVnUploading(true); setVnProgress(0);
    try {
      const published = await onAddVoiceNote({
        id: vnDraftId,
        title: vnTitle,
        category: vnCategory,
        audioUrl: vnAudioUrl || null,
        file: vnAudioFile,
        onProgress: setVnProgress,
        previewText: vnPreviewText || 'رسالة حب بصوت طارق لشيري ❤️',
        durationSeconds: vnDuration,
        durationText: vnDuration ? `${Math.floor(vnDuration / 60)}:${String(vnDuration % 60).padStart(2, '0')}` : '',
        date: new Date().toLocaleDateString('ar-EG')
      });
      if (!published) throw Error('التسجيل ده اتحذف من جهاز تاني. اختار الملف وسجّله بعنوان جديد لإعادة نشره.');
      setVnTitle(''); setVnAudioUrl(''); setVnPreviewText(''); setVnAudioFile(null); setVnDuration(0);
      setVnDraftId(`vn-${crypto.randomUUID()}`);
      setVnSuccess(true);
    } catch (error) { setVnError(error.message); }
    finally { setVnUploading(false); }
  };

  // Gemini API Key state
  const [geminiApiKey, setGeminiApiKey] = useState(() => localStorage.getItem('shery_gemini_api_key') || '');
  const [apiSaveSuccess, setApiSaveSuccess] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState(null); // { success: boolean, message: string }

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    localStorage.setItem('shery_gemini_api_key', geminiApiKey.trim());
    setApiSaveSuccess(true);
    setTestResult(null);
    setTimeout(() => setApiSaveSuccess(false), 3000);
  };

  const handleTestApiKey = async () => {
    const key = geminiApiKey.trim();
    if (!key) {
      setTestResult({ success: false, message: 'يرجى إدخال مفتاح الـ API أولاً!' });
      return;
    }
    setTestLoading(true);
    setTestResult(null);
    try {
      // Step 1: Query Google ModelService directly to get exact supported models for this user's key
      const modelsRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
      if (!modelsRes.ok) {
        const errJson = await modelsRes.json().catch(() => ({}));
        throw new Error(errJson.error?.message || 'مفتاح الـ API غير صالح أو غير مفعل في Google AI Studio.');
      }

      const modelsData = await modelsRes.json();
      const supported = (modelsData.models || []).filter(m =>
        m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent')
      );

      if (supported.length === 0) {
        throw new Error('لا توجد موديلات تدعم توليد النصوص في حسابك حالياً.');
      }

      // Step 2: Test generateContent with candidate models, automatically skipping any overloaded model (High Demand)
      // Sort to prioritize lightweight flash-lite and 2.0-flash first
      const sortedCandidates = [...supported].sort((a, b) => {
        const aScore = a.name.includes('flash-lite') ? 3 : a.name.includes('2.0-flash') ? 2 : a.name.includes('flash') ? 1 : 0;
        const bScore = b.name.includes('flash-lite') ? 3 : b.name.includes('2.0-flash') ? 2 : b.name.includes('flash') ? 1 : 0;
        return bScore - aScore;
      });

      let succeeded = false;
      let workingModel = null;
      let aiReply = '';
      let lastErrMsg = '';

      for (const cand of sortedCandidates) {
        const modelId = cand.name.replace('models/', '');
        try {
          const testUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${key}`;
          const res = await fetch(testUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: 'قل مرحباً يا شيري وطارق بجملة واحدة قصيرة.' }] }]
            })
          });

          const data = await res.json();
          if (res.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
            succeeded = true;
            workingModel = cand;
            aiReply = data.candidates[0].content.parts[0].text;
            localStorage.setItem('shery_gemini_active_model', modelId);
            break; // Succeeded!
          } else {
            lastErrMsg = data.error?.message || 'ضغط مؤقت';
            // If overloaded / high demand, immediately try the next model
          }
        } catch (e) {
          lastErrMsg = e.message;
        }
      }

      if (succeeded && workingModel) {
        setTestResult({
          success: true,
          message: `الاتصال ناجح 100%! تم اختيار الموديل المستقر: (${workingModel.displayName || workingModel.name}). رد الـ AI: ${aiReply}`
        });
      } else {
        throw new Error(lastErrMsg || 'سيرفرات الموديل عليها ضغط مؤقت في حسابك.');
      }
    } catch (err) {
      setTestResult({ success: false, message: 'تنبيه: ' + err.message });
    } finally {
      setTestLoading(false);
    }
  };

  const [emailModeFilter, setEmailModeFilter] = useState("الكل");
  const [emailTimeFilter, setEmailTimeFilter] = useState("الكل");

  useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    let cancelled = false;
    getAuditServerStatus().then(status => {
      // server is reachable
    }).catch(() => {
      // Keep admin authenticated even if transient network check fails
    });
    return () => { cancelled = true; };
  }, [isOpen, isAuthenticated]);

  // Email Dispatcher State
  const [emailConfig, setEmailConfig] = useCloudState('email-config', () => getEmailConfig(), { legacyKeys: ['shery_email_config_v2'], adminOnly: true });
  const [emailSubject, setEmailSubject] = useState('🌸 إشعار متابعة وتفوق أكاديمي — Shery\'s World');
  const [emailHeadline, setEmailHeadline] = useState('مرحباً دكتورة شيرين 🌸');
  const [emailMessage, setEmailMessage] = useState('رصدت منظومة المتابعة الذكية اليوم تميزكِ الاستثنائي في مذاكرة الكيمياء العضوية.\nخطوة تلو الأخرى نحو رسالة الماجستير بكل تفوق وفخر! ✨');
  const [emailSending, setEmailSending] = useState(false);
  const [emailTestSending, setEmailTestSending] = useState(false);
  const [emailSendResult, setEmailSendResult] = useState(null);
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [emailServerReady, setEmailServerReady] = useState(null);
  const [emailServerInfo, setEmailServerInfo] = useState({ provider: null, senderEmail: '', testEmail: 'tarekattallah0@gmail.com' });
  const [sentLogs, setSentLogs] = useCloudState('email-logs', () => getSentEmailLogs(), { legacyKeys: ['shery_email_sent_logs_v2'], adminOnly: true });

  useEffect(() => {
    if (!isOpen || !isAuthenticated || activeTab !== 'emails') return;
    let cancelled = false;
    getEmailServerStatus().then(status => {
      if (cancelled) return;
      setEmailServerReady(status.configured);
      setEmailServerInfo({
        provider: status.provider || null,
        senderEmail: status.senderEmail || '',
        testEmail: status.testEmail || 'tarekattallah0@gmail.com'
      });
      setEmailConfig(saveEmailConfig({ targetEmail: status.targetEmail, tarekEmail: status.tarekEmail }));
      if (!status.configured) setEmailSendResult({ success: false, message: 'إعدادات Gmail غير مضافة بعد على السيرفر: أضف GMAIL_USER و GMAIL_APP_PASSWORD في إعدادات Vercel لتفعيل الإرسال المباشر.' });
    }).catch(error => { if (!cancelled) setEmailSendResult({ success: false, message: error.message }); });
    return () => { cancelled = true; };
  }, [isOpen, isAuthenticated, activeTab]);

  const handleUpdateEmailConfig = (updates) => {
    const updated = saveEmailConfig(updates);
    setEmailConfig(updated);
  };

  const handleSendCustomEmail = async (e) => {
    e?.preventDefault();
    if (!emailMessage.trim()) return;

    setEmailSending(true);
    setEmailSendResult(null);

    try {
      await sendCustomSystemMessage({
        subject: emailSubject,
        headline: emailHeadline,
        messageText: emailMessage,
        recipientMode: 'shery'
      });

      setEmailSendResult({
        success: true,
        message: `تم إرسال الرسالة بنجاح إلى بريد دكتورة شيرين (${emailConfig.targetEmail}) 💌`
      });
      setSentLogs(getSentEmailLogs());
    } catch (err) {
      setEmailSendResult({
        success: false,
        message: `حدث خطأ أثناء الإرسال: ${err.message}`
      });
    } finally {
      setEmailSending(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!emailMessage.trim()) return;
    const testAddr = emailServerInfo.testEmail || 'tarekattallah0@gmail.com';

    setEmailTestSending(true);
    setEmailSendResult(null);

    try {
      await sendCustomSystemMessage({
        subject: emailSubject,
        headline: emailHeadline,
        messageText: emailMessage,
        recipientMode: 'test',
        targetEmail: testAddr
      });

      setEmailSendResult({
        success: true,
        message: `تم إرسال رسالة الاختبار بنجاح إلى (${testAddr}) فقط — راجع الـ Inbox هناك للتأكد 🧪✅`
      });
      setSentLogs(getSentEmailLogs());
    } catch (err) {
      setEmailSendResult({
        success: false,
        message: `فشل إرسال رسالة الاختبار: ${err.message}`
      });
    } finally {
      setEmailTestSending(false);
    }
  };

  const [platformPublishing, setPlatformPublishing] = useState(false);
  const [platformPublishResult, setPlatformPublishResult] = useState(null);

  const handlePublishPlatformAnnouncement = async (e) => {
    e?.preventDefault();
    if (!emailMessage.trim()) return;

    setPlatformPublishing(true);
    setPlatformPublishResult(null);

    try {
      await publishAnnouncementToServer({
        headline: emailHeadline || 'مرحباً دكتورة شيرين 🌸',
        message: emailMessage,
        badge: 'إشعار صادر عن المنظومة الأكاديمية الذكية 🌸'
      });

      setPlatformPublishResult({
        success: true,
        message: 'تم نشر الإشعار في المنصة بنجاح 100%! هيظهر لدكتورة شيرين أول ما تفتح الموقع كأول مفاجأة رسمية 🌸✨'
      });
      setTimeout(() => setPlatformPublishResult(null), 8000);
    } catch (err) {
      setPlatformPublishResult({
        success: false,
        message: `تعذر النشر: ${err.message}`
      });
    } finally {
      setPlatformPublishing(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try { await authorizeVisitor(pinInput.trim(), { requireAdmin: true }); setIsAuthenticated(true);setAuthError(false);setPinInput(''); }
    catch (error) { setAuthError(error.message || "تعذر تسجيل الدخول."); }
  };

  const handleAddPdf = async (e) => {
    e.preventDefault();
    if (!lectureTitle.trim() || !lecturePdfUrl.trim()) return;

    await onAddLecture(selectedCourseId, {
      id: `lec-${Date.now()}`,
      title: lectureTitle,
      doctorId: selectedCourseId,
      pdfUrl: lecturePdfUrl,
      fileType: lectureFileType,
      fileName: lectureFileName,
      date: new Date().toISOString().split('T')[0]
    });

    setLectureTitle('');
    setLecturePdfUrl('');
    setLectureFileName('');
    setPdfSuccess(true);
    setTimeout(() => setPdfSuccess(false), 3000);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setLecturePdfUrl(String(reader.result));
      reader.readAsDataURL(file);
      setLectureFileName(file.name);
      setLectureFileType(file.name.split('.').at(-1).toUpperCase());
      if (!lectureTitle) {
        setLectureTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleImportJsonQuestions = async () => {
    try {
      setJsonError('');
      const parsed = JSON.parse(jsonInput);
      const targetCourse = selectedCourseId;
      if (!jsonFileId) throw new Error('اختار الملف الذي ستظهر تحته الأسئلة.');
      let questionsToAdd = [];

      if (Array.isArray(parsed)) {
        questionsToAdd = parsed;
      } else if (parsed.questions && Array.isArray(parsed.questions)) {
        questionsToAdd = parsed.questions;
      } else {
        throw new Error('صيغة الملف غير متطابقة. يجب أن يحتوي على مصفوفة من الأسئلة.');
      }

      if (!questionsToAdd.length || !questionsToAdd.every(question => typeof question.question === 'string' && question.question.trim() &&
        Array.isArray(question.options) && question.options.length >= 2 && question.options.every(option => typeof option === 'string') &&
        Number.isInteger(question.correctAnswer) && question.correctAnswer >= 0 && question.correctAnswer < question.options.length)) {
        throw new Error('كل سؤال يحتاج نصاً واختيارات ورقم إجابة صحيحاً يبدأ من صفر.');
      }
      await onAddQuestions(targetCourse, questionsToAdd.map((question, index) => ({ ...question,
        id: `q-import-${Date.now()}-${index}`, doctorId: targetCourse, studyFileId: jsonFileId })));
      setJsonSuccess(true);
      setJsonInput('');
      setTimeout(() => setJsonSuccess(false), 3000);
    } catch (err) {
      setJsonError('تعذر إضافة الأسئلة: ' + err.message);
    }
  };

  const handleJsonFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setJsonInput(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  const handleAddManualQuestion = async (e) => {
    e.preventDefault();
    if (!qFileId || !manualQuestion.trim() || !option0.trim() || !option1.trim()) return;

    const newQ = {
      id: `q-${Date.now()}`,
      doctorId: qCourseId,
      studyFileId: qFileId,
      question: manualQuestion,
      options: [option0, option1, option2 || 'لا شيء مما سبق', option3 || 'جميع ما سبق'],
      correctAnswer: Number(correctOption),
      explanation: explanation || '',
      tarekNote: tarekNote || 'شاطرة يا شيري يا روحي ❤️'
    };

    await onAddQuestions(qCourseId, [newQ]);
    setManualQuestion('');
    setOption0('');
    setOption1('');
    setOption2('');
    setOption3('');
    setExplanation('');
    setTarekNote('');
    setManualSuccess(true);
    setTimeout(() => setManualSuccess(false), 3000);
  };

  const handleAddSummaryOrCard = async (e) => {
    e.preventDefault();
    if (!summaryFileId) return;
    if (contentType === 'flashcard') {
      if (!fcFront.trim() || !fcBack.trim()) return;
      await onAddFlashcard(summaryCourseId, {
        id: `fc-${Date.now()}`,
        doctorId: summaryCourseId,
        studyFileId: summaryFileId,
        front: fcFront,
        back: fcBack,
        hint: fcHint
      });
      setFcFront('');
      setFcBack('');
      setFcHint('');
    } else {
      if (!capTitle.trim() || !capContent.trim()) return;
      await onAddSummary(summaryCourseId, {
        id: `sum-${Date.now()}`,
        doctorId: summaryCourseId,
        studyFileId: summaryFileId,
        title: capTitle,
        type: 'capsule',
        content: capContent
      });
      setCapTitle('');
      setCapContent('');
    }
    setSummarySuccess(true);
    setTimeout(() => setSummarySuccess(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="لوحة تحكم طارق" className="modal-panel glass-card bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 border-2 border-pink-300 shadow-2xl relative max-h-[92vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-slate-100 hover:bg-pink-100 text-slate-500 hover:text-pink-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* PIN Screen if not authenticated */}
        {!isAuthenticated ? (
          <div className="py-8 text-center max-w-sm mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-400 mx-auto flex items-center justify-center text-white mb-4 shadow-lg shadow-pink-200">
              <Lock className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-black text-slate-800 mb-1">
              لوحة تحكم الباشمهندس طارق 🛠️
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              أدخل الرقم السري لإضافة ملفات جديدة، أسئلة، أو ملخصات لشيري.
            </p>

            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="password"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setAuthError(false);
                }}
                placeholder="أدخل الرقم السري"
                className={`w-full text-center py-3 px-4 rounded-xl border bg-pink-50/40 text-base font-bold tracking-widest text-slate-800 focus:outline-none focus:border-pink-500 ${
                  authError ? 'border-rose-400 bg-rose-50/40' : 'border-pink-200'
                }`}
                autoFocus
              />

              {authError && (
                <p className="text-xs text-rose-500 font-bold">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white font-bold text-sm shadow-md shadow-pink-200 hover:from-pink-600 hover:to-rose-500 transition-all cursor-pointer"
              >
                دخول لوحة التحكم
              </button>
            </form>
          </div>
        ) : (
          /* Main Authenticated Dashboard */
          <div>
            {/* Header */}
            <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-pink-100 pb-4">
              <div>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 font-bold">
                  Admin Panel • Eng. Tarek
                </span>
                <h3 className="text-xl font-black text-slate-800 mt-1">
                  إدارة محتوى منصة شيري 🌸
                </h3>
              </div>
              <div className="text-xs text-slate-400">
                المحتوى بيتحفظ على السيرفر وبيظهر على كل الأجهزة
              </div>
            </div>

            {/* Points & 8-Hour Reset Status Banner */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-pink-50 via-rose-50 to-pink-50 border border-pink-200/90 mb-6 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white border border-pink-200 flex items-center justify-center text-pink-500 shadow-xs shrink-0">
                  <Heart className="w-5 h-5 fill-pink-500 text-pink-500 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">نقاط تقدم شيري الحالية:</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-pink-500 text-white font-black text-xs shadow-2xs">
                      {points} نقطة حب
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-rose-400" />
                    <span>دورة الـ 8 ساعات • تتصفر تلقائياً بعد: <strong>{timeUntilReset || '8 ساعات'}</strong></span>
                  </p>
                </div>
              </div>

              {onResetPoints && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('هل تريد تصفير نقاط التقدم لشيري يدوياً والبدء بدورة 8 ساعات جديدة؟')) {
                      onResetPoints();
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold transition-all shadow-2xs hover:shadow-xs flex items-center gap-1.5 cursor-pointer"
                  title="تصفير النقاط والبدء بدورة 8 ساعات جديدة الآن"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تصفير النقاط الآن 🔄</span>
                </button>
              )}
            </div>

            {/* Dashboard Tabs */}
            <div className="admin-tabs flex items-center gap-1.5 p-1.5 bg-pink-50/70 rounded-2xl mb-6 overflow-x-auto text-xs font-bold whitespace-nowrap border border-pink-100">
              <button
                onClick={() => setActiveTab('pdf')}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeTab === 'pdf' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>إضافة ملف للدكتور</span>
              </button>

              <button
                onClick={() => setActiveTab('json-questions')}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeTab === 'json-questions' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>رفع أسئلة JSON 📄</span>
              </button>

              <button
                onClick={() => setActiveTab('manual-question')}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeTab === 'manual-question' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة سؤال يدوي</span>
              </button>

              <button
                onClick={() => setActiveTab('summary')}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeTab === 'summary' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>إضافة كبسولة / كارت</span>
              </button>

              <button
                onClick={() => setActiveTab('ai-settings')}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeTab === 'ai-settings' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>إعدادات الذكاء الاصطناعي (Gemini Key) 🔑</span>
              </button>

              <button
                onClick={() => setActiveTab('voice-notes')}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeTab === 'voice-notes' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>تسجيلات وفويسات طارق 🎙️</span>
              </button>

              <button
                onClick={() => setActiveTab('activity')}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'activity' ? 'bg-pink-500 text-white shadow-xs font-black' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>سجل النشاط والتغييرات 👁️</span>
              </button>

              <button
                onClick={() => { setActiveTab('emails'); setSentLogs(getSentEmailLogs()); }}
                className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'emails' ? 'bg-pink-500 text-white shadow-xs font-black' : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>إرسال رسائل الإيميل لشيرين 💌</span>
              </button>
            </div>

            {/* TAB 1: Add PDF Lecture */}
            {activeTab === 'pdf' && (
              <form onSubmit={event => void runContent(event, handleAddPdf)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      اختيار الدكتور:
                    </label>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => { setSelectedCourseId(e.target.value); setJsonFileId(''); }}
                      className="w-full py-2.5 px-3 rounded-xl border border-pink-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-pink-500"
                    >
                      {courses.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>

                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">نوع الملف:</label>
                  <select value={lectureFileType} onChange={event => setLectureFileType(event.target.value)} className="w-full p-2.5 rounded-xl border border-pink-200 bg-white text-xs">
                    {['PDF', 'DOCX', 'PPTX'].map(type => <option key={type} value={type}>{type}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    عنوان المحاضرة أو الموضوع:
                  </label>
                  <input
                    type="text"
                    value={lectureTitle}
                    onChange={(e) => setLectureTitle(e.target.value)}
                    placeholder="مثال: المحاضرة 3: تفاعلات الإضافة الفراغية Stereospecific Additions"
                    className="w-full py-2.5 px-3 rounded-xl border border-pink-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    رابط الملف (أو اختار ملفاً من جهازك):
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={lecturePdfUrl}
                      onChange={(e) => setLecturePdfUrl(e.target.value)}
                      placeholder="رابط الملف المباشر أو رابط Google Drive..."
                      className="min-w-0 w-full flex-1 py-2.5 px-3 rounded-xl border border-pink-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-pink-500"
                    />
                    <label className="px-4 py-2.5 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-700 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع من الجهاز</span>
                      <input 
                        type="file" 
                        accept=".pdf,.docx,.pptx"
                        onChange={handleFileUpload} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                </div>

                {pdfSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>تمت إضافة الملف تحت الدكتور المختار! 🎉</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-sm shadow-md shadow-pink-200 transition-all cursor-pointer"
                >
                  حفظ ونشر المحاضرة لشيري 🌸
                </button>
              </form>
            )}

            {/* TAB 2: Upload Questions via JSON */}
            {activeTab === 'json-questions' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <DoctorFileSelect courses={courses} doctorId={selectedCourseId} fileId={jsonFileId} onDoctorChange={id => { setSelectedCourseId(id); setJsonFileId(''); }} onFileChange={setJsonFileId} />

                  <label className="px-4 py-2 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-700 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>اختيار ملف JSON من جهازك</span>
                    <input 
                      type="file" 
                      accept=".json" 
                      onChange={handleJsonFileUpload} 
                      className="hidden" 
                    />
                  </label>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      أو الصق محتوى ملف الـ JSON هنا مباشرة:
                    </label>
                    <button
                      type="button"
                      onClick={() => setJsonInput(`[
  {
    "question": "ما هو نوع الميكانيزم في تفاعل ...؟",
    "options": ["SN1", "SN2", "E1", "E2"],
    "correctAnswer": 1,
    "explanation": "شرح علمي لتثبيت المعلومة عند شيري...",
    "tarekNote": "شاطرة يا شيري يا روحي ❤️"
  }
]`)}
                      className="text-xs text-pink-600 hover:underline font-semibold"
                    >
                      نموذج جاهز للتجربة
                    </button>
                  </div>
                  <textarea
                    rows={8}
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    placeholder='الصق مصفوفة JSON هنا مثل: [{"question": "...", "options": ["..."], "correctAnswer": 0, "explanation": "...", "tarekNote": "..."}]'
                    className="w-full p-3 font-mono text-xs rounded-xl border border-pink-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-pink-500"
                  />
                </div>

                {jsonError && (
                  <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold border border-rose-200 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{jsonError}</span>
                  </div>
                )}

                {jsonSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>تم استيراد الأسئلة بنجاح وتحديث أسئلة الملف المختار! 🎉</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void runContent(null, handleImportJsonQuestions)}
                  disabled={!jsonInput.trim()}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-sm shadow-md shadow-pink-200 transition-all disabled:opacity-50 cursor-pointer"
                >
                  استيراد وإضافة الأسئلة للملف 🚀
                </button>
              </div>
            )}

            {/* TAB 3: Add Manual Question */}
            {activeTab === 'manual-question' && (
              <form onSubmit={event => void runContent(event, handleAddManualQuestion)} className="space-y-3.5">
                <DoctorFileSelect courses={courses} doctorId={qCourseId} fileId={qFileId} onDoctorChange={id => { setQCourseId(id); setQFileId(''); }} onFileChange={setQFileId} />

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    نص السؤال:
                  </label>
                  <textarea
                    rows={2}
                    value={manualQuestion}
                    onChange={(e) => setManualQuestion(e.target.value)}
                    placeholder="اكتب السؤال الكيميائي هنا..."
                    className="w-full p-2.5 rounded-xl border border-pink-200 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">الخيار 1:</label>
                    <input
                      type="text"
                      value={option0}
                      onChange={(e) => setOption0(e.target.value)}
                      placeholder="الخيار الأول"
                      className="w-full p-2 rounded-xl border border-pink-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">الخيار 2:</label>
                    <input
                      type="text"
                      value={option1}
                      onChange={(e) => setOption1(e.target.value)}
                      placeholder="الخيار الثاني"
                      className="w-full p-2 rounded-xl border border-pink-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">الخيار 3:</label>
                    <input
                      type="text"
                      value={option2}
                      onChange={(e) => setOption2(e.target.value)}
                      placeholder="الخيار الثالث"
                      className="w-full p-2 rounded-xl border border-pink-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">الخيار 4:</label>
                    <input
                      type="text"
                      value={option3}
                      onChange={(e) => setOption3(e.target.value)}
                      placeholder="الخيار الرابع"
                      className="w-full p-2 rounded-xl border border-pink-200 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      أي خيار هو الصحيح؟
                    </label>
                    <select
                      value={correctOption}
                      onChange={(e) => setCorrectOption(e.target.value)}
                      className="w-full py-2 px-3 rounded-xl border border-emerald-300 bg-emerald-50/50 text-xs font-bold text-emerald-800"
                    >
                      <option value={0}>الخيار 1</option>
                      <option value={1}>الخيار 2</option>
                      <option value={2}>الخيار 3</option>
                      <option value={3}>الخيار 4</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-rose-700 mb-1">
                      رسالة تشجيع خاصة من طارق (tarekNote):
                    </label>
                    <input
                      type="text"
                      value={tarekNote}
                      onChange={(e) => setTarekNote(e.target.value)}
                      placeholder="مثال: شاطرة يا شيري يا روحي فخور بيكي جداً ❤️"
                      className="w-full p-2 rounded-xl border border-rose-300 bg-rose-50/40 text-xs text-rose-900 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    التفسير والشرح العلمي:
                  </label>
                  <input
                    type="text"
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="شرح سبب صحة الإجابة للمذاكرة..."
                    className="w-full p-2 rounded-xl border border-pink-200 text-xs"
                  />
                </div>

                {manualSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>تمت إضافة السؤال بنجاح! 🌸</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white font-bold text-xs sm:text-sm shadow-md shadow-pink-200 transition-all hover:scale-102 cursor-pointer"
                >
                  إضافة السؤال لبنك الأسئلة
                </button>
              </form>
            )}

            {/* TAB 4: Add Summary or Flashcard */}
            {activeTab === 'summary' && (
              <form onSubmit={event => void runContent(event, handleAddSummaryOrCard)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DoctorFileSelect courses={courses} doctorId={summaryCourseId} fileId={summaryFileId} onDoctorChange={id => { setSummaryCourseId(id); setSummaryFileId(''); }} onFileChange={setSummaryFileId} />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      النوع:
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setContentType('flashcard')}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                          contentType === 'flashcard' ? 'bg-pink-500 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        كارت فلاش (وجه وظهر)
                      </button>
                      <button
                        type="button"
                        onClick={() => setContentType('capsule')}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                          contentType === 'capsule' ? 'bg-pink-500 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        كبسولة ملخصة
                      </button>
                    </div>
                  </div>
                </div>

                {contentType === 'flashcard' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        وجه الكارت (المفهوم أو السؤال):
                      </label>
                      <input
                        type="text"
                        value={fcFront}
                        onChange={(e) => setFcFront(e.target.value)}
                        placeholder="مثال: ما هو ناتج تفاعل ديلز-ألدر مع Trans-dienophile؟"
                        className="w-full p-2.5 rounded-xl border border-pink-200 text-xs sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ظهر الكارت (الناتج والتفسير السريع):
                      </label>
                      <textarea
                        rows={3}
                        value={fcBack}
                        onChange={(e) => setFcBack(e.target.value)}
                        placeholder="مثال: يعطي ناتج Trans في الحلقة المتكونة لأن التفاعل Stereospecific..."
                        className="w-full p-2.5 rounded-xl border border-pink-200 text-xs sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        تلميح اختياري:
                      </label>
                      <input
                        type="text"
                        value={fcHint}
                        onChange={(e) => setFcHint(e.target.value)}
                        placeholder="تلميح يساعدها في التفكير..."
                        className="w-full p-2 rounded-xl border border-pink-200 text-xs"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        عنوان الكبسولة:
                      </label>
                      <input
                        type="text"
                        value={capTitle}
                        onChange={(e) => setCapTitle(e.target.value)}
                        placeholder="مثال: القواعد الذهبية لحل أطياف الـ Mass Spec"
                        className="w-full p-2.5 rounded-xl border border-pink-200 text-xs sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        محتوى التلخيص:
                      </label>
                      <textarea
                        rows={5}
                        value={capContent}
                        onChange={(e) => setCapContent(e.target.value)}
                        placeholder="اكتب نقاط التلخيص هنا..."
                        className="w-full p-2.5 rounded-xl border border-pink-200 text-xs sm:text-sm leading-relaxed"
                      />
                    </div>
                  </>
                )}

                {summarySuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>تمت الإضافة بنجاح لمذاكرة الملف! 🌸</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white font-bold text-xs sm:text-sm shadow-md shadow-pink-200 transition-all cursor-pointer"
                >
                  حفظ في قسم المذاكرة السريعة
                </button>
              </form>
            )}

            {/* TAB 5: AI & Gemini API Settings */}
            {activeTab === 'ai-settings' && (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-50 to-rose-50/70 border border-pink-200">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Bot className="w-5 h-5 text-pink-600" />
                    <h4 className="text-sm font-bold text-slate-800">
                      تفعيل محرك الذكاء الاصطناعي (Google Gemini) للشات بوت 🌸
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    بمجرد وضع مفتاح الـ <strong>Gemini API Key</strong>، هيتحول شات بوت شيري لمساعد ذكي عملاق؛ هيشرح أصعب ميكانيزمات الكيمياء العضوية، أطياف الـ NMR، يحلل الصور والمسائل، ويتحاور مع شيري بحرية تامة وبأسلوبك المشجع!
                  </p>
                </div>

                <form onSubmit={handleSaveApiKey} className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        مفتاح Gemini API Key الخاص بك:
                      </label>
                      <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-pink-600 hover:text-pink-700 font-bold flex items-center gap-1 hover:underline"
                      >
                        <span>الحصول على مفتاح مجاني من Google AI Studio</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="relative">
                      <input
                        type="password"
                        value={geminiApiKey}
                        onChange={(e) => setGeminiApiKey(e.target.value)}
                        placeholder="AIzaSy..."
                        className="w-full p-3 pl-10 rounded-xl border border-pink-200 bg-white font-mono text-xs text-slate-800 focus:outline-none focus:border-pink-500"
                      />
                      <Key className="w-4 h-4 text-pink-400 absolute left-3 top-3.5" />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      المفتاح بيتحفظ في متصفحك بشكل آمن وخاص ولا يشارك مع أي جهة خارجية.
                    </p>
                  </div>

                  {apiSaveSuccess && (
                    <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>تم حفظ مفتاح الـ API بنجاح! شات بوت شيري جاهز الآن. 🎉</span>
                    </div>
                  )}

                  {testResult && (
                    <div className={`p-3 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                      testResult.success 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}>
                      {testResult.success ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      <span className="leading-relaxed">{testResult.message}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-stretch gap-3">
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-pink-200 transition-all cursor-pointer"
                    >
                      حفظ المفتاح وتفعيله
                    </button>

                    <button
                      type="button"
                      onClick={handleTestApiKey}
                      disabled={testLoading || !geminiApiKey.trim()}
                      className="px-5 py-3 rounded-xl bg-white hover:bg-pink-50 text-pink-700 font-bold text-xs sm:text-sm border border-pink-200 shadow-2xs transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                    >
                      {testLoading ? (
                        <>
                          <span className="w-3.5 h-3.5 rounded-full border-2 border-pink-500 border-t-transparent animate-spin" />
                          <span>جاري الاختبار...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-pink-500" />
                          <span>اختبار الاتصال</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {contentBusy && <p role="status" className="p-3 text-sm text-pink-700">جاري رفع الملفات وحفظ المحتوى على السيرفر…</p>}
            {contentError && <p role="alert" className="p-3 bg-rose-50 text-rose-800 rounded-xl text-sm">{contentError}</p>}
            {/* TAB 6: Voice Notes Management */}
            {activeTab === 'voice-notes' && (
              <div className="space-y-6">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-50 to-rose-50/70 border border-pink-200">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Mic className="w-5 h-5 text-pink-600" />
                    <h4 className="text-sm font-bold text-slate-800">
                      رفع وتسجيل كبسولات صوتية بصوتك لشيري 🎙️❤️
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    تقدر ترفع أي فويس ريكورد بصوتك من موبايلك (صيغة MP3 أو WAV أو M4A)، وشيري تقدر تفتحه من شريط الأدوات، أو من الشات بوت، أو من زرار الدلع لما تحس بضغط!
                  </p>
                </div>

                <form onSubmit={handleAddVoiceNoteSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        عنوان التسجيل الصوتي:
                      </label>
                      <input
                        type="text"
                        value={vnTitle}
                        onChange={(e) => setVnTitle(e.target.value)}
                        placeholder="مثال: فويس صباح الخير والروقان قبل المذاكرة"
                        className="w-full py-2.5 px-3 rounded-xl border border-pink-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        نوع التسجيل / المناسبة:
                      </label>
                      <select
                        value={vnCategory}
                        onChange={(e) => setVnCategory(e.target.value)}
                        className="w-full py-2.5 px-3 rounded-xl border border-pink-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-pink-500"
                      >
                        <option value="تشجيع ودعم">تشجيع ودعم 🌸</option>
                        <option value="حب ورومانسية">حب ورومانسية ❤️</option>
                        <option value="صباح الخير">صباح الخير والقهوة ☕</option>
                        <option value="طاقة إيجابية">طاقة إيجابية وراحة 💆‍♀️</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      ملف الصوت (ارفع من جهازك/موبايلك أو الصق رابط):
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={vnAudioUrl}
                        onChange={(e) => { setVnAudioUrl(e.target.value); setVnAudioFile(null); }}
                        disabled={vnUploading}
                        placeholder="رابط مباشر لملف صوتي أو ارفع ملف من جهازك..."
                        className="min-w-0 w-full flex-1 py-2.5 px-3 rounded-xl border border-pink-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-pink-500 font-mono"
                      />
                      <label className="px-4 py-2.5 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-700 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{vnAudioFile?.name || 'اختيار ملف صوت'}</span>
                        <input 
                          type="file" 
                          accept="audio/*" 
                          disabled={vnUploading}
                          onChange={handleAudioUpload} 
                          className="hidden" 
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      رسالة نصية مرافقة للتسجيل:
                    </label>
                    <input
                      type="text"
                      value={vnPreviewText}
                      onChange={(e) => setVnPreviewText(e.target.value)}
                      placeholder="مثال: خدي نفس عميق وافتكري إن طارق فخور بيكي في كل لحظة ❤️"
                      className="w-full py-2.5 px-3 rounded-xl border border-pink-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-pink-500"
                    />
                  </div>

                  {vnSuccess && (
                    <div role="status" className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>تم حفظ ونشر التسجيل الصوتي لشيري بنجاح! 🎙️🎉</span>
                    </div>
                  )}

                  {vnError && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{vnError}</p>}
                  {vnUploading && <p role="status" className="text-xs text-pink-700">{vnProgress < 100 ? `جاري رفع التسجيل… ${vnProgress}٪` : 'اكتمل رفع الملف؛ جاري تأكيد نشره…'}</p>}

                  <button
                    type="submit"
                    disabled={vnUploading || voiceMigration.migrating}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-sm shadow-md shadow-pink-200 transition-all cursor-pointer"
                  >
                    {vnUploading ? 'جاري الرفع والنشر…' : 'رفع ونشر التسجيل لشيري'}
                  </button>
                </form>

                {/* List of existing voice notes with delete option */}
                {(voiceMigration.localCount > 0 || voiceMigration.error || voiceMigration.migrating) && <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-sm text-amber-900">
                  <p>{voiceMigration.migrating ? 'جاري نقل الفويسات القديمة من الجهاز…' : `فيه ${voiceMigration.localCount} تسجيل قديم على الجهاز محتاج النقل للسيرفر.`}</p>
                  {voiceMigration.error && <p role="alert" className="break-words">{voiceMigration.error}</p>}
                  <button disabled={voiceMigration.migrating || vnUploading} onClick={() => void importLegacyVoiceNotes()} className="min-h-11 px-4 rounded-xl bg-white border border-amber-200 font-bold">إعادة نقل التسجيلات القديمة</button>
                </div>}
                <div className="pt-4 border-t border-pink-100">
                  <h4 className="text-xs font-bold text-slate-700 mb-3">
                    التسجيلات الصوتية الحالية ({voiceNotes.length}):
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {voiceNotes.map((vn) => (
                      <div 
                        key={vn.id}
                        className="p-3 rounded-xl bg-pink-50/40 border border-pink-100 flex items-center justify-between gap-2"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <Mic className="w-4 h-4 text-pink-500" />
                          <span className="text-xs font-bold text-slate-800">{vn.title}</span>
                          <span className="text-[10px] bg-pink-100 text-pink-700 px-2 py-0.5 rounded-md font-semibold">
                            {vn.category}
                          </span>
                        </div>
                        {onDeleteVoiceNote && (
                          <button
                            type="button"
                            onClick={async () => { try { await onDeleteVoiceNote(vn.id); } catch (error) { setVnError(error.message); } }}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                            title="حذف التسجيل"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'activity' && <AuditLogPanel />}

            {/* TAB 8: Emails Dispatcher & Progress Reports */}
            {activeTab === 'emails' && (
              <div className="space-y-6">
                
                {/* Header Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-pink-50 via-rose-50 to-purple-50 border border-pink-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-600 to-purple-600 text-white flex items-center justify-center text-xl shadow-xs shrink-0">
                      💌
                    </div>
                    <div>
                      <h4 className="text-base font-black text-slate-800 flex flex-wrap items-center gap-2">
                        <span>مركز التحكم في إشعارات ورسائل الإيميل لشيرين</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          emailServerReady === true
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : emailServerReady === false
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {emailServerReady === true
                            ? `متصل (${emailServerInfo.provider === 'gmail' ? 'Gmail' : 'Resend'}) • ${emailConfig.targetEmail}`
                            : emailServerReady === false
                              ? 'بانتظار إضافة GMAIL_USER و GMAIL_APP_PASSWORD في Vercel'
                              : 'جاري فحص إعدادات البريد…'}
                        </span>
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        اكتب أي رسالة في بالك، وهتوصل لشيرين كإشعار رسمي تلقائي من المنصة كأن السيستم هو اللي باعتها لمتابعتها! 🌸
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setEmailPreviewOpen(!emailPreviewOpen)}
                      className="px-3 py-1.5 rounded-xl border border-purple-200 bg-white text-purple-700 hover:bg-purple-50 text-xs font-bold transition-colors flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{emailPreviewOpen ? 'إخفاء المعاينة' : 'معاينة شكل الإيميل 👁️'}</span>
                    </button>
                  </div>
                </div>

                {/* Settings & Automation Bar */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
                  <span className="text-xs font-black text-slate-800 block border-b border-slate-100 pb-2">
                    ⚙️ إعدادات الإرسال والمتابعة التلقائية:
                  </span>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Auto Exam Reports Toggle */}
                    <div className="p-3 rounded-xl bg-pink-50/60 border border-pink-100 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">إرسال تقرير بعد كل امتحان 🏆</span>
                        <span className="text-[10px] text-slate-500">يرسل تقرير بنتيجتها وملاحظات طارق تلقائياً</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailConfig.autoExamReports}
                        onChange={(e) => handleUpdateEmailConfig({ autoExamReports: e.target.checked })}
                        className="w-4 h-4 text-pink-600 rounded focus:ring-pink-400 cursor-pointer"
                      />
                    </div>

                    {/* Target Email (Shery) */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        بريد دكتورة شيرين (المستلم):
                      </label>
                      <input
                        type="email"
                        value={emailConfig.targetEmail}
                        readOnly
                        placeholder="shrieenabdella@gmail.com"
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 font-mono"
                      />
                    </div>

                    {/* Test Email (Tarek) */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        إيميل الاختبار لطارق (للتجربة قبل الإرسال):
                      </label>
                      <input
                        type="email"
                        value={emailServerInfo.testEmail || 'tarekattallah0@gmail.com'}
                        readOnly
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-amber-200 bg-amber-50/60 font-mono text-amber-900"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
                    {emailServerReady === true && emailServerInfo.senderEmail
                      ? `الإرسال مفعل ومربوط حالياً عبر (${emailServerInfo.senderEmail}) إلى بريد شيرين (${emailConfig.targetEmail}). لن يظهر تأكيد نجاح إلا بعد استلام السيرفر وتأكيد الإرسال.`
                      : 'الإرسال عبر Gmail يحتاج إضافة المتغيرين GMAIL_USER (إيميلك) و GMAIL_APP_PASSWORD (كلمة مرور التطبيق من جوجل) في إعدادات Vercel ثم عمل Redeploy. لن يظهر تأكيد نجاح إلا بعد قبول مزود البريد للرسالة.'}
                  </p>

                </div>

                {/* Secret Custom Message Composer */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-pink-200 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-100 pb-3">
                    <div>
                      <h5 className="text-sm font-black text-slate-800">
                        ✍️ كتابة وإرسال إشعار مخصص لشيرين:
                      </h5>
                      <span className="text-[11px] text-slate-500">
                        الرسالة تظهر في إيميلها كإشعار رسمي من المنصة وبنفس ألوان Shery's World وتوقيع حبيبها طارق.
                      </span>
                    </div>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-600">
                        ⚡ نماذج رسائل جاهزة سريعة (اضغط لتعبئة الرسالة فوراً):
                      </span>
                      <span className="text-[11px] font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded-full border border-pink-200">
                        {EMAIL_PRESETS.filter(preset => (emailModeFilter === 'الكل' || preset.mode === emailModeFilter) && (emailTimeFilter === 'الكل' || preset.time === emailTimeFilter)).length} رسالة جاهزة 💌
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="text-xs text-slate-600">المود:
                        <select aria-label="مود رسالة الإيميل" value={emailModeFilter} onChange={event => setEmailModeFilter(event.target.value)} className="block w-full mt-1 p-2 rounded-xl border border-pink-200">
                          {['الكل', ...new Set(EMAIL_PRESETS.map(preset => preset.mode))].map(mode => <option key={mode}>{mode}</option>)}
                        </select>
                      </label>
                      <label className="text-xs text-slate-600">الوقت أو المناسبة:
                        <select aria-label="وقت رسالة الإيميل" value={emailTimeFilter} onChange={event => setEmailTimeFilter(event.target.value)} className="block w-full mt-1 p-2 rounded-xl border border-pink-200">
                          {['الكل', ...new Set(EMAIL_PRESETS.map(preset => preset.time))].map(time => <option key={time}>{time}</option>)}
                        </select>
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1 rounded-xl">
                      {EMAIL_PRESETS.filter(preset => (emailModeFilter === 'الكل' || preset.mode === emailModeFilter) && (emailTimeFilter === 'الكل' || preset.time === emailTimeFilter)).map(preset => <button key={preset.id} type="button" onClick={() => { setEmailSubject(preset.subject);setEmailHeadline(preset.headline);setEmailMessage(preset.message); }} className="px-3 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-700 text-xs font-bold transition-colors cursor-pointer">{preset.label}</button>)}
                      {!EMAIL_PRESETS.some(preset => (emailModeFilter === 'الكل' || preset.mode === emailModeFilter) && (emailTimeFilter === 'الكل' || preset.time === emailTimeFilter)) && <p className="text-xs text-slate-500">لا يوجد قالب لهذا الاختيار؛ اختار وقتاً آخر أو اكتب رسالتك.</p>}
                    </div>
                  </div>

                  {/* Form inputs */}
                  <form onSubmit={handleSendCustomEmail} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          عنوان الإيميل (Subject):
                        </label>
                        <input
                          type="text"
                          required
                          value={emailSubject}
                          onChange={(e) => setEmailSubject(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          عنوان الترحيب في الرسالة (Headline):
                        </label>
                        <input
                          type="text"
                          required
                          value={emailHeadline}
                          onChange={(e) => setEmailHeadline(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        نص الرسالة التي ستصل لشيرين:
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={emailMessage}
                        onChange={(e) => setEmailMessage(e.target.value)}
                        placeholder="اكتب الكلام أو التشجيع اللي في بالك هنا..."
                        className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-400 leading-relaxed resize-none"
                      />
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-pink-100 pt-3">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-bold text-pink-600 bg-pink-50 px-2 py-1 rounded-md border border-pink-200">
                          <Sparkles className="w-3.5 h-3.5" /> مظهر رسمي للمنظومة الذكية
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Option 3: Publish directly to the platform! */}
                        <button
                          type="button"
                          onClick={handlePublishPlatformAnnouncement}
                          disabled={platformPublishing || !emailMessage.trim()}
                          className={`px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                            platformPublishing || !emailMessage.trim()
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-white shadow-emerald-200 hover:shadow-lg hover:scale-102'
                          }`}
                          title="نشر الإشعار في الموقع ليظهر لشيرين أول ما تفتح المنصة"
                        >
                          {platformPublishing ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              <span>جاري النشر في المنصة... ⏳</span>
                            </>
                          ) : (
                            <>
                              <Megaphone className="w-4 h-4 text-white animate-bounce" />
                              <span>نشر في المنصة فوراً (مفاجأة لشيرين) 🌸🎁</span>
                            </>
                          )}
                        </button>

                        {/* Test Email Dispatch button (Tarek test inbox only) */}
                        <button
                          type="button"
                          onClick={handleSendTestEmail}
                          disabled={emailTestSending || emailSending || !emailMessage.trim()}
                          className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                            emailTestSending || emailSending || !emailMessage.trim()
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200'
                              : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 shadow-2xs'
                          }`}
                          title={`إرسال تجريبي إلى ${emailServerInfo.testEmail || 'tarekattallah0@gmail.com'} فقط بدون إرسال لشيرين`}
                        >
                          {emailTestSending ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-amber-300 border-t-amber-700 rounded-full animate-spin" />
                              <span>جاري إرسال التجربة... ⏳</span>
                            </>
                          ) : (
                            <>
                              <Mail className="w-3.5 h-3.5 text-amber-700" />
                              <span>تجربة على إيميلي ({emailServerInfo.testEmail || 'tarekattallah0@gmail.com'}) 🧪</span>
                            </>
                          )}
                        </button>

                        {/* Email Dispatch button (Shery) */}
                        <button
                          type="submit"
                          disabled={emailSending || emailTestSending}
                          className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                            emailSending || emailTestSending
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200'
                              : 'bg-white text-purple-700 border-purple-200 hover:bg-purple-50 shadow-2xs'
                          }`}
                        >
                          {emailSending ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin" />
                              <span>جاري إرسال الإيميل... ⏳</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5 text-purple-600" />
                              <span>إرسال لبريد شيرين 💌</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Platform Publish Feedback Alert */}
                    {platformPublishResult && (
                      <div className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-fadeIn ${
                        platformPublishResult.success 
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-sm' 
                          : 'bg-rose-50 border-rose-300 text-rose-800'
                      }`}>
                        {platformPublishResult.success ? <Check className="w-5 h-5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                        <span>{platformPublishResult.message}</span>
                      </div>
                    )}

                    {/* Email Dispatch Feedback Alert */}
                    {emailSendResult && (
                      <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                        emailSendResult.success 
                          ? 'bg-purple-50 border-purple-200 text-purple-800' 
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}>
                        {emailSendResult.success ? <Check className="w-4 h-4 text-purple-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                        <span>{emailSendResult.message}</span>
                      </div>
                    )}
                  </form>
                </div>

                {/* Live Email Mockup Preview */}
                {emailPreviewOpen && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-100 border border-slate-200 space-y-3">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>معاينة الإيميل كما سيصل في Gmail لشيرين:</span>
                    </span>
                    <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-sm max-w-xl mx-auto bg-white">
                      <iframe
                        title="معاينة الإيميل"
                        sandbox=""
                        srcDoc={buildSystemEmailHtml({
                          title: emailSubject,
                          headline: emailHeadline,
                          messageHtml: emailTextToHtml(emailMessage),
                          badge: 'إشعار صادر عن منظومة المتابعة الأكاديمية'
                        })}
                        className="w-full h-96 border-0"
                      />
                    </div>
                  </div>
                )}

                {/* Sent Emails History */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h5 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-pink-600" />
                      <span>سجل الإيميلات والإشعارات المرسلة ({sentLogs.length}):</span>
                    </h5>
                    <button
                      type="button"
                      onClick={() => setSentLogs(getSentEmailLogs())}
                      className="text-[11px] text-pink-600 hover:text-pink-700 font-bold flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>تحديث السجل</span>
                    </button>
                  </div>

                  {sentLogs.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      لم يتم إرسال أي إيميلات بعد. ستظهر هنا الإيميلات التلقائية والمخصصة فور إرسالها! 🌸
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                      {sentLogs.map((log) => (
                        <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                log.type === 'auto_exam_report'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-pink-100 text-pink-800'
                              }`}>
                                {log.type === 'auto_exam_report' ? 'تقرير امتحان تلقائي 🏆' : 'رسالة مخصصة 💌'}
                              </span>
                              <span className="font-bold text-slate-800 line-clamp-1">{log.subject}</span>
                            </div>
                            <span className="text-[10px] text-slate-400">{log.recipient} • {log.dateStr} {log.timeStr}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            log.success ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {log.success ? '✓ تم الإرسال' : 'لم يكتمل'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
