import { INITIAL_COURSES } from '../data/coursesData.js';

const RESOURCE_KEYS = ['lectures', 'summaries', 'flashcards', 'questions'];

// Bundled lessons stay in the app. Only authored additions need database space.
export function catalogAdditions(courses) {
  return (courses || []).map(course => {
    const base = INITIAL_COURSES.find(item => item.id === course.id);
    return { id: course.id, ...Object.fromEntries(RESOURCE_KEYS.map(key => {
      const bundledIds = new Set((base?.[key] || []).map(item => item.id));
      return [key, (course[key] || []).filter(item => !bundledIds.has(item.id))];
    })) };
  });
}
const LEGACY_GENERATED_ID = /^(?:sum|fc|q)-6\d{2}-\d+$/;
const WAGDY_FILE_IDS = new Set(INITIAL_COURSES.find(doctor => doctor.id === 'doc-fandij')?.lectures.map(file => file.driveFileId) || []);

// These IDs belonged to the old, automatically shipped small revision packs.
// Refresh them from the new packs while preserving manually added material.
function isReplacedWagdyEntry(entry) {
  const match = /^study-(.+)-(?:question|card)-\d+$/.exec(entry.id || '');
  return !!match && WAGDY_FILE_IDS.has(match[1]);
}

export function getFileStudy(doctor, file) {
  const base = file?.study || {};
  const belongs = entry => !!file && !!entry.studyFileId && (entry.studyFileId === file.driveFileId || entry.studyFileId === file.id);
  const combine = (key) => [...new Map([...(base[key] || []), ...(doctor?.[key] || []).filter(belongs)]
    .map(entry => [entry.id, entry])).values()];
  return { ...base, questions: combine('questions'), flashcards: combine('flashcards'),
    summaries: combine('summaries') };
}

// Refresh Drive resources while retaining additions explicitly assigned to a known doctor.
// The old course storage key is left intact as an archive of unattributed material.
export function mergeDoctorCatalog(saved) {
  const additions = new Map(INITIAL_COURSES.map(doctor => [doctor.id,
    Object.fromEntries(RESOURCE_KEYS.map(key => [key, []]))]));

  for (const group of Array.isArray(saved) ? saved : []) {
    if (!group || typeof group !== 'object') continue;
    for (const key of RESOURCE_KEYS) {
      for (const entry of Array.isArray(group[key]) ? group[key] : []) {
        if (!entry || typeof entry !== 'object') continue;
        if (LEGACY_GENERATED_ID.test(entry.id || '')) continue;
        if (/www\.w3\.org\/.*\/dummy\.pdf/.test(entry.pdfUrl || entry.url || '')) continue;
        const doctorId = additions.has(group.id) ? group.id : entry.doctorId;
        if (!additions.has(doctorId)) continue;
        if (doctorId === 'doc-fandij' && ['questions', 'flashcards'].includes(key) && isReplacedWagdyEntry(entry)) continue;
        additions.get(doctorId)[key].push({ ...entry, doctorId });
      }
    }
  }

  return INITIAL_COURSES.map(doctor => {
    const result = { ...doctor };
    for (const key of RESOURCE_KEYS) {
      const entries = new Map();
      for (const entry of [...doctor[key], ...additions.get(doctor.id)[key]]) {
        const identity = entry.id || entry.driveFileId || JSON.stringify(entry);
        if (!entries.has(identity)) entries.set(identity, entry);
      }
      result[key] = [...entries.values()];
    }
    return result;
  });
}

const DOCTOR_ALIASES = {
  'doc-mahasen': ['محاسن'],
  'doc-bahalo': ['بحالو'],
  'doc-amal': ['أمل'],
  'doc-sheikh': ['عبد المتعال'],
  'doc-amr-fathiya': ['عمرو فتحية', 'د/ عمرو'],
  'doc-ibrahim': ['هاني'],
  'doc-fandij': ['وجدي'],
  'doc-aburia': ['أبو ريا'],
  'doc-hussein': ['محمد حسين']
};

const normalizeName = name => String(name || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, '');

export function findScheduleDoctors(lecture, doctors = INITIAL_COURSES) {
  const text = normalizeName(lecture.doctor);
  return doctors.filter(doctor => doctor.id === lecture.doctorId || doctor.code === lecture.courseCode ||
    (DOCTOR_ALIASES[doctor.id] || [doctor.nameAr]).some(alias => text.includes(normalizeName(alias))));
}

export function reconcileScheduleDoctors(schedule, doctors = INITIAL_COURSES) {
  return {
    ...schedule,
    lectures: schedule.lectures.map(lecture => {
      const matches = findScheduleDoctors(lecture, doctors);
      const names = matches.map(doctor => doctor.nameAr).join('، ');
      return { ...lecture, doctor: names, courseCode: names,
        doctorId: matches.length === 1 ? matches[0].id : undefined };
    })
  };
}
