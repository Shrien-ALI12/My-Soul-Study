import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

let client;
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
export const bucketName = () => process.env.STUDY_MEDIA_BUCKET || 'study-media';
export function storageConfigured() { return Boolean(process.env.STUDY_STORAGE_ENDPOINT && process.env.STUDY_STORAGE_ACCESS_KEY_ID && process.env.STUDY_STORAGE_SECRET_ACCESS_KEY); }
export function storageClient() {
  if (!storageConfigured()) throw Object.assign(new Error('مساحة الملفات الصوتية غير مجهزة على السيرفر بعد.'), { status: 503 });
  if (!client) client = new S3Client({ endpoint: process.env.STUDY_STORAGE_ENDPOINT, region: process.env.STUDY_STORAGE_REGION || 'eu-central-1', forcePathStyle: true,
    credentials: { accessKeyId: process.env.STUDY_STORAGE_ACCESS_KEY_ID, secretAccessKey: process.env.STUDY_STORAGE_SECRET_ACCESS_KEY } });
  return client;
}
export const audioType = (type, name = '') => {
  const normalized = String(type || '').split(';')[0].toLowerCase();
  if (/^audio\/(mpeg|mp3|mp4|m4a|x-m4a|aac|wav|x-wav|wave|ogg|webm|flac|x-flac|amr|3gpp)$/.test(normalized)) return normalized;
  const ext = String(name).split('.').at(-1)?.toLowerCase();
  return ({ mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', aac: 'audio/aac', ogg: 'audio/ogg', opus: 'audio/ogg', webm: 'audio/webm', flac: 'audio/flac', amr: 'audio/amr', '3gp': 'audio/3gpp' })[ext] || null;
};
export function uploadUrl(key, contentType, size) {
  return getSignedUrl(storageClient(), new PutObjectCommand({ Bucket: bucketName(), Key: key, ContentType: contentType, ContentLength: size }), { expiresIn: 300, signableHeaders: new Set(['content-type', 'content-length']) });
}
export function playbackUrl(key) { return getSignedUrl(storageClient(), new GetObjectCommand({ Bucket: bucketName(), Key: key }), { expiresIn: 3600 }); }
export function objectInfo(key) { return storageClient().send(new HeadObjectCommand({ Bucket: bucketName(), Key: key })); }
export function deleteStoredObject(key) { return storageClient().send(new DeleteObjectCommand({ Bucket: bucketName(), Key: key })); }

