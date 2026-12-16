import React, { useState, useEffect } from 'react';
import { SurveyResponseRecord } from '../types/survey';
import { useAdminAuth } from '../context/AdminAuthContext';
import { EGYPTIAN_GOVERNORATES, POSTAL_SECTORS, POSTAL_AREAS, OFFICE_CLASSES } from '../data/governorates';
import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle,
  Clock,
  ArrowUpDown,
  RotateCcw,
  Table as TableIcon,
  FileSpreadsheet,
  Sparkles,
  Layers,
  MapPin,
  Activity,
} from 'lucide-react';
import { ResponseDetailsModal } from './ResponseDetailsModal';
import { EgyptPostLogo } from './EgyptPostLogo';

interface ResponsesTableProps {
  onExportExcel: () => void;
  onExportCsv: () => void;
}

export const ResponsesTable: React.FC<ResponsesTableProps> = ({
  onExportExcel,
  onExportCsv,
}) => {
  const { authFetch, downloadFile, token } = useAdminAuth();
  const [responses, setResponses] = useState<SurveyResponseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [sector, setSector] = useState('');
  const [postalArea, setPostalArea] = useState('');
  const [officeClass, setOfficeClass] = useState('');
  const [status, setStatus] = useState('');
  const [operationalStatus, setOperationalStatus] = useState('');
  const [distanceRange, setDistanceRange] = useState('');
  const [pensionVolume, setPensionVolume] = useState('');
  const [highlightedOfficeCode, setHighlightedOfficeCode] = useState<string | null>(null);
  const [selectedResponse, setSelectedResponse] = useState<SurveyResponseRecord | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const availableAreas = sector ? POSTAL_AREAS[sector] || [] : Object.values(POSTAL_AREAS).flat();

  const fetchResponses = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (governorate) params.append('governorate', governorate);
    if (sector) params.append('sector', sector);
    if (postalArea) params.append('postal_area', postalArea);
    if (officeClass) params.append('office_class', officeClass);
    if (status) params.append('status', status);
    if (operationalStatus) params.append('operational_status', operationalStatus);
    if (distanceRange) params.append('distance_range', distanceRange);
    if (pensionVolume) params.append('pension_volume', pensionVolume);

    authFetch(`/api/responses?${params.toString()}`)
      .then(res => res.json())
      .then(res => {
        if (res.success && res.responses) {
          setResponses(res.responses);
          setCurrentPage(1);
        } else {
          setResponses([]);
        }
      })
      .catch(err => {
        console.error(err);
        setResponses([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchResponses();
  }, [token, governorate, sector, postalArea, officeClass, status, operationalStatus, distanceRange, pensionVolume]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchResponses();
  };

  const handleResetFilters = () => {
    setSearch('');
    setGovernorate('');
    setSector('');
    setPostalArea('');
    setOfficeClass('');
    setStatus('');
    setOperationalStatus('');
    setDistanceRange('');
    setPensionVolume('');
  };

  const handleExportCurrentView = () => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (governorate) params.append('governorate', governorate);
    if (sector) params.append('sector', sector);
    if (postalArea) params.append('postal_area', postalArea);
    if (officeClass) params.append('office_class', officeClass);
    if (status) params.append('status', status);
    if (operationalStatus) params.append('operational_status', operationalStatus);
    if (distanceRange) params.append('distance_range', distanceRange);
    if (pensionVolume) params.append('pension_volume', pensionVolume);
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadFile(`/api/export/excel?${params.toString()}`, `Egyptian_Post_Survey_Filtered_${dateStr}.xlsx`);
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-4">
      {/* Top Banner & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-xl p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <EgyptPostLogo size="md" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-emerald-950">سجل استجابات المكاتب البريدية</h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-3xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                {responses.length.toLocaleString('ar-EG')} استبيان مسجل
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              عرض وتصفية وبحث شامل في استبيانات المكاتب المعتمدة على مستوى الجمهورية
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-emerald-950 bg-stone-50 hover:bg-stone-100 border border-stone-300 rounded-lg transition-colors"
            title="تصدير بصيغة CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-stone-600" />
            <span>تصدير CSV</span>
          </button>
          <button
            onClick={onExportExcel}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors"
            title="تصدير التقرير الكامل بصيغة Excel"
          >
            <Download className="w-3.5 h-3.5 text-emerald-800" />
            <span>تصدير الكل (Excel)</span>
          </button>
          <button
            onClick={handleExportCurrentView}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg shadow-xs transition-colors"
            title="تصدير المكاتب المحددة وفق التصفيات الحالية"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير النتائج المفلترة (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
            <input
              type="text"
              placeholder="ابحث باسم المكتب، كود المكتب، كود الاستجابة، أو اسم المدير..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pr-9 pl-3 py-2 text-xs border rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-semibold hover:bg-emerald-900"
          >
            بحث
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2 pt-1 text-xs">
          {/* Governorate */}
          <select
            value={governorate}
            onChange={e => setGovernorate(e.target.value)}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">جميع المحافظات</option>
            {EGYPTIAN_GOVERNORATES.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          {/* Sector */}
          <select
            value={sector}
            onChange={e => {
              setSector(e.target.value);
              setPostalArea('');
            }}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">جميع القطاعات (8)</option>
            {POSTAL_SECTORS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {/* Postal Area */}
          <select
            value={postalArea}
            onChange={e => setPostalArea(e.target.value)}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">جميع المناطق البريدية (38)</option>
            {availableAreas.map(a => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>

          {/* Class */}
          <select
            value={officeClass}
            onChange={e => setOfficeClass(e.target.value)}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">جميع الدرجات</option>
            {OFFICE_CLASSES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Operational Status */}
          <select
            value={operationalStatus}
            onChange={e => setOperationalStatus(e.target.value)}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">الحالة التشغيلية</option>
            <option value="نشط">نشط (يعمل)</option>
            <option value="تحت الصيانة">تحت الصيانة</option>
            <option value="مغلق مؤقتاً">مغلق مؤقتاً</option>
          </select>

          {/* Status */}
          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">حالة الاستبيان</option>
            <option value="completed">مكتمل ومعتمد</option>
            <option value="draft">مسودة</option>
          </select>

          {/* Distance Range */}
          <select
            value={distanceRange}
            onChange={e => setDistanceRange(e.target.value)}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">المسافة لأقرب مكتب</option>
            <option value="0-1">أقل من 1 كم</option>
            <option value="1-3">من 1 إلى 3 كم</option>
            <option value="3-5">من 3 إلى 5 كم</option>
            <option value="5+">أكثر من 5 كم</option>
            <option value="unknown">لا يمكن التحديد</option>
          </select>

          {/* Pension Volume */}
          <select
            value={pensionVolume}
            onChange={e => setPensionVolume(e.target.value)}
            className="px-2 py-1.5 border rounded-md bg-stone-50 text-stone-700"
          >
            <option value="">حجم المعاشات</option>
            <option value="heavy">كثيفة (&gt; 3,500)</option>
            <option value="medium">متوسطة (2,000 - 3,500)</option>
            <option value="light">منخفضة (&lt; 2,000)</option>
          </select>

          {/* Reset button */}
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-2 py-1.5 border border-stone-300 text-stone-600 rounded-md hover:bg-stone-100 flex items-center justify-center gap-1 text-2xs font-semibold"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة ضبط</span>
          </button>
        </div>
      </div>

      {/* Highlighted Office Alert Banner */}
      {highlightedOfficeCode && (() => {
        const highlightedResp = responses.find(r => r.office_code === highlightedOfficeCode);
        if (!highlightedResp) return null;
        return (
          <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-yellow-50 border-2 border-amber-400 rounded-xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3 office-highlight-active">
            <div className="flex items-center gap-3">
              <span className="text-xl">🖍️</span>
              <div>
                <div className="text-xs font-bold text-stone-900 flex items-center gap-2">
                  <span>المكتب المُظلل حالياً في قاعدة البيانات:</span>
                  <span className="bg-amber-300 text-stone-950 font-black px-2.5 py-0.5 rounded ring-2 ring-amber-500 shadow-2xs">
                    {highlightedResp.office_name}
                  </span>
                  <span className="font-mono text-2xs text-stone-600 bg-white px-2 py-0.5 rounded border border-amber-300">
                    كود: {highlightedResp.office_code}
                  </span>
                  <span className="text-2xs text-stone-600">
                    ({highlightedResp.governorate} — فئة: {highlightedResp.office_class})
                  </span>
                </div>
                <div className="text-2xs text-stone-600 mt-0.5">
                  تم تظليل هذا السجل تمهيداً لفحصه أو مراجعته تفصيلياً. انقر على أيقونة التفاصيل للاطلاع على استمارته.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedResponse(highlightedResp)}
                className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-colors shadow-2xs flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>عرض بطاقة المكتب</span>
              </button>
              <button
                onClick={() => setHighlightedOfficeCode(null)}
                className="px-2.5 py-1.5 text-2xs font-semibold text-stone-600 hover:text-stone-900 bg-white border border-stone-200 rounded-lg hover:bg-stone-50"
              >
                إلغاء التظليل
              </button>
            </div>
          </div>
        );
      })()}

      {/* Responses Table */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4">رقم الاستجابة</th>
                <th className="py-3 px-4">كود المكتب</th>
                <th className="py-3 px-4">اسم المكتب البريدي (انقر للتظليل)</th>
                <th className="py-3 px-4">المحافظة</th>
                <th className="py-3 px-4">الدرجة</th>
                <th className="py-3 px-4">المسافة لأقرب مكتب</th>
                <th className="py-3 px-4">الشبابيك العاملة</th>
                <th className="py-3 px-4">عمليات المعاشات (شهرياً)</th>
                <th className="py-3 px-4">تاريخ الاعتماد</th>
                <th className="py-3 px-4">الحالة</th>
                <th className="py-3 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 text-stone-800">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-stone-500">
                    جارٍ تحميل السجلات...
                  </td>
                </tr>
              ) : responses.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-stone-500">
                    لا توجد استجابات مطابقة للشروط المحددة.
                  </td>
                </tr>
              ) : (
                responses
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map(r => {
                  const dist = r.answers.nearest_post_office_distance_km;
                  const isHighlighted = highlightedOfficeCode === r.office_code;
                  return (
                    <tr
                      key={r.id}
                      className={`transition-all ${
                        isHighlighted
                          ? 'bg-gradient-to-r from-emerald-100/90 via-emerald-50 to-green-100/80 ring-2 ring-emerald-500 border-emerald-500 office-highlight-active'
                          : 'hover:bg-emerald-50/40'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-emerald-900 tabular-nums">
                        {r.response_id}
                      </td>
                      <td className="py-3 px-4 font-mono text-stone-600 tabular-nums">
                        {r.office_code}
                      </td>
                      <td className="py-3 px-4 font-semibold text-stone-900">
                        <div className="flex items-center gap-1.5">
                          {/* Highlightable office name on click */}
                          <button
                            type="button"
                            onClick={() => setHighlightedOfficeCode(isHighlighted ? null : r.office_code)}
                            className={`text-right transition-all rounded px-2 py-1 ${
                              isHighlighted
                                ? 'bg-emerald-700 text-white font-black ring-2 ring-emerald-800 shadow-xs inline-flex items-center gap-1'
                                : 'hover:bg-emerald-100/80 hover:text-emerald-950 hover:ring-1 hover:ring-emerald-400'
                            }`}
                            title="انقر لتظليل هذا المكتب باللون الأخضر"
                          >
                            {isHighlighted && <span>🖍️</span>}
                            <span>{r.office_name}</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-stone-800">{r.governorate}</div>
                        <div className="text-3xs text-emerald-800 font-semibold">{r.postal_sector}</div>
                        <div className="text-3xs text-stone-500 truncate max-w-[140px]" title={r.postal_area}>{r.postal_area}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="px-2 py-0.5 rounded text-2xs bg-stone-100 text-stone-700 font-medium border border-stone-200">
                            {r.office_class}
                          </span>
                          {r.operational_status === 'تحت الصيانة' ? (
                            <span className="px-1.5 py-0.5 rounded text-3xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                              تحت الصيانة
                            </span>
                          ) : r.operational_status === 'مغلق مؤقتاً' ? (
                            <span className="px-1.5 py-0.5 rounded text-3xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                              مغلق مؤقتاً
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-3xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              نشط
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {dist !== null && !r.answers.nearest_post_office_distance_known
                          ? `${dist} كم`
                          : 'غير محدد'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {r.answers.active_service_windows || 0} / {r.answers.total_service_windows || 0}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <div className="flex flex-col">
                          <span className={`font-bold ${
                            (Number(r.answers?.monthly_tx_pensions) || 0) >= 3500
                              ? 'text-emerald-950 font-black'
                              : 'text-stone-800'
                          }`}>
                            {(Number(r.answers?.monthly_tx_pensions) || 0).toLocaleString('ar-EG')}
                          </span>
                          <span className="text-3xs text-stone-500 font-sans">
                            ~{Math.round((Number(r.answers?.monthly_tx_pensions) || 0) / 6).toLocaleString('ar-EG')} عملية / يوم
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-stone-500 font-mono text-2xs">
                        {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString('ar-EG') : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {r.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-2xs text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                            <CheckCircle className="w-3 h-3" />
                            معتمد
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-2xs text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full font-bold">
                            <Clock className="w-3 h-3" />
                            مسودة
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center">
                          <button
                            onClick={() => setSelectedResponse(r)}
                            className="p-1.5 text-stone-600 hover:text-emerald-800 hover:bg-stone-100 rounded-lg transition-colors"
                            title="عرض تفاصيل الاستبيان الكاملة"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info & Pagination Bar */}
        <div className="p-3 bg-stone-50 border-t border-stone-200 flex flex-wrap justify-between items-center gap-3 text-xs text-stone-600">
          <div className="flex items-center gap-3">
            <span>
              عرض {responses.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} -{' '}
              {Math.min(currentPage * pageSize, responses.length)} من أصل{' '}
              <strong className="font-mono text-stone-900">{responses.length}</strong> سجل
            </span>

            <div className="flex items-center gap-1.5 text-2xs">
              <span>لكل صفحة:</span>
              <select
                value={pageSize}
                onChange={e => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 text-xs border border-stone-200 rounded bg-white font-mono"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={250}>250</option>
              </select>
            </div>
          </div>

          {/* Pagination Controls */}
          {Math.ceil(responses.length / pageSize) > 1 && (
            <div className="flex items-center gap-1 text-xs">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(1)}
                className="px-2 py-1 rounded border border-stone-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-100"
              >
                الأولى
              </button>
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-stone-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-100"
              >
                السابق
              </button>
              <span className="px-2 font-mono font-medium text-stone-800">
                صفحة {currentPage} من {Math.ceil(responses.length / pageSize)}
              </span>
              <button
                disabled={currentPage >= Math.ceil(responses.length / pageSize)}
                onClick={() => setCurrentPage(p => Math.min(Math.ceil(responses.length / pageSize), p + 1))}
                className="px-2.5 py-1 rounded border border-stone-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-100"
              >
                التالي
              </button>
              <button
                disabled={currentPage >= Math.ceil(responses.length / pageSize)}
                onClick={() => setCurrentPage(Math.ceil(responses.length / pageSize))}
                className="px-2.5 py-1 rounded border border-stone-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-100"
              >
                الأخيرة
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Response Details Modal */}
      <ResponseDetailsModal
        response={selectedResponse}
        onClose={() => setSelectedResponse(null)}
      />
    </div>
  );
};
