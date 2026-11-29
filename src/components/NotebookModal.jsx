import React, { useState } from 'react';
import { X, BookOpen, Trash2, Printer, Plus, Sparkles, FileText, Search, Check } from 'lucide-react';
import FormattedMessage from './FormattedMessage.jsx';

export default function NotebookModal({ isOpen, onClose, notes = [], onAddNote, onDeleteNote, courses = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCourseId, setNewCourseId] = useState(courses[0]?.id || '');
  const [newFileId, setNewFileId] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  if (!isOpen) return null;

  const filteredNotes = notes.filter((n) => {
    const matchFilter = selectedFilter === 'all' || n.courseId === selectedFilter;
    const matchSearch = (n.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (n.content || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchFilter && matchSearch;
  });

  const handleCreateNote = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const courseObj = courses.find(c => c.id === newCourseId);
    const file = courseObj?.lectures?.find(item => (item.driveFileId || item.id) === newFileId);

    onAddNote({
      id: `note-${Date.now()}`,
      title: newTitle,
      content: newContent,
      courseId: newCourseId,
      courseCode: courseObj?.code || 'عام',
      fileId: file?.driveFileId || file?.id,
      fileTitle: file?.title,
      date: new Date().toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', year: 'numeric' })
    });

    setNewTitle('');
    setNewContent('');
    setIsAddingNew(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="كشكول ملاحظات شيري" className="modal-panel glass-card bg-white/95 rounded-3xl max-w-3xl w-full p-6 sm:p-8 border border-pink-200 shadow-2xl relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-pink-100 pb-4 mb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-2xl bg-gradient-to-tr from-pink-400 to-rose-300 text-white flex items-center justify-center text-xl shadow-md shadow-pink-200">
              📓
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-800">
                كشكول ملاحظات وميكانيزمات شيري 🌸
              </h3>
              <p className="text-xs text-rose-500 font-medium">
                كشكولك اللي مجهزهولك عشان تسجلي فيه كل ميكانيزم وقاعدة ذهبية للمراجعة السريعة قبل الامتحان 💕
              </p>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              onClick={() => setIsAddingNew(!isAddingNew)}
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ملاحظة جديدة</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200 transition-colors cursor-pointer"
              title="طباعة الملاحظات ليلة الامتحان"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الملخص</span>
            </button>
          </div>
        </div>

        {/* Add Note Form Dropdown */}
        {isAddingNew && (
          <form onSubmit={handleCreateNote} className="mb-4 p-4 rounded-2xl bg-pink-50/70 border border-pink-200 space-y-3 animate-fadeIn">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الملاحظة:</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="مثال: ميكانيزم مهم لا يخلو منه الامتحان"
                  className="w-full p-2.5 rounded-xl border border-pink-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الدكتور:</label>
                <select
                  value={newCourseId}
                  onChange={(e) => { setNewCourseId(e.target.value); setNewFileId(''); }}
                  className="w-full p-2.5 rounded-xl border border-pink-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-pink-500"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.nameAr}</option>
                  ))}
                </select>
              </div>
            </div>
            <label className="block text-xs font-bold text-slate-700">الملف:
              <select value={newFileId} onChange={event => setNewFileId(event.target.value)} className="mt-1 w-full p-2.5 rounded-xl border border-pink-200 bg-white">
                <option value="">ملاحظة عامة للدكتور</option>
                {courses.find(doctor => doctor.id === newCourseId)?.lectures?.map(file => <option key={file.id} value={file.driveFileId || file.id}>{file.title}</option>)}
              </select>
            </label>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">محتوى الملاحظة الكيميائية:</label>
              <textarea
                rows={4}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="اكتبي الملاحظة أو التلخيص بالتفصيل..."
                className="w-full p-2.5 rounded-xl border border-pink-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-pink-500 leading-relaxed"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddingNew(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-200/60"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-pink-500 text-white text-xs font-bold shadow-xs hover:bg-pink-600 cursor-pointer"
              >
                حفظ في الكشكول ✓
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col items-stretch gap-2 mb-4">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحثي في الملاحظات والميكانيزمات..."
              className="w-full py-2 pr-9 pl-3 rounded-xl border border-pink-200 bg-pink-50/30 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-pink-500"
            />
          </div>

          <div className="scroll-chips flex min-w-0 items-center gap-1.5 overflow-x-auto w-full text-xs font-bold whitespace-nowrap pb-1">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                selectedFilter === 'all' ? 'bg-pink-500 text-white' : 'bg-pink-50 text-slate-600 hover:bg-pink-100'
              }`}
            >
              الكل ({notes.length})
            </button>
            {courses.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedFilter(c.id)}
                className={`px-2.5 py-1.5 rounded-xl font-mono transition-all ${
                  selectedFilter === c.id ? 'bg-pink-500 text-white' : 'bg-pink-50 text-slate-600 hover:bg-pink-100'
                }`}
              >
                {c.code}
              </button>
            ))}
          </div>
        </div>

        {/* Notes Cards List */}
        <div className="space-y-3.5">
          {filteredNotes.length === 0 ? (
            <div className="p-6 sm:p-12 text-center text-slate-400">
              <BookOpen className="w-12 h-12 text-pink-300 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-700">الكشكول ينتظر ملاحظاتك يا شيري</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                أي إجابة تعجبك في الشات بوت اضغطي على زرار "احفظ في الملاحظات"، أو ضيفي ملاحظاتك بيدك هنا! 🌸
              </p>
            </div>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note.id}
                className="p-3 sm:p-5 rounded-2xl bg-white border border-pink-200/90 shadow-2xs hover:shadow-xs transition-all relative group"
              >
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-lg bg-pink-100 text-pink-700 font-mono text-xs font-bold">
                        {courses.find(doctor => doctor.id === note.courseId)?.nameAr || 'مراجعة عامة'}
                      </span>
                      <span className="text-[11px] text-slate-400">{note.date}</span>
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-800">
                      {note.title}
                    </h4>
                    {note.fileTitle && <p className="text-xs text-pink-600 mt-1">الملف: {note.fileTitle}</p>}
                  </div>

                  <button
                    onClick={() => onDeleteNote(note.id)}
                    className="min-h-11 min-w-11 shrink-0 flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="حذف الملاحظة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-pink-50/40 border border-pink-100 text-xs sm:text-sm text-slate-700">
                  <FormattedMessage text={note.content} />
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
