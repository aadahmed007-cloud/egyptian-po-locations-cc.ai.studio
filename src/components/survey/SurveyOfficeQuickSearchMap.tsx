import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { PostOffice } from '../../types/survey';
import {
  extractCoordinatesFromGoogleMapsUrl,
  buildGoogleMapsSearchUrl,
} from '../../utils/coordinates';
import {
  Search,
  MapPin,
  Building,
  CheckCircle2,
  Navigation,
  X,
  RotateCcw,
  Sparkles,
  Maximize2,
  ChevronLeft,
  ExternalLink,
} from 'lucide-react';

interface SurveyOfficeQuickSearchMapProps {
  offices: PostOffice[];
  selectedOffice: PostOffice | null;
  onSelectOffice: (office: PostOffice) => void;
}

// Marker icon generators
const createMarkerIcon = (isSelected: boolean, officeClass: string = '') => {
  if (isSelected) {
    return L.divIcon({
      className: 'custom-selected-office-pin',
      html: `
        <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 36px; height: 36px; background: rgba(5, 150, 105, 0.4); border-radius: 50%; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="position: relative; width: 26px; height: 26px; background: #065f46; border: 2.5px solid #ffffff; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.35);">
            <span style="font-size: 13px; color: #fbbf24; font-weight: 900;">★</span>
          </div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18],
    });
  }

  let bg = '#047857'; // emerald-700
  if (officeClass.includes('رئيسي')) bg = '#064e3b';
  else if (officeClass.includes('ثانية')) bg = '#0284c7';
  else if (officeClass.includes('ثالثة')) bg = '#d97706';
  else if (officeClass.includes('كشك')) bg = '#7c3aed';

  return L.divIcon({
    className: 'custom-office-pin',
    html: `
      <div style="width: 18px; height: 18px; background: ${bg}; border: 2px solid #ffffff; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.25); display: flex; align-items: center; justify-content: center;">
        <div style="width: 5px; height: 5px; background: #ffffff; border-radius: 50%;"></div>
      </div>
    `,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -9],
  });
};

// Map controller component for smooth flying and auto-centering
const MapAutoCenter: React.FC<{ targetCoords: [number, number] | null }> = ({ targetCoords }) => {
  const map = useMap();

  useEffect(() => {
    if (targetCoords) {
      map.flyTo(targetCoords, 15, {
        duration: 1.2,
        easeLinearity: 0.25,
      });
    }
  }, [targetCoords, map]);

  return null;
};

export const SurveyOfficeQuickSearchMap: React.FC<SurveyOfficeQuickSearchMapProps> = ({
  offices,
  selectedOffice,
  onSelectOffice,
}) => {
  const [query, setQuery] = useState('');
  const [isOpenDropdown, setIsOpenDropdown] = useState(false);
  const [targetCoords, setTargetCoords] = useState<[number, number] | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Parse coordinates for all offices
  const mappedOffices = useMemo(() => {
    return offices.map(o => {
      const coords = extractCoordinatesFromGoogleMapsUrl(
        o.google_maps_url,
        o.governorate_district,
        o.office_code
      );
      return {
        office: o,
        lat: coords.lat,
        lng: coords.lng,
      };
    });
  }, [offices]);

  // Filtered offices for quick autocomplete dropdown (limit 10)
  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.trim().toLowerCase();
    return offices
      .filter(
        o =>
          o.office_name.toLowerCase().includes(q) ||
          o.office_code.toLowerCase().includes(q) ||
          (o.postal_code && o.postal_code.includes(q)) ||
          o.governorate_district.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [offices, query]);

  // Center map on initial selected office
  useEffect(() => {
    if (selectedOffice) {
      const coords = extractCoordinatesFromGoogleMapsUrl(
        selectedOffice.google_maps_url,
        selectedOffice.governorate_district,
        selectedOffice.office_code
      );
      setTargetCoords([coords.lat, coords.lng]);
    }
  }, [selectedOffice]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsOpenDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (office: PostOffice) => {
    onSelectOffice(office);
    setQuery(office.office_name);
    setIsOpenDropdown(false);
    const coords = extractCoordinatesFromGoogleMapsUrl(
      office.google_maps_url,
      office.governorate_district,
      office.office_code
    );
    setTargetCoords([coords.lat, coords.lng]);
  };

  const selectedOfficeCoords = useMemo(() => {
    if (!selectedOffice) return null;
    const coords = extractCoordinatesFromGoogleMapsUrl(
      selectedOffice.google_maps_url,
      selectedOffice.governorate_district,
      selectedOffice.office_code
    );
    return [coords.lat, coords.lng] as [number, number];
  }, [selectedOffice]);

  return (
    <div className="space-y-3">
      {/* Quick Search Bar & Centering Toolbar */}
      <div className="bg-emerald-950/90 text-white p-3 sm:p-4 rounded-xl shadow-md border border-emerald-800">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-400 text-emerald-950 flex items-center justify-center font-bold">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-white block">
                البحث السريع والتمركز الجغرافي الفوري
              </span>
              <span className="text-3xs text-emerald-200">
                ابحث باسم أو كود المكتب وسيتم توجيه وتوسيط الخريطة عليه فورياً
              </span>
            </div>
          </div>

          {selectedOffice && (
            <button
              onClick={() => {
                if (selectedOfficeCoords) {
                  setTargetCoords(selectedOfficeCoords);
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1 bg-emerald-800 hover:bg-emerald-700 text-white rounded-lg text-2xs font-semibold transition-colors border border-emerald-600 shadow-2xs"
              title="إعادة توسيط الخريطة على المكتب المختار"
            >
              <Navigation className="w-3.5 h-3.5 text-amber-300" />
              <span>توسيط على: {selectedOffice.office_name}</span>
            </button>
          )}
        </div>

        {/* Quick Search Input with Autocomplete */}
        <div ref={searchContainerRef} className="relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-emerald-400 absolute right-3.5 pointer-events-none" />
            <input
              type="text"
              placeholder="اكتب اسم المكتب البريدي، كود المكتب (مثال: 1001)، أو المحافظة للتمركز الفوري..."
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setIsOpenDropdown(true);
              }}
              onFocus={() => setIsOpenDropdown(true)}
              className="w-full pr-10 pl-24 py-2.5 text-xs bg-emerald-900/90 text-white placeholder-emerald-300/70 border border-emerald-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-emerald-900 font-sans"
              dir="rtl"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setIsOpenDropdown(false);
                }}
                className="absolute left-3 text-emerald-300 hover:text-white p-1"
                title="مسح البحث"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown List */}
          {isOpenDropdown && searchResults.length > 0 && (
            <div className="absolute top-full right-0 left-0 mt-1 bg-white text-stone-900 rounded-xl shadow-2xl border border-stone-200 z-[1000] overflow-hidden max-h-72 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2 bg-stone-50 border-b border-stone-200 text-3xs font-bold text-stone-500 flex justify-between">
                <span>نتائج البحث السريع ({searchResults.length} مكاتب):</span>
                <span>انقر للاختيار والتمركز الفوري على الخريطة</span>
              </div>
              <ul className="divide-y divide-stone-100 text-xs">
                {searchResults.map(office => {
                  const isCurSelected = selectedOffice?.office_code === office.office_code;
                  return (
                    <li key={office.office_code}>
                      <button
                        type="button"
                        onClick={() => handleSelect(office)}
                        className={`w-full text-right px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                          isCurSelected
                            ? 'bg-emerald-50 text-emerald-950 font-bold border-r-4 border-emerald-700'
                            : 'hover:bg-amber-50/80 text-stone-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-2xs ${
                              isCurSelected
                                ? 'bg-emerald-700 text-white font-bold'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            <Building className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="font-bold text-xs flex items-center gap-2">
                              <span>{office.office_name}</span>
                              <span className="text-3xs font-mono px-1.5 py-0.2 bg-stone-100 text-stone-600 rounded">
                                كود: {office.office_code}
                              </span>
                            </div>
                            <div className="text-3xs text-stone-500 mt-0.5">
                              {office.governorate_district} — {office.postal_sector} — {office.office_class}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-2xs text-emerald-700 font-semibold shrink-0">
                          <span>تمركز واختيار</span>
                          <ChevronLeft className="w-3 h-3" />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Map Container */}
      <div className="relative w-full h-[360px] sm:h-[420px] rounded-xl overflow-hidden border border-stone-300 shadow-sm z-0">
        <MapContainer
          center={targetCoords || [30.0444, 31.2357]}
          zoom={targetCoords ? 15 : 6}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%', zIndex: 1 }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapAutoCenter targetCoords={targetCoords} />

          {/* Render All Offices Pins */}
          {mappedOffices.map(({ office, lat, lng }) => {
            const isSelected = selectedOffice?.office_code === office.office_code;
            return (
              <Marker
                key={office.office_code}
                position={[lat, lng]}
                icon={createMarkerIcon(isSelected, office.office_class)}
                eventHandlers={{
                  click: () => {
                    handleSelect(office);
                  },
                }}
              >
                <Popup className="custom-post-office-popup">
                  <div className="p-1 space-y-1.5 text-right font-sans text-xs" dir="rtl">
                    <div className="flex items-center gap-2 border-b border-stone-200 pb-1.5">
                      <div className="w-6 h-6 rounded bg-emerald-800 text-amber-300 flex items-center justify-center font-bold text-2xs">
                        EG
                      </div>
                      <div>
                        <div className="font-bold text-emerald-950 text-xs">{office.office_name}</div>
                        <div className="text-3xs text-stone-500 font-mono">كود المكتب: {office.office_code}</div>
                      </div>
                    </div>

                    <div className="space-y-0.5 text-3xs text-stone-600">
                      <div>المحافظة: <strong>{office.governorate_district}</strong></div>
                      <div>القطاع: <strong>{office.postal_sector}</strong></div>
                      <div>الدرجة: <span className="text-emerald-800 font-bold">{office.office_class}</span></div>
                    </div>

                    <a
                      href={buildGoogleMapsSearchUrl(office.office_name, office.governorate_district)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-3xs font-bold text-sky-700 hover:text-sky-900 hover:underline pt-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>التحقق بالاسم على Google Maps</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleSelect(office)}
                      className="w-full mt-2 py-1.5 px-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-2xs font-bold transition-colors text-center"
                    >
                      {isSelected ? '✓ تم اختيار هذا المكتب' : 'اختر هذا المكتب للاستبيان'}
                    </button>
                  </div>
                </Popup>
                <Tooltip direction="top" offset={[0, -10]} opacity={0.9}>
                  <span className="font-sans font-bold text-xs">{office.office_name}</span>
                </Tooltip>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Floating Map Legend & Help */}
        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs p-2.5 rounded-lg border border-stone-200 shadow-md z-[400] text-3xs text-stone-700 space-y-1 max-w-[200px]">
          <div className="font-bold text-emerald-950 flex items-center gap-1 mb-1">
            <MapPin className="w-3 h-3 text-emerald-700" />
            <span>دليل خريطة المكاتب:</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-700"></span>
            <span>مكتب بريد رسمي</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-emerald-800"></span>
            <span>المكتب المختار للتسجيل</span>
          </div>
        </div>
      </div>
    </div>
  );
};
