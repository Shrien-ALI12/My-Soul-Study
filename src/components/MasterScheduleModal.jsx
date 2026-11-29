import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Calendar, Clock, Plus, Trash2, Edit3, Check, MapPin, Sparkles, BookOpen, AlertCircle, Printer, LayoutGrid, ListFilter } from 'lucide-react';
import { reconcileScheduleDoctors } from '../services/catalogService.js';

const TIME_SLOTS = [
  { id: "slot-1", label: "09:00 ص - 11:00 ص", start: "09:00", end: "11:00" },
  { id: "slot-2", label: "11:00 ص - 01:00 م", start: "11:00", end: "13:00" },
  { id: "slot-3", label: "01:00 م - 03:00 م", start: "13:00", end: "15:00" },
  { id: "slot-4", label: "03:00 م - 05:00 م", start: "15:00", end: "17:00" }
];

const DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];

function getLegacySlotId(time = '') {
  const normalized = String(time).replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit));
  const match = normalized.match(/^\s*(\d{1,2})(?::\d{2})?\s*(ص|م|AM|PM)?/i);
  if (!match) return TIME_SLOTS[0].id;
  let hour = Number(match[1]);
  if (/^(م|PM)$/i.test(match[2] || '') && hour < 12) hour += 12;
  if (/^(ص|AM)$/i.test(match[2] || '') && hour === 12) hour = 0;
  return TIME_SLOTS.find(slot => hour >= Number(slot.start.slice(0, 2)) && hour < Number(slot.end.slice(0, 2)))?.id || TIME_SLOTS[0].id;
}

const INITIAL_SCHEDULE = {
  lectures: [
    {
      id: "lec-1",
      day: "الأحد",
      slotId: "slot-2",
      time: "10:00 ص - 12:00 م",
      courseCode: "Chm 617",
      courseName: "كيمياء عضوية فراغية وميكانيكا التفاعلات",
      doctor: "أ.د/ علي عبدالمعبود & أ.د/ هاني إبراهيم",
      location: "مدرج د/ مصطفى مشرفة",
      notes: "مراجعة قواعد CIP وميكانيزمات الإضافة الفراغية",
      color: "bg-rose-50 border-rose-300 text-rose-900"
    },
    {
      id: "lec-2",
      day: "الإثنين",
      slotId: "slot-2",
      time: "12:00 م - 02:00 م",
      courseCode: "Chm 613",
      courseName: "كيمياء عضوية فيزيائية متقدمة",
      doctor: "أ.د/ محاسن أمين & أ.د/ محمد سيد يعقوب",
      location: "قاعة الدراسات العليا 2",
      notes: "محاضرة معادلة هاميت والـ LFER",
      color: "bg-pink-50 border-pink-300 text-pink-900"
    },
    {
      id: "lec-3",
      day: "الثلاثاء",
      slotId: "slot-1",
      time: "10:00 ص - 01:00 م",
      courseCode: "Chm 615",
      courseName: "كيمياء عضوية عملية متقدمة",
      doctor: "أ.د/ عبدالله الصاوي، د/ عبدالمتعال، د/ عمرو",
      location: "معمل الدراسات العليا المتقدم",
      notes: "تجارب الفصل الكروماتوجرافي والـ inert atmosphere",
      color: "bg-emerald-50 border-emerald-300 text-emerald-900"
    },
    {
      id: "lec-4",
      day: "الأربعاء",
      slotId: "slot-1",
      time: "09:00 ص - 11:00 ص",
      courseCode: "Chm 619",
      courseName: "كيمياء عضوية تحليلية",
      doctor: "أ.د/ وجدي فنديج & أ.د/ محمد أبو ريا",
      location: "مدرج 4 علوم كيمياء",
      notes: "تفسير أطياف 1H-NMR و 13C-NMR و 2D-COSY",
      color: "bg-purple-50 border-purple-300 text-purple-900"
    },
    {
      id: "lec-5",
      day: "الخميس",
      slotId: "slot-2",
      time: "11:00 ص - 01:00 م",
      courseCode: "Chm 621",
      courseName: "كيمياء عضوية تطبيقية متقدمة",
      doctor: "أ.د/ محمد حلمي & أ.د/ محمد حسين",
      location: "قاعة السيمينار الرئيسية",
      notes: "تطبيقات البوليمرات والتحفيز الصناعي",
      color: "bg-amber-50 border-amber-300 text-amber-900"
    },
    {
      id: "lec-6",
      day: "السبت",
      slotId: "slot-3",
      time: "01:00 م - 03:00 م",
      courseCode: "Chm 629",
      courseName: "موضوعات مختارة في الكيمياء العضوية (1)",
      doctor: "أ.د/ عبدالفتاح فاضل & أ.م/ أمل محمد",
      location: "قاعة المحاضرات 1",
      notes: "أبحاث التخليق غير المتماثل (Asymmetric Synthesis)",
      color: "bg-teal-50 border-teal-300 text-teal-900"
    }
  ],
  exams: [
    {
      id: "ex-1",
      title: "امتحان منتصف الفصل (Midterm) - كيمياء فراغية Chm 617",
      date: "2026-12-15",
      time: "10:00 ص",
      location: "مدرج الكلية الرئيسي",
      notes: "التركيز على ميكانيزمات Diels-Alder وحسابات الـ %ee"
    },
    {
      id: "ex-2",
      title: "تسليم تقرير الكيمياء العضوية العملية Chm 615",
      date: "2026-12-22",
      time: "12:00 م",
      location: "معمل الكيمياء المتقدمة",
      notes: "تسليم كراسة تجارب الـ Schlenk line ونسب النواتج"
    }
  ]
};

