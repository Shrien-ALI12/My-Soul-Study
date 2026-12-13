import { FILE_STUDY_DATA } from './fileStudyData.js';
import { SMITH_LECTURE } from './smithStudyData.js';

export const DRIVE_ROOT_URL = 'https://drive.google.com/drive/folders/15b0VKYlSgRRBl6UUZw0RDMezVEVBUkPm';
export const CATALOG_REVISION = 'drive-doctors-2026-11-29-v2';

// PDF entry built the same way as the hand-written entries below.
function driveFile(doctorId, id, title, fileName, sizeBytes) {
  return {
    id: `drive-${id}`, driveFileId: id, source: 'google-drive', doctorId, title, fileName,
    mimeType: 'application/pdf', fileType: 'PDF', kind: 'lecture',
    url: `https://drive.google.com/file/d/${id}/view?usp=drivesdk`,
    viewUrl: `https://drive.google.com/file/d/${id}/view?usp=drivesdk`,
    previewUrl: `https://drive.google.com/file/d/${id}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
    date: '2026-11-29', sizeBytes
  };
}

// Names and ownership follow the source folders, including empty doctor folders.
const DRIVE_DOCTORS = [
  {
    "id": "doc-aburia",
    "kind": "doctor",
    "code": "د/ أبو ريا",
    "nameAr": "د/ أبو ريا",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1w0Q7iPTjuqOpnClW4Zgn5Xk8jOHoOxDJ",
    "doctors": [
      {
        "id": "doc-aburia",
        "name": "د/ أبو ريا",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1w0Q7iPTjuqOpnClW4Zgn5Xk8jOHoOxDJ"
      }
    ],
    "lectures": [
      driveFile('doc-aburia', '1_a0IDsAfMHFc3TrSM45VtYaYgC-jiqxr', 'رنين الكربون-13 (13C NMR) — المراجعة النهائية', 'Carbon-13 final.pdf', 2217402)
    ],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-amal",
    "kind": "doctor",
    "code": "د/ أمل",
    "nameAr": "د/ أمل",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1VXxAAh9o1YdtxIQc3sIfPf0KTOxVdaCX",
    "doctors": [
      {
        "id": "doc-amal",
        "name": "د/ أمل",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1VXxAAh9o1YdtxIQc3sIfPf0KTOxVdaCX"
      }
    ],
    "lectures": [
      {
        "id": "drive-1gM4a2N1h7VfJz9fEpLKEaiz_cDB4ky8w",
        "driveFileId": "1gM4a2N1h7VfJz9fEpLKEaiz_cDB4ky8w",
        "source": "google-drive",
        "doctorId": "doc-amal",
        "title": "الكيمياء الخضراء في التخليق العضوي — المراجعة النهائية",
        "fileName": "Green Chemistry Final .pdf",
        "mimeType": "application/pdf",
        "fileType": "PDF",
        "kind": "lecture",
        "url": "https://drive.google.com/file/d/1gM4a2N1h7VfJz9fEpLKEaiz_cDB4ky8w/view?usp=drivesdk",
        "viewUrl": "https://drive.google.com/file/d/1gM4a2N1h7VfJz9fEpLKEaiz_cDB4ky8w/view?usp=drivesdk",
        "previewUrl": "https://drive.google.com/file/d/1gM4a2N1h7VfJz9fEpLKEaiz_cDB4ky8w/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=1gM4a2N1h7VfJz9fEpLKEaiz_cDB4ky8w",
        "date": "2026-11-29",
        "sizeBytes": 631991
      }
    ],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-bahalo",
    "kind": "doctor",
    "code": "د/ بحالو",
    "nameAr": "د/ بحالو",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1vh8N1loXEu5h6Wkk6wFagtItci6NGsEp",
    "doctors": [
      {
        "id": "doc-bahalo",
        "name": "د/ بحالو",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1vh8N1loXEu5h6Wkk6wFagtItci6NGsEp"
      }
    ],
    "lectures": [],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-sheikh",
    "kind": "doctor",
    "code": "د/ عبد المتعال الشيخ",
    "nameAr": "د/ عبد المتعال الشيخ",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1W80iNTURTCWJqFm3d5U1wYfHu7Vlh1tG",
    "doctors": [
      {
        "id": "doc-sheikh",
        "name": "د/ عبد المتعال الشيخ",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1W80iNTURTCWJqFm3d5U1wYfHu7Vlh1tG"
      }
    ],
    "lectures": [
      {
        "id": "drive-1bsz0VsBPmDILnWtZjqK82EPFfNxhD5xC",
        "driveFileId": "1bsz0VsBPmDILnWtZjqK82EPFfNxhD5xC",
        "source": "google-drive",
        "doctorId": "doc-sheikh",
        "title": "الكيمياء العضوية العملية — 01 — طرق الفصل والتقطير",
        "fileName": "Practical Organic Chemistry 1.pdf",
        "mimeType": "application/pdf",
        "fileType": "PDF",
        "kind": "lecture",
        "url": "https://drive.google.com/file/d/1bsz0VsBPmDILnWtZjqK82EPFfNxhD5xC/view?usp=drivesdk",
        "viewUrl": "https://drive.google.com/file/d/1bsz0VsBPmDILnWtZjqK82EPFfNxhD5xC/view?usp=drivesdk",
        "previewUrl": "https://drive.google.com/file/d/1bsz0VsBPmDILnWtZjqK82EPFfNxhD5xC/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=1bsz0VsBPmDILnWtZjqK82EPFfNxhD5xC",
        "date": "2026-11-29",
        "sizeBytes": 2699740
      },
      {
        "id": "drive-15B6dfQfIvQ41OSZcWAysHur7PCfgs-JK",
        "driveFileId": "15B6dfQfIvQ41OSZcWAysHur7PCfgs-JK",
        "source": "google-drive",
        "doctorId": "doc-sheikh",
        "title": "الكيمياء العضوية العملية — 02 — الاستخلاص وإعادة البلورة وTLC",
        "fileName": "Practical Organic Chemistry 2.pdf",
        "mimeType": "application/pdf",
        "fileType": "PDF",
        "kind": "lecture",
        "url": "https://drive.google.com/file/d/15B6dfQfIvQ41OSZcWAysHur7PCfgs-JK/view?usp=drivesdk",
        "viewUrl": "https://drive.google.com/file/d/15B6dfQfIvQ41OSZcWAysHur7PCfgs-JK/view?usp=drivesdk",
        "previewUrl": "https://drive.google.com/file/d/15B6dfQfIvQ41OSZcWAysHur7PCfgs-JK/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=15B6dfQfIvQ41OSZcWAysHur7PCfgs-JK",
        "date": "2026-11-29",
        "sizeBytes": 2582082
      },
      {
        "id": "drive-1RhZBUXopTqb3f8BD3JzlBS2q7ps6nIBG",
        "driveFileId": "1RhZBUXopTqb3f8BD3JzlBS2q7ps6nIBG",
        "source": "google-drive",
        "doctorId": "doc-sheikh",
        "title": "الكيمياء العضوية العملية — 03 — الكروماتوجرافيا وحساب المردود",
        "fileName": "Practical Organic Chemistry 3.pptx",
        "mimeType": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "fileType": "PPTX",
        "kind": "lecture",
        "url": "https://docs.google.com/presentation/d/1RhZBUXopTqb3f8BD3JzlBS2q7ps6nIBG/edit?usp=drivesdk&ouid=114348664991867503775&rtpof=true&sd=true",
        "viewUrl": "https://docs.google.com/presentation/d/1RhZBUXopTqb3f8BD3JzlBS2q7ps6nIBG/edit?usp=drivesdk&ouid=114348664991867503775&rtpof=true&sd=true",
        "previewUrl": "https://drive.google.com/file/d/1RhZBUXopTqb3f8BD3JzlBS2q7ps6nIBG/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=1RhZBUXopTqb3f8BD3JzlBS2q7ps6nIBG",
        "date": "2026-11-29",
        "sizeBytes": 1200270
      }
    ],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-amr-fathiya",
    "kind": "doctor",
    "code": "د/ عمرو فتحية",
    "nameAr": "د/ عمرو فتحية",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1isrRiH0WNeNV4-xRLNMm7g4lLvW2uy3s",
    "doctors": [
      {
        "id": "doc-amr-fathiya",
        "name": "د/ عمرو فتحية",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1isrRiH0WNeNV4-xRLNMm7g4lLvW2uy3s"
      }
    ],
    "lectures": [],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-mahasen",
    "kind": "doctor",
    "code": "د/ محاسن",
    "nameAr": "د/ محاسن",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1VEIycvvs3ZYIk2B9h0PXy2B1mbdOnP6I",
    "doctors": [
      {
        "id": "doc-mahasen",
        "name": "د/ محاسن",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1VEIycvvs3ZYIk2B9h0PXy2B1mbdOnP6I"
      }
    ],
    "lectures": [
      {
        "id": "drive-180wZrYm5ylW7Sk4z305Y105-FVhbGl0F",
        "driveFileId": "180wZrYm5ylW7Sk4z305Y105-FVhbGl0F",
        "source": "google-drive",
        "doctorId": "doc-mahasen",
        "title": "السوائل الأيونية في التطبيقات الصحية — مراجعة كيميائية",
        "fileName": "Ionic_Liquids_Healthcare_Chemistry_Focused_Review.pdf",
        "mimeType": "application/pdf",
        "fileType": "PDF",
        "kind": "lecture",
        "url": "https://drive.google.com/file/d/180wZrYm5ylW7Sk4z305Y105-FVhbGl0F/view?usp=drivesdk",
        "viewUrl": "https://drive.google.com/file/d/180wZrYm5ylW7Sk4z305Y105-FVhbGl0F/view?usp=drivesdk",
        "previewUrl": "https://drive.google.com/file/d/180wZrYm5ylW7Sk4z305Y105-FVhbGl0F/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=180wZrYm5ylW7Sk4z305Y105-FVhbGl0F",
        "date": "2026-11-29",
        "sizeBytes": 614653
      }
    ],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-hussein",
    "kind": "doctor",
    "code": "د/ محمد حسين",
    "nameAr": "د/ محمد حسين",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1Hdf4tAA-SUDXD5PoXnCcwsuCqu-Eiavk",
    "doctors": [
      {
        "id": "doc-hussein",
        "name": "د/ محمد حسين",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1Hdf4tAA-SUDXD5PoXnCcwsuCqu-Eiavk"
      }
    ],
    "lectures": [
      {
        "id": "drive-1vXpyIY65kmaZqPnnVfrMq6B8YoDme9tv",
        "driveFileId": "1vXpyIY65kmaZqPnnVfrMq6B8YoDme9tv",
        "source": "google-drive",
        "doctorId": "doc-hussein",
        "title": "بنك أسئلة صناعة الصابون — 70 اختياراً من متعدد و25 سؤالاً مقالياً",
        "fileName": "Soap_Making_Question_Bank.docx",
        "mimeType": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "fileType": "DOCX",
        "kind": "question-bank",
        "url": "https://docs.google.com/document/d/1vXpyIY65kmaZqPnnVfrMq6B8YoDme9tv/edit?usp=drivesdk&ouid=114348664991867503775&rtpof=true&sd=true",
        "viewUrl": "https://docs.google.com/document/d/1vXpyIY65kmaZqPnnVfrMq6B8YoDme9tv/edit?usp=drivesdk&ouid=114348664991867503775&rtpof=true&sd=true",
        "previewUrl": "https://drive.google.com/file/d/1vXpyIY65kmaZqPnnVfrMq6B8YoDme9tv/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=1vXpyIY65kmaZqPnnVfrMq6B8YoDme9tv",
        "date": "2026-11-29",
        "sizeBytes": 45197
      },
      {
        "id": "drive-1-XB8Vf6yjYGjvhl254Spf6JcP-kDhAIB",
        "driveFileId": "1-XB8Vf6yjYGjvhl254Spf6JcP-kDhAIB",
        "source": "google-drive",
        "doctorId": "doc-hussein",
        "title": "صناعة الصابون بسهولة — الطبعة الثانية",
        "fileName": "Soap-Making-Made-Easy-Second-Edition-by-Michelle-Gaboya.pdf",
        "mimeType": "application/pdf",
        "fileType": "PDF",
        "kind": "lecture",
        "url": "https://drive.google.com/file/d/1-XB8Vf6yjYGjvhl254Spf6JcP-kDhAIB/view?usp=drivesdk",
        "viewUrl": "https://drive.google.com/file/d/1-XB8Vf6yjYGjvhl254Spf6JcP-kDhAIB/view?usp=drivesdk",
        "previewUrl": "https://drive.google.com/file/d/1-XB8Vf6yjYGjvhl254Spf6JcP-kDhAIB/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=1-XB8Vf6yjYGjvhl254Spf6JcP-kDhAIB",
        "date": "2026-11-29",
        "sizeBytes": 3368299
      }
    ],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-ibrahim",
    "kind": "doctor",
    "code": "د/ هاني",
    "nameAr": "د/ هاني",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1Wiai6hlXKZSquPRLZPRKfdVv7h6wuXk9",
    "doctors": [
      {
        "id": "doc-ibrahim",
        "name": "د/ هاني",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1Wiai6hlXKZSquPRLZPRKfdVv7h6wuXk9"
      }
    ],
    "lectures": [
      {
        "id": "drive-1W7WydbxG1DF6_r98Sb_nreFj1lOt1i40",
        "driveFileId": "1W7WydbxG1DF6_r98Sb_nreFj1lOt1i40",
        "source": "google-drive",
        "doctorId": "doc-ibrahim",
        "title": "الكيمياء الفراغية — المحاضرة 01",
        "fileName": "sterochemistry 1.pdf",
        "mimeType": "application/pdf",
        "fileType": "PDF",
        "kind": "lecture",
        "url": "https://drive.google.com/file/d/1W7WydbxG1DF6_r98Sb_nreFj1lOt1i40/view?usp=drivesdk",
        "viewUrl": "https://drive.google.com/file/d/1W7WydbxG1DF6_r98Sb_nreFj1lOt1i40/view?usp=drivesdk",
        "previewUrl": "https://drive.google.com/file/d/1W7WydbxG1DF6_r98Sb_nreFj1lOt1i40/preview",
        "downloadUrl": "https://drive.google.com/uc?export=download&id=1W7WydbxG1DF6_r98Sb_nreFj1lOt1i40",
        "date": "2026-11-29",
        "sizeBytes": 2372890
      }
    ],
    "summaries": [],
    "flashcards": [],
    "questions": []
  },
  {
    "id": "doc-fandij",
    "kind": "doctor",
    "code": "د/ وجدي",
    "nameAr": "د/ وجدي",
    "nameEn": "",
    "driveFolderUrl": "https://drive.google.com/drive/folders/1z10AtussnSum8t4g3OBQijbHYw2pBfjo",
    "doctors": [
      {
        "id": "doc-fandij",
        "name": "د/ وجدي",
        "title": "محاضر",
        "driveFolderUrl": "https://drive.google.com/drive/folders/1z10AtussnSum8t4g3OBQijbHYw2pBfjo"
      }
    ],
    "lectures": [
      driveFile('doc-fandij', '1HkLSRkdUg_JsZGuOGqwIVfJgLNLi6Lct', 'التعرف الطيفي على المركبات العضوية — IHD وIR وMS وNMR', '11.3 Spectroscopic Identification of Organic compounds (3).pdf', 9116509),
      driveFile('doc-fandij', '1Sp7eQt_6s06hvT3QseDsZaSFCGRMSuIo', 'تحليل المجموعات الوظيفية — الطرق الكلاسيكية والطيفية', 'Functional Group Analysis - Weebly hishamezzat.weebly.pdf', 2797979),
      driveFile('doc-fandij', '1D9PH4iFpEJZszKfNJjxv_-GqfjUlVGRY', 'التحليل الكمي للعناصر — النيتروجين والهالوجينات والكبريت', 'Quantitative Element analysis .pdf', 376571),
      driveFile('doc-fandij', '1Q6Zz16tVt0TMKbn1O4ExYToHsD2SD3or', 'التقدير الكمي لمجموعة الهيدروكسيل OH — فوجل', 'quantitative oh .pdf', 418764),
      driveFile('doc-fandij', '1DrJQ1ultDsJQZcKw-KzwlMGDlizMwrDx', 'تعيين التركيب البنائي للمركبات العضوية — الفصل والتحليل والاختبارات', 'vdocuments.mx_structural-determination-of-organic-compounds-5696e8e371022.pdf', 10010392)
    ],
    "summaries": [],
    "flashcards": [],
    "questions": []
  }
];

export const INITIAL_COURSES = DRIVE_DOCTORS.map(doctor => {
  const sourceFiles = doctor.id === 'doc-hussein' ? [...doctor.lectures, SMITH_LECTURE] : doctor.lectures;
  const lectures = sourceFiles.map(file => ({ ...file, study: file.study || FILE_STUDY_DATA[file.driveFileId] }));
  return { ...doctor, lectures,
    questions: lectures.flatMap(file => file.study?.questions || []),
    flashcards: lectures.flatMap(file => file.study?.flashcards || []) };
});
