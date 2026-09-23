import React, { useState } from 'react';
import { DATA_DICTIONARY } from '../data/dictionary';
import { Search, BookOpen, Download } from 'lucide-react';

interface DataDictionaryViewProps {
  onExportExcel: () => void;
}

export const DataDictionaryView: React.FC<DataDictionaryViewProps> = ({ onExportExcel }) => {
  const [search, setSearch] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  const sections = Array.from(new Set(DATA_DICTIONARY.map(d => d.section)));

  const filtered = DATA_DICTIONARY.filter(item => {
    const matchSection = !selectedSection || item.section === selectedSection;
    const matchSearch =
      !search ||
      item.variable.toLowerCase().includes(search.toLowerCase()) ||
      item.arabic_question.toLowerCase().includes(search.toLowerCase()) ||
      item.validation.toLowerCase().includes(search.toLowerCase());
    return matchSection && matchSearch;
  });

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-4">
      {/* Title */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-800" />
            <span>قاموس البيانات الرسمي (Data Dictionary)</span>
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            توثيق كامل لكافة متغيرات الاستبيان، أنواع البيانات، وقواعد التحقق (Section 23)
          </p>
        </div>

        <button
          onClick={onExportExcel}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg shadow-2xs"
        >
          <Download className="w-3.5 h-3.5" />
          <span>تصدير القاموس Excel</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
          <input
            type="text"
            placeholder="ابحث بالمتغير (Variable)، نص السؤال، أو قاعدة التحقق..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pr-9 pl-3 py-2 text-xs border rounded-lg"
          />
        </div>

        <select
          value={selectedSection}
          onChange={e => setSelectedSection(e.target.value)}
          className="px-3 py-2 border rounded-lg text-xs bg-stone-50 text-stone-700 min-w-[200px]"
        >
          <option value="">كافة الأقسام ({sections.length} قسم)</option>
          {sections.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4">المتغير (Variable)</th>
                <th className="py-3 px-4">السؤال باللغة العربية</th>
                <th className="py-3 px-4">القسم</th>
                <th className="py-3 px-4">نوع البيانات</th>
                <th className="py-3 px-4">نوع الحقل</th>
                <th className="py-3 px-4">مطلوب؟</th>
                <th className="py-3 px-4">قواعد التحقق (Validation)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 text-stone-800">
              {filtered.map(item => (
                <tr key={item.variable} className="hover:bg-stone-50/80 transition-colors">
                  <td className="py-2.5 px-4 font-mono font-bold text-emerald-900 text-2xs" dir="ltr">
                    {item.variable}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-stone-900">
                    {item.arabic_question}
                  </td>
                  <td className="py-2.5 px-4 text-stone-600 text-2xs">
                    {item.section}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-stone-600 text-2xs" dir="ltr">
                    {item.data_type}
                  </td>
                  <td className="py-2.5 px-4 text-stone-600 text-2xs">
                    {item.input_type}
                  </td>
                  <td className="py-2.5 px-4">
                    {item.required ? (
                      <span className="px-2 py-0.5 rounded text-3xs font-bold bg-emerald-100 text-emerald-800">
                        نعم
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-3xs font-semibold bg-stone-100 text-stone-600">
                        اختياري
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-stone-500 text-2xs" dir="ltr">
                    {item.validation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200 text-2xs text-stone-500 flex justify-between font-mono">
          <span>إجمالي المتغيرات المعروضة: {filtered.length} من {DATA_DICTIONARY.length}</span>
          <span>Egyptian Post Survey — Data Dictionary Engine</span>
        </div>
      </div>
    </div>
  );
};
