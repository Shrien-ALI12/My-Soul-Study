import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { isPrivateMediaUrl, resolveMediaUrl } from '../services/apiTransport.js';
import { FileText, Download, ExternalLink, Maximize2, Sparkles, BookOpen, Columns2 } from 'lucide-react';
import { getFileResource } from '../services/fileResources.js';

export default function PdfViewer({ lecture, doctorName, isSplitView, onToggleSplitView }) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const resource = getFileResource(lecture);
  const needsResolution = Capacitor.isNativePlatform() && isPrivateMediaUrl(resource.viewUrl);
  const [resolved, setResolved] = useState(null);
  const [fileError, setFileError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setResolved(null); setFileError('');
    if (needsResolution) void resolveMediaUrl(resource.viewUrl).then(url => {
      if (active) setResolved({ source: resource.viewUrl, url });
    }).catch(error => { if (active) setFileError(error.message); });
    return () => { active = false; };
  }, [resource.viewUrl, needsResolution, retry]);
  const viewUrl = needsResolution ? (resolved?.source === resource.viewUrl ? resolved.url : '') : resource.viewUrl;
  const downloadUrl = needsResolution ? viewUrl : resource.downloadUrl;
  const previewUrl = needsResolution ? viewUrl : resource.previewUrl;

  if (!lecture) {
    return (
      <div className="glass-card rounded-3xl p-6 sm:p-12 text-center border border-pink-200">
        <BookOpen className="w-16 h-16 text-pink-300 mx-auto mb-4 animate-float" />
        <h3 className="text-lg font-bold text-slate-700 mb-2">من فضلك اختاري محاضرة لعرضها</h3>
        <p className="text-sm text-slate-400">
          اختاري ملفاً من ملفات الدكتور لعرضه وفتح مذاكرته الخاصة به 🌸
        </p>
      </div>
    );
  }

  return (
    <div className={`pdf-panel glass-card rounded-3xl p-3 sm:p-5 border border-pink-200 transition-all ${isFullscreen ? 'pdf-panel--fullscreen bg-white/95 shadow-2xl' : ''}`}>
      {/* Top Header of the Viewer */}
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 pb-4 mb-4 border-b border-pink-100">
        <div className="min-w-0 basis-64 grow">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-lg bg-pink-100 text-pink-700 text-xs font-bold">
              {doctorName || 'محاضرة'}
            </span>
            <span className="text-xs text-slate-400">{lecture.date || 'تمهيدي ماجستير'}</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-800">
            {lecture.title}
          </h3>
        </div>

        {/* Action buttons */}
        <div className="flex w-full items-center gap-2 flex-wrap">
          {onToggleSplitView && (
            <button
              onClick={onToggleSplitView}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isSplitView
                  ? 'bg-gradient-to-r from-pink-500 to-rose-400 text-white shadow-xs scale-102'
                  : 'bg-pink-100/90 hover:bg-pink-200 text-pink-700 border border-pink-200'
              }`}
              title="تقسيم الشاشة: قراءة الملف ومناقشة الشات معاً"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>{isSplitView ? 'إلغاء تقسيم الشاشة' : 'مذاكرة تفاعلية مع الشات ⚡'}</span>
            </button>
          )}

          {viewUrl && (
            <>
              <a 
                href={viewUrl}
                target="_blank" 
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-50 text-pink-600 hover:bg-pink-100 text-xs font-semibold border border-pink-200 transition-colors"
                title="فتح في نافذة جديدة"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح الملف ({resource.fileType})</span>
              </a>

              <a 
                href={downloadUrl}
                target="_blank"
                rel="noreferrer"
                download
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-semibold transition-colors shadow-xs"
                title="تحميل الملف"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحميل</span>
              </a>
            </>
          )}

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="min-h-11 min-w-11 p-2.5 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-pink-100 text-slate-600 hover:text-pink-600 transition-colors"
            title={isFullscreen ? "تصغير" : "شاشة كاملة"}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* PDF Frame / Content */}
      <div className="pdf-frame relative rounded-2xl overflow-hidden bg-slate-100 border border-pink-100">
        {previewUrl ? (
          <iframe 
            src={previewUrl}
            title={lecture.title}
            className="w-full h-full border-0"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-4 sm:p-8 text-center">
            <FileText className="w-16 h-16 text-pink-300 mb-3" />
            <h4 className="text-base font-bold text-slate-700 mb-1">
              {needsResolution ? (fileError || 'جاري فتح الملف…') : 'الملف جاهز للإضافة من لوحة تحكم طارق'}
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mb-4">
              {needsResolution ? 'الملف المحفوظ محتاج اتصال بالإنترنت.' : 'الباشمهندس طارق يقدر يرفع ملف الـ PDF الخاص بهذه المحاضرة مباشرة من لوحة التحكم السرية لتظهر هنا فوراً.'}
            </p>
            {fileError && <button className="rounded-xl bg-pink-100 px-4 py-2 text-pink-700" onClick={() => setRetry(value => value + 1)}>إعادة المحاولة</button>}
          </div>
        )}
      </div>
      {resource.viewUrl && <p className="text-xs text-slate-500 mt-3 leading-relaxed">لو المعاينة ما ظهرتش، استخدمي «فتح الملف» لعرضه مباشرة من مصدره.</p>}
    </div>
  );
}
