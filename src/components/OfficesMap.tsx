import React, { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { SurveyResponseRecord } from '../types/survey';
import { extractCoordinatesFromGoogleMapsUrl } from '../utils/coordinates';
import { EGYPTIAN_GOVERNORATES, POSTAL_SECTORS, OFFICE_CLASSES } from '../data/governorates';
import {
  evaluateOfficeStatus,
  OfficeOperationalStatus,
  OfficeStatusDetails,
} from '../utils/officeStatus';
import {
  MapPin,
  ExternalLink,
  Building2,
  Phone,
  User,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Filter,
  Eye,
  SlidersHorizontal,
  Info,
  ShieldCheck,
  Zap,
} from 'lucide-react';

interface OfficesMapProps {
  responses: SurveyResponseRecord[];
  onSelectResponse?: (response: SurveyResponseRecord) => void;
}

interface MappedOffice {
  record: SurveyResponseRecord;
  lat: number;
  lng: number;
  isExact: boolean;
  statusDetails: OfficeStatusDetails;
}

// Custom Leaflet DivIcon generator with memory caching for high performance with 1,000+ pins
const ICON_CACHE = new Map<string, L.DivIcon>();

function getOfficeMarkerIcon(
  statusDetails: OfficeStatusDetails,
  officeClass: string = '',
  isExact: boolean = true,
  colorByStatus: boolean = true
) {
  const cacheKey = `${officeClass}_${statusDetails.status}_${isExact}_${colorByStatus}`;
  if (ICON_CACHE.has(cacheKey)) {
    return ICON_CACHE.get(cacheKey)!;
  }

  // Pin base color
  let pinColor = statusDetails.color;
  if (!colorByStatus) {
    pinColor = '#065f46'; // deep emerald for class 1
    if (officeClass.includes('ثانية')) {
      pinColor = '#0284c7';
    } else if (officeClass.includes('ثالثة')) {
      pinColor = '#d97706';
    } else if (officeClass.includes('كشك')) {
      pinColor = '#8b5cf6';
    } else if (officeClass.includes('متنقلة')) {
      pinColor = '#ec4899';
    } else if (officeClass.includes('نوادي')) {
      pinColor = '#0d9488';
    } else if (officeClass.includes('جامعات')) {
      pinColor = '#6366f1';
    }
  }

  // Status symbol inside inner disc
  let centerSymbol = '✓';
  if (statusDetails.status === 'under_maintenance') {
    centerSymbol = '🛠';
  } else if (statusDetails.status === 'requires_attention') {
    centerSymbol = '!';
  }

  // Status indicator beacon dot color
  const statusIndicatorColor = statusDetails.badgeDotColor;

  const html = `
    <div style="position: relative; width: 36px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
      <!-- Teardrop Pin -->
      <div style="
        position: absolute;
        top: 2px;
        width: 32px;
        height: 32px;
        background: ${pinColor};
        border: 2px solid #ffffff;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 4px 10px rgba(0,0,0,0.35);
      "></div>

      <!-- Center Inner Disc -->
      <div style="
        position: relative;
        z-index: 2;
        width: 18px;
        height: 18px;
        background: #ffffff;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: 800;
        line-height: 1;
        margin-top: -8px;
        color: ${statusDetails.color};
        box-shadow: inset 0 1px 2px rgba(0,0,0,0.2);
      ">
        ${centerSymbol}
      </div>

      <!-- Corner Status Indicator Beacon -->
      <div style="
        position: absolute;
        top: -1px;
        right: -1px;
        z-index: 3;
        width: 13px;
        height: 13px;
        background: ${statusIndicatorColor};
        border: 2px solid #ffffff;
        border-radius: 50%;
        box-shadow: 0 2px 5px rgba(0,0,0,0.4);
      "></div>

      <!-- Ground Shadow -->
      <div style="
        position: absolute;
        bottom: 1px;
        width: 14px;
        height: 4px;
        background: rgba(0,0,0,0.35);
        border-radius: 50%;
        filter: blur(1px);
      "></div>
    </div>
  `;

  const icon = L.divIcon({
    html,
    className: 'custom-post-marker',
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    popupAnchor: [0, -40],
  });

  ICON_CACHE.set(cacheKey, icon);
  return icon;
}

// Sub-component to fit map bounds automatically
function MapController({
  markers,
  resetTrigger,
}: {
  markers: { lat: number; lng: number }[];
  resetTrigger: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
    } else {
      map.setView([27.0, 30.8], 6);
    }
  }, [markers, map, resetTrigger]);

  return null;
}

