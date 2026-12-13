import React, { useState } from 'react';

export default function SourceQuestionArtwork({ artwork, answer = false }) {
  const images = answer ? artwork.answerImages : artwork.questionImages;
  const [failed, setFailed] = useState({});
  const [zoomed, setZoomed] = useState({});
  return <section aria-label={answer ? 'الحل الأصلي المصور' : 'السؤال الأصلي المصور'} className="min-w-0 space-y-3">
    <p className="text-xs text-slate-600 leading-relaxed">{answer ? 'الحل من دليل الحلول الأصلي.' : 'نص السؤال ورسوماته من الكتاب. اضغطي على الصورة لتكبيرها.'}</p>
    {images.map((item, index) => <figure key={item.url} className="min-w-0 space-y-1">
      <button type="button" onClick={() => setZoomed(previous => ({ ...previous, [item.url]: !previous[item.url] }))} aria-pressed={Boolean(zoomed[item.url])} className="min-h-9 rounded-lg border border-purple-200 px-3 text-xs font-bold text-purple-700">{zoomed[item.url] ? 'تصغير الصورة' : 'تكبير الصورة داخل السؤال'}</button>
      {failed[item.url] ? <p role="alert" className="text-xs text-rose-700">تعذر تحميل الرسم. افتحي صفحة المصدر من الرابط أدناه.</p> : <div dir="ltr" className="max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white p-2"><a href={item.url} target="_blank" rel="noreferrer" aria-label={`${answer ? 'فتح الحل' : 'فتح السؤال'}، الجزء ${index + 1}`} className="block" style={{ width: zoomed[item.url] ? Math.max(item.width, 800) : '100%' }}>
        <img src={item.url} alt={`${answer ? 'الحل الأصلي' : 'السؤال الأصلي'} — صفحة PDF ${item.page}، جزء ${index + 1}`} width={item.width} height={item.height} className="block h-auto w-full" onError={() => setFailed(previous => ({ ...previous, [item.url]: true }))} />
      </a></div>}
      <figcaption className="text-[11px] text-slate-500">صفحة PDF {item.page}{images.length > 1 ? ` • الجزء ${index + 1} من ${images.length}` : ''}</figcaption>
    </figure>)}
    {!answer && artwork.contextImages?.length > 0 && <details className="rounded-xl border border-purple-200 p-3">
      <summary className="cursor-pointer text-xs font-bold text-purple-700">سياق الرسم المشار إليه في السؤال</summary>
      {artwork.contextImages.map(item => <a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="mt-3 block rounded-lg bg-white p-2"><img src={item.url} width={item.width} height={item.height} alt={`سياق السؤال من صفحة الكتاب ${item.page}`} className="h-auto w-full" /></a>)}
    </details>}
    <div className="flex flex-wrap gap-3 text-xs font-bold text-purple-700">
      <a href={artwork.pairedUrl} target="_blank" rel="noreferrer" className="underline">السؤال والحل في الملف المجمع</a>
      {artwork.relatedQuestions?.map(item => <a key={item.key} href={item.url} target="_blank" rel="noreferrer" className="underline">سؤال مرتبط {item.key}</a>)}
    </div>
  </section>;
}
