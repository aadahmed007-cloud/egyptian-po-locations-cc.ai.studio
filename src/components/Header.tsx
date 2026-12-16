import React, { useState } from 'react';
import {
  FileText,
  LayoutDashboard,
  Table as TableIcon,
  Download,
  FileSpreadsheet,
  Compass,
  BookOpen,
  Layers,
  ShieldCheck,
  KeyRound,
  LogOut,
} from 'lucide-react';
import { SurveyCategoriesGuideModal } from './SurveyCategoriesGuideModal';
import { EgyptPostLogo } from './EgyptPostLogo';
import { useAdminAuth } from '../context/AdminAuthContext';

interface HeaderProps {
  activeTab: 'survey' | 'dashboard' | 'kpis' | 'responses' | 'guide';
  setActiveTab: (tab: 'survey' | 'dashboard' | 'kpis' | 'responses' | 'guide') => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onExportExcel,
  onExportCsv,
}) => {
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const { isAuthenticated, openLoginModal, logout } = useAdminAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand & Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <EgyptPostLogo size="md" />
          <button
            onClick={() => setActiveTab('survey')}
            className="text-right flex flex-col text-emerald-950 hover:text-emerald-800 transition-colors whitespace-nowrap"
          >
            <span className="text-base sm:text-lg font-extrabold tracking-tight leading-tight">
              البريد المصري
            </span>
            <span className="text-2xs font-semibold text-emerald-700 leading-tight">
              منظومة استطلاع وحصر المكاتب
            </span>
          </button>
        </div>

        {/* Zone 2: Executive Segmented Navigation Bar */}
        <nav className="hidden md:flex items-center p-1 bg-stone-100/90 border border-stone-200/90 rounded-xl shadow-2xs gap-1">
          <button
            onClick={() => setActiveTab('survey')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'survey'
                ? 'bg-emerald-800 text-white shadow-xs ring-1 ring-emerald-900/20'
                : 'text-stone-600 hover:text-emerald-950 hover:bg-white/90'
            }`}
          >
            <FileText className={`w-3.5 h-3.5 ${activeTab === 'survey' ? 'text-amber-300' : 'text-stone-400'}`} />
            <span>استمارة الاستبيان</span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'dashboard'
                ? 'bg-emerald-800 text-white shadow-xs ring-1 ring-emerald-900/20'
                : 'text-stone-600 hover:text-emerald-950 hover:bg-white/90'
            }`}
          >
            <LayoutDashboard className={`w-3.5 h-3.5 ${activeTab === 'dashboard' ? 'text-amber-300' : 'text-stone-400'}`} />
            <span>لوحة التحليل</span>
            <span
              className={`text-3xs px-1.5 py-0.5 rounded-full font-semibold flex items-center gap-1 ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-900/90 text-amber-200'
                  : 'bg-stone-200 text-stone-600'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${activeTab === 'dashboard' ? 'bg-amber-300 animate-pulse' : 'bg-stone-400'}`} />
              <span>مباشر</span>
            </span>
          </button>

          <button
            onClick={() => setActiveTab('kpis')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'kpis'
                ? 'bg-emerald-800 text-white shadow-xs ring-1 ring-emerald-900/20'
                : 'text-stone-600 hover:text-emerald-950 hover:bg-white/90'
            }`}
          >
            <Compass className={`w-3.5 h-3.5 ${activeTab === 'kpis' ? 'text-amber-300' : 'text-stone-400'}`} />
            <span>مؤشرات الأداء (KPIs)</span>
          </button>

          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'guide'
                ? 'bg-emerald-800 text-white shadow-xs ring-1 ring-emerald-900/20'
                : 'text-stone-600 hover:text-emerald-950 hover:bg-white/90'
            }`}
          >
            <BookOpen className={`w-3.5 h-3.5 ${activeTab === 'guide' ? 'text-amber-300' : 'text-stone-400'}`} />
            <span>دليل الفئات السبعة</span>
            <span className={`text-3xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === 'guide' ? 'bg-amber-400 text-emerald-950' : 'bg-emerald-100 text-emerald-800'}`}>
              7 فئات
            </span>
          </button>

          <button
            onClick={() => setActiveTab('responses')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'responses'
                ? 'bg-emerald-800 text-white shadow-xs ring-1 ring-emerald-900/20'
                : 'text-stone-600 hover:text-emerald-950 hover:bg-white/90'
            }`}
          >
            <TableIcon className={`w-3.5 h-3.5 ${activeTab === 'responses' ? 'text-amber-300' : 'text-stone-400'}`} />
            <span>سجل الاستجابات</span>
            <span
              className={`text-3xs px-1.5 py-0.5 rounded-full font-mono font-bold ${
                activeTab === 'responses'
                  ? 'bg-emerald-900/90 text-amber-200'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              1,000
            </span>
          </button>
        </nav>

        {/* Zone 3: Direct Actions & Guide */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Admin Authentication Status / Trigger */}
          {isAuthenticated ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-semibold text-emerald-900 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">مشرف معتمد</span>
              <button
                onClick={logout}
                className="mr-1 p-0.5 text-stone-400 hover:text-rose-700 transition-colors"
                title="تسجيل خروج المشرف"
              >
                <LogOut className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => openLoginModal('يرجى تسجيل الدخول بمفتاح الإدارة للوصول إلى الوظائف الرقابية.')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:text-emerald-950 bg-stone-100 hover:bg-stone-200 border border-stone-300 rounded-lg transition-colors whitespace-nowrap shadow-2xs"
              title="تسجيل الدخول الإداري"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">دخول المشرف</span>
              <span className="sm:hidden">مشرف</span>
            </button>
          )}

          <button
            onClick={() => setIsGuideOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300/80 rounded-lg transition-colors whitespace-nowrap shadow-2xs"
            title="دليل الفئات والمحاور السبعة المعتمدة للاستبيان"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">دليل الفئات السبعة</span>
            <span className="sm:hidden">الدليل</span>
          </button>

          <button
            onClick={onExportCsv}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-stone-100 hover:bg-stone-200 border border-stone-300 rounded-lg transition-colors whitespace-nowrap"
            title="تصدير ملف CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-800" />
            <span>تصدير CSV</span>
          </button>

          <button
            onClick={onExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs whitespace-nowrap"
            title="تصدير التقرير الكامل بصيغة Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير Excel</span>
          </button>
        </div>
      </div>

      {/* Categories Guide Modal */}
      <SurveyCategoriesGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      {/* Mobile nav bar */}
      <div className="flex md:hidden border-t border-stone-200 bg-stone-50 p-1.5 overflow-x-auto gap-1.5 justify-around">
        <button
          onClick={() => setActiveTab('survey')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'survey'
              ? 'bg-emerald-800 text-white font-bold shadow-xs'
              : 'text-stone-700 bg-white border border-stone-200 font-medium'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>الاستمارة</span>
        </button>

        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'dashboard'
              ? 'bg-emerald-800 text-white font-bold shadow-xs'
              : 'text-stone-700 bg-white border border-stone-200 font-medium'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          <span>اللوحة</span>
        </button>

        <button
          onClick={() => setActiveTab('kpis')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'kpis'
              ? 'bg-emerald-800 text-white font-bold shadow-xs'
              : 'text-stone-700 bg-white border border-stone-200 font-medium'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>KPIs</span>
        </button>

        <button
          onClick={() => setActiveTab('guide')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'guide'
              ? 'bg-emerald-800 text-white font-bold shadow-xs'
              : 'text-stone-700 bg-white border border-stone-200 font-medium'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>الدليل</span>
        </button>

        <button
          onClick={() => setActiveTab('responses')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg whitespace-nowrap transition-all ${
            activeTab === 'responses'
              ? 'bg-emerald-800 text-white font-bold shadow-xs'
              : 'text-stone-700 bg-white border border-stone-200 font-medium'
          }`}
        >
          <TableIcon className="w-3.5 h-3.5" />
          <span>الاستجابات</span>
        </button>
      </div>
    </header>
  );
};

