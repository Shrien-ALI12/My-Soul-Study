export const auditTypes = { login: 'الدخول', admin_login: 'دخول الإدارة', session_start: 'بداية جلسة', session_pause: 'توقف مؤقت', session_resume: 'استكمال جلسة', session_end: 'نهاية جلسة', action: 'إجراء داخل الموقع', file_view: 'فتح ملف', chat: 'أسئلة الشات وردوده', exam_answer: 'إجابة امتحان', exam_completed: 'نتيجة امتحان', essay_answer: 'إجابة مقالية', note: 'الملاحظات', points: 'النقاط والمكافآت', email: 'البريد', direct_message: 'الرسائل المباشرة', legacy_session: 'جلسة قديمة', legacy_chat: 'شات قديم', test: 'اختبار الحفظ' };
export const documentNames = { courses: 'ملفات الدكاترة ومحتوى المذاكرة', notes: 'الملاحظات', progress: 'النقاط ووقت تصفيرها', rewards: 'المكافآت', schedule: 'الجدول والامتحانات', chat: 'محادثات الشات', announcement: 'إشعار المنصة', 'email-config': 'إعدادات البريد', 'email-logs': 'سجل البريد' };
export const modeNames = { balanced: 'شرح شامل', academic: 'شرح أكاديمي', easy: 'شرح مبسط', romantic: 'دعم وتشجيع', work: 'تركيز', short: 'راحة قصيرة', long: 'راحة طويلة' };
const quoted = text => text ? ` «${String(text).replace(/\s+/g, ' ').slice(0, 140)}»` : '';
const asText = value => typeof value === 'string' ? value : value === undefined || value === null ? '' : JSON.stringify(value);
const titleOf = d => d.title || d.note?.title || d.summary?.title || d.file?.title || d.examTitle || d.name;

export function describeAuditEvent(event) {
  const d = event.details || {}, action = d.action || event.action || event.type;
  const chat = ['chat', 'legacy_chat'].includes(event.type);
  if (chat) return (d.hasResponse || d.phase === 'response' || d.response !== undefined || d.responseSnippet !== undefined) ? 'سؤال ورد كامل من الشات' : 'إرسال سؤال للشات';
  const actions = {
    button_clicked: () => 'الضغط على زر' + quoted(d.label), control_clicked: () => 'فتح اختيار' + quoted(d.label),
    link_opened: () => 'فتح رابط' + quoted(d.label), selection_changed: () => 'تغيير' + quoted(d.label) + ' إلى' + quoted(d.selected),
    option_changed: () => (d.checked ? 'تفعيل' : 'إلغاء تفعيل') + quoted(d.label),
    details_toggled: () => (d.open ? 'فتح تفاصيل' : 'إغلاق تفاصيل') + quoted(d.label),
    flashcard_flipped: () => (d.showAnswer ? 'عرض إجابة كارت المراجعة' : 'الرجوع لسؤال كارت المراجعة') + quoted(d.front),
    study_section_opened: () => 'فتح قسم' + quoted(d.section),
    file_selected: () => 'اختيار ملف للرفع' + quoted(d.files?.map(file => file.name).join('، ')),
    scroll: () => d.percent ? `قراءة حتى ${d.percent}٪ من القسم` : 'التمرير داخل الصفحة',
    media_play: () => 'تشغيل صوت أو فيديو', media_pause: () => 'إيقاف الصوت أو الفيديو مؤقتاً', media_ended: () => 'انتهاء تشغيل الصوت أو الفيديو',
    voice_note_played: () => 'تشغيل التسجيل الصوتي' + quoted(titleOf(d)), voice_note_paused: () => 'إيقاف التسجيل الصوتي' + quoted(titleOf(d)),
    voice_upload_started: () => 'بدء رفع تسجيل صوتي' + quoted(titleOf(d)), voice_note_published: () => 'نشر تسجيل صوتي لشيري' + quoted(titleOf(d)),
    voice_note_linked: () => 'إضافة رابط تسجيل صوتي' + quoted(titleOf(d)), voice_note_deleted: () => 'حذف تسجيل صوتي' + quoted(titleOf(d)),
    timer_started: () => 'بدء تايمر ' + (modeNames[d.mode] || 'المذاكرة'), timer_paused: () => 'إيقاف التايمر مؤقتاً', timer_reset: () => 'إعادة ضبط التايمر', timer_completed: () => 'إكمال وقت ' + (modeNames[d.mode] || 'المذاكرة'),
    flashcard_mastered: () => (d.mastered === false ? 'إلغاء إتقان كارت المراجعة' : 'إتقان كارت المراجعة') + quoted(d.front),
    file_added: () => 'إضافة ملف للدكتور' + quoted(titleOf(d)), file_uploaded: () => 'اكتمال رفع الملف' + quoted(titleOf(d)),
    questions_added: () => 'إضافة أسئلة جديدة', summary_added: () => 'إضافة ملخص' + quoted(titleOf(d)), flashcard_added: () => 'إضافة كارت مراجعة' + quoted(d.flashcard?.front || d.front),
    data_saved: () => 'حفظ ' + (documentNames[d.document] || 'بيانات الدراسة'), data_imported: () => 'نقل ' + (documentNames[d.document] || 'بيانات قديمة') + ' من الجهاز',
    email_sent: () => 'إرسال رسالة بريد' + quoted(d.subject || titleOf(d)),
    direct_message_sent: () => 'إرسال رسالة مباشرة إلى ' + (d.recipient === 'tarek' ? 'طارق' : 'شيرين'),
    direct_messages_read: () => `قراءة ${d.count || 0} رسالة مباشرة`,
    direct_message_removed: () => 'إزالة رسالة الاختبار من المحادثة',
    reward_claimed: () => `استلام مكافأة مقابل ${d.cost || 0} نقطة` + quoted(d.title),
    points_earned: () => `الحصول على ${d.earned} نقطة — ${d.reason || 'نشاط داخل الموقع'}`,
    legacy_import: () => 'نقل سجل قديم من الجهاز', reset: () => 'تصفير النقاط', redeem: () => `استبدال ${d.cost || 0} نقطة بمكافأة` + quoted(d.rewardTitle)
  };
  if (event.type === 'note' && action === 'add') return 'إضافة ملاحظة' + quoted(titleOf(d));
  if (event.type === 'note' && action === 'delete') return 'حذف ملاحظة' + quoted(titleOf(d));
  if (event.type === 'points' && d.earned !== undefined) return `الحصول على ${d.earned} نقطة`;
  if (actions[action]) return actions[action]();
  const types = { login: 'تسجيل الدخول للموقع', admin_login: 'تسجيل الدخول للوحة التحكم', session_start: 'بدء جلسة مذاكرة', session_pause: 'ترك الصفحة في الخلفية', session_resume: 'الرجوع للموقع واستكمال الجلسة', session_end: 'انتهاء جلسة التصفح والمذاكرة', file_view: 'فتح ملف المذاكرة' + quoted(typeof d.file === 'string' ? d.file : titleOf(d)), exam_answer: 'اختيار إجابة في الامتحان', exam_completed: 'إنهاء الامتحان' + quoted(d.examTitle || d.title), essay_answer: 'إرسال إجابة مقالية وتقييمها', test: 'اختبار حفظ سجل النشاط' };
  return types[event.type] || (d.label ? 'الضغط على' + quoted(d.label) : auditTypes[event.type] || 'إجراء داخل الموقع');
}

