import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { SURVEY_CATEGORIES } from '../data/surveyCategories';
import {
  X,
  BookOpen,
  Building2,
  Cpu,
  CreditCard,
  MapPin,
  Handshake,
  HeartHandshake,
  GraduationCap,
  CheckCircle2,
  Sparkles,
  Layers,
  Printer,
  Search,
} from 'lucide-react';
import { EgyptPostLogo } from './EgyptPostLogo';

interface SurveyCategoriesGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeCategoryId?: number;
}

export const SurveyCategoriesGuideModal: React.FC<SurveyCategoriesGuideModalProps> = ({
  isOpen,
  onClose,
  activeCategoryId = 1,
}) => {
  const [selectedId, setSelectedId] = useState<number>(activeCategoryId);
  const [filterText, setFilterText] = useState('');

  // Sync selectedId when activeCategoryId changes or modal opens
  useEffect(() => {
    if (activeCategoryId) {
      setSelectedId(activeCategoryId);
    }
  }, [activeCategoryId, isOpen]);

  // Handle ESC key press and scroll locking
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getIcon = (name: string, className = 'w-5 h-5') => {
    switch (name) {
      case 'Building2': return <Building2 className={className} />;
      case 'Cpu': return <Cpu className={className} />;
      case 'CreditCard': return <CreditCard className={className} />;
      case 'MapPin': return <MapPin className={className} />;
      case 'Handshake': return <Handshake className={className} />;
      case 'HeartHandshake': return <HeartHandshake className={className} />;
      case 'GraduationCap': return <GraduationCap className={className} />;
      default: return <BookOpen className={className} />;
    }
  };

  const selectedCategory = SURVEY_CATEGORIES.find(c => c.id === selectedId) || SURVEY_CATEGORIES[0];

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      dir="rtl"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-stone-200">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-850 text-white shrink-0">
          <div className="flex items-center gap-3">
            <EgyptPostLogo size="md" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  الدليل المعتمد لفئات ومحاور استبيان المكاتب البريدية
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-2xs font-extrabold bg-amber-400 text-emerald-950">
                  7 فئات رئيسية
                </span>
              </div>
              <p className="text-xs text-emerald-200 mt-0.5">
                الهيكل التنظيمي المعتمد للأسئلة الميدانية، قياس الجاهزية التشغيلية، وحصر الفرص التسويقية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 sm:px-2.5 sm:py-1 text-emerald-200 hover:text-white hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
              title="طباعة الدليل"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">طباعة</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-emerald-200 hover:text-white hover:bg-emerald-800/80 rounded-lg transition-colors"
              title="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content: Left side category picker + Right side details */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-stone-200">
          {/* Category Tabs Sidebar */}
          <div className="md:col-span-4 bg-stone-50/90 p-3 sm:p-4 overflow-y-auto space-y-2 border-l border-stone-200">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-2xs font-bold text-stone-500 uppercase tracking-wider">
                الفئات المعتمدة (Pillars)
              </span>
              <span className="text-3xs font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                7 فئات
              </span>
            </div>

            {SURVEY_CATEGORIES.map(cat => {
              const isSelected = cat.id === selectedId;
              const qCount = cat.items.reduce((acc, it) => acc + it.questions.length, 0);

              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedId(cat.id)}
                  className={`w-full text-right p-3 rounded-xl transition-all flex items-start gap-3 border ${
                    isSelected
                      ? 'bg-white border-emerald-600 shadow-sm ring-2 ring-emerald-600/20'
                      : 'bg-white/80 hover:bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: `${cat.color}15`, color: cat.color }}
                  >
                    {getIcon(cat.iconName, 'w-4 h-4')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-3xs font-mono font-bold px-1.5 py-0.2 rounded bg-stone-100 text-stone-600">
                        فئة {cat.id}
                      </span>
                      <span className="text-3xs font-mono text-stone-400">
                        {qCount} أسئلة
                      </span>
                    </div>
                    <div className={`text-xs font-bold mt-1 line-clamp-1 ${isSelected ? 'text-emerald-950 font-extrabold' : 'text-stone-800'}`}>
                      {cat.titleArabic}
                    </div>
                    <div className="text-3xs font-mono text-stone-500 truncate mt-0.5" dir="ltr">
                      {cat.titleEnglish}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Details Pane */}
          <div className="md:col-span-8 p-4 sm:p-6 overflow-y-auto space-y-5 bg-white">
            {/* Category Header Card */}
            <div className="p-4 sm:p-5 rounded-2xl border border-stone-200 bg-gradient-to-br from-stone-50 to-white shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shadow-xs"
                    style={{ backgroundColor: `${selectedCategory.color}20`, color: selectedCategory.color }}
                  >
                    {getIcon(selectedCategory.iconName, 'w-5 h-5')}
                  </div>
                  <div>
                    <span className="text-2xs font-mono font-bold px-2 py-0.5 rounded-full bg-stone-200/80 text-stone-700">
                      الفئة {selectedCategory.id} من 7
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-stone-900 mt-0.5">
                      {selectedCategory.titleArabic}
                    </h3>
                  </div>
                </div>

                <div className="text-2xs font-mono text-stone-500 bg-white px-2.5 py-1 rounded-lg border border-stone-200" dir="ltr">
                  {selectedCategory.titleEnglish}
                </div>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed bg-stone-100/60 p-3 rounded-xl border border-stone-200/60">
                {selectedCategory.description}
              </p>
            </div>

            {/* Questions List Grouped by Subtitle */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <span>عناصر وأسئلة الفئة المعتمدة ({selectedCategory.items.length} محاور فرعية)</span>
                </h4>
                <span className="text-2xs font-mono text-stone-500">
                  {selectedCategory.items.reduce((acc, curr) => acc + curr.questions.length, 0)} سؤال ومؤشر
                </span>
              </div>

              <div className="space-y-3">
                {selectedCategory.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-stone-200/80 bg-stone-50/50 hover:bg-stone-50 transition-colors space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-emerald-800 text-white font-mono text-3xs font-bold flex items-center justify-center">
                        {selectedCategory.id}.{idx + 1}
                      </span>
                      <h5 className="text-xs font-bold text-stone-900">{item.subtitle}</h5>
                    </div>

                    <ul className="space-y-1.5 pr-6 list-disc list-outside text-stone-700 text-xs leading-relaxed">
                      {item.questions.map((q, qIdx) => (
                        <li key={qIdx} className="marker:text-emerald-700">
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="text-stone-500 text-2xs flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            <span>كافة الأسئلة مطبقة ومدمجة بالكامل في نموذج الاستبيان وجداول التصدير وقواعد البيانات.</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold rounded-lg transition-colors shadow-2xs"
          >
            إغلاق الدليل
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
};
