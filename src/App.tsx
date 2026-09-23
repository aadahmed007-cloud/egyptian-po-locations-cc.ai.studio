import React, { useState } from 'react';
import { Header } from './components/Header';
import { SurveyWizard } from './components/SurveyWizard';
import { AdminDashboard } from './components/AdminDashboard';
import { KPIMetricsHub } from './components/KPIMetricsHub';
import { ResponsesTable } from './components/ResponsesTable';
import { SurveyResponseRecord } from './types/survey';

export default function App() {
  const [activeTab, setActiveTab] = useState<'survey' | 'dashboard' | 'kpis' | 'responses'>('survey');

  const handleExportExcel = () => {
    window.location.href = '/api/export/excel';
  };

  const handleExportCsv = () => {
    window.location.href = '/api/export/csv';
  };

  const handleSurveySubmitted = (_record: SurveyResponseRecord) => {
    // Keep user on the success screen of SurveyWizard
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

        {activeTab === 'responses' && (
          <ResponsesTable
            onExportExcel={handleExportExcel}
            onExportCsv={handleExportCsv}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 py-4 text-center text-xs text-stone-500 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-emerald-800 text-amber-400 font-bold text-3xs flex items-center justify-center">
              EG
            </div>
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