export function auditContext(event) {
  const d = event.details || {};
  return [...new Set([d.doctorName || d.doctor, d.lectureTitle || (typeof d.file === 'string' ? d.file : d.file?.title), d.section].filter(value => typeof value === 'string' && value))];
}
export function conversationText(event) {
  const d = event.details || {};
  return { question: asText(d.question || d.questionPreview || ''), response: asText(d.response ?? d.responseSnippet ?? ''), mode: asText(modeNames[d.mode] || d.mode || ''), attachment: asText(d.attachment?.description || (d.attachment ? 'صورة مرفقة بالسؤال' : '')) };
}
export function activityFacts(event) {
  const d = event.details || {}, device = d.deviceInfo || d.device;
  const pairs = [
    ['العنصر', d.label], ['الاختيار', d.selected], ['عنوان التسجيل أو الملف', titleOf(d)],
    ['عدد الأسئلة المضافة', d.questions?.length], ['إجابة السؤال', event.type === 'exam_answer' ? d.selected : undefined],
    ['السؤال', !['chat', 'legacy_chat'].includes(event.type) ? d.question : undefined],
    ['الإجابة المقالية', d.text], ['النتيجة', d.score !== undefined ? `${d.score} / ${d.maxMarks ?? d.total ?? '—'}` : undefined],
    ['محتوى الملاحظة', d.note?.content], ['محتوى الملخص', d.summary?.content],
    ['النسبة', d.percentage !== undefined ? `${d.percentage}٪` : undefined], ['النقاط المكتسبة', d.earned], ['تكلفة المكافأة', d.cost],
    ['سبب النقاط', d.reason], ['الرصيد قبل الاستلام', d.pointsBefore], ['الرصيد بعد الاستلام', d.pointsAfter],
    ['أنشطة استحقاق المكافأة', d.activities?.map(item => `${item.label}: ${item.points} نقطة${item.context?.title ? ` — ${item.context.title}` : ''}`).join('، ')],
    ['مدة الجلسة', d.durationFormatted || d.elapsed], ['وقت الظهور الفعلي', d.visible],
    ['وقت التشغيل', Number.isFinite(d.position) ? `${Math.round(d.position)} ثانية` : undefined],
    ['الوقت المتبقي', Number.isFinite(d.remainingSeconds) ? `${Math.floor(d.remainingSeconds / 60)} دقيقة و${d.remainingSeconds % 60} ثانية` : undefined],
    ['الملفات المختارة', Array.isArray(d.files) ? d.files.map(file => `${file.name} (${Math.ceil((file.size || 0) / 1024)} كيلوبايت)`).join('، ') : undefined],
    ['الجهاز', typeof device === 'string' ? device : device?.fullDescription || device?.deviceType],
    ['الموقع التقريبي', [event.request_context?.city, event.request_context?.country].filter(Boolean).join('، ')],
    ['الرابط', d.href || d.url], ['موضوع البريد', d.subject], ['الرسالة', d.message]
  ];
  return pairs.filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== 0);
}
