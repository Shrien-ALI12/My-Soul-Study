import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircleHeart, Send, X, Mail, Check, CheckCheck, RefreshCw, Phone } from 'lucide-react';
import { apiRequest } from '../services/apiClient.js';
import { clearPushKind } from '../services/pushNotifications.js';

const time = value => new Date(value).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });
const key = role => `shery_direct_message_draft_${role}_v1`;
const draftFor = role => { try { const value = JSON.parse(localStorage.getItem(key(role))); return typeof value?.text === 'string' && typeof value.id === 'string' ? value : { id: crypto.randomUUID(), text: '' }; } catch { return { id: crypto.randomUUID(), text: '' }; } };
const saveDraft = (role, draft) => { try { localStorage.setItem(key(role), JSON.stringify(draft)); return true; } catch { return false; } };
const merge = (existing, incoming, states = []) => {
  const rows = new Map(existing.map(message => [message.id, message]));
  for (const message of incoming) rows.set(message.id, message);
  for (const state of states) if (rows.has(state.id)) rows.set(state.id, { ...rows.get(state.id), ...state });
  return [...rows.values()].sort((a, b) => BigInt(a.sequence) < BigInt(b.sequence) ? -1 : BigInt(a.sequence) > BigInt(b.sequence) ? 1 : 0);
};