export default function MasterScheduleModal({ isOpen, onClose, courses = [] }) {
  const [activeTab, setActiveTab] = useState('table'); // 'table' | 'list' | 'exams'
  const [scheduleData, setScheduleData] = useState(() => {
    try {
      for (const key of ['shery_study_schedule_v2', 'shery_study_schedule_v1']) {
        const saved = localStorage.getItem(key);
        if (!saved) continue;
        let parsed;
        try { parsed = JSON.parse(saved); } catch { continue; }
        if (!Array.isArray(parsed?.lectures) || !Array.isArray(parsed?.exams) ||
            !parsed.lectures.every(lecture => lecture && typeof lecture === 'object') ||
            !parsed.exams.every(exam => exam && typeof exam === 'object')) continue;
        return reconcileScheduleDoctors(key.endsWith('_v1') ? {
          ...parsed,
          lectures: parsed.lectures.map(lecture => ({ ...lecture, slotId: lecture.slotId || getLegacySlotId(lecture.time) }))
        } : parsed);
      }
      return reconcileScheduleDoctors(INITIAL_SCHEDULE);
    } catch {
      return reconcileScheduleDoctors(INITIAL_SCHEDULE);
    }
  });

  // Modal / Form state for Add/Edit
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLectureId, setEditingLectureId] = useState(null);
  const [lecDay, setLecDay] = useState("الأحد");
  const [lecSlotId, setLecSlotId] = useState("slot-1");
  const [lecTime, setLecTime] = useState("");
  const [lecCourseCode, setLecCourseCode] = useState(courses[0]?.code || '');
  const [lecCourseName, setLecCourseName] = useState(courses[0]?.nameAr || "");
  const [lecDoctor, setLecDoctor] = useState("");
  const [lecLocation, setLecLocation] = useState("");
  const [lecNotes, setLecNotes] = useState("");

  // Exam Form State
  const [isAddingExam, setIsAddingExam] = useState(false);
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examTime, setExamTime] = useState("");
  const [examLocation, setExamLocation] = useState("");
  const [examNotes, setExamNotes] = useState("");

  if (!isOpen) return null;

  const saveToStorage = (newData) => {
    const reconciled = reconcileScheduleDoctors(newData);
    setScheduleData(reconciled);
    localStorage.setItem('shery_study_schedule_v2', JSON.stringify(reconciled));
  };

  const handleOpenAddForSlot = (day, slotId) => {
    setEditingLectureId(null);
    setLecDay(day);
    setLecSlotId(slotId);
    const slotObj = TIME_SLOTS.find(s => s.id === slotId);
    setLecTime(slotObj?.label || "");
    const firstCourse = courses[0];
    setLecCourseCode(firstCourse?.code || '');
    setLecCourseName('');
    setLecDoctor(firstCourse?.nameAr || '');
    setLecLocation("");
    setLecNotes("");
    setIsFormOpen(true);
  };

  const handleOpenEdit = (lec) => {
    setEditingLectureId(lec.id);
    setLecDay(lec.day);
    setLecSlotId(lec.slotId || "slot-1");
    setLecTime(lec.time || "");
    setLecCourseCode(lec.courseCode);
    setLecCourseName(lec.courseName);
    setLecDoctor(lec.doctor || "");
    setLecLocation(lec.location || "");
    setLecNotes(lec.notes || "");
    setIsFormOpen(true);
  };

  const handleSaveLecture = (e) => {
    e.preventDefault();

    if (editingLectureId) {
      // Edit existing
      const updated = scheduleData.lectures.map(l => {
        if (l.id === editingLectureId) {
          return {
            ...l,
            day: lecDay,
            slotId: lecSlotId,
            time: lecTime,
            courseCode: lecCourseCode,
            courseName: lecCourseName,
            doctor: lecDoctor,
            doctorId: courses.find(doctor => doctor.code === lecCourseCode)?.id,
            location: lecLocation,
            notes: lecNotes
          };
        }
        return l;
      });
      saveToStorage({ ...scheduleData, lectures: updated });
    } else {
      // Add new
      const newLec = {
        id: `lec-${Date.now()}`,
        day: lecDay,
        slotId: lecSlotId,
        time: lecTime,
        courseCode: lecCourseCode,
        courseName: lecCourseName,
        doctor: lecDoctor,
        doctorId: courses.find(doctor => doctor.code === lecCourseCode)?.id,
        location: lecLocation,
        notes: lecNotes,
        color: "bg-pink-50 border-pink-300 text-pink-900"
      };
      saveToStorage({
        ...scheduleData,
        lectures: [...scheduleData.lectures, newLec]
      });
    }

    setIsFormOpen(false);
  };

  const handleDeleteLecture = (id) => {
    if (confirm("هل ترغبين في حذف هذه المحاضرة من الجدول؟")) {
      const filtered = scheduleData.lectures.filter(l => l.id !== id);
      saveToStorage({ ...scheduleData, lectures: filtered });
    }
  };

  const handleAddExam = (e) => {
    e.preventDefault();
    if (!examTitle || !examDate) return;

    const newEx = {
      id: `ex-${Date.now()}`,
      title: examTitle,
      date: examDate,
      time: examTime,
      location: examLocation,
      notes: examNotes
    };

    saveToStorage({
      ...scheduleData,
      exams: [newEx, ...scheduleData.exams]
    });

    setExamTitle("");
    setExamDate("");
    setExamTime("");
    setExamLocation("");
    setExamNotes("");
    setIsAddingExam(false);
  };

  const handleDeleteExam = (id) => {
    if (confirm("هل ترغبين في حذف هذا الموعد؟")) {
      const filtered = scheduleData.exams.filter(e => e.id !== id);
      saveToStorage({ ...scheduleData, exams: filtered });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div aria-hidden={isFormOpen || undefined} inert={isFormOpen || undefined} className="schedule-modal modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-pink-950/45 backdrop-blur-md animate-fadeIn">
      <div 
        role="dialog" 
        aria-modal="true" 
        aria-label="جدول المحاضرات والامتحانات" 
        className="modal-panel glass-card bg-white/95 rounded-3xl max-w-6xl w-full p-4 sm:p-7 border-2 border-pink-300 shadow-2xl relative"
      >
        
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-pink-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-400 to-pink-400 flex items-center justify-center text-white shadow-md shadow-pink-200 text-2xl shrink-0">
              📅
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-slate-800">
                  الجدول الدراسي الأسبوعي لدكتورة شيري 🌸
                </h3>
                <span className="hidden sm:inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 font-bold">
                  تمهيدي ماجستير الكيمياء
                </span>
              </div>
              <p className="text-xs text-rose-500 font-medium">
                مواعيد المحاضرات، القاعات، الساعات، وملاحظات المذاكرة (تقدري تعدلي أو تضيفي براحتك)
              </p>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div data-print-hidden className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="طباعة الجدول"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">طباعة 🖨️</span>
            </button>

            <button
              onClick={onClose}
              className="modal-close absolute p-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div data-print-hidden className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="grid w-full grid-cols-1 sm:grid-cols-3 gap-1 p-1 bg-pink-50 rounded-2xl border border-pink-200/80 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('table')}
              className={`py-1.5 px-3.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'table' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>جدول المحاضرات الشبكي (أيام وساعات) 📊</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`py-1.5 px-3.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'list' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>عرض القائمة والكروت ({scheduleData.lectures.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('exams')}
              className={`py-1.5 px-3.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'exams' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>مواعيد الامتحانات والتسليمات ({scheduleData.exams.length}) 🎯</span>
            </button>
          </div>

          {activeTab !== 'exams' && (
            <button
              type="button"
              onClick={() => handleOpenAddForSlot("الأحد", "slot-1")}
              className="py-1.5 px-3.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة محاضرة جديدة</span>
            </button>
          )}
        </div>

        {/* TAB 1: THE FULL TIMETABLE MATRIX (جدول منظم بالأيام والساعات) */}
        {activeTab === 'table' && (
          <div className="schedule-table-scroll min-w-0 overflow-x-auto rounded-2xl border border-pink-200 bg-white shadow-2xs" role="region" aria-label="جدول المحاضرات، يمكن التمرير أفقياً لعرض كل الفترات" tabIndex={0}>
            <div className="min-w-[760px]">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-pink-100/90 via-rose-100/70 to-pink-100/90 border-b border-pink-200 text-xs font-black text-slate-800">
                    <th className="p-3 w-28 text-center border-l border-pink-200">
                      اليوم / الفترة
                    </th>
                    {TIME_SLOTS.map((slot) => (
                      <th key={slot.id} className="p-3 border-l border-pink-200 last:border-l-0 text-center">
                        <div className="text-pink-900 font-bold">{slot.label}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((day, dayIdx) => {
                    return (
                      <tr key={day} className={`border-b border-pink-100 ${dayIdx % 2 === 0 ? 'bg-white' : 'bg-pink-50/20'}`}>
                        {/* Day Column */}
                        <td className="p-3 border-l border-pink-200 text-center font-black text-sm text-slate-800 bg-pink-50/60">
                          <span className="block text-pink-700">{day}</span>
                        </td>

                        {/* Slots Columns */}
                        {TIME_SLOTS.map((slot) => {
                          // Find lectures for this day and slot
                          const matchedLectures = scheduleData.lectures.filter(
                            (l) => l.day === day && (l.slotId === slot.id || (!l.slotId && slot.id === "slot-1"))
                          );

                          return (
                            <td 
                              key={slot.id} 
                              className="p-2 border-l border-pink-100 last:border-l-0 align-top h-28 relative group/cell"
                            >
                              {matchedLectures.length > 0 ? (
                                <div className="space-y-1.5 h-full">
                                  {matchedLectures.map((lec) => (
                                    <div
                                      key={lec.id}
                                      onClick={() => handleOpenEdit(lec)}
                                      className={`p-2 rounded-xl border text-xs cursor-pointer hover:shadow-md transition-all relative group/card ${lec.color || 'bg-pink-50 border-pink-300 text-pink-900'}`}
                                      title="اضغطي للتعديل"
                                    >
                                      <div className="flex items-center justify-between gap-1 mb-1">
                                        <span className="font-mono font-black text-[11px] px-1.5 py-0.2 rounded-md bg-white/80 border border-pink-200">
                                          {lec.courseCode}
                                        </span>
                                        <span className="text-[10px] font-bold text-pink-700">
                                          {lec.time}
                                        </span>
                                      </div>

                                      <div className="font-bold line-clamp-1 text-slate-900">
                                        {lec.courseName}
                                      </div>

                                      {lec.doctor && (
                                        <div className="text-[10px] text-slate-600 line-clamp-1 mt-0.5">
                                          👨‍🏫 {lec.doctor}
                                        </div>
                                      )}

                                      {lec.location && (
                                        <div className="text-[10px] text-pink-600 font-semibold line-clamp-1 mt-0.5">
                                          📍 {lec.location}
                                        </div>
                                      )}

                                      {/* Quick hover edit badge */}
                                      <div data-print-hidden className="absolute top-1 left-1 opacity-0 group-hover/card:opacity-100 transition-opacity bg-white/90 rounded-md p-0.5 text-slate-500 shadow-xs">
                                        <Edit3 className="w-3 h-3" />
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div 
                                  data-print-hidden
                                  onClick={() => handleOpenAddForSlot(day, slot.id)}
                                  className="h-full w-full rounded-xl border border-dashed border-pink-200/60 hover:border-pink-400 hover:bg-pink-50/50 flex flex-col items-center justify-center text-pink-400 opacity-30 hover:opacity-100 transition-all cursor-pointer text-xs"
                                  title={`إضافة محاضرة يوم ${day} في فترة (${slot.label})`}
                                >
                                  <Plus className="w-4 h-4" />
                                  <span className="text-[10px] font-bold">إضافة</span>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: DETAILED LIST VIEW */}
        {activeTab === 'list' && (
          <div className="space-y-3 p-1">
            {scheduleData.lectures.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Calendar className="w-10 h-10 text-pink-300 mx-auto mb-2" />
                <p className="text-xs">الجدول فاضي حالياً، ضيفي مواعيد محاضراتك بسهولة!</p>
              </div>
            ) : (
              scheduleData.lectures.map((lec) => (
                <div
                  key={lec.id}
                  className="p-4 rounded-2xl bg-white border border-pink-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-lg bg-pink-500 text-white text-xs font-bold">
                        يوم {lec.day}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-pink-100 text-pink-700 font-mono text-xs font-bold border border-pink-200">
                        {lec.courseCode}
                      </span>
                      <span className="text-xs font-bold text-slate-700">
                        {lec.doctor}
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-800">
                      {lec.courseName}
                    </h4>

                    <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-pink-600">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{lec.time}</span>
                      </span>
                      {lec.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{lec.location}</span>
                        </span>
                      )}
                    </div>

                    {lec.notes && (
                      <p className="text-xs text-slate-400 italic pt-1">
                        📌 {lec.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => handleOpenEdit(lec)}
                      className="p-2 rounded-xl text-slate-400 hover:text-pink-600 hover:bg-pink-50 transition-colors cursor-pointer"
                      title="تعديل المحاضرة"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteLecture(lec.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="حذف المحاضرة من الجدول"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: EXAMS & DEADLINES */}
        {activeTab === 'exams' && (
          <div className="space-y-4 p-1">
            <div data-print-hidden className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">
                مواعيد الامتحانات والتسليمات الهامة:
              </span>
              <button
                type="button"
                onClick={() => setIsAddingExam(!isAddingExam)}
                className="py-1.5 px-3 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة موعد امتحان</span>
              </button>
            </div>

            {/* Add Exam Form */}
            {isAddingExam && (
              <form data-print-hidden onSubmit={handleAddExam} className="p-4 rounded-2xl bg-pink-50/80 border border-pink-200 space-y-3 animate-fadeIn">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">اسم الامتحان أو التسليم:</label>
                    <input
                      type="text"
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      placeholder="مثال: امتحان منتصف الفصل - كيمياء فراغية"
                      required
                      className="w-full p-2 rounded-xl border border-pink-200 bg-white text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">التاريخ:</label>
                    <input
                      type="date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      required
                      className="w-full p-2 rounded-xl border border-pink-200 bg-white text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">الوقت:</label>
                    <input
                      type="text"
                      value={examTime}
                      onChange={(e) => setExamTime(e.target.value)}
                      placeholder="مثال: 10:00 ص"
                      className="w-full p-2 rounded-xl border border-pink-200 bg-white text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المكان / اللجنة:</label>
                    <input
                      type="text"
                      value={examLocation}
                      onChange={(e) => setExamLocation(e.target.value)}
                      placeholder="مثال: مدرج الكلية الرئيسي"
                      className="w-full p-2 rounded-xl border border-pink-200 bg-white text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات للمراجعة:</label>
                  <input
                    type="text"
                    value={examNotes}
                    onChange={(e) => setExamNotes(e.target.value)}
                    placeholder="التركيز على شباتر معينة..."
                    className="w-full p-2 rounded-xl border border-pink-200 bg-white text-xs text-slate-800"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingExam(false)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-200"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-pink-500 text-white text-xs font-bold hover:bg-pink-600 cursor-pointer"
                  >
                    حفظ الامتحان ✓
                  </button>
                </div>
              </form>
            )}

            {/* Exams list */}
            <div className="space-y-3">
              {scheduleData.exams.map((ex) => (
                <div key={ex.id} className="p-4 rounded-2xl bg-white border border-pink-200 shadow-2xs flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-rose-500 text-white text-xs font-bold">
                        {ex.date}
                      </span>
                      {ex.time && <span className="text-xs font-bold text-pink-600">{ex.time}</span>}
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">{ex.title}</h4>
                    {ex.location && <div className="text-xs text-slate-500">📍 {ex.location}</div>}
                    {ex.notes && <div className="text-xs text-slate-400 italic">📌 {ex.notes}</div>}
                  </div>
                  <button
                    onClick={() => handleDeleteExam(ex.id)}
                    className="p-2 text-slate-300 hover:text-rose-600"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal for Add / Edit Lecture in Table */}
        {isFormOpen && createPortal(
          <div className="modal-backdrop fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fadeIn">
            <div role="dialog" aria-modal="true" aria-label={editingLectureId ? 'تعديل المحاضرة' : 'إضافة محاضرة'} className="modal-panel bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 border-2 border-pink-300 shadow-2xl space-y-4 relative">
              <div className="flex items-center justify-between pb-2 border-b border-pink-100">
                <h4 className="text-base font-bold text-slate-800">
                  {editingLectureId ? 'تعديل المحاضرة في الجدول 📝' : 'إضافة محاضرة جديدة للجدول ➕'}
                </h4>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  aria-label="إغلاق نموذج المحاضرة"
                  className="modal-close absolute p-1 rounded-full text-slate-400 hover:text-pink-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveLecture} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">اليوم:</label>
                    <select
                      value={lecDay}
                      onChange={(e) => setLecDay(e.target.value)}
                      className="w-full p-2 rounded-xl border border-pink-200 bg-pink-50/30 text-xs font-bold text-slate-800"
                    >
                      {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">الفترة الزمنية:</label>
                    <select
                      value={lecSlotId}
                      onChange={(e) => {
                        setLecSlotId(e.target.value);
                        const sl = TIME_SLOTS.find(s => s.id === e.target.value);
                        if (sl) setLecTime(sl.label);
                      }}
                      className="w-full p-2 rounded-xl border border-pink-200 bg-pink-50/30 text-xs font-bold text-slate-800"
                    >
                      {TIME_SLOTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">الوقت الدقيق (اختياري):</label>
                  <input
                    type="text"
                    value={lecTime}
                    onChange={(e) => setLecTime(e.target.value)}
                    placeholder="مثال: 10:00 ص - 12:00 م"
                    className="w-full p-2 rounded-xl border border-pink-200 text-xs text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">الدكتور:</label>
                    <select
                      value={lecCourseCode}
                      onChange={(e) => { setLecCourseCode(e.target.value); setLecDoctor(e.target.value); }}
                      required
                      className="w-full p-2 rounded-xl border border-pink-200 text-xs text-slate-800 font-mono font-bold"
                    >
                      <option value="">اختاري الدكتور</option>
                      {lecCourseCode && !courses.some(doctor => doctor.code === lecCourseCode) && <option value={lecCourseCode}>{lecCourseCode}</option>}
                      {courses.map(doctor => <option key={doctor.id} value={doctor.code}>{doctor.nameAr}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">عنوان المحاضرة:</label>
                    <input
                      type="text"
                      value={lecCourseName}
                      onChange={(e) => setLecCourseName(e.target.value)}
                      placeholder="عنوان المحاضرة أو الملف"
                      required
                      className="w-full p-2 rounded-xl border border-pink-200 text-xs text-slate-800 font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المكان / القاعة:</label>
                    <input
                      type="text"
                      value={lecLocation}
                      onChange={(e) => setLecLocation(e.target.value)}
                      placeholder="مدرج مشرفة أو قاعة 1"
                      className="w-full p-2 rounded-xl border border-pink-200 text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات:</label>
                  <input
                    type="text"
                    value={lecNotes}
                    onChange={(e) => setLecNotes(e.target.value)}
                    placeholder="ملاحظة لنفسك..."
                    className="w-full p-2 rounded-xl border border-pink-200 text-xs text-slate-800"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-pink-100">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    حفظ التغييرات ✓
                  </button>
                </div>
              </form>
            </div>
          </div>, document.body
        )}

      </div>
    </div>
  );
}
