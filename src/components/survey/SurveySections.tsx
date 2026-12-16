import React, { useState } from 'react';
import {
  SurveyData,
  PeakDayRecord,
} from '../../types/survey';
import {
  EGYPTIAN_GOVERNORATES,
  POSTAL_SECTORS,
  POSTAL_AREAS,
  GOVERNORATE_POSTAL_MAPPING,
  OFFICE_CLASSES,
  OFFICE_OPERATIONAL_STATUSES,
  OFFICE_BUILDING_TYPES,
  SURROUNDING_AREA_CHOICES,
  COMMERCIAL_ENVIRONMENT_CHOICES,
  DAILY_CUSTOMER_VOLUMES,
  CUSTOMER_ECONOMIC_LEVELS,
  COMPETITOR_TYPES,
  COMPLAINT_CAUSES,
  COMPETITIVE_ADVANTAGES,
  MARKET_SHARE_CHOICES,
  UPSELL_OPPORTUNITIES,
} from '../../data/governorates';
import { RankingComponent } from '../RankingComponent';
import { ServicesRanking } from '../ServicesRanking';
import {
  extractCoordinatesFromGoogleMapsUrl,
  buildGoogleMapsSearchUrl,
} from '../../utils/coordinates';
import {
  MapPin,
  Navigation,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface SectionProps {
  data: SurveyData;
  updateData: (fields: Partial<SurveyData>) => void;
  errors: Record<string, string>;
}

// 1. Basic Office Data
export const SectionBasic: React.FC<SectionProps> = ({ data, updateData, errors }) => {
  const currentAreas = POSTAL_AREAS[data.postal_sector] || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between border-b border-stone-200 pb-2">
        <h3 className="text-base font-bold text-emerald-900">
          القسم الأول: البيانات الأساسية للتعريف بالمكتب
        </h3>
        {data.office_code && (
          <span className="text-2xs font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>مكتب محدد من قاعدة البيانات: {data.office_name} ({data.office_code})</span>
          </span>
        )}
      </div>

      {data.office_code && (
        <div className="p-3 bg-gradient-to-r from-emerald-100 via-teal-50 to-emerald-100 border-2 border-emerald-600 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-ping shrink-0" />
            <span className="font-bold">المكتب المُحدّد:</span>
            <span className="font-extrabold text-stone-900 bg-white px-2 py-0.5 rounded border border-emerald-300 shadow-2xs">
              {data.office_name}
            </span>
            <span className="font-mono text-emerald-800 bg-emerald-200/80 px-1.5 py-0.5 rounded text-2xs font-bold">
              كود: {data.office_code}
            </span>
          </div>
          <span className="text-2xs bg-emerald-800 text-amber-300 font-bold px-2 py-0.5 rounded shadow-2xs">
            بيانات رسمية موثقة من الهيئة
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            كود المكتب البريدي (Unique Office Code) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.office_code}
            onChange={e => updateData({ office_code: e.target.value })}
            placeholder="مثال: 11511-001"
            className={`w-full px-3 py-2 text-sm border rounded-md font-mono ${
              data.office_code ? 'border-emerald-500 bg-emerald-50/30 ring-1 ring-emerald-500/30' : ''
            }`}
            dir="ltr"
          />
          {errors.office_code && <p className="text-xs text-red-500 mt-1">{errors.office_code}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.1 اسم المكتب البريدي <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.office_name}
            onChange={e => updateData({ office_name: e.target.value })}
            placeholder="مثال: مكتب بريد العتبة الرئيسي"
            className={`w-full px-3 py-2 text-sm border rounded-md ${
              data.office_name ? 'border-emerald-500 bg-emerald-50/30 ring-1 ring-emerald-500/30 font-semibold' : ''
            }`}
          />
          {errors.office_name && <p className="text-xs text-red-500 mt-1">{errors.office_name}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.2 الكود البريدي <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.postal_code}
            onChange={e => updateData({ postal_code: e.target.value })}
            placeholder="مثال: 11511"
            maxLength={5}
            className="w-full px-3 py-2 text-sm border rounded-md font-mono"
            dir="ltr"
          />
          {errors.postal_code && <p className="text-xs text-red-500 mt-1">{errors.postal_code}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.3 القطاع البريدي <span className="text-red-500">*</span>
          </label>
          <select
            value={data.postal_sector}
            onChange={e => updateData({ postal_sector: e.target.value, postal_area: '' })}
            className="w-full px-3 py-2 text-sm border rounded-md bg-white"
          >
            <option value="">-- اختر القطاع البريدي --</option>
            {POSTAL_SECTORS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {errors.postal_sector && <p className="text-xs text-red-500 mt-1">{errors.postal_sector}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.4 المنطقة البريدية <span className="text-red-500">*</span>
          </label>
          {currentAreas.length > 0 ? (
            <select
              value={data.postal_area}
              onChange={e => updateData({ postal_area: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-md bg-white"
            >
              <option value="">-- اختر المنطقة البريدية --</option>
              {currentAreas.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={data.postal_area}
              onChange={e => updateData({ postal_area: e.target.value })}
              placeholder="اكتب اسم المنطقة البريدية"
              className="w-full px-3 py-2 text-sm border rounded-md"
            />
          )}
          {errors.postal_area && <p className="text-xs text-red-500 mt-1">{errors.postal_area}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.5 المحافظة / المركز أو الحي <span className="text-red-500">*</span>
          </label>
          <select
            value={data.governorate_district}
            onChange={e => {
              const gov = e.target.value;
              const mapping = GOVERNORATE_POSTAL_MAPPING[gov];
              if (mapping && !data.postal_sector) {
                updateData({
                  governorate_district: gov,
                  postal_sector: mapping.sector,
                  postal_area: mapping.areas[0] || '',
                });
              } else {
                updateData({ governorate_district: gov });
              }
            }}
            className="w-full px-3 py-2 text-sm border rounded-md bg-white"
          >
            <option value="">-- اختر المحافظة --</option>
            {EGYPTIAN_GOVERNORATES.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          {errors.governorate_district && <p className="text-xs text-red-500 mt-1">{errors.governorate_district}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.6 اسم مدير المكتب <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.office_manager_name}
            onChange={e => updateData({ office_manager_name: e.target.value })}
            placeholder="الاسم الثلاثي أو الرباعي"
            className="w-full px-3 py-2 text-sm border rounded-md"
          />
          {errors.office_manager_name && <p className="text-xs text-red-500 mt-1">{errors.office_manager_name}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.7 رقم الهاتف المحمول الخاص بمدير المكتب <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            value={data.manager_mobile}
            onChange={e => updateData({ manager_mobile: e.target.value })}
            placeholder="01xxxxxxxxx"
            maxLength={11}
            className="w-full px-3 py-2 text-sm border rounded-md font-mono"
            dir="ltr"
          />
          {errors.manager_mobile && <p className="text-xs text-red-500 mt-1">{errors.manager_mobile}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.8 الرقم الداخلي للمكتب
          </label>
          <input
            type="text"
            value={data.office_internal_number}
            onChange={e => updateData({ office_internal_number: e.target.value })}
            placeholder="الرقم الداخلي إن وجد"
            className="w-full px-3 py-2 text-sm border rounded-md"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.9 درجة المكتب / الفئة <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {OFFICE_CLASSES.map(cls => (
              <label
                key={cls}
                className={`flex items-center gap-1.5 p-2 rounded border text-xs cursor-pointer ${
                  data.office_class === cls ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold' : 'bg-white border-stone-200'
                }`}
              >
                <input
                  type="radio"
                  name="office_class"
                  value={cls}
                  checked={data.office_class === cls}
                  onChange={() => updateData({ office_class: cls })}
                  className="text-emerald-700"
                />
                <span>{cls}</span>
              </label>
            ))}
          </div>
          {errors.office_class && <p className="text-xs text-red-500 mt-1">{errors.office_class}</p>}
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.10 طبيعة مبنى المكتب <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {OFFICE_BUILDING_TYPES.map(bt => (
              <label
                key={bt}
                className={`flex items-center gap-1.5 p-2 rounded border text-xs cursor-pointer ${
                  data.office_building_type === bt ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold' : 'bg-white border-stone-200'
                }`}
              >
                <input
                  type="radio"
                  name="office_building_type"
                  value={bt}
                  checked={data.office_building_type === bt}
                  onChange={() => updateData({ office_building_type: bt })}
                  className="text-emerald-700"
                />
                <span>{bt}</span>
              </label>
            ))}
          </div>
          {errors.office_building_type && <p className="text-xs text-red-500 mt-1">{errors.office_building_type}</p>}
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            3.11 الحالة التشغيلية للمكتب (Operational Status) <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {OFFICE_OPERATIONAL_STATUSES.map(st => {
              const isSelected = data.operational_status === st;
              const isGreen = st === 'نشط';
              const isYellow = st === 'تحت الصيانة';
              const isRed = st === 'مغلق مؤقتاً';

              return (
                <label
                  key={st}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? isGreen
                        ? 'bg-emerald-50/90 border-emerald-600 text-emerald-950 font-bold ring-2 ring-emerald-500/30 shadow-xs'
                        : isYellow
                        ? 'bg-amber-50/90 border-amber-500 text-amber-950 font-bold ring-2 ring-amber-500/30 shadow-xs'
                        : 'bg-rose-50/90 border-rose-500 text-rose-950 font-bold ring-2 ring-rose-500/30 shadow-xs'
                      : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300 hover:bg-stone-50/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="operational_status"
                    value={st}
                    checked={isSelected}
                    onChange={() => updateData({ operational_status: st })}
                    className="mt-0.5 text-emerald-700"
                  />
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isGreen ? 'bg-emerald-600' : isYellow ? 'bg-amber-500' : 'bg-rose-600'
                        }`}
                      />
                      <span>{st}</span>
                    </div>
                    <p className="text-3xs text-stone-500 font-normal">
                      {isGreen && 'يعمل بكامل طاقته التشغيلية والخدمية للمواطنين'}
                      {isYellow && 'تطوير إنشائي / صيانة شبكات وأنظمة وأجهزة'}
                      {isRed && 'توقف مؤقت / نقل مقر / إجراءات أمنية أو طارئة'}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
          {errors.operational_status && <p className="text-xs text-red-500 mt-1">{errors.operational_status}</p>}
        </div>
      </div>
    </div>
  );
};

// 2. Geographic & Surrounding
export const SectionLocation: React.FC<SectionProps> = ({ data, updateData, errors }) => {
  const [resolvingUrl, setResolvingUrl] = useState(false);
  const [resolveNote, setResolveNote] = useState<string | null>(null);

  const parsedCoords = data.google_maps_url
    ? extractCoordinatesFromGoogleMapsUrl(
        data.google_maps_url,
        data.governorate_district,
        data.office_code
      )
    : null;

  const isShortMapsLink = (url: string) =>
    /^https:\/\/(maps\.app\.goo\.gl|goo\.gl)\//i.test(url.trim());

  const resolveShortUrl = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;
    setResolvingUrl(true);
    setResolveNote(null);
    try {
      const res = await fetch('/api/utils/resolve-maps-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const result = await res.json();
      if (res.ok && result.success && result.isExact && result.resolved_url) {
        updateData({ google_maps_url: result.resolved_url });
        setResolveNote(
          `تم استخراج الإحداثيات بنجاح: ${Number(result.coordinates.lat).toFixed(5)}, ${Number(result.coordinates.lng).toFixed(5)}`
        );
      } else {
        setResolveNote(
          result.error || 'تعذر استخراج إحداثيات دقيقة من هذا الرابط، يُفضل نسخ الرابط بعد فتح المكان على الخريطة.'
        );
      }
    } catch {
      setResolveNote('تعذر فك الرابط المختصر حالياً.');
    } finally {
      setResolvingUrl(false);
    }
  };

  const toggleSurrounding = (val: string) => {
    const list = data.surrounding_area_types.includes(val)
      ? data.surrounding_area_types.filter(x => x !== val)
      : [...data.surrounding_area_types, val];
    updateData({ surrounding_area_types: list });
  };

  const toggleCommercial = (val: string) => {
    const list = data.commercial_environment.includes(val)
      ? data.commercial_environment.filter(x => x !== val)
      : [...data.commercial_environment, val];
    updateData({ commercial_environment: list });
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          const url = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;
          updateData({ google_maps_url: url });
          setResolveNote(null);
        },
        () => {
          setResolveNote('تعذر جلب إحداثيات GPS تلقائياً، يمكنك لصق الرابط يدوياً.');
        }
      );
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        القسم الثاني: الموقع الجغرافي والبيئة المحيطة
      </h3>

      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1">
          4.1 العنوان التفصيلي للمكتب <span className="text-red-500">*</span>
        </label>
        <textarea
          rows={2}
          value={data.office_detailed_address}
          onChange={e => updateData({ office_detailed_address: e.target.value })}
          placeholder="المحافظة، المدينة / المركز، اسم الشارع، رقم المبنى، وأقرب علامة مميزة"
          className="w-full px-3 py-2 text-sm border rounded-md"
        />
        {errors.office_detailed_address && <p className="text-xs text-red-500 mt-1">{errors.office_detailed_address}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            4.2 إحداثيات الموقع الجغرافي — Google Maps (إن أمكن تحميل اللينك)
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              value={data.google_maps_url}
              onChange={e => {
                const val = e.target.value;
                updateData({ google_maps_url: val });
                setResolveNote(null);
                if (isShortMapsLink(val)) {
                  void resolveShortUrl(val);
                }
              }}
              placeholder="https://maps.google.com/?q=..."
              className="flex-1 px-3 py-2 text-sm border rounded-md font-mono"
              dir="ltr"
            />
            {data.google_maps_url && (
              <a
                href={data.google_maps_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md text-xs flex items-center gap-1 shrink-0"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>فتح الخريطة</span>
              </a>
            )}
            <button
              type="button"
              onClick={getCurrentLocation}
              className="px-2.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-md text-xs flex items-center gap-1 shrink-0"
              title="تحديد الموقع الحالي"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>موقعي</span>
            </button>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-2xs">
            {resolvingUrl ? (
              <span className="inline-flex items-center gap-1 text-sky-700 font-semibold">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>جارٍ فك رابط خرائط جوجل المختصر واستخراج الإحداثيات...</span>
              </span>
            ) : parsedCoords?.isExact ? (
              <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  إحداثيات موثقة: <span className="font-mono">{parsedCoords.lat.toFixed(5)}, {parsedCoords.lng.toFixed(5)}</span>
                </span>
              </span>
            ) : data.google_maps_url ? (
              <button
                type="button"
                onClick={() => resolveShortUrl(data.google_maps_url)}
                className="text-amber-800 hover:underline font-semibold cursor-pointer"
              >
                لم يتم رصد إحداثيات واضحة — اضغط لاستخراجها من الرابط
              </button>
            ) : (
              <span className="text-stone-500">يمكنك لصق رابط Google Maps أو الضغط على «موقعي».</span>
            )}

            {data.office_name && (
              <a
                href={buildGoogleMapsSearchUrl(
                  data.office_name,
                  data.governorate_district,
                  data.office_detailed_address
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sky-700 hover:underline font-semibold"
              >
                <ExternalLink className="w-3 h-3" />
                <span>بحث بالاسم في Google Maps</span>
              </a>
            )}
          </div>

          {resolveNote && (
            <p className="text-2xs text-sky-800 mt-1 font-medium">{resolveNote}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-stone-700">
              4.3 ما المسافة التقريبية بين مكتبك البريدي وأقرب مكتب بريدي آخر؟ (كم) <span className="text-red-500">*</span>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer">
              <input
                type="checkbox"
                checked={data.nearest_post_office_distance_known}
                onChange={e => {
                  const isUnknown = e.target.checked;
                  updateData({
                    nearest_post_office_distance_known: isUnknown,
                    nearest_post_office_distance_km: isUnknown ? null : data.nearest_post_office_distance_km || 1,
                  });
                }}
                className="rounded text-emerald-700"
              />
              <span className="font-medium text-amber-800">لا أعلم / لا يمكن التحديد</span>
            </label>
          </div>

          <input
            type="number"
            step="0.1"
            min="0"
            disabled={data.nearest_post_office_distance_known}
            value={data.nearest_post_office_distance_km ?? ''}
            onChange={e => updateData({ nearest_post_office_distance_km: e.target.value === '' ? null : parseFloat(e.target.value) })}
            placeholder={data.nearest_post_office_distance_known ? 'تم تحديد: لا يمكن التحديد (Unknown)' : 'مثال: 1.5 كم'}
            className="w-full px-3 py-2 text-sm border rounded-md disabled:bg-stone-100 disabled:text-stone-400 font-mono"
            dir="ltr"
          />
          {errors.nearest_post_office_distance_km && <p className="text-xs text-red-500 mt-1">{errors.nearest_post_office_distance_km}</p>}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
          4.4 طبيعة وميزة المنطقة المحيطة بالمكتب (يمكن اختيار أكثر من خيار) <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {SURROUNDING_AREA_CHOICES.map(item => {
            const checked = data.surrounding_area_types.includes(item);
            return (
              <label
                key={item}
                className={`flex items-start gap-2 p-2 rounded border text-xs cursor-pointer ${
                  checked ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium' : 'bg-white border-stone-200'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSurrounding(item)}
                  className="mt-0.5 text-emerald-700 rounded"
                />
                <span>{item}</span>
              </label>
            );
          })}
        </div>
        {errors.surrounding_area_types && <p className="text-xs text-red-500 mt-1">{errors.surrounding_area_types}</p>}
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
          4.5 المحيط التجاري في نطاق 1–3 كم من المكتب (يمكن اختيار أكثر من خيار) <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
          {COMMERCIAL_ENVIRONMENT_CHOICES.map(item => {
            const checked = data.commercial_environment.includes(item);
            return (
              <label
                key={item}
                className={`flex items-start gap-2 p-2 rounded border text-xs cursor-pointer ${
                  checked ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium' : 'bg-white border-stone-200'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCommercial(item)}
                  className="mt-0.5 text-emerald-700 rounded"
                />
                <span>{item}</span>
              </label>
            );
          })}
        </div>
        {errors.commercial_environment && <p className="text-xs text-red-500 mt-1">{errors.commercial_environment}</p>}
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
          4.6 أبرز 3 معالم تجارية أو خدمية في محيط المكتب مباشرة
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <div>
            <input
              type="text"
              value={data.landmark_1}
              onChange={e => updateData({ landmark_1: e.target.value })}
              placeholder="المعلم الأول (مثال: محطة القطار)"
              className="w-full px-3 py-2 text-sm border rounded-md"
            />
            {errors.landmark_1 && <p className="text-xs text-red-500 mt-1">{errors.landmark_1}</p>}
          </div>
          <div>
            <input
              type="text"
              value={data.landmark_2}
              onChange={e => updateData({ landmark_2: e.target.value })}
              placeholder="المعلم الثاني (اختياري)"
              className="w-full px-3 py-2 text-sm border rounded-md"
            />
          </div>
          <div>
            <input
              type="text"
              value={data.landmark_3}
              onChange={e => updateData({ landmark_3: e.target.value })}
              placeholder="المعلم الثالث (اختياري)"
              className="w-full px-3 py-2 text-sm border rounded-md"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// 3. Demographics & Behavior
export const SectionDemographics: React.FC<SectionProps> = ({ data, updateData, errors }) => {
  return (
    <div className="space-y-5">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        القسم الثالث: التحليل الديموغرافي وسلوك العملاء
      </h3>

      {/* 5.1 Ranking Component */}
      <RankingComponent
        items={data.customer_segment_ranks}
        onChange={rankedItems => updateData({ customer_segment_ranks: rankedItems })}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            5.2 متوسط عدد العملاء المترددين يوميًا <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2">
            {DAILY_CUSTOMER_VOLUMES.map(vol => (
              <label
                key={vol}
                className={`flex items-center gap-2 p-2.5 rounded border text-xs cursor-pointer ${
                  data.daily_customer_volume === vol ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold' : 'bg-white border-stone-200'
                }`}
              >
                <input
                  type="radio"
                  name="daily_customer_volume"
                  value={vol}
                  checked={data.daily_customer_volume === vol}
                  onChange={() => updateData({ daily_customer_volume: vol })}
                  className="text-emerald-700"
                />
                <span>{vol}</span>
              </label>
            ))}
          </div>
          {errors.daily_customer_volume && <p className="text-xs text-red-500 mt-1">{errors.daily_customer_volume}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            5.3 المستوى الاقتصادي والقدرة الشرائية التقريبية لعملاء المنطقة <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2">
            {CUSTOMER_ECONOMIC_LEVELS.map(lvl => (
              <label
                key={lvl}
                className={`flex items-center gap-2 p-2.5 rounded border text-xs cursor-pointer ${
                  data.customer_economic_level === lvl ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold' : 'bg-white border-stone-200'
                }`}
              >
                <input
                  type="radio"
                  name="customer_economic_level"
                  value={lvl}
                  checked={data.customer_economic_level === lvl}
                  onChange={() => updateData({ customer_economic_level: lvl })}
                  className="text-emerald-700"
                />
                <span>{lvl}</span>
              </label>
            ))}
          </div>
          {errors.customer_economic_level && <p className="text-xs text-red-500 mt-1">{errors.customer_economic_level}</p>}
        </div>
      </div>

      {/* 5.4 Services Ranking (Top 3) */}
      <ServicesRanking
        selectedServices={data.top_services_ranked}
        onChange={services => updateData({ top_services_ranked: services })}
      />
      {errors.top_services_ranked && <p className="text-xs text-red-500 mt-1">{errors.top_services_ranked}</p>}
    </div>
  );
};
