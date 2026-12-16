import React, { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import { SurveyResponseRecord, DashboardStats } from '../types/survey';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  extractCoordinatesFromGoogleMapsUrl,
  buildGoogleMapsSearchUrl,
  EGYPT_GOVERNORATE_CENTROIDS,
} from '../utils/coordinates';
import { EGYPTIAN_GOVERNORATES, POSTAL_SECTORS, OFFICE_CLASSES } from '../data/governorates';
import {
  evaluateOfficeStatus,
  OfficeStatusDetails,
} from '../utils/officeStatus';
import { MapsGroundingPanel } from './MapsGroundingPanel';
import {
  MapPin,
  Flame,
  Coins,
  Target,
  Building2,
  Phone,
  User,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Eye,
  ExternalLink,
  Layers,
  Sparkles,
  TrendingUp,
  BarChart3,
  Check,
  X,
  Compass,
  Send,
  Bell,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';

export interface OfficesMapProps {
  responses: SurveyResponseRecord[];
  onSelectResponse?: (response: SurveyResponseRecord) => void;
  onLocationUpdated?: (updatedResponse: SurveyResponseRecord) => void;
  stats?: DashboardStats;
  highlightBelowAverageProp?: boolean;
}

// ---------------------------------------------------------
// Official Postal Network Targets by Egyptian Governorate
// Total sums to 4,700 post offices nationwide
// ---------------------------------------------------------
export const GOVERNORATE_OFFICIAL_TARGETS: Record<string, number> = {
  'القاهرة': 340,
  'الشرقية': 365,
  'الدقهلية': 325,
  'البحيرة': 315,
  'الجيزة': 290,
  'الغربية': 285,
  'المنيا': 275,
  'سوهاج': 265,
  'المنوفية': 255,
  'القليوبية': 240,
  'أسيوط': 235,
  'كفر الشيخ': 225,
  'الإسكندرية': 215,
  'قنا': 205,
  'بني سويف': 175,
  'الفيوم': 165,
  'أسوان': 140,
  'دمياط': 110,
  'الإسماعيلية': 90,
  'الأقصر': 85,
  'شمال سيناء': 60,
  'بورسعيد': 50,
  'السويس': 45,
  'مطروح': 35,
  'البحر الأحمر': 35,
  'جنوب سيناء': 35,
  'الوادي الجديد': 35,
};

// ---------------------------------------------------------
// Pension Density Configuration & Tiers
// ---------------------------------------------------------
export type PensionDensityTier = 'critical' | 'high' | 'moderate' | 'normal';

export function getPensionTier(pensionTx: number): PensionDensityTier {
  if (pensionTx >= 3500) return 'critical';
  if (pensionTx >= 2500) return 'high';
  if (pensionTx >= 1500) return 'moderate';
  return 'normal';
}

export const PENSION_TIER_CONFIG = {
  critical: {
    label: 'فائقة الكثافة والضغط (≥ 3,500)',
    shortLabel: 'فائقة الكثافة',
    color: '#991b1b', // crimson / burgundy
    glowColor: '#ef4444',
    bgColor: 'bg-rose-100',
    textColor: 'text-rose-950',
    borderColor: 'border-rose-300',
    badge: 'كثافة حرجة 🔥',
    haloRadius: 13000,
    haloOpacity: 0.35,
    icon: '🔥',
    symbol: '⚡',
  },
  high: {
    label: 'كثافة مرتفعة (2,500 - 3,499)',
    shortLabel: 'كثافة مرتفعة',
    color: '#ea580c', // orange
    glowColor: '#f97316',
    bgColor: 'bg-orange-100',
    textColor: 'text-orange-950',
    borderColor: 'border-orange-300',
    badge: 'كثافة عالية ⚡',
    haloRadius: 9000,
    haloOpacity: 0.22,
    icon: '⚡',
    symbol: '★',
  },
  moderate: {
    label: 'كثافة متوسطة (1,500 - 2,499)',
    shortLabel: 'كثافة متوسطة',
    color: '#d97706', // amber
    glowColor: '#eab308',
    bgColor: 'bg-amber-100',
    textColor: 'text-amber-950',
    borderColor: 'border-amber-300',
    badge: 'متوسطة 🪙',
    haloRadius: 5500,
    haloOpacity: 0.15,
    icon: '🪙',
    symbol: '●',
  },
  normal: {
    label: 'كثافة عادية (< 1,500)',
    shortLabel: 'كثافة عادية',
    color: '#059669', // emerald
    glowColor: '#10b981',
    bgColor: 'bg-emerald-100',
    textColor: 'text-emerald-950',
    borderColor: 'border-emerald-300',
    badge: 'طبيعية 🟢',
    haloRadius: 3000,
    haloOpacity: 0.1,
    icon: '🟢',
    symbol: '✓',
  },
};

export type MapViewMode = 'pension_heatmap' | 'target_coverage' | 'operational_status';
export type TargetCampaignMode = 'sample_phase' | 'nationwide_total';

interface MappedOffice {
  record: SurveyResponseRecord;
  lat: number;
  lng: number;
  isExact: boolean;
  statusDetails: OfficeStatusDetails;
  pensionTx: number;
  pensionTier: PensionDensityTier;
  isBelowAverage: boolean;
  deficit: number;
  deficitPercentage: number;
}

export interface RegionalTargetStats {
  governorate: string;
  lat: number;
  lng: number;
  completed: number;
  target: number;
  remaining: number;
  excess: number;
  percentage: number;
  status: 'exceeded' | 'near' | 'moderate' | 'needs_survey';
  totalPensions: number;
  avgPensionsPerOffice: number;
  criticalOfficesCount: number;
  belowAverageCount: number;
}

// Helper to escape HTML characters in Leaflet divIcon HTML strings
function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ---------------------------------------------------------
// Custom Icon Generator with Memory Caching
// ---------------------------------------------------------
const ICON_CACHE = new Map<string, L.DivIcon>();

function getOfficeMarkerIcon(
  statusDetails: OfficeStatusDetails,
  officeClass: string = '',
  isExact: boolean = true,
  viewMode: MapViewMode = 'pension_heatmap',
  pensionTier: PensionDensityTier = 'normal',
  pensionTx: number = 0,
  isBelowAverageHighlight: boolean = false
) {
  const cacheKey = `${viewMode}_${pensionTier}_${officeClass}_${statusDetails.status}_${isExact}_belowAvg_${isBelowAverageHighlight}`;
  if (ICON_CACHE.has(cacheKey)) {
    return ICON_CACHE.get(cacheKey)!;
  }

  let pinColor = statusDetails.color;
  let centerSymbol = '✓';
  let statusIndicatorColor = statusDetails.badgeDotColor;
  let extraClasses = '';

  if (isBelowAverageHighlight) {
    pinColor = '#c2410c'; // amber-red warning
    centerSymbol = '!';
    statusIndicatorColor = '#f59e0b';
    extraClasses = 'heat-pulse-marker';
  } else if (viewMode === 'pension_heatmap') {
    const tierConfig = PENSION_TIER_CONFIG[pensionTier];
    pinColor = tierConfig.color;
    centerSymbol = tierConfig.symbol;
    statusIndicatorColor = tierConfig.glowColor;
    if (pensionTier === 'critical') {
      extraClasses = 'heat-pulse-marker';
    }
  } else if (viewMode === 'operational_status') {
    if (statusDetails.status === 'under_maintenance') {
      centerSymbol = '🛠';
    } else if (statusDetails.status === 'requires_attention') {
      centerSymbol = '!';
    }
  }

  const html = `
    <div class="${extraClasses}" style="position: relative; width: 36px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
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
        box-shadow: 0 4px 12px rgba(0,0,0,0.35);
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
        color: ${pinColor};
        box-shadow: inset 0 1px 2px rgba(0,0,0,0.2);
      ">
        ${escapeHtml(centerSymbol)}
      </div>

      <!-- Corner Status / Intensity Beacon -->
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
        box-shadow: 0 2px 6px rgba(0,0,0,0.4);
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

// Regional Centroid Target Badge Generator for Leaflet
function getRegionalTargetDivIcon(stat: RegionalTargetStats) {
  const isExceeded = stat.status === 'exceeded';
  const isNear = stat.status === 'near';
  const isNeedsSurvey = stat.status === 'needs_survey';

  const badgeBg = isExceeded
    ? 'rgba(6, 95, 70, 0.95)'
    : isNear
    ? 'rgba(180, 83, 9, 0.95)'
    : isNeedsSurvey
    ? 'rgba(185, 28, 28, 0.95)'
    : 'rgba(194, 65, 12, 0.95)';

  const ringColor = isExceeded
    ? '#34d399'
    : isNear
    ? '#fbbf24'
    : isNeedsSurvey
    ? '#f87171'
    : '#fb923c';

  const html = `
    <div style="
      direction: rtl;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      transform: translate(-50%, -50%);
      pointer-events: auto;
      cursor: pointer;
    ">
      <div style="
        background: ${badgeBg};
        color: #ffffff;
        border: 2px solid ${ringColor};
        border-radius: 9999px;
        padding: 4px 10px;
        box-shadow: 0 4px 14px rgba(0,0,0,0.35);
        display: flex;
        align-items: center;
        gap: 6px;
        font-family: inherit;
        white-space: nowrap;
        transition: transform 0.15s ease;
      ">
        <span style="font-size: 11px; font-weight: 800;">${escapeHtml(stat.governorate)}</span>
        <span style="
          background: rgba(255,255,255,0.22);
          padding: 1px 6px;
          border-radius: 8px;
          font-family: monospace;
          font-size: 11px;
          font-weight: 700;
        ">%${escapeHtml(stat.percentage)}</span>
      </div>
      <div style="
        margin-top: 2px;
        background: rgba(15, 23, 42, 0.85);
        color: #f8fafc;
        font-size: 9px;
        font-weight: 600;
        padding: 1px 6px;
        border-radius: 4px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.25);
      ">
        ${escapeHtml(stat.completed)} / ${escapeHtml(stat.target)} مكتب
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-region-target-marker',
    iconSize: [120, 48],
    iconAnchor: [60, 24],
  });
}