export default function DirectMessages({ visible, isOpen, onOpen, onClose, onOpenContact }) {
  const [role, setRole] = useState('');
  const [messages, setMessages] = useState([]), [unread, setUnread] = useState(0), [before, setBefore] = useState(null);
  const [draft, setDraft] = useState({ id: '', text: '' }), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState(''), [draftStored, setDraftStored] = useState(true);
  const [loading, setLoading] = useState(false), [sending, setSending] = useState(false), [emailConfigured, setEmailConfigured] = useState(null), [retrying, setRetrying] = useState('');
  const last = useRef(''), busy = useRef(false), sendBusy = useRef(false), body = useRef(null), input = useRef(null), readThrough = useRef('');
  const generation = useRef(0), currentRole = useRef(''), openRef = useRef(isOpen);
  openRef.current = isOpen;
  const owner = role === 'tarek';
  const identity = useCallback(next => {
    if (!next || currentRole.current === next) return;
    currentRole.current = next; generation.current++;
    setRole(next); setMessages([]); last.current = ''; readThrough.current = ''; setBefore(null);
    setDraft(draftFor(next)); setError(''); setLoadError(''); setNotice('');
  }, []);
  const load = useCallback(async (older = null) => {
    if (!visible || busy.current || document.visibilityState === 'hidden') return;
    busy.current = true;
    const version = generation.current;
    const opened = openRef.current;
    if (opened && !last.current) setLoading(true);
    try {
      const query = older ? `?before=${older}` : opened ? (last.current ? `?after=${last.current}` : '') : '?summary=1';
      const data = await apiRequest('/api/messages' + query);
      if (version !== generation.current) return;
      identity(data.role);
      setUnread(data.unread); setEmailConfigured(data.emailConfigured);
      if (data.unread === 0) void clearPushKind('messages');
      if (data.messages) {
        setMessages(previous => merge(previous, data.messages, data.states));
        if ('before' in data) setBefore(data.before);
        const latest = data.messages.at(-1)?.sequence;
        if (latest && (!last.current || BigInt(latest) > BigInt(last.current))) last.current = latest;
        if (opened && openRef.current && document.visibilityState === 'visible' && !older && last.current && (data.unread > 0 || readThrough.current !== last.current)) {
          const read = await apiRequest('/api/messages', { action: 'read', through: last.current });
          readThrough.current = last.current; setUnread(Math.max(0, data.unread - read.count));
          if (data.unread <= read.count) void clearPushKind('messages');
        }
      }
      setLoadError('');
    } catch (error) { if (opened) setLoadError(error.message); }
    finally { busy.current = false; setLoading(false); }
  }, [visible, identity]);
  useEffect(() => {
    const ready = event => { identity(event.detail?.role); void load(); };
    window.addEventListener('shery:cloud-ready', ready);
    const expired = () => { generation.current++; currentRole.current = ''; setRole(''); setMessages([]); last.current = ''; setUnread(0); onClose(); };
    window.addEventListener('shery:auth-required', expired);
    return () => { window.removeEventListener('shery:cloud-ready', ready); window.removeEventListener('shery:auth-required', expired); };
  }, [identity, load, onClose]);
  useEffect(() => {
    if (!visible) return;
    void load();
    const timer = setInterval(() => void load(), isOpen ? 4000 : 15000);
    const refresh = () => void load();
    window.addEventListener('online', refresh); window.addEventListener('focus', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); window.removeEventListener('online', refresh); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [visible, isOpen, load]);
  useEffect(() => {
    if (isOpen) { body.current?.scrollTo({ top: body.current.scrollHeight }); }
  }, [isOpen, messages.at(-1)?.id]);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    const panel = document.querySelector('.direct-message-panel');
    panel?.focus();
    const escape = event => {
      if (event.key === 'Escape') { event.stopImmediatePropagation(); onClose(); }
      if (event.key === 'Tab') {
        const elements = [...(panel?.querySelectorAll('button:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]') || [])].filter(element => element.getBoundingClientRect().width);
        const first = elements[0], last = elements.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel)) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', escape, true);
    return () => { document.removeEventListener('keydown', escape, true); if (previous?.isConnected) previous.focus(); };
  }, [isOpen, onClose]);
  const edit = text => {
    const next = { id: crypto.randomUUID(), text };
    setDraft(next); setDraftStored(saveDraft(role, next)); setNotice(''); setError('');
  };
  const send = async event => {
    event?.preventDefault();
    if (!draft.text.trim() || sendBusy.current || !role) return;
    sendBusy.current = true; setSending(true); setError(''); setNotice('');
    const submitted = draft, version = generation.current;
    setDraftStored(saveDraft(role, submitted));
    try {
      const data = await apiRequest('/api/messages', { action: 'send', id: submitted.id, text: submitted.text }, { signal: AbortSignal.timeout(45000) });
      if (version !== generation.current) return;
      if (!data.success || !data.message?.id) throw Error('السيرفر لسه ما أكدش حفظ الرسالة. حاولي تاني.');
      setMessages(previous => merge(previous, [data.message]));
      const empty = { id: crypto.randomUUID(), text: '' }; setDraft(empty); saveDraft(role, empty);
      setNotice(data.message.email_status === 'sent' ? `رسالتك اتبعتت ${owner ? 'لشيرين واترسل لها تنبيه على إيميلها' : 'لطارق واترسل له تنبيه على إيميله'} 💌` : 'الرسالة اتبعتت في المحادثة. تنبيه الإيميل لسه ما اكتملش؛ ممكن تعيد إرساله.');
      void load();
    } catch (error) { if (version === generation.current) setError(error.message + ' الرسالة محفوظة كمسودة؛ اضغطي إرسال للمحاولة تاني.'); }
    finally {
      sendBusy.current = false; setSending(false);
      if (version === generation.current && openRef.current) requestAnimationFrame(() => input.current?.focus());
    }
  };
  const retryEmail = async id => {
    setRetrying(id); setError('');
    try {
      const data = await apiRequest('/api/messages', { action: 'retry-email', id }, { signal: AbortSignal.timeout(45000) });
      setMessages(previous => merge(previous, [data.message]));
      if (data.message.email_status !== 'sent') setError('الرسالة محفوظة، لكن الإيميل لسه ما أكدش الإرسال. حاولي لاحقاً.');
    } catch (error) { setError(error.message); }
    finally { setRetrying(''); }
  };
  if (!visible) return null;
  return <>
    {!isOpen && <button type="button" onClick={onOpen} className="direct-message-trigger fixed flex items-center gap-2 rounded-2xl bg-pink-500 text-white shadow-lg border-2 border-white min-h-14 px-4 py-3" aria-label={owner ? 'افتح رسائل شيرين' : 'ابعتِي رسالة لطارق'} aria-haspopup="dialog">
      <MessageCircleHeart className="w-6 h-6 shrink-0" /><span className="text-xs font-black">{owner ? 'رسائل شيرين' : 'ابعتِي لطارق'}</span>
      {unread > 0 && <span className="absolute -top-2 -right-1 min-w-6 h-6 px-1 rounded-full bg-rose-500 border-2 border-white text-white text-xs font-bold flex items-center justify-center" aria-label={`${unread} رسالة غير مقروءة`}>{unread > 99 ? '99+' : unread}</span>}
    </button>}
    {isOpen && <div className="direct-message-backdrop modal-backdrop fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="direct-message-panel modal-panel glass-card" role="dialog" aria-modal="true" tabIndex={-1} aria-label={owner ? 'رسائلك مع شيرين' : 'رسائلك مع طارق'} data-audit-section="الرسائل المباشرة">
        <header className="flex items-center justify-between gap-3 p-4 border-b border-pink-100 shrink-0">
          <div><h3 className="font-black text-slate-800">{owner ? 'شيرين 💌' : 'طارق 💌'}</h3><p className="text-xs text-slate-500 mt-1">الشات بينكم، مع تنبيه Gmail لكل رسالة جديدة</p></div>
          <button onClick={onClose} className="min-h-11 min-w-11 rounded-xl bg-pink-50 text-pink-700 flex items-center justify-center" aria-label="إغلاق الرسائل"><X className="w-5 h-5" /></button>
        </header>
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-pink-100 shrink-0 text-xs">
          <span className="text-slate-500 inline-flex gap-1.5 items-center"><Mail className="w-3.5 h-3.5" />{owner ? 'تنبيه الرسائل الجديدة بيجيلك على إيميلك' : 'محادثة مباشرة مع طارق'}</span>
          <button onClick={() => void load()} className="min-h-10 min-w-10 text-pink-700 flex justify-center items-center" aria-label="تحديث الرسائل"><RefreshCw className="w-4 h-4" /></button>
        </div>
        <div ref={body} className="direct-message-list flex-1 min-h-0 overflow-y-auto p-4 space-y-3" aria-live="polite">
          {before && <button onClick={() => void load(before)} disabled={loading} className="block mx-auto text-xs text-pink-700 min-h-11">تحميل رسائل أقدم</button>}
          {loading && !messages.length && <p role="status" className="text-sm text-slate-500 text-center py-8">بنحمّل رسائلك…</p>}
          {!loading && !messages.length && <div className="text-center py-10 text-slate-500"><MessageCircleHeart className="w-10 h-10 mx-auto mb-3 text-pink-500" /><p className="text-sm font-bold">{owner ? 'لسه مفيش رسائل بينكم' : 'ابعتي أول رسالة لطارق من هنا'}</p><p className="text-xs mt-2">{owner ? 'تقدر تبدأ وتكتب لها رسالة.' : 'سؤال، فضفضة، أو أي حاجة حابة تقوليها له ❤️'}</p></div>}
          {messages.map(message => {
            const mine = message.sender_role === role;
            return <article key={message.id} data-direct-message={message.id} className={`max-w-[90%] rounded-2xl p-3 border ${mine ? 'mr-auto bg-pink-50 border-pink-100' : 'ml-auto bg-white border-slate-200'}`}>
              <p dir="auto" className="text-sm text-slate-800 whitespace-pre-wrap break-words leading-relaxed">{message.body}</p>
              <div className="mt-2 text-[10px] text-slate-500 flex flex-wrap items-center gap-2"><time dateTime={message.created_at}>{time(message.created_at)}</time>{mine && <span className="inline-flex items-center gap-1">{message.read_at ? <CheckCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Check className="w-3.5 h-3.5" />}{message.read_at ? 'اتقرت' : 'تم الإرسال'}</span>}</div>
              {mine && message.email_status === 'sent' && <p className="mt-1 text-[10px] text-emerald-700">اترسل تنبيه على إيميل {owner ? 'شيرين' : 'طارق'}</p>}
              {['failed','pending','sending'].includes(message.email_status) && <button disabled={Boolean(retrying)} onClick={() => void retryEmail(message.id)} className="text-xs text-amber-800 underline mt-2 min-h-10">{retrying === message.id ? 'بنحاول الإرسال…' : 'تنبيه الإيميل لم يكتمل — إعادة المحاولة'}</button>}
            </article>;
          })}
        </div>
        <footer className="p-3 sm:p-4 border-t border-pink-100 shrink-0">
          {(error || loadError) && <p role="alert" className="text-xs text-rose-700 mb-2">{error || loadError}</p>}
          {!draftStored && draft.text && <p className="text-xs text-amber-800 mb-2">المتصفح منع حفظ المسودة؛ خلي الصفحة مفتوحة لحد تأكيد الإرسال.</p>}
          {notice && <p role="status" className="text-xs text-emerald-700 mb-2">{notice}</p>}
          {emailConfigured === false && <p className="text-xs text-amber-800 mb-2">تنبيه البريد مش متصل حاليًا؛ الرسائل هتفضل محفوظة في المحادثة.</p>}
          <form onSubmit={send} className="flex gap-2 items-end">
            <textarea ref={input} value={draft.text} onChange={event => edit(event.target.value)} disabled={sending || !role} maxLength={4000} rows={2} aria-label={owner ? 'ردك على شيرين' : 'رسالتك لطارق'} placeholder={owner ? 'اكتب ردك لشيرين…' : 'اكتبي رسالتك لطارق…'} className="flex-1 min-w-0 resize-none max-h-32 rounded-xl border border-pink-200 p-3 text-sm" onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void send(); } }} />
            <button disabled={sending || !role || !draft.text.trim()} className="min-h-12 min-w-12 p-3 rounded-xl bg-pink-500 text-white disabled:opacity-40 flex items-center justify-center" aria-label="إرسال الرسالة المباشرة">{sending ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}</button>
          </form>
          <div className="flex justify-between items-center mt-1 text-[10px] text-slate-500"><span>{draft.text.length} / ٤٠٠٠</span>{onOpenContact && <button onClick={onOpenContact} className="inline-flex gap-1 items-center min-h-9 text-pink-700 text-xs"><Phone className="w-3.5 h-3.5" />اتصال أو واتساب</button>}</div>
        </footer>
      </section>
    </div>}
  </>;
}
