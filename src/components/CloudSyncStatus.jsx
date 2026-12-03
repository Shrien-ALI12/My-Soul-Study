import React, { useEffect, useState } from 'react';
import { getCloudStatus, refreshCloudData } from '../services/cloudStore.js';

export default function CloudSyncStatus({ visible }) {
  const [status, setStatus] = useState(getCloudStatus);
  useEffect(() => {
    const update = () => setStatus(getCloudStatus());
    window.addEventListener('shery:sync-status', update);
    return () => window.removeEventListener('shery:sync-status', update);
  }, []);
  if (!visible || !status.active || (!status.pending && !status.errors.length && !status.loading && !status.migrations && !status.memoryOnly)) return null;
  return <div role="status" className="relative z-20 mx-3 my-2 rounded-xl border border-pink-200 bg-pink-50 p-3 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2" data-telemetry-ignore>
    <span>{status.errors[0] || (status.pending ? 'فيه تغييرات في انتظار الحفظ على السيرفر.' : status.loading ? 'جاري مزامنة بياناتك…' : status.migrations ? 'فيه محتوى قديم على الجهاز؛ افتح الإدارة لاستكمال نقله.' : 'المتصفح منع الحفظ المحلي؛ خليك متصل لحد تأكيد حفظ التغييرات.')}</span>
    {(status.errors.length > 0 || status.pending > 0) && <button className="min-h-10 px-3 rounded-lg bg-white border border-pink-200 font-bold" onClick={() => void refreshCloudData()}>إعادة المزامنة</button>}
  </div>;
}
