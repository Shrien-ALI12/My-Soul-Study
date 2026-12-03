import { apiRequest } from './apiClient.js';
const uploads = new Map();
export async function uploadSharedFile(file) {
  const bytes = await file.arrayBuffer(), hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = [...hash.slice(0, 16)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  if (uploads.has(id)) return uploads.get(id);
  const task = (async () => {
    const prepared = await apiRequest('/api/files', { action: 'prepare', id, size: file.size, contentType: file.type, fileName: file.name });
    if (prepared.ready) return prepared.fileUrl;
    const response = await fetch(prepared.url, { method: 'PUT', headers: { 'Content-Type': prepared.contentType }, body: file, signal: AbortSignal.timeout(180000) });
    if (!response.ok) throw Error('تعذر رفع الملف. احتفظ بنسختك وحاول مرة أخرى.');
    return (await apiRequest('/api/files', { action: 'complete', id })).fileUrl;
  })();
  uploads.set(id, task);
  try { return await task; } catch (error) { uploads.delete(id); throw error; }
}
export async function externalizeFiles(value, fileName) {
  if (typeof value === 'string' && /^data:/i.test(value)) {
    let blob = await (await fetch(value)).blob();
    const type = ({ pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })[fileName?.split('.').at(-1)?.toLowerCase()];
    if ((!blob.type || blob.type === 'application/octet-stream') && type) blob = new Blob([blob], { type });
    return uploadSharedFile(fileName ? new File([blob], fileName, { type: blob.type }) : blob);
  }
  if (Array.isArray(value)) return Promise.all(value.map(externalizeFiles));
  if (value && typeof value === 'object') return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await externalizeFiles(item, value.fileName)])));
  return value;
}