// ---------------------------------------------------------
// Helper: Convert Hex color to RGBA string
// ---------------------------------------------------------
function hexToRgba(hex: string, alpha: number): string {
  let c = (hex || '#059669').replace('#', '');
  if (c.length === 3) {
    c = c.split('').map(x => x + x).join('');
  }
  const num = parseInt(c, 16);
  if (isNaN(num)) return `rgba(234, 88, 12, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

// ---------------------------------------------------------
// High-Performance HTML5 Canvas Heatmap & Density Overlay
// Replaces thousands of heavy individual SVG circle DOM nodes
// with a single GPU-accelerated drawing buffer at 60 FPS
// ---------------------------------------------------------
interface CanvasHeatmapOverlayProps {
  offices: MappedOffice[];
  highlightBelowAverage: boolean;
}

function CanvasHeatmapOverlay({ offices, highlightBelowAverage }: CanvasHeatmapOverlayProps) {
  const map = useMap();

  useEffect(() => {
    // 1. Create canvas element and attach to Leaflet overlay pane
    const canvas = document.createElement('canvas');
    canvas.className = 'leaflet-canvas-heatmap-layer';
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '350';

    const pane = map.getPanes().overlayPane;
    pane.appendChild(canvas);

    // 2. High-speed canvas draw loop
    const render = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = map.getSize();
      const pixelRatio = window.devicePixelRatio || 1;

      // Position canvas relative to Leaflet map layer coordinates
      const topLeft = map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(canvas, topLeft);

      // Match canvas dimensions to viewport with high-DPI scaling
      canvas.width = Math.round(size.x * pixelRatio);
      canvas.height = Math.round(size.y * pixelRatio);
      canvas.style.width = `${size.x}px`;
      canvas.style.height = `${size.y}px`;

      ctx.save();
      ctx.scale(pixelRatio, pixelRatio);
      ctx.clearRect(0, 0, size.x, size.y);

      const mapBounds = map.getBounds();
      const currentZoom = map.getZoom();

      // Pass 1: Additive glowing radial heat gradients
      ctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < offices.length; i++) {
        const item = offices[i];
        // Viewport bounds culling with safe margin for smooth edge rendering
        if (!mapBounds.pad(0.3).contains([item.lat, item.lng])) continue;

        const point = map.latLngToContainerPoint([item.lat, item.lng]);
        const x = point.x;
        const y = point.y;

        const tierConfig = PENSION_TIER_CONFIG[item.pensionTier];
        const isHighlight = highlightBelowAverage && item.isBelowAverage;

        // Calculate dynamic pixel radius from geographic scale
        const metersPerPixel = (40075016.686 * Math.abs(Math.cos((item.lat * Math.PI) / 180))) / Math.pow(2, currentZoom + 8);
        const haloMeters = isHighlight ? 8500 : tierConfig.haloRadius;
        const rawPixelRadius = haloMeters / Math.max(0.1, metersPerPixel);
        const pixelRadius = Math.max(18, Math.min(190, rawPixelRadius));

        const baseColor = isHighlight ? '#f59e0b' : tierConfig.glowColor;
        const opacity = isHighlight ? 0.45 : tierConfig.haloOpacity;

        // Smooth radial gradient for organic thermal emission
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, pixelRadius);
        gradient.addColorStop(0, hexToRgba(baseColor, opacity * 1.3));
        gradient.addColorStop(0.3, hexToRgba(baseColor, opacity * 0.85));
        gradient.addColorStop(0.65, hexToRgba(baseColor, opacity * 0.35));
        gradient.addColorStop(1, hexToRgba(baseColor, 0));

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, pixelRadius, 0, Math.PI * 2);
        ctx.fill();

        // Below average alert dashed outline
        if (isHighlight) {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.8)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(x, y, pixelRadius * 0.75, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Pass 2: High-density focal core pulses for critical hotspots
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < offices.length; i++) {
        const item = offices[i];
        if (!mapBounds.pad(0.1).contains([item.lat, item.lng])) continue;
        const point = map.latLngToContainerPoint([item.lat, item.lng]);
        const tierConfig = PENSION_TIER_CONFIG[item.pensionTier];
        const isHighlight = highlightBelowAverage && item.isBelowAverage;

        const coreColor = isHighlight ? '#d97706' : tierConfig.color;
        const coreRadius = item.pensionTier === 'critical' ? 7 : item.pensionTier === 'high' ? 5.5 : 4;

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(point.x, point.y, coreRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.restore();
    };

    // 3. Bind map events for responsive re-drawing
    map.on('move', render);
    map.on('moveend', render);
    map.on('zoom', render);
    map.on('zoomend', render);
    map.on('resize', render);
    map.on('viewreset', render);

    // Initial render call
    render();

    // 4. Cleanup on unmount or view change
    return () => {
      map.off('move', render);
      map.off('moveend', render);
      map.off('zoom', render);
      map.off('zoomend', render);
      map.off('resize', render);
      map.off('viewreset', render);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [map, offices, highlightBelowAverage]);

  return null;
}

// ---------------------------------------------------------
// Map Controller for auto-fitting bounds
// ---------------------------------------------------------
function MapController({
  markers,
  resetTrigger,
  targetCentroid,
}: {
  markers: { lat: number; lng: number }[];
  resetTrigger: number;
  targetCentroid?: { lat: number; lng: number; zoom?: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (targetCentroid) {
      map.setView([targetCentroid.lat, targetCentroid.lng], targetCentroid.zoom || 9, {
        animate: true,
      });
      return;
    }

    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
    } else {
      map.setView([27.0, 30.8], 6);
    }
  }, [markers, map, resetTrigger, targetCentroid]);

  return null;
}

// ---------------------------------------------------------
// Main Component
// ---------------------------------------------------------
export const OfficesMap: React.FC<OfficesMapProps> = ({
  responses,
  onSelectResponse,
  onLocationUpdated,
  stats,
  highlightBelowAverageProp = false,
}) => {
  const { authFetch } = useAdminAuth();
  // View Modes
  const [viewMode, setViewMode] = useState<MapViewMode>('pension_heatmap');
  const [targetCampaignMode, setTargetCampaignMode] = useState<TargetCampaignMode>('sample_phase');
  const [sampleTargetPerGov, setSampleTargetPerGov] = useState<number>(35);

  // Filters & Below-Average features
  const [search, setSearch] = useState('');
  const [selectedGov, setSelectedGov] = useState('');
  const [selectedSector, setSelectedSector] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedPensionTier, setSelectedPensionTier] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [filterBelowAverage, setFilterBelowAverage] = useState(false);
  const [highlightBelowAverage, setHighlightBelowAverage] = useState(highlightBelowAverageProp);
  const [directModalOnClick, setDirectModalOnClick] = useState(false);
  const [alertToast, setAlertToast] = useState<{ message: string; officeName?: string } | null>(null);

  // UI States
  const [isExpanded, setIsExpanded] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const [targetCentroid, setTargetCentroid] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [activeGovDetails, setActiveGovDetails] = useState<RegionalTargetStats | null>(null);
  const [mapsGroundingTarget, setMapsGroundingTarget] = useState<{
    officeName?: string;
    officeCode?: string;
    governorate?: string;
    address?: string;
    lat: number;
    lng: number;
  } | null>(null);
  const [editingLocationCode, setEditingLocationCode] = useState<string | null>(null);
  const [locationInput, setLocationInput] = useState('');
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationSaveStatus, setLocationSaveStatus] = useState<{
    code: string;
    ok: boolean;
    text: string;
  } | null>(null);

  const handleSaveOfficeLocation = async (officeCode: string, rawUrlOrCoords: string) => {
    const trimmed = rawUrlOrCoords.trim();
    if (!trimmed) {
      setLocationSaveStatus({
        code: officeCode,
        ok: false,
        text: 'يرجى إدخال رابط Google Maps أو إحداثيات (lat, lng).',
      });
      return;
    }

    setSavingLocation(true);
    setLocationSaveStatus(null);
    try {
      const res = await authFetch(`/api/offices/${encodeURIComponent(officeCode)}/location`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ google_maps_url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLocationSaveStatus({
          code: officeCode,
          ok: false,
          text: data.error || 'تعذر تحديث موقع المكتب.',
        });
        return;
      }

      if (data.response && onLocationUpdated) {
        onLocationUpdated(data.response);
      }
      if (data.coordinates) {
        setMapsGroundingTarget(prev =>
          prev && prev.officeCode === officeCode
            ? { ...prev, lat: data.coordinates.lat, lng: data.coordinates.lng }
            : prev
        );
      }
      setEditingLocationCode(null);
      setLocationInput('');
      setLocationSaveStatus({
        code: officeCode,
        ok: true,
        text: `تم تثبيت الموقع (${Number(data.coordinates?.lat).toFixed(5)}, ${Number(data.coordinates?.lng).toFixed(5)})`,
      });
    } catch {
      setLocationSaveStatus({
        code: officeCode,
        ok: false,
        text: 'حدث خطأ في الاتصال بالخادم أثناء حفظ الموقع.',
      });
    } finally {
      setSavingLocation(false);
    }
  };

  // Benchmark average threshold for pension transactions
  const avgThreshold = stats?.pension_stats?.avg_monthly_pensions_per_office || 2618;

  // Sync highlightBelowAverage with prop if passed
  useEffect(() => {
    if (highlightBelowAverageProp) {
      setHighlightBelowAverage(true);
    }
  }, [highlightBelowAverageProp]);

  // Parse coordinates and evaluate operational/pension status for all completed responses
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
        const pensionTx = Number(record.answers?.monthly_tx_pensions) || 0;
        const pensionTier = getPensionTier(pensionTx);
        const isBelowAverage = pensionTx < avgThreshold;
        const deficit = Math.max(0, avgThreshold - pensionTx);
        const deficitPercentage = avgThreshold > 0 ? Math.round((deficit / avgThreshold) * 100) : 0;

        return {
          record,
          lat: coords.lat,
          lng: coords.lng,
          isExact: coords.isExact,
          statusDetails,
          pensionTx,
          pensionTier,
          isBelowAverage,
          deficit,
          deficitPercentage,
        };
      });
  }, [responses, avgThreshold]);

  // Total below average count across all offices
  const totalBelowAverageCount = useMemo(() => {
    return mappedOffices.filter(o => o.isBelowAverage).length;
  }, [mappedOffices]);

  // Compute Regional Coverage & Target Stats for all 27 Governorates
  const regionalTargetStats: RegionalTargetStats[] = useMemo(() => {
    return EGYPTIAN_GOVERNORATES.map(gov => {
      const centroid = EGYPT_GOVERNORATE_CENTROIDS[gov] || { lat: 30.0444, lng: 31.2357 };
      const govOffices = mappedOffices.filter(o => o.record.governorate === gov);
      const completed = govOffices.length;

      // Target definition
      const target =
        targetCampaignMode === 'sample_phase'
          ? sampleTargetPerGov
          : GOVERNORATE_OFFICIAL_TARGETS[gov] || 100;

      const remaining = Math.max(0, target - completed);
      const excess = Math.max(0, completed - target);
      const percentage = target > 0 ? Math.round((completed / target) * 100) : 0;

      let status: 'exceeded' | 'near' | 'moderate' | 'needs_survey';
      if (percentage >= 100) {
        status = 'exceeded';
      } else if (percentage >= 75) {
        status = 'near';
      } else if (percentage >= 40) {
        status = 'moderate';
      } else {
        status = 'needs_survey';
      }

      let totalPensions = 0;
      let criticalOfficesCount = 0;
      let belowAverageCount = 0;
      govOffices.forEach(o => {
        totalPensions += o.pensionTx;
        if (o.pensionTier === 'critical') criticalOfficesCount++;
        if (o.isBelowAverage) belowAverageCount++;
      });

      const avgPensionsPerOffice = completed > 0 ? Math.round(totalPensions / completed) : 0;

      return {
        governorate: gov,
        lat: centroid.lat,
        lng: centroid.lng,
        completed,
        target,
        remaining,
        excess,
        percentage,
        status,
        totalPensions,
        avgPensionsPerOffice,
        criticalOfficesCount,
        belowAverageCount,
      };
    });
  }, [mappedOffices, targetCampaignMode, sampleTargetPerGov]);

  // Target Status Aggregates
  const targetCoverageSummary = useMemo(() => {
    let exceeded = 0;
    let near = 0;
    let moderate = 0;
    let needsSurvey = 0;
    let totalTarget = 0;
    let totalCompleted = 0;
    let totalRemaining = 0;

    regionalTargetStats.forEach(st => {
      if (st.status === 'exceeded') exceeded++;
      else if (st.status === 'near') near++;
      else if (st.status === 'moderate') moderate++;
      else needsSurvey++;

      totalTarget += st.target;
      totalCompleted += st.completed;
      totalRemaining += st.remaining;
    });

    return {
      exceeded,
      near,
      moderate,
      needsSurvey,
      totalTarget,
      totalCompleted,
      totalRemaining,
      overallPercentage: totalTarget > 0 ? Math.round((totalCompleted / totalTarget) * 100) : 0,
    };
  }, [regionalTargetStats]);

  // Pension volume statistics across all mapped offices
  const pensionStatsOverview = useMemo(() => {
    let critical = 0;
    let high = 0;
    let moderate = 0;
    let normal = 0;
    let totalTx = 0;

    mappedOffices.forEach(item => {
      totalTx += item.pensionTx;
      if (item.pensionTier === 'critical') critical++;
      else if (item.pensionTier === 'high') high++;
      else if (item.pensionTier === 'moderate') moderate++;
      else normal++;
    });

    return {
      critical,
      high,
      moderate,
      normal,
      totalTx,
      avg: mappedOffices.length > 0 ? Math.round(totalTx / mappedOffices.length) : 0,
      belowAverageCount: totalBelowAverageCount,
    };
  }, [mappedOffices, totalBelowAverageCount]);

  // Operational status stats
  const operationalStats = useMemo(() => {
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

  // Filtered offices according to user criteria
  const filteredOffices = useMemo(() => {
    return mappedOffices.filter(item => {
      const { record, statusDetails, pensionTier, isBelowAverage } = item;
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
      if (selectedPensionTier && pensionTier !== selectedPensionTier) return false;
      if (filterBelowAverage && !isBelowAverage) return false;
      if (selectedStatus && statusDetails.status !== selectedStatus) return false;
      return true;
    });
  }, [mappedOffices, search, selectedGov, selectedSector, selectedClass, selectedPensionTier, filterBelowAverage, selectedStatus]);

  // Filtered pensions sum in active view
  const currentFilteredPensionsSum = useMemo(() => {
    return filteredOffices.reduce((sum, o) => sum + o.pensionTx, 0);
  }, [filteredOffices]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedGov('');
    setSelectedSector('');
    setSelectedClass('');
    setSelectedPensionTier('');
    setFilterBelowAverage(false);
    setSelectedStatus('');
    setTargetCentroid(null);
    setActiveGovDetails(null);
    setResetCount(prev => prev + 1);
  };

  const handleSelectGovernorateRegion = (stat: RegionalTargetStats) => {
    setSelectedGov(stat.governorate);
    setActiveGovDetails(stat);
    setTargetCentroid({ lat: stat.lat, lng: stat.lng, zoom: 9 });
  };

  const handleSendSingleAlert = async (record: SurveyResponseRecord) => {
    try {
      const p = Number(record.answers?.monthly_tx_pensions) || 0;
      const res = await authFetch('/api/alerts/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_office_codes: [record.office_code],
          custom_message: `تنبيه تشغيلي عاجل لمدير مكتب ${record.office_name}: متوسط عمليات المعاشات الشهرية بمكتبكم (${p.toLocaleString('ar-EG')} عملية) يقل عن متوسط الهيئة العام المستهدف (~${avgThreshold.toLocaleString('ar-EG')} عملية). يُرجى تفعيل خطة تيسير المعاملات واستقطاب بطاقات ميزة وتكثيف جهود الصرف.`,
          dispatched_by: 'لوحة التحكم الإدارية',
          channels: ['sms', 'internal_system'],
          threshold: avgThreshold,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAlertToast({
          message: `تم إرسال التنبيه التشغيلي بنجاح إلى مدير مكتب ${record.office_name} (${record.manager_name} - ${record.manager_mobile})`,
          officeName: record.office_name,
        });
        setTimeout(() => setAlertToast(null), 5000);
      }
    } catch (err) {
      console.error('Failed to dispatch alert:', err);
    }
  };

  return (
    <div
      className={`bg-white border border-stone-200 rounded-xl shadow-2xs overflow-hidden transition-all duration-200 ${
        isExpanded ? 'fixed inset-4 z-50 flex flex-col shadow-2xl' : ''
      }`}
    >
      {/* Toast Notification for Alert Dispatch */}
      {alertToast && (
        <div className="bg-emerald-900 text-white p-3 px-4 flex items-center justify-between text-xs font-medium animate-fadeIn border-b border-emerald-700 shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{alertToast.message}</span>
          </div>
          <button
            onClick={() => setAlertToast(null)}
            className="text-stone-300 hover:text-white p-1 rounded hover:bg-emerald-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 1. Header & Main Navigation Tabs */}
      <div className="p-4 border-b border-stone-200 bg-stone-50/90 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-900 to-stone-900 text-amber-400 flex items-center justify-center shrink-0 shadow-xs border border-emerald-700/30">
              {viewMode === 'pension_heatmap' ? (
                <Flame className="w-5 h-5 text-amber-400" />
              ) : viewMode === 'target_coverage' ? (
                <Target className="w-5 h-5 text-emerald-400" />
              ) : (
                <MapPin className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <span>
                  {viewMode === 'pension_heatmap'
                    ? 'خريطة التوزيع الحراري لكثافة عمليات المعاشات'
                    : viewMode === 'target_coverage'
                    ? 'خريطة تحقيق المستهدف والتغطية الجغرافية للمسح'
                    : 'خريطة الجاهزية التشغيلية وحالة المباني'}
                </span>
                <span className="text-2xs font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {filteredOffices.length.toLocaleString('ar-EG')} مكتب معروض
                </span>
                {filterBelowAverage && (
                  <span className="text-2xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-700" />
                    <span>تصفية: المكاتب الأقل من المتوسط</span>
                  </span>
                )}
              </h2>
              <p className="text-2xs text-stone-500">
                {viewMode === 'pension_heatmap'
                  ? 'تدرج حراري (Heatmap) يوضح البؤر ذات الضغط المرتفع على شبابيك صرف المعاشات لتوجيه قوافل الصرف والسيولة'
                  : viewMode === 'target_coverage'
                  ? 'مؤشر ألوان (Heatmap) يوضح المحافظات التي تجاوزت المستهدف مقابل التي لا تزال تحتاج لمسح ونزول ميداني'
                  : 'مؤشرات كفاءة المرافق: أخضر (يعمل بكفاءة) • أصفر (يتطلب اهتمام) • أحمر (صيانة وترميم)'}
              </p>
            </div>
          </div>

          {/* Quick Action Buttons & Direct Modal Toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Direct Modal on Click Toggle */}
            <label
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-2xs font-bold text-stone-700 bg-white border border-stone-200 rounded-md cursor-pointer hover:bg-stone-50 shadow-3xs"
              title="عند تفعيل هذا الخيار، سيؤدي النقر على أي مكتب في الخريطة إلى فتح نافذة الاستبيان الشاملة مباشرة"
            >
              <input
                type="checkbox"
                checked={directModalOnClick}
                onChange={e => setDirectModalOnClick(e.target.checked)}
                className="w-3.5 h-3.5 accent-emerald-700 rounded cursor-pointer"
              />
              <span>فتح الاستبيان مباشرة عند النقر</span>
            </label>

            <button
              type="button"
              onClick={() => {
                if (mapsGroundingTarget) {
                  setMapsGroundingTarget(null);
                  return;
                }
                if (activeGovDetails) {
                  setMapsGroundingTarget({
                    governorate: activeGovDetails.governorate,
                    lat: activeGovDetails.lat,
                    lng: activeGovDetails.lng,
                  });
                } else if (selectedGov && EGYPT_GOVERNORATE_CENTROIDS[selectedGov]) {
                  const c = EGYPT_GOVERNORATE_CENTROIDS[selectedGov];
                  setMapsGroundingTarget({
                    governorate: selectedGov,
                    lat: c.lat,
                    lng: c.lng,
                  });
                } else if (filteredOffices.length > 0) {
                  const first = filteredOffices[0];
                  setMapsGroundingTarget({
                    officeName: first.record.office_name,
                    officeCode: first.record.office_code,
                    governorate: first.record.governorate,
                    address: first.record.answers?.office_detailed_address,
                    lat: first.lat,
                    lng: first.lng,
                  });
                } else {
                  setMapsGroundingTarget({
                    governorate: 'القاهرة',
                    lat: 30.0444,
                    lng: 31.2357,
                  });
                }
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-md border transition-colors shadow-3xs cursor-pointer ${
                mapsGroundingTarget
                  ? 'bg-sky-800 text-white border-sky-800'
                  : 'text-sky-900 bg-sky-50 border-sky-200 hover:bg-sky-100'
              }`}
              title="تحليل المعالم والبنوك والمنافسين عبر بيانات Google Maps الحية"
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">استكشاف Google Maps</span>
            </button>

            <button
              onClick={() => {
                setTargetCentroid(null);
                setActiveGovDetails(null);
                setResetCount(prev => prev + 1);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-stone-600 bg-white border border-stone-200 rounded-md hover:bg-stone-50 transition-colors shadow-3xs"
              title="إعادة ضبط نطاق الخريطة"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">إعادة ضبط</span>
            </button>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-md hover:bg-stone-50 transition-colors shadow-3xs"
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

        {/* 2. Visualization Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                setViewMode('pension_heatmap');
                setSelectedStatus('');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                viewMode === 'pension_heatmap'
                  ? 'bg-gradient-to-r from-red-700 to-amber-700 text-white shadow-sm'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>🔥 خريطة كثافة المعاشات (Heatmap)</span>
            </button>

            <button
              onClick={() => {
                setViewMode('target_coverage');
                setSelectedPensionTier('');
                setFilterBelowAverage(false);
                setSelectedStatus('');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                viewMode === 'target_coverage'
                  ? 'bg-gradient-to-r from-emerald-800 to-teal-800 text-white shadow-sm'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Target className="w-3.5 h-3.5 text-emerald-300" />
              <span>🎯 تحقيق المستهدف ونقص المسح (Heatmap)</span>
            </button>

            <button
              onClick={() => {
                setViewMode('operational_status');
                setSelectedPensionTier('');
                setFilterBelowAverage(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                viewMode === 'operational_status'
                  ? 'bg-gradient-to-r from-stone-800 to-stone-900 text-white shadow-sm'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-amber-400" />
              <span>🏢 الحالة التشغيلية والجاهزية</span>
            </button>
          </div>

          {/* Mode Sub-configuration: Switch sample vs strategic target */}
          {viewMode === 'target_coverage' && (
            <div className="flex items-center gap-1.5 bg-white border border-stone-200 px-2 py-1 rounded-lg text-2xs font-semibold shadow-3xs">
              <span className="text-stone-500">معيار المستهدف:</span>
              <button
                onClick={() => setTargetCampaignMode('sample_phase')}
                className={`px-2 py-0.5 rounded transition-all ${
                  targetCampaignMode === 'sample_phase'
                    ? 'bg-emerald-800 text-white font-bold'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                حملة العينة ({sampleTargetPerGov} مكتب/محافظة)
              </button>
              <button
                onClick={() => setTargetCampaignMode('nationwide_total')}
                className={`px-2 py-0.5 rounded transition-all ${
                  targetCampaignMode === 'nationwide_total'
                    ? 'bg-emerald-800 text-white font-bold'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                المستهدف الشامل (٤٬٧٠٠ مكتب)
              </button>
            </div>
          )}

          {/* Pension Below-Average Highlight Toggle */}
          {viewMode === 'pension_heatmap' && (
            <div className="flex items-center gap-1.5 bg-amber-50/90 border border-amber-300 px-2.5 py-1 rounded-lg text-2xs font-bold text-amber-950 shadow-3xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={highlightBelowAverage}
                  onChange={e => setHighlightBelowAverage(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-600 rounded cursor-pointer"
                />
                <span>تلوين وتمييز المكاتب الأقل من المتوسط</span>
              </label>
            </div>
          )}
        </div>

        {/* 3. Dynamic Quick Status Badges Bar depending on Mode */}
        {viewMode === 'pension_heatmap' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-2xs">
            <span className="text-stone-500 font-semibold ml-1">تصفية حسب كثافة الصرف:</span>

            <button
              onClick={() => {
                setSelectedPensionTier('');
                setFilterBelowAverage(false);
              }}
              className={`px-2.5 py-1 rounded-full border font-bold transition-all ${
                selectedPensionTier === '' && !filterBelowAverage
                  ? 'bg-stone-900 text-white border-stone-900 shadow-2xs'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              كافة المكاتب ({mappedOffices.length.toLocaleString('ar-EG')})
            </button>

            {/* Below Average Filter Chip */}
            <button
              onClick={() => {
                setFilterBelowAverage(!filterBelowAverage);
                setSelectedPensionTier('');
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition-all ${
                filterBelowAverage
                  ? 'bg-amber-700 text-white border-amber-700 shadow-2xs ring-2 ring-amber-400'
                  : 'bg-amber-100 text-amber-950 border-amber-300 hover:bg-amber-200'
              }`}
            >
              <AlertTriangle className="w-3 h-3 text-amber-500" />
              <span>⚠️ الأقل من المتوسط (&lt; {avgThreshold.toLocaleString('ar-EG')})</span>
              <span className="font-mono px-1.5 py-0.2 rounded bg-white/80 text-amber-950 font-black">
                {totalBelowAverageCount.toLocaleString('ar-EG')}
              </span>
            </button>

            <button
              onClick={() => {
                setSelectedPensionTier(selectedPensionTier === 'critical' ? '' : 'critical');
                setFilterBelowAverage(false);
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition-all ${
                selectedPensionTier === 'critical' && !filterBelowAverage
                  ? 'bg-rose-800 text-white border-rose-800 shadow-2xs ring-2 ring-rose-400'
                  : 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <span>🔥 فائقة الكثافة والضغط ≥ 3500</span>
              <span className="font-mono px-1.5 py-0.2 rounded bg-white/70 text-rose-950 font-black">
                {pensionStatsOverview.critical.toLocaleString('ar-EG')}
              </span>
            </button>

            <button
              onClick={() => {
                setSelectedPensionTier(selectedPensionTier === 'high' ? '' : 'high');
                setFilterBelowAverage(false);
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition-all ${
                selectedPensionTier === 'high' && !filterBelowAverage
                  ? 'bg-orange-700 text-white border-orange-700 shadow-2xs'
                  : 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100'
              }`}
            >
              <span>⚡ مرتفعة (2500 - 3500)</span>
              <span className="font-mono px-1.5 py-0.2 rounded bg-white/70 text-orange-950 font-bold">
                {pensionStatsOverview.high.toLocaleString('ar-EG')}
              </span>
            </button>

            <button
              onClick={() => {
                setSelectedPensionTier(selectedPensionTier === 'moderate' ? '' : 'moderate');
                setFilterBelowAverage(false);
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition-all ${
                selectedPensionTier === 'moderate' && !filterBelowAverage
                  ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                  : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span>🪙 متوسطة (1500 - 2500)</span>
              <span className="font-mono px-1.5 py-0.2 rounded bg-white/70 text-amber-950 font-bold">
                {pensionStatsOverview.moderate.toLocaleString('ar-EG')}
              </span>
            </button>

            <button
              onClick={() => {
                setSelectedPensionTier(selectedPensionTier === 'normal' ? '' : 'normal');
                setFilterBelowAverage(false);
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition-all ${
                selectedPensionTier === 'normal' && !filterBelowAverage
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                  : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <span>🟢 عادية &lt; 1500</span>
              <span className="font-mono px-1.5 py-0.2 rounded bg-white/70 text-emerald-950 font-bold">
                {pensionStatsOverview.normal.toLocaleString('ar-EG')}
              </span>
            </button>

            <div className="mr-auto font-mono text-2xs text-emerald-950 bg-emerald-100/90 px-2 py-1 rounded-lg border border-emerald-300 font-bold">
              إجمالي العمليات المعروضة: {currentFilteredPensionsSum.toLocaleString('ar-EG')} عملية/شهر
            </div>
          </div>
        )}

        {viewMode === 'target_coverage' && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-2xs">
            <span className="text-stone-500 font-semibold ml-1">حالة تحقيق المستهدف للمحافظات:</span>

            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
              <span>تجاوزت أو استوفت المستهدف (≥ 100%):</span>
              <span className="font-mono text-xs">{targetCoverageSummary.exceeded} محافظة</span>
            </div>

            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>قاربت على الاستيفاء (75% - 99%):</span>
              <span className="font-mono text-xs">{targetCoverageSummary.near} محافظة</span>
            </div>

            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-100 text-orange-950 border border-orange-300 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span>إنجاز متوسط (40% - 74%):</span>
              <span className="font-mono text-xs">{targetCoverageSummary.moderate} محافظة</span>
            </div>

            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-950 border border-rose-300 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              <span>تحتاج لمسح عاجل (&lt; 40%):</span>
              <span className="font-mono text-xs">{targetCoverageSummary.needsSurvey} محافظة</span>
            </div>

            <div className="mr-auto font-mono text-2xs text-stone-700 bg-stone-100 px-2 py-1 rounded-lg border border-stone-200">
              المتبقي للاستيفاء: {targetCoverageSummary.totalRemaining.toLocaleString('ar-EG')} مكتب
            </div>
          </div>
        )}

        {viewMode === 'operational_status' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-2xs">
            <span className="text-stone-500 font-semibold ml-1">تصفية سريعة:</span>
            <button
              onClick={() => setSelectedStatus('')}
              className={`px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
                selectedStatus === ''
                  ? 'bg-stone-800 text-white border-stone-800 shadow-2xs'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              كل المكاتب ({operationalStats.total})
            </button>
            <button
              onClick={() => setSelectedStatus(selectedStatus === 'operational' ? '' : 'operational')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
                selectedStatus === 'operational'
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>يعمل بكفاءة ({operationalStats.operational})</span>
            </button>
            <button
              onClick={() => setSelectedStatus(selectedStatus === 'requires_attention' ? '' : 'requires_attention')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
                selectedStatus === 'requires_attention'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>يتطلب اهتمام ({operationalStats.requiresAttention})</span>
            </button>
            <button
              onClick={() => setSelectedStatus(selectedStatus === 'under_maintenance' ? '' : 'under_maintenance')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-2xs font-bold rounded-full border transition-all ${
                selectedStatus === 'under_maintenance'
                  ? 'bg-red-700 text-white border-red-700 shadow-2xs'
                  : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span>قيد الصيانة والترميم ({operationalStats.underMaintenance})</span>
            </button>
          </div>
        )}

        {/* 4. Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 pt-1">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الكود أو المدير..."
              className="w-full pl-3 pr-8 py-1.5 text-xs border border-stone-200 rounded-md bg-white focus:outline-emerald-700"
            />
          </div>

          {/* Governorate */}
          <div>
            <select
              value={selectedGov}
              onChange={e => {
                const gov = e.target.value;
                setSelectedGov(gov);
                if (gov && EGYPT_GOVERNORATE_CENTROIDS[gov]) {
                  const c = EGYPT_GOVERNORATE_CENTROIDS[gov];
                  setTargetCentroid({ lat: c.lat, lng: c.lng, zoom: 9 });
                  const stat = regionalTargetStats.find(s => s.governorate === gov);
                  if (stat) setActiveGovDetails(stat);
                } else {
                  setTargetCentroid(null);
                  setActiveGovDetails(null);
                }
              }}
              className="w-full px-2 py-1.5 text-xs border border-stone-200 rounded-md bg-white focus:outline-emerald-700"
            >
              <option value="">كل المحافظات (27 محافظة)</option>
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

          {/* Clear Filters Button */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleResetFilters}
              disabled={!search && !selectedGov && !selectedSector && !selectedClass && !selectedPensionTier && !filterBelowAverage && !selectedStatus}
              className={`w-full px-2 py-1.5 text-xs rounded-md border transition-colors font-medium flex items-center justify-center gap-1 ${
                search || selectedGov || selectedSector || selectedClass || selectedPensionTier || filterBelowAverage || selectedStatus
                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 cursor-pointer'
                  : 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إلغاء التصفيات</span>
            </button>
          </div>
        </div>
      </div>

      {/* 5. Active Governorate Focused Overview Card (if selected) */}
      {activeGovDetails && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50/60 border-b border-emerald-300 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-bold">
              <Compass className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-emerald-950 text-sm">{activeGovDetails.governorate}</span>
                <span
                  className={`text-2xs font-bold px-2 py-0.5 rounded-full border ${
                    activeGovDetails.status === 'exceeded'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : activeGovDetails.status === 'near'
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-rose-100 text-rose-900 border-rose-300'
                  }`}
                >
                  {activeGovDetails.status === 'exceeded'
                    ? 'تجاوزت المستهدف 🎉'
                    : activeGovDetails.status === 'near'
                    ? 'قاربت على الانتهاء'
                    : 'تحتاج استكمال مسح ⚠️'}
                </span>
              </div>
              <p className="text-3xs text-stone-600 mt-0.5">
                معدل تحقيق المستهدف: %{activeGovDetails.percentage} • ممسوح: {activeGovDetails.completed} مكتب • المستهدف: {activeGovDetails.target} مكتب
                {activeGovDetails.remaining > 0 && ` • متبقي: ${activeGovDetails.remaining} مكتب`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap font-mono text-2xs">
            <div className="bg-white/90 border border-emerald-200 px-2.5 py-1 rounded-md text-emerald-950">
              <span className="text-stone-500 font-sans ml-1">إجمالي معاشات المحافظة:</span>
              <span className="font-bold">{activeGovDetails.totalPensions.toLocaleString('ar-EG')}</span> عملية/شهر
            </div>
            <div className="bg-white/90 border border-emerald-200 px-2.5 py-1 rounded-md text-emerald-950">
              <span className="text-stone-500 font-sans ml-1">متوسط المكتب:</span>
              <span className="font-bold">~{activeGovDetails.avgPensionsPerOffice.toLocaleString('ar-EG')}</span> عملية
            </div>
            {activeGovDetails.belowAverageCount > 0 && (
              <div className="bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-md text-amber-950 font-bold">
                ⚠️ {activeGovDetails.belowAverageCount} مكتب أقل من متوسط الهيئة
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                setMapsGroundingTarget({
                  governorate: activeGovDetails.governorate,
                  lat: activeGovDetails.lat,
                  lng: activeGovDetails.lng,
                })
              }
              className="font-sans flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-800 hover:bg-sky-900 text-white font-bold transition-colors shadow-2xs cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span>تحليل النطاق عبر Google Maps</span>
            </button>
            <button
              onClick={() => {
                setActiveGovDetails(null);
                setSelectedGov('');
                setTargetCentroid(null);
              }}
              className="p-1 rounded-md bg-white border border-stone-300 hover:bg-stone-100 text-stone-600 transition-colors"
              title="إغلاق تفاصيل المحافظة"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 6. Leaflet Map Viewport */}
      <div className={`relative w-full ${isExpanded ? 'flex-1' : 'h-[520px] sm:h-[580px]'}`}>
        <MapContainer
          center={[27.0, 30.8]}
          zoom={6}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController
            markers={filteredOffices}
            resetTrigger={resetCount}
            targetCentroid={targetCentroid}
          />

          {/* ======================================================== */}
          {/* LAYER 1: Target Coverage Heatmap & Regional Centroids    */}
          {/* ======================================================== */}
          {viewMode === 'target_coverage' &&
            regionalTargetStats.map(stat => {
              const isExceeded = stat.status === 'exceeded';
              const isNear = stat.status === 'near';
              const isNeedsSurvey = stat.status === 'needs_survey';

              const circleColor = isExceeded
                ? '#059669' // deep emerald
                : isNear
                ? '#d97706' // amber
                : isNeedsSurvey
                ? '#dc2626' // crimson
                : '#ea580c'; // orange

              const circleFillColor = isExceeded
                ? '#10b981'
                : isNear
                ? '#f59e0b'
                : isNeedsSurvey
                ? '#ef4444'
                : '#f97316';

              // Regional heat circle radius (25km to 48km depending on target size)
              const heatRadius = Math.max(22000, Math.min(50000, stat.target * 120));

              return (
                <React.Fragment key={`region_${stat.governorate}`}>
                  {/* Heatmap Region Aura Circle */}
                  <Circle
                    center={[stat.lat, stat.lng]}
                    radius={heatRadius}
                    pathOptions={{
                      color: circleColor,
                      fillColor: circleFillColor,
                      fillOpacity: isExceeded ? 0.28 : isNeedsSurvey ? 0.32 : 0.22,
                      weight: 2,
                      dashArray: isNeedsSurvey ? '4, 6' : undefined,
                    }}
                    eventHandlers={{
                      click: () => handleSelectGovernorateRegion(stat),
                    }}
                  />

                  {/* Centroid Interactive Target Badge Marker */}
                  <Marker
                    position={[stat.lat, stat.lng]}
                    icon={getRegionalTargetDivIcon(stat)}
                    eventHandlers={{
                      click: () => handleSelectGovernorateRegion(stat),
                    }}
                  >
                    <Popup maxWidth={320} minWidth={260}>
                      <div className="p-3 text-stone-800 text-xs space-y-2">
                        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                          <h4 className="font-bold text-sm text-stone-900">{stat.governorate}</h4>
                          <span
                            className={`px-2 py-0.5 rounded text-2xs font-bold ${
                              isExceeded
                                ? 'bg-emerald-100 text-emerald-800'
                                : isNear
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            %{stat.percentage}
                          </span>
                        </div>

                        <div className="space-y-1.5 text-2xs">
                          <div className="flex justify-between items-center text-stone-600">
                            <span>المستهدف المطلوب:</span>
                            <span className="font-mono font-bold text-stone-900">{stat.target} مكتب</span>
                          </div>
                          <div className="flex justify-between items-center text-stone-600">
                            <span>المكاتب المنجزة فعلياً:</span>
                            <span className="font-mono font-bold text-emerald-800">{stat.completed} مكتب</span>
                          </div>
                          <div className="flex justify-between items-center text-stone-600">
                            <span>حالة المسح والتغطية:</span>
                            <span
                              className={`font-bold ${
                                isExceeded
                                  ? 'text-emerald-700'
                                  : isNear
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {isExceeded
                                ? `تجاوزت المستهدف بزيادة (+${stat.excess})`
                                : `متبقي ${stat.remaining} مكتب لاستكمال المستهدف`}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-stone-600 pt-1 border-t border-stone-100">
                            <span>إجمالي عمليات المعاشات:</span>
                            <span className="font-mono font-bold text-stone-800">
                              {stat.totalPensions.toLocaleString('ar-EG')} عملية
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-stone-200">
                          <button
                            onClick={() => handleSelectGovernorateRegion(stat)}
                            className="w-full py-1.5 rounded bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-2xs text-center transition-colors shadow-2xs cursor-pointer"
                          >
                            عرض وتصفية مكاتب المحافظة ({stat.completed})
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                </React.Fragment>
              );
            })}

          {/* ======================================================== */}
          {/* LAYER 2: High-Performance Canvas Heatmap Overlay         */}
          {/* ======================================================== */}
          {viewMode === 'pension_heatmap' && (
            <CanvasHeatmapOverlay
              offices={filteredOffices}
              highlightBelowAverage={highlightBelowAverage}
            />
          )}

          {/* ======================================================== */}
          {/* LAYER 3: Office Pins & Interactive Detail Popups         */}
          {/* ======================================================== */}
          {filteredOffices.map(({ record, lat, lng, isExact, statusDetails, pensionTier, pensionTx, isBelowAverage, deficit, deficitPercentage }) => {
            const isHighlightActive = highlightBelowAverage && isBelowAverage;
            const icon = getOfficeMarkerIcon(
              statusDetails,
              record.office_class,
              isExact,
              viewMode,
              pensionTier,
              pensionTx,
              isHighlightActive
            );
            const answers = record.answers;
            const tierConfig = PENSION_TIER_CONFIG[pensionTier];
            const peakDailyTx = Math.round(pensionTx / 6);
            const windowLoad = Math.round(pensionTx / Math.max(1, answers?.active_service_windows || 1));

            return (
              <Marker
                key={record.id}
                position={[lat, lng]}
                icon={icon}
                eventHandlers={{
                  click: () => {
                    if (directModalOnClick && onSelectResponse) {
                      onSelectResponse(record);
                    }
                  },
                }}
              >
                {filteredOffices.length <= 160 && (
                  <Tooltip direction="top" offset={[0, -32]} opacity={0.95}>
                    <div className="font-sans text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <span>{isBelowAverage ? '⚠️' : viewMode === 'pension_heatmap' ? tierConfig.icon : statusDetails.iconSymbol}</span>
                      <span>{record.office_name}</span>
                    </div>
                    <div className="text-2xs text-stone-600 mt-0.5">
                      {record.governorate} — {pensionTx.toLocaleString('ar-EG')} عملية/شهر
                      {isBelowAverage && (
                        <span className="text-rose-700 font-bold mr-1"> (أقل من المتوسط %{deficitPercentage}-)</span>
                      )}
                    </div>
                  </Tooltip>
                )}

                <Popup maxWidth={340} minWidth={290}>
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

                    {/* Performance Comparison vs Average Threshold Banner */}
                    <div
                      className={`p-2 rounded-lg border text-2xs space-y-1 ${
                        isBelowAverage
                          ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                          : 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="flex items-center gap-1">
                          {isBelowAverage ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          <span>
                            {isBelowAverage
                              ? 'أداء يقل عن المتوسط العام'
                              : 'أداء يفوق المتوسط العام المستهدف'}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-xs font-black ${
                            isBelowAverage ? 'text-rose-700' : 'text-emerald-800'
                          }`}
                        >
                          {isBelowAverage
                            ? `${deficitPercentage}%- عجز`
                            : `+${Math.round(((pensionTx - avgThreshold) / avgThreshold) * 100)}% تفوق`}
                        </span>
                      </div>
                      <p className="text-3xs text-stone-600">
                        {isBelowAverage
                          ? `حجم العمليات (${pensionTx.toLocaleString('ar-EG')}) يقل بمقدار ${deficit.toLocaleString('ar-EG')} عملية عن معدل الهيئة (~${avgThreshold.toLocaleString('ar-EG')}).`
                          : `حجم العمليات (${pensionTx.toLocaleString('ar-EG')}) يفوق معدل الهيئة (~${avgThreshold.toLocaleString('ar-EG')} عملية).`}
                      </p>

                      {/* Quick Single Alert Button */}
                      {isBelowAverage && (
                        <button
                          onClick={() => handleSendSingleAlert(record)}
                          className="w-full mt-1.5 py-1 px-2 rounded bg-amber-700 hover:bg-amber-800 text-white font-bold text-3xs flex items-center justify-center gap-1 shadow-3xs transition-colors cursor-pointer"
                        >
                          <Send className="w-3 h-3 text-amber-200" />
                          <span>إرسال تنبيه تشغيلي لمدير المكتب ({record.manager_name})</span>
                        </button>
                      )}
                    </div>

                    {/* Mode Specific Highlight Badge Card */}
                    {viewMode === 'pension_heatmap' ? (
                      <div
                        className={`p-2.5 rounded-lg border text-2xs space-y-1.5 ${tierConfig.bgColor} ${tierConfig.borderColor}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold flex items-center gap-1.5">
                            <span>{tierConfig.icon}</span>
                            <span className={tierConfig.textColor}>{tierConfig.badge}</span>
                          </span>
                          <span className="font-mono font-bold text-xs text-stone-900 bg-white/90 px-2 py-0.5 rounded shadow-3xs">
                            {pensionTx.toLocaleString('ar-EG')} عملية/شهر
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-stone-200/60 text-3xs font-medium text-stone-700">
                          <div>
                            <span>ذروة الصرف (يومياً): </span>
                            <span className="font-mono font-bold">~{peakDailyTx.toLocaleString('ar-EG')}</span>
                          </div>
                          <div>
                            <span>العبء لكل شباك: </span>
                            <span className="font-mono font-bold">~{windowLoad.toLocaleString('ar-EG')}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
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
                        <ul className="text-stone-700 space-y-0.5 list-disc list-inside text-3xs font-medium">
                          {statusDetails.reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Operational & Facilities Details */}
                    {answers && (
                      <div className="space-y-1 text-2xs bg-stone-50 p-2.5 rounded-lg border border-stone-200/70">
                        <div className="flex justify-between items-center text-stone-600">
                          <span>الشبابيك العاملة:</span>
                          <span className="font-mono font-bold text-stone-800">
                            {answers.active_service_windows || 0} من {answers.total_service_windows || 0} شباك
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
                          <span>تكييف الصالة:</span>
                          <span className="font-medium text-stone-800">
                            {answers.air_conditioning_status || '—'}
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

                    {/* PRIMARY ACTION: View Full Details Modal Button */}
                    <div className="pt-2 border-t border-stone-200 space-y-1.5">
                      {onSelectResponse && (
                        <button
                          onClick={() => onSelectResponse(record)}
                          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg shadow-sm transition-all cursor-pointer"
                        >
                          <Eye className="w-4 h-4 text-amber-300" />
                          <span>عرض التفاصيل الشاملة للاستبيان (الملف الكامل)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setMapsGroundingTarget({
                            officeName: record.office_name,
                            officeCode: record.office_code,
                            governorate: record.governorate,
                            address: answers?.office_detailed_address,
                            lat,
                            lng,
                          })
                        }
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-bold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-all cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5 text-sky-700" />
                        <span>تحليل المحيط عبر Google Maps</span>
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-2xs pt-0.5">
                        {answers?.google_maps_url ? (
                          <a
                            href={answers.google_maps_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-sky-700 hover:text-sky-900 hover:underline font-semibold"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>الإحداثيات المسجلة ({lat.toFixed(4)}, {lng.toFixed(4)})</span>
                          </a>
                        ) : (
                          <span className="text-stone-400">لا يوجد رابط مسجل</span>
                        )}
                        <span className="text-3xs text-stone-500 font-mono">
                          كود: {record.office_code}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-2xs">
                        <a
                          href={buildGoogleMapsSearchUrl(
                            record.office_name,
                            record.governorate,
                            answers?.office_detailed_address
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-emerald-800 hover:text-emerald-950 hover:underline font-semibold"
                        >
                          <Search className="w-3 h-3" />
                          <span>بحث بالاسم على Google Maps</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            if (editingLocationCode === record.office_code) {
                              setEditingLocationCode(null);
                            } else {
                              setEditingLocationCode(record.office_code);
                              setLocationInput(answers?.google_maps_url || `${lat.toFixed(6)}, ${lng.toFixed(6)}`);
                              setLocationSaveStatus(null);
                            }
                          }}
                          className="text-3xs font-bold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                        >
                          {editingLocationCode === record.office_code ? 'إلغاء التعديل' : 'تعديل / تثبيت الموقع الفعلي'}
                        </button>
                      </div>

                      {editingLocationCode === record.office_code && (
                        <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 space-y-1.5">
                          <label className="block text-3xs font-bold text-amber-950">
                            الصق رابط Google Maps أو الإحداثيات الفعلية (مثال: 30.0509, 31.2499):
                          </label>
                          <div className="flex gap-1">
                            <input
                              type="text"
                              dir="ltr"
                              value={locationInput}
                              onChange={e => setLocationInput(e.target.value)}
                              placeholder="https://maps.google.com/?q=30.05,31.24"
                              className="flex-1 px-2 py-1 text-2xs font-mono bg-white border border-amber-300 rounded focus:outline-none focus:border-emerald-700"
                            />
                            <button
                              type="button"
                              disabled={savingLocation}
                              onClick={() => handleSaveOfficeLocation(record.office_code, locationInput)}
                              className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-2xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                            >
                              {savingLocation ? 'جاري...' : 'حفظ'}
                            </button>
                          </div>
                        </div>
                      )}

                      {locationSaveStatus?.code === record.office_code && (
                        <div
                          className={`p-1.5 rounded text-3xs font-semibold border ${
                            locationSaveStatus.ok
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          {locationSaveStatus.text}
                        </div>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Floating Live Google Maps Grounding Panel */}
        {mapsGroundingTarget && (
          <div className="absolute top-3 left-3 z-[1100] w-[calc(100%-1.5rem)] sm:w-[420px] max-h-[calc(100%-1.5rem)] overflow-y-auto shadow-2xl rounded-xl pointer-events-auto">
            <MapsGroundingPanel
              key={`${mapsGroundingTarget.officeCode || mapsGroundingTarget.governorate}-${mapsGroundingTarget.lat}-${mapsGroundingTarget.lng}`}
              officeName={mapsGroundingTarget.officeName}
              officeCode={mapsGroundingTarget.officeCode}
              governorate={mapsGroundingTarget.governorate}
              address={mapsGroundingTarget.address}
              latitude={mapsGroundingTarget.lat}
              longitude={mapsGroundingTarget.lng}
              compact
              onClose={() => setMapsGroundingTarget(null)}
              onApplyLocation={
                mapsGroundingTarget.officeCode
                  ? url => handleSaveOfficeLocation(mapsGroundingTarget.officeCode!, url)
                  : undefined
              }
            />
          </div>
        )}

        {/* 7. Comprehensive Floating Dynamic Legend */}
        <div className="absolute bottom-3 right-3 z-[1000] bg-white/95 backdrop-blur-xs border border-stone-200 p-3 rounded-xl shadow-md text-2xs space-y-2 max-w-[270px] pointer-events-auto">
          {viewMode === 'pension_heatmap' && (
            <>
              <div className="font-bold text-stone-900 border-b border-stone-200 pb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-red-600" />
                  <span>دليل الكثافة الحرارية والتنبيهات</span>
                </span>
                <span className="text-3xs text-stone-400 font-normal">تحديث حي</span>
              </div>

              {/* Below Average Indicator */}
              <div
                onClick={() => setFilterBelowAverage(!filterBelowAverage)}
                className={`flex items-center justify-between p-1.5 rounded cursor-pointer transition-colors ${
                  filterBelowAverage ? 'bg-amber-200 font-bold border border-amber-300' : 'bg-amber-50/80 hover:bg-amber-100'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-amber-600 inline-block shadow-2xs shrink-0 ring-2 ring-amber-400 animate-pulse" />
                  <span className="text-amber-950 font-bold">أقل من المتوسط (&lt; {avgThreshold})</span>
                </div>
                <span className="font-mono font-black text-amber-950 text-xs">
                  {totalBelowAverageCount}
                </span>
              </div>

              <div
                onClick={() => {
                  setSelectedPensionTier(selectedPensionTier === 'critical' ? '' : 'critical');
                  setFilterBelowAverage(false);
                }}
                className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
                  selectedPensionTier === 'critical' && !filterBelowAverage ? 'bg-rose-100 font-bold' : 'hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-700 inline-block shadow-2xs shrink-0 ring-2 ring-rose-400" />
                  <span className="text-stone-800">حرجة: ≥ 3,500 عملية</span>
                </div>
                <span className="font-mono font-bold text-rose-800 text-3xs">
                  {pensionStatsOverview.critical}
                </span>
              </div>

              <div
                onClick={() => {
                  setSelectedPensionTier(selectedPensionTier === 'high' ? '' : 'high');
                  setFilterBelowAverage(false);
                }}
                className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
                  selectedPensionTier === 'high' && !filterBelowAverage ? 'bg-orange-100 font-bold' : 'hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-orange-600 inline-block shadow-2xs shrink-0" />
                  <span className="text-stone-800">مرتفعة: 2,500 – 3,499</span>
                </div>
                <span className="font-mono font-bold text-orange-800 text-3xs">
                  {pensionStatsOverview.high}
                </span>
              </div>

              <div
                onClick={() => {
                  setSelectedPensionTier(selectedPensionTier === 'moderate' ? '' : 'moderate');
                  setFilterBelowAverage(false);
                }}
                className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
                  selectedPensionTier === 'moderate' && !filterBelowAverage ? 'bg-amber-100 font-bold' : 'hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 inline-block shadow-2xs shrink-0" />
                  <span className="text-stone-800">متوسطة: 1,500 – 2,499</span>
                </div>
                <span className="font-mono font-bold text-amber-800 text-3xs">
                  {pensionStatsOverview.moderate}
                </span>
              </div>

              <div
                onClick={() => {
                  setSelectedPensionTier(selectedPensionTier === 'normal' ? '' : 'normal');
                  setFilterBelowAverage(false);
                }}
                className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
                  selectedPensionTier === 'normal' && !filterBelowAverage ? 'bg-emerald-100 font-bold' : 'hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block shadow-2xs shrink-0" />
                  <span className="text-stone-800">عادية: &lt; 1,500 عملية</span>
                </div>
                <span className="font-mono font-bold text-emerald-800 text-3xs">
                  {pensionStatsOverview.normal}
                </span>
              </div>
            </>
          )}

          {viewMode === 'target_coverage' && (
            <>
              <div className="font-bold text-stone-900 border-b border-stone-200 pb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-emerald-700" />
                  <span>دليل الألوان لتحقيق المستهدف</span>
                </span>
                <span className="text-3xs text-stone-400 font-normal">27 محافظة</span>
              </div>

              <div className="flex items-center justify-between p-1 rounded">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block shadow-2xs shrink-0 ring-2 ring-emerald-300" />
                  <span className="text-stone-800">تجاوزت المستهدف (≥ 100%)</span>
                </div>
                <span className="font-mono font-bold text-emerald-800 text-3xs">
                  {targetCoverageSummary.exceeded}
                </span>
              </div>

              <div className="flex items-center justify-between p-1 rounded">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 inline-block shadow-2xs shrink-0" />
                  <span className="text-stone-800">قاربت على الاستيفاء (75-99%)</span>
                </div>
                <span className="font-mono font-bold text-amber-800 text-3xs">
                  {targetCoverageSummary.near}
                </span>
              </div>

              <div className="flex items-center justify-between p-1 rounded">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-orange-500 inline-block shadow-2xs shrink-0" />
                  <span className="text-stone-800">إنجاز متوسط (40-74%)</span>
                </div>
                <span className="font-mono font-bold text-orange-800 text-3xs">
                  {targetCoverageSummary.moderate}
                </span>
              </div>

              <div className="flex items-center justify-between p-1 rounded">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-600 inline-block shadow-2xs shrink-0 ring-2 ring-rose-300" />
                  <span className="text-stone-800">تحتاج لمسح عاجل (&lt; 40%)</span>
                </div>
                <span className="font-mono font-bold text-rose-800 text-3xs">
                  {targetCoverageSummary.needsSurvey}
                </span>
              </div>
            </>
          )}

          {viewMode === 'operational_status' && (
            <>
              <div className="font-bold text-stone-900 border-b border-stone-200 pb-1.5 flex items-center justify-between">
                <span>دليل مؤشرات الجاهزية</span>
                <span className="text-3xs text-stone-400 font-normal">المرافق</span>
              </div>

              <div
                onClick={() => setSelectedStatus(selectedStatus === 'operational' ? '' : 'operational')}
                className={`flex items-center justify-between p-1 rounded cursor-pointer transition-colors ${
                  selectedStatus === 'operational' ? 'bg-emerald-100 font-bold' : 'hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block shadow-2xs shrink-0" />
                  <span className="text-stone-800">يعمل بكفاءة</span>
                </div>
                <span className="font-mono font-bold text-emerald-800 text-3xs">
                  {operationalStats.operational}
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
                  <span className="text-stone-800">يتطلب اهتمام / دهانات</span>
                </div>
                <span className="font-mono font-bold text-amber-800 text-3xs">
                  {operationalStats.requiresAttention}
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
                  {operationalStats.underMaintenance}
                </span>
              </div>
            </>
          )}

          <div className="pt-1.5 border-t border-stone-200/80 text-3xs text-stone-500 leading-tight">
            اضغط على أي مكتب لعرض الملف الشامل، أو فعّل "فتح الاستبيان مباشرة" لفتحه بنقرة واحدة.
          </div>
        </div>
      </div>
    </div>
  );
};
