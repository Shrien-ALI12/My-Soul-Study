import { useEffect, useState } from 'react';
import { apiRequest } from './cloudStore.js';

const LEGACY_KEY = 'shery_study_voice_notes_v1';
const CACHE_KEY = 'shery_shared_voice_notes_v1';
const read = key => { try { const data = JSON.parse(localStorage.getItem(key)); return Array.isArray(data) ? data : []; } catch { return []; } };
const write = (key, data) => { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} };
const listeners = new Set();
let notes = read(CACHE_KEY), error = '', migrating = false, migration;
const notify = () => listeners.forEach(listener => listener({ notes, error, migrating, localCount: legacyNotes().length }));
function legacyNotes() {
  const confirmed = new Set(read('shery_voice_imported_ids_v1'));
  return read(LEGACY_KEY).filter(note => note?.id && !['vn-1', 'vn-2'].includes(note.id) && !confirmed.has(note.id));
}
function confirmLegacy(id) { write('shery_voice_imported_ids_v1', [...new Set([...read('shery_voice_imported_ids_v1'), id])]); }
export async function refreshVoiceNotes() {
  try {
    const data = await apiRequest('/api/voice-notes');
    notes = data.notes; error = ''; write(CACHE_KEY, notes); notify();
    return notes;
  } catch (err) { error = err.message; notify(); throw err; }
}
export async function uploadVoiceNote(note, file, onProgress = () => {}) {
  const metadata = { ...note }; delete metadata.file; delete metadata.audioUrl; delete metadata.onProgress;
  let result;
  if (!file && /^data:/i.test(note.audioUrl || '')) file = await (await fetch(note.audioUrl)).blob();
  if (file) {
    const prepared = await apiRequest('/api/voice-notes', { action: 'prepare', size: file.size, contentType: file.type, fileName: file.name || 'recording.m4a', note: metadata });
    if ('existing' in prepared || prepared.skipped) {
      confirmLegacy(note.id);
      if (prepared.existing) { notes = [prepared.existing, ...notes.filter(item => item.id !== prepared.existing.id)]; write(CACHE_KEY, notes); notify(); }
      void refreshVoiceNotes().catch(() => {});
      return prepared.existing;
    }
    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', prepared.url);
      xhr.setRequestHeader('Content-Type', prepared.contentType);
      xhr.timeout = 180000;
      xhr.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.round(event.loaded * 100 / event.total)); };
      xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('رفع ملف الصوت فشل. التسجيل لم يُنشر؛ حاول مرة أخرى.'));
      xhr.onerror = xhr.ontimeout = () => reject(new Error('الاتصال اتقطع أثناء رفع الفويس. احتفظ بالملف وحاول مرة أخرى.'));
      xhr.send(file);
    });
    result = await apiRequest('/api/voice-notes', { action: 'complete', uploadId: prepared.uploadId, note: metadata });
  } else result = await apiRequest('/api/voice-notes', { action: 'link', note });
  confirmLegacy(note.id);
  // Publishing already succeeded. A list refresh failure must not invite duplicate uploads.
  if (result.note) { notes = [result.note, ...notes.filter(item => item.id !== result.note.id)]; write(CACHE_KEY, notes); notify(); }
  void refreshVoiceNotes().catch(() => {});
  return result.note;
}
export async function deleteVoiceNote(id) {
  await apiRequest('/api/voice-notes', { action: 'delete', id });
  confirmLegacy(id);
  notes = notes.filter(note => note.id !== id); write(CACHE_KEY, notes); notify();
  void refreshVoiceNotes().catch(() => {});
}
export function importLegacyVoiceNotes() {
  if (migration) return migration;
  migration = (async () => {
    migrating = true; error = ''; notify();
    const failures = [];
    for (const note of legacyNotes()) {
      try {
        if (!note.audioUrl || /^blob:/.test(note.audioUrl)) throw Error('ملف الصوت غير متاح؛ اختاره من ملفات موبايلك لرفعه.');
        await uploadVoiceNote(note);
      } catch (err) { failures.push(`${note.title}: ${err.message}`); }
    }
    error = failures.join(' • ');
    migrating = false; notify();
  })().finally(() => { migration = null; });
  return migration;
}
export function useVoiceNotes() {
  const [state, setState] = useState(() => ({ notes, error, migrating, localCount: legacyNotes().length }));
  useEffect(() => {
    listeners.add(setState);
    const ready = event => { void refreshVoiceNotes().catch(() => {}); if (event.detail?.admin) void importLegacyVoiceNotes(); };
    window.addEventListener('shery:cloud-ready', ready);
    const focus = () => { void refreshVoiceNotes().catch(() => {}); };
    window.addEventListener('shery:voices-refresh', focus);
    return () => { listeners.delete(setState); window.removeEventListener('shery:cloud-ready', ready); window.removeEventListener('shery:voices-refresh', focus); };
  }, []);
  return state;
}