export const OfficesMap: React.FC<OfficesMapProps> = ({ responses, onSelectResponse }) => {
  const [search, setSearch] = useState('');
  const [selectedGov, setSelectedGov] = useState('');
  const [selectedSector, setSelectedSector] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [colorByStatus, setColorByStatus] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [resetCount, setResetCount] = useState(0);

  // Parse coordinates and evaluate operational/building status for all completed responses
  const mappedOffices: MappedOffice[] = useMemo(() => {
    return responses
      .filter(r => r.status === 'completed')
      .map(record => {
        const coords = extractCoordinatesFromGoogleMapsUrl(
          record.answers?.google_maps_url,
          record.governorate,
          record.office_code
        );
        const statusDetails = evaluateOfficeStatus(record);

        return {
          record,
          lat: coords.lat,
          lng: coords.lng,
          isExact: coords.isExact,
          statusDetails,
        };
      });
  }, [responses]);

  // Status statistics for quick filtering badges
  const statusStats = useMemo(() => {
    let operational = 0;
    let requiresAttention = 0;
    let underMaintenance = 0;

    mappedOffices.forEach(item => {
      if (item.statusDetails.status === 'operational') operational++;
      else if (item.statusDetails.status === 'requires_attention') requiresAttention++;
      else if (item.statusDetails.status === 'under_maintenance') underMaintenance++;
    });

    return {
      operational,
      requiresAttention,
      underMaintenance,
      total: mappedOffices.length,
    };
  }, [mappedOffices]);

  // Filtered markers
  const filteredOffices = useMemo(() => {
    return mappedOffices.filter(item => {
      const { record, statusDetails } = item;
      if (search) {
        const q = search.trim().toLowerCase();
        const matchesName = record.office_name.toLowerCase().includes(q);
        const matchesCode = record.office_code.toLowerCase().includes(q);
        const matchesManager = record.manager_name.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesManager) return false;
      }
      if (selectedGov && record.governorate !== selectedGov) return false;
      if (selectedSector && record.postal_sector !== selectedSector) return false;
      if (selectedClass && record.office_class !== selectedClass) return false;
      if (selectedStatus && statusDetails.status !== selectedStatus) return false;
      return true;
    });
  }, [mappedOffices, search, selectedGov, selectedSector, selectedClass, selectedStatus]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedGov('');
    setSelectedSector('');
    setSelectedClass('');
    setSelectedStatus('');
    setResetCount(prev => prev + 1);
  };

  return (
    <div
      className={`bg-white border border-stone-200 rounded-xl shadow-2xs overflow-hidden transition-all duration-200 ${
        isExpanded ? 'fixed inset-4 z-50 flex flex-col shadow-2xl' : ''
      }`}
    >
      {/* Header & Controls Bar */}
      <div className="p-4 border-b border-stone-200 bg-stone-50/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-800 text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
              <MapPin className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <span>خريطة التوزيع الجغرافي ومؤشرات الحالة التشغيلية للمكاتب</span>
                <span className="text-2xs font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {filteredOffices.length} مكتب
                </span>
              </h2>
              <p className="text-2xs text-stone-500">
                مؤشرات ألوان ذكية لحالة المباني وجودة الخدمات: أخضر (يعمل بكفاءة) • أصفر (يتطلب اهتمام) • أحمر (قيد الصيانة والترميم)
              </p>
            </div>
          </div>

          {/* Quick Actions & Color Mode Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setColorByStatus(!colorByStatus)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-white border border-stone-200 rounded-md hover:bg-stone-50 transition-colors text-stone-700 shadow-2xs"
              title="التبديل بين التلوين حسب الحالة التشغيلية أو حسب فئة المكتب"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
              <span>
                التلوين: {colorByStatus ? 'حسب الحالة (أخضر/أصفر/أحمر)' : 'حسب فئة المكتب'}
              </span>
            </button>

            <button
              onClick={() => setResetCount(prev => prev + 1)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-stone-600 bg-white border border-stone-200 rounded-md hover:bg-stone-50 transition-colors"
              title="إعادة ضبط نطاق الخريطة"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">إعادة ضبط الرؤية</span>
            </button>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-md hover:bg-stone-50 transition-colors"
              title={isExpanded ? 'تصغير الخريطة' : 'ملء الشاشة'}
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">تصغير</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">تكبير الشاشة</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Filter Status Chips */}
        <div className="mt-3 pt-2.5 border-t border-stone-200/80 flex flex-wrap items-center gap-1.5">
          <span className="text-2xs font-semibold text-stone-500 ml-1">تصفية سريعة:</span>

          <button
            onClick={() => {
              setSelectedStatus('');
              setSelectedClass('');
            }}
            className={`px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
              selectedStatus === '' && selectedClass === ''
                ? 'bg-stone-800 text-white border-stone-800 shadow-2xs'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
            }`}
          >
            كل المكاتب ({statusStats.total})
          </button>

          <button
            onClick={() => setSelectedStatus('operational')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
              selectedStatus === 'operational'
                ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>يعمل بكفاءة ({statusStats.operational})</span>
          </button>

          <button
            onClick={() => setSelectedStatus('requires_attention')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
              selectedStatus === 'requires_attention'
                ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>يتطلب اهتمام ({statusStats.requiresAttention})</span>
          </button>

          <button
            onClick={() => setSelectedStatus('under_maintenance')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
              selectedStatus === 'under_maintenance'
                ? 'bg-red-700 text-white border-red-700 shadow-2xs'
                : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span>قيد الصيانة والترميم ({statusStats.underMaintenance})</span>
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الكود..."
              className="w-full pl-3 pr-8 py-1.5 text-xs border border-stone-200 rounded-md bg-white focus:outline-emerald-700"
            />
          </div>

          {/* Governorate */}
          <div>
            <select
              value={selectedGov}
              onChange={e => setSelectedGov(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border border-stone-200 rounded-md bg-white focus:outline-emerald-700"
            >
              <option value="">كل المحافظات</option>
              {EGYPTIAN_GOVERNORATES.map(gov => (
                <option key={gov} value={gov}>
                  {gov}
                </option>
              ))}
            </select>
          </div>

          {/* Sector */}
          <div>
            <select
              value={selectedSector}
              onChange={e => setSelectedSector(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border border-stone-200 rounded-md bg-white focus:outline-emerald-700"
            >
              <option value="">كل القطاعات البريدية</option>
              {POSTAL_SECTORS.map(sec => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          {/* Class */}
          <div>
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border border-stone-200 rounded-md bg-white focus:outline-emerald-700"
            >
              <option value="">كل فئات المكاتب</option>
              {OFFICE_CLASSES.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Status Dropdown & Clear */}
          <div className="flex items-center gap-1.5">
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="flex-1 px-2 py-1.5 text-xs border border-stone-200 rounded-md bg-white focus:outline-emerald-700 font-medium"
            >
              <option value="">كل الحالات التشغيلية</option>
              <option value="operational">🟢 يعمل بكفاءة</option>
              <option value="requires_attention">🟡 يتطلب اهتمام</option>
              <option value="under_maintenance">🔴 قيد الصيانة والترميم</option>
            </select>

            {(search || selectedGov || selectedSector || selectedClass || selectedStatus) && (
              <button
                onClick={handleResetFilters}
                className="px-2 py-1.5 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded-md border border-red-200 shrink-0 transition-colors font-medium"
                title="مسح كافة التصفيات"
              >
                مسح
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Map Container */}
      <div className={`relative w-full ${isExpanded ? 'flex-1' : 'h-[500px] sm:h-[540px]'}`}>
        <MapContainer
          center={[27.0, 30.8]}
          zoom={6}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          {/* OpenStreetMap Tile Layer */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController markers={filteredOffices} resetTrigger={resetCount} />

          {/* Markers with Status Indicators */}
          {filteredOffices.map(({ record, lat, lng, isExact, statusDetails }) => {
            const icon = getOfficeMarkerIcon(statusDetails, record.office_class, isExact, colorByStatus);
            const answers = record.answers;

            return (
              <Marker key={record.id} position={[lat, lng]} icon={icon}>
                {filteredOffices.length <= 150 && (
                  <Tooltip direction="top" offset={[0, -32]} opacity={0.95}>
                    <div className="font-sans text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <span>{statusDetails.iconSymbol}</span>
                      <span>{record.office_name}</span>
                    </div>
                    <div className="text-2xs text-stone-600 mt-0.5">
                      {record.governorate} — {statusDetails.label}
                    </div>
                  </Tooltip>
                )}

                <Popup maxWidth={330} minWidth={290}>
                  <div className="p-3 text-stone-800 text-xs space-y-2.5">
                    {/* Header */}
                    <div className="border-b border-stone-200 pb-2">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-mono text-2xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          {record.office_code}
                        </span>
                        <span className="text-2xs font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700">
                          {record.office_class}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-stone-900 leading-snug">
                        {record.office_name}
                      </h3>
                      <p className="text-2xs text-stone-500 mt-0.5">
                        {record.governorate} — {record.postal_area}
                      </p>
                    </div>

                    {/* Operational Status Highlight Card */}
                    <div
                      className={`p-2.5 rounded-lg border text-2xs space-y-1.5 ${statusDetails.badgeBg} ${statusDetails.badgeBorder}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block shadow-2xs"
                            style={{ backgroundColor: statusDetails.badgeDotColor }}
                          />
                          <span className={statusDetails.badgeText}>{statusDetails.label}</span>
                        </span>
                        <span className="text-3xs font-bold px-1.5 py-0.5 rounded bg-white/80 border border-stone-200">
                          مؤشر الجاهزية
                        </span>
                      </div>

                      {/* Status Reasons */}
                      <ul className="text-stone-700 space-y-0.5 list-disc list-inside text-3xs font-medium">
                        {statusDetails.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Detailed Condition Attributes */}
                    {answers && (
                      <div className="space-y-1 text-2xs bg-stone-50 p-2.5 rounded-lg border border-stone-200/70">
                        <div className="flex justify-between items-center text-stone-600">
                          <span>حالة المبنى والإنشاء:</span>
                          <span
                            className={`font-bold ${
                              answers.building_condition === 'ممتاز'
                                ? 'text-emerald-700'
                                : answers.building_condition === 'يحتاج دهانات'
                                ? 'text-amber-700'
                                : 'text-red-700'
                            }`}
                          >
                            {answers.building_condition || '—'}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-stone-600">
                          <span>نظام النداء الآلي:</span>
                          <span
                            className={`font-semibold ${
                              answers.queue_system_status === 'يعمل بنجاح'
                                ? 'text-emerald-700'
                                : 'text-red-600'
                            }`}
                          >
                            {answers.queue_system_status || '—'}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-stone-600">
                          <span>تكييف صالة العملاء:</span>
                          <span className="font-medium text-stone-800">
                            {answers.air_conditioning_status || '—'}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-stone-600">
                          <span>ساعات التوقف شهرياً:</span>
                          <span className="font-mono font-bold text-stone-800">
                            {answers.monthly_system_downtime_hours ?? 0} ساعة
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-stone-600">
                          <span>ماكينة ATM:</span>
                          <span className="font-medium text-stone-800">
                            {answers.atm_status || 'لا يوجد'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Manager & Contact */}
                    <div className="grid grid-cols-2 gap-1.5 text-2xs text-stone-600 pt-1">
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3 text-stone-400 shrink-0" />
                        <span className="truncate">{record.manager_name}</span>
                      </div>
                      <div className="flex items-center gap-1 font-mono" dir="ltr">
                        <Phone className="w-3 h-3 text-stone-400 shrink-0" />
                        <span>{record.manager_mobile}</span>
                      </div>
                    </div>

                    {/* Actions & Links */}
                    <div className="border-t border-stone-200 pt-2 flex items-center justify-between gap-2">
                      {answers?.google_maps_url ? (
                        <a
                          href={answers.google_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-2xs font-semibold text-sky-700 hover:text-sky-900 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>خرائط Google</span>
                        </a>
                      ) : (
                        <span className="text-2xs text-stone-400">لا يوجد رابط</span>
                      )}

                      {onSelectResponse && (
                        <button
                          onClick={() => onSelectResponse(record)}
                          className="flex items-center gap-1 px-2.5 py-1 text-2xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded transition-colors shadow-2xs"
                        >
                          <Eye className="w-3 h-3" />
                          <span>عرض الاستبيان</span>
                        </button>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Floating Comprehensive Legend */}
        <div className="absolute bottom-3 right-3 z-[1000] bg-white/95 backdrop-blur-xs border border-stone-200 p-3 rounded-xl shadow-md text-2xs space-y-2 max-w-[230px] pointer-events-auto">
          <div className="font-bold text-stone-900 border-b border-stone-200 pb-1.5 flex items-center justify-between">
            <span>دليل مؤشرات الحالة التشغيلية</span>
            <span className="text-3xs text-stone-400 font-normal">تحديث حي</span>
          </div>

          <div
            onClick={() => setSelectedStatus(selectedStatus === 'operational' ? '' : 'operational')}
            className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
              selectedStatus === 'operational' ? 'bg-emerald-100 font-bold' : 'hover:bg-stone-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block shadow-2xs shrink-0" />
              <span className="text-stone-800">يعمل بكفاءة (جاهز)</span>
            </div>
            <span className="font-mono font-bold text-emerald-800 text-3xs">
              {statusStats.operational}
            </span>
          </div>

          <div
            onClick={() => setSelectedStatus(selectedStatus === 'requires_attention' ? '' : 'requires_attention')}
            className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
              selectedStatus === 'requires_attention' ? 'bg-amber-100 font-bold' : 'hover:bg-stone-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block shadow-2xs shrink-0" />
              <span className="text-stone-800">يتطلب اهتمام / دهان</span>
            </div>
            <span className="font-mono font-bold text-amber-800 text-3xs">
              {statusStats.requiresAttention}
            </span>
          </div>

          <div
            onClick={() => setSelectedStatus(selectedStatus === 'under_maintenance' ? '' : 'under_maintenance')}
            className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
              selectedStatus === 'under_maintenance' ? 'bg-red-100 font-bold' : 'hover:bg-stone-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-600 inline-block shadow-2xs shrink-0" />
              <span className="text-stone-800">قيد الصيانة والترميم</span>
            </div>
            <span className="font-mono font-bold text-red-800 text-3xs">
              {statusStats.underMaintenance}
            </span>
          </div>

          <div className="pt-1.5 border-t border-stone-200/80 text-3xs text-stone-500 leading-tight">
            اضغط على أي مؤشر أعلاه لتصفية المكاتب على الخريطة فوراً.
          </div>
        </div>
      </div>
    </div>
  );
};
