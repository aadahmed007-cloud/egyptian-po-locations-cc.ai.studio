import React, { useState, useMemo } from 'react';
import { SURVEY_CATEGORIES, SurveyCategory } from '../data/surveyCategories';
import {
  Building2,
  Cpu,
  CreditCard,
  MapPin,
  Handshake,
  HeartHandshake,
  GraduationCap,
  BookOpen,
  Search,
  Sparkles,
  Layers,
  Printer,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  ListOrdered,
  FileCheck,
} from 'lucide-react';
import { EgyptPostLogo } from './EgyptPostLogo';

interface SurveyCategoriesViewProps {
  onStartSurveyCategory?: (stepIndex: number) => void;
}

export const SurveyCategoriesView: React.FC<SurveyCategoriesViewProps> = ({ onStartSurveyCategory }) => {
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const getCategoryIcon = (name: string, className = 'w-5 h-5') => {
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

  // Filter categories and questions based on search query
  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SURVEY_CATEGORIES.map(cat => {
      if (selectedCategory !== 'all' && cat.id !== selectedCategory) {
        return null;
      }

      if (!query) return cat;

      const titleMatches =
        cat.titleArabic.toLowerCase().includes(query) ||
        cat.titleEnglish.toLowerCase().includes(query) ||
        cat.description.toLowerCase().includes(query);

      const matchingItems = cat.items.map(item => {
        const subMatches = item.subtitle.toLowerCase().includes(query);
        const matchingQuestions = item.questions.filter(q => q.toLowerCase().includes(query));

        if (subMatches || matchingQuestions.length > 0) {
          return {
            ...item,
            questions: subMatches ? item.questions : matchingQuestions,
          };
        }
        return null;
      }).filter(Boolean) as typeof cat.items;

      if (titleMatches) return cat;
      if (matchingItems.length > 0) {
        return {
          ...cat,
          items: matchingItems,
        };
      }
      return null;
    }).filter(Boolean) as SurveyCategory[];
  }, [selectedCategory, searchQuery]);

  const totalQuestionsCount = useMemo(() => {
    return SURVEY_CATEGORIES.reduce((total, cat) => {
      return total + cat.items.reduce((sub, it) => sub + it.questions.length, 0);
    }, 0);
  }, []);

  const totalPillarsCount = SURVEY_CATEGORIES.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-850 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-emerald-800">
        <div className="absolute top-0 left-0 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none -translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 max-w-3xl">
            <EgyptPostLogo size="lg" className="ring-2 ring-amber-400/40 shadow-lg" />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-400/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>الإطار التنظيمي المعتمد لاستبيان وحصر المكاتب البريدية</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                دليل الفئات والمحاور السبعة المعتمدة (Pillars of Post Office Survey)
              </h1>
              <p className="text-sm text-emerald-100/90 leading-relaxed">
                الدليل المرجعي الشامل لتصنيف أسئلة الحصر الميداني، قياس الجاهزية التشغيلية، تقييم البنية التحتية، رصد الشمول المالي وفرص الشراكات التنافسية بمكاتب الهيئة القومية للبريد المصري.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all border border-emerald-700 shadow-sm"
              title="طباعة الدليل"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الدليل</span>
            </button>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-emerald-800/80">
          <div className="bg-emerald-950/60 backdrop-blur-xs p-3.5 rounded-xl border border-emerald-800/50">
            <span className="text-2xs text-emerald-300 block">إجمالي الفئات المعتمدة</span>
            <div className="text-xl font-bold font-mono text-amber-400 mt-0.5">7 فئات رئيسية</div>
          </div>
          <div className="bg-emerald-950/60 backdrop-blur-xs p-3.5 rounded-xl border border-emerald-800/50">
            <span className="text-2xs text-emerald-300 block">إجمالي المؤشرات والأسئلة</span>
            <div className="text-xl font-bold font-mono text-white mt-0.5">{totalQuestionsCount} سؤال ومؤشر</div>
          </div>
          <div className="bg-emerald-950/60 backdrop-blur-xs p-3.5 rounded-xl border border-emerald-800/50">
            <span className="text-2xs text-emerald-300 block">خطوات نموذج الحصر</span>
            <div className="text-xl font-bold font-mono text-emerald-200 mt-0.5">12 خطوة تفصيلية</div>
          </div>
          <div className="bg-emerald-950/60 backdrop-blur-xs p-3.5 rounded-xl border border-emerald-800/50">
            <span className="text-2xs text-emerald-300 block">التوافق مع المعايير</span>
            <div className="text-xl font-bold font-mono text-emerald-300 mt-0.5">100% معتمد</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="ابحث عن سؤال، مؤشر، خدمة، تجهيزات (مثال: ألياف ضوئية، رامب، معاشات، ماكينات POS)..."
              className="w-full pl-4 pr-10 py-2.5 bg-stone-50 hover:bg-stone-100/80 focus:bg-white border border-stone-200 focus:border-emerald-600 rounded-xl text-xs text-stone-900 transition-all outline-hidden shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs px-1.5 py-0.5 rounded bg-stone-200"
              >
                مسح
              </button>
            )}
          </div>
        </div>

        {/* Category Pills Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-all shrink-0 flex items-center gap-2 border ${
              selectedCategory === 'all'
                ? 'bg-emerald-900 text-white border-emerald-900 shadow-2xs'
                : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>كافة الفئات السبعة (الكل)</span>
            <span className="text-3xs px-1.5 py-0.5 rounded-full bg-stone-200/60 font-mono">
              {totalQuestionsCount}
            </span>
          </button>

          {SURVEY_CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat.id;
            const qCount = cat.items.reduce((acc, it) => acc + it.questions.length, 0);
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-2 rounded-xl font-semibold transition-all shrink-0 flex items-center gap-2 border ${
                  isSelected
                    ? 'bg-emerald-800 text-white border-emerald-800 shadow-2xs'
                    : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                }`}
              >
                {getCategoryIcon(cat.iconName, 'w-4 h-4')}
                <span>فئة {cat.id}: {cat.titleArabic.replace('فئة ', '')}</span>
                <span className={`text-3xs px-1.5 py-0.2 rounded-full font-mono ${isSelected ? 'bg-emerald-700 text-white' : 'bg-stone-200 text-stone-700'}`}>
                  {qCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Categories Cards List */}
      <div className="space-y-6">
        {filteredCategories.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 space-y-3">
            <BookOpen className="w-10 h-10 text-stone-400 mx-auto" />
            <h3 className="text-base font-bold text-stone-800">لا توجد نتائج مطابقة لبحثك</h3>
            <p className="text-xs text-stone-500">جرب البحث بكلمة أخرى مثل "معاشات"، "شبكات"، "حاسب آلي"، أو "تكييف"</p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
              className="mt-2 px-4 py-2 bg-emerald-800 text-white text-xs font-bold rounded-xl"
            >
              عرض كافة الفئات
            </button>
          </div>
        ) : (
          filteredCategories.map(cat => {
            const questionsCount = cat.items.reduce((acc, it) => acc + it.questions.length, 0);

            return (
              <div
                key={cat.id}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden hover:border-emerald-500/50 transition-all duration-200"
              >
                {/* Category Header */}
                <div
                  className="p-5 sm:p-6 border-b border-stone-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  style={{ backgroundColor: `${cat.color}08` }}
                >
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm font-black text-lg"
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      {getCategoryIcon(cat.iconName, 'w-6 h-6')}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-2xs font-extrabold font-mono"
                          style={{ backgroundColor: `${cat.color}25`, color: cat.color }}
                        >
                          الفئة المعتمدة {cat.id} من 7
                        </span>
                        <span className="text-3xs font-mono text-stone-500" dir="ltr">
                          {cat.titleEnglish}
                        </span>
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-stone-900 mt-1">
                        {cat.titleArabic}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-stone-600 bg-white px-3 py-1.5 rounded-xl border border-stone-200 shadow-2xs font-mono">
                      {questionsCount} سؤال ومؤشر
                    </span>
                    {onStartSurveyCategory && (
                      <button
                        onClick={() => onStartSurveyCategory(cat.wizardStepIndices[0])}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition-all shadow-2xs"
                        title="الانتقال للاستبيان في هذه الفئة"
                      >
                        <span>تعبئة في الاستبيان</span>
                        <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Category Description */}
                <div className="px-6 py-3.5 bg-stone-50/70 border-b border-stone-200/60 text-xs text-stone-700 leading-relaxed flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                  <span>{cat.description}</span>
                </div>

                {/* Question Groups Grid */}
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {cat.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-stone-200/90 bg-stone-50/40 hover:bg-stone-50 transition-colors space-y-3"
                      >
                        <div className="flex items-center gap-2 border-b border-stone-200/60 pb-2">
                          <span
                            className="w-6 h-6 rounded-lg text-white font-mono text-3xs font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: cat.color }}
                          >
                            {cat.id}.{idx + 1}
                          </span>
                          <h4 className="text-xs font-bold text-stone-900">{item.subtitle}</h4>
                        </div>

                        <ul className="space-y-2 text-xs text-stone-700 leading-relaxed pr-2">
                          {item.questions.map((q, qIdx) => (
                            <li key={qIdx} className="flex items-start gap-2">
                              <span
                                className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                                style={{ backgroundColor: cat.color }}
                              />
                              <span className="flex-1">{q}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Mapping to Wizard Steps Footer Note */}
                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between text-2xs text-stone-500 gap-2">
                    <div className="flex items-center gap-1.5">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>
                        تغطي هذه الفئة الخطوات:{' '}
                        {cat.wizardStepIndices.map(step => (
                          <strong key={step} className="font-mono text-emerald-950 font-bold ml-1">
                            الخطوة {step}
                          </strong>
                        ))}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-emerald-800 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      <span>معتمدة بالكامل في قاعدة البيانات ونموذج الاستخراج</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
