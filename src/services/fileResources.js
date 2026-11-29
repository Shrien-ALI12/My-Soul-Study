export function getDriveFileId(url) {
  try {
    const parsed = new URL(url);
    if (!['drive.google.com', 'docs.google.com'].includes(parsed.hostname)) return null;
    return parsed.pathname.match(/\/d\/([\w-]+)/)?.[1] || parsed.searchParams.get('id');
  } catch { return null; }
}

export function getFileResource(lecture) {
  const rawUrl = lecture?.url || lecture?.pdfUrl || '';
  const driveId = lecture?.driveFileId || getDriveFileId(rawUrl);
  const mimeTypes = { 'application/pdf': 'PDF',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX' };
  const extension = lecture?.fileType || mimeTypes[lecture?.mimeType] || lecture?.fileName?.split('.').at(-1) || 'PDF';
  const fileType = String(extension).toUpperCase();
  if (driveId) return {
    fileType,
    previewUrl: `https://drive.google.com/file/d/${driveId}/preview`,
    viewUrl: lecture.viewUrl || rawUrl || `https://drive.google.com/file/d/${driveId}/view`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${driveId}`
  };
  return { fileType, previewUrl: rawUrl, viewUrl: rawUrl, downloadUrl: rawUrl };
}

export function buildStudyContext(doctor, file) {
  if (!doctor && !file) return '';
  return `\n[سياق المذاكرة الحالي]\nالدكتور: ${doctor?.nameAr || 'غير محدد'}\nالملف: ${file?.title || 'لم يتم اختيار ملف'}\nملخص المراجعة المتاح:\n${file?.study?.summary || 'لا يوجد ملخص مرفق لهذا الملف.'}\nاستخدم سياق هذا الملف فقط عند السؤال عنه. الملخص لا يمثل النص الكامل للملف؛ إذا كانت التفاصيل غير موجودة اطلب نصها أو صورة الصفحة، ولا تدّع قراءة الملف من رابطه.\n`;
}
