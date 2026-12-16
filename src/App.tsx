import React, { useState } from 'react';
import { Header } from './components/Header';
import { SurveyWizard } from './components/SurveyWizard';
import { AdminDashboard } from './components/AdminDashboard';
import { KPIMetricsHub } from './components/KPIMetricsHub';
import { ResponsesTable } from './components/ResponsesTable';
import { SurveyCategoriesView } from './components/SurveyCategoriesView';
import { EgyptPostLogo } from './components/EgyptPostLogo';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { SurveyResponseRecord } from './types/survey';

function AppContent() {
  const [activeTab, setActiveTab] = useState<'survey' | 'dashboard' | 'kpis' | 'responses' | 'guide'>('survey');
  const [wizardTargetStep, setWizardTargetStep] = useState<number | undefined>(undefined);
  const { downloadFile } = useAdminAuth();

  const handleExportExcel = () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadFile('/api/export/excel', `Egyptian_Post_Survey_${dateStr}.xlsx`);
  };

  const handleExportCsv = () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadFile('/api/export/csv', `Egyptian_Post_Survey_${dateStr}.csv`);
  };

  const handleSurveySubmitted = (_record: SurveyResponseRecord) => {
    // Keep user on the success screen of SurveyWizard
  };

  const handleStartSurveyCategory = (stepIndex: number) => {
    setWizardTargetStep(stepIndex);
    setActiveTab('survey');
  };

  return (
    <div className="min-h-screen bg-stone-100/70 text-stone-900 font-sans flex flex-col antialiased selection:bg-emerald-100 selection:text-emerald-900" dir="rtl">
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onExportExcel={handleExportExcel}
        onExportCsv={handleExportCsv}
      />

      {/* Main Content Body */}
      <main className="flex-1 pb-16">
        {activeTab === 'survey' && (
          <SurveyWizard
            onSurveySubmitted={handleSurveySubmitted}
            targetStep={wizardTargetStep}
          />
        )}

        {activeTab === 'dashboard' && (
          <AdminDashboard
            onExportExcel={handleExportExcel}
          />
        )}

        {activeTab === 'kpis' && (
          <KPIMetricsHub
            onExportExcel={handleExportExcel}
          />
        )}

        {activeTab === 'guide' && (
          <SurveyCategoriesView
            onStartSurveyCategory={handleStartSurveyCategory}
          />
        )}

        {activeTab === 'responses' && (
          <ResponsesTable
            onExportExcel={handleExportExcel}
            onExportCsv={handleExportCsv}
          />
        )}
      </main>

      {/* Admin Login Modal */}
      <AdminLoginModal />

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 py-4 text-center text-xs text-stone-500 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <EgyptPostLogo size="xs" />
            <span className="font-semibold text-emerald-950">البريد المصري — المنظومة الرقمية لحصر المكاتب البريدية ومسح الفرص التنافسية</span>
          </div>
          <span className="font-mono text-2xs text-stone-400 bg-stone-50 px-2 py-1 rounded border border-stone-200">
            4,700 Post Offices Nationwide Capacity
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AdminAuthProvider>
      <AppContent />
    </AdminAuthProvider>
  );
}
