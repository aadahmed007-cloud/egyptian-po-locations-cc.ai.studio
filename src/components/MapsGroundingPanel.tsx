import React, { useState } from 'react';
import {
  MapPin,
  Sparkles,
  ExternalLink,
  Loader2,
  Search,
  Building2,
  Landmark,
  Truck,
  AlertCircle,
  Compass,
  MessageSquareQuote,
  CheckCircle2,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export interface GroundedPlaceItem {
  name?: string;
  url: string;
  reviewSnippets?: unknown[];
}

interface MapsGroundingPanelProps {
  officeName?: string;
  officeCode?: string;
  governorate?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  compact?: boolean;
  onClose?: () => void;
  onApplyLocation?: (url: string, label?: string) => void | Promise<void>;
}

const PRESET_QUERIES = [
  {
    id: 'surroundings',
    label: 'المعالم والخدمات المحيطة',
    icon: Landmark,
    prompt:
      'حدّد الموقع الفعلي وأبرز المعالم المحيطة، ومحطات النقل والمواصلات، والجامعات أو المصالح الحكومية القريبة من هذا المكتب.',
  },
  {
    id: 'banks_post',
    label: 'البنوك ومكاتب البريد القريبة',
    icon: Building2,
    prompt:
      'اذكر أقرب مكاتب البريد المصري وفروع البنوك وماكينات الصراف الآلي (ATM) المحيطة بهذا الموقع مع تقدير المسافات التقريبية.',
  },
  {
    id: 'competitors',
    label: 'فروع الشحن والمنافسون',
    icon: Truck,
    prompt:
      'ما هي فروع شركات الشحن والخدمات اللوجستية أو الدفع الإلكتروني المنافسة القريبة من هذا الموقع في خرائط جوجل؟',
  },
];

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${keyIdx++}`} className="font-bold text-stone-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch && isSafeExternalUrl(linkMatch[2])) {
        parts.push(
          <a
            key={`a-${keyIdx++}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-700 hover:text-sky-900 underline font-semibold inline-flex items-center gap-0.5"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function SafeMarkdownView({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-stone-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          const cleanHeading = line.replace(/^#{1,3}\s+/, '');
          return (
            <h4 key={idx} className="font-bold text-emerald-950 text-xs pt-1.5 border-b border-stone-200/70 pb-0.5">
              {renderInlineMarkdown(cleanHeading)}
            </h4>
          );
        }

        if (line.startsWith('- ') || line.startsWith('* ') || /^\d+\.\s+/.test(line)) {
          const cleanItem = line.replace(/^([-*]|\d+\.)\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-1.5 pr-1">
              <span className="text-emerald-700 font-bold mt-0.5">•</span>
              <span className="flex-1">{renderInlineMarkdown(cleanItem)}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

function formatSnippetText(snippet: unknown): string | null {
  if (!snippet) return null;
  if (typeof snippet === 'string') return snippet;
  if (typeof snippet === 'object') {
    const obj = snippet as Record<string, unknown>;
    if (typeof obj.text === 'string') return obj.text;
    if (typeof obj.snippet === 'string') return obj.snippet;
    if (typeof obj.content === 'string') return obj.content;
  }
  return null;
}

export const MapsGroundingPanel: React.FC<MapsGroundingPanelProps> = ({
  officeName,
  officeCode,
  governorate,
  address,
  latitude,
  longitude,
  compact = false,
  onClose,
  onApplyLocation,
}) => {
  const { authFetch } = useAdminAuth();
  const [customQuery, setCustomQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [places, setPlaces] = useState<GroundedPlaceItem[]>([]);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [applyingUrl, setApplyingUrl] = useState<string | null>(null);
  const [appliedUrl, setAppliedUrl] = useState<string | null>(null);

  const runMapsQuery = async (queryText: string, presetId?: string) => {
    setLoading(true);
    setError(null);
    setActivePresetId(presetId || null);

    try {
      const res = await authFetch('/api/ai/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          office_name: officeName,
          office_code: officeCode,
          governorate,
          address,
          latitude,
          longitude,
          query: queryText,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'تعذر الحصول على بيانات خرائط جوجل الحية.');
        return;
      }

      setSummary(data.summary || '');
      setPlaces(Array.isArray(data.places) ? data.places : []);
    } catch {
      setError('حدث خطأ في الاتصال بالخادم أثناء استعلام خرائط جوجل.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const q = customQuery.trim();
    if (!q) return;
    runMapsQuery(q);
  };

  return (
    <div
      className={`rounded-xl border border-sky-200 bg-gradient-to-b from-sky-50/70 to-white shadow-2xs overflow-hidden ${
        compact ? 'text-2xs' : 'text-xs'
      }`}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-sky-900 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-sky-700/80 border border-sky-500/50 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-xs truncate">
              استكشاف المحيط عبر بيانات Google Maps الحية
            </h4>
            <p className="text-3xs text-sky-200 truncate">
              {officeName ? `${officeName} — ${governorate || ''}` : governorate || 'النطاق الجغرافي المحدد'}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-sky-200 hover:text-white px-2 py-1 rounded hover:bg-sky-800 text-2xs font-bold shrink-0 cursor-pointer"
          >
            إغلاق
          </button>
        )}
      </div>

      <div className="p-3.5 space-y-3">
        {/* Preset Action Chips */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_QUERIES.map(preset => {
            const Icon = preset.icon;
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={loading}
                onClick={() => runMapsQuery(preset.prompt, preset.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-2xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                  isSelected
                    ? 'bg-sky-800 text-white border-sky-800 shadow-2xs'
                    : 'bg-white hover:bg-sky-50 text-sky-900 border-sky-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        {/* Custom Grounded Question Input */}
        <form onSubmit={handleSubmitCustom} className="flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={customQuery}
              onChange={e => setCustomQuery(e.target.value)}
              placeholder="اسأل عن أقرب بنك، محطة، معلم، أو منافس في هذا النطاق..."
              className="w-full pr-8 pl-3 py-1.5 text-2xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !customQuery.trim()}
            className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold text-2xs rounded-lg flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
            <span>بحث حي</span>
          </button>
        </form>

        {/* Loading Indicator */}
        {loading && (
          <div className="p-4 rounded-lg bg-white border border-sky-100 flex items-center justify-center gap-2.5 text-sky-900 font-semibold text-xs">
            <Loader2 className="w-4 h-4 animate-spin text-sky-700" />
            <span>جاري التحقق من بيانات Google Maps الحية للموقع...</span>
          </div>
        )}

        {/* Error Alert */}
        {error && !loading && (
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-2xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Grounded Summary */}
        {summary && !loading && (
          <div className="p-3 rounded-lg bg-white border border-stone-200 shadow-3xs max-h-64 overflow-y-auto">
            <SafeMarkdownView content={summary} />
          </div>
        )}

        {/* Grounded Google Maps Place Links & Review Snippets */}
        {places.length > 0 && !loading && (
          <div className="space-y-1.5">
            <div className="text-2xs font-bold text-stone-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-sky-700" />
              <span>الأماكن الموثقة عبر Google Maps ({places.length}):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
              {places.map((place, idx) => {
                if (!isSafeExternalUrl(place.url)) return null;
                const snippets = Array.isArray(place.reviewSnippets)
                  ? place.reviewSnippets.map(formatSnippetText).filter((s): s is string => !!s)
                  : [];

                return (
                  <div
                    key={`${place.url}-${idx}`}
                    className="p-2 rounded-lg bg-white border border-sky-200/80 hover:border-sky-400 transition-colors space-y-1.5"
                  >
                    <a
                      href={place.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-1.5 text-sky-800 hover:text-sky-950 font-bold text-2xs"
                    >
                      <span className="truncate">{place.name || 'موقع على خرائط جوجل'}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-sky-600" />
                    </a>
                    {snippets.length > 0 && (
                      <div className="text-3xs text-stone-600 flex items-start gap-1 pt-0.5 border-t border-stone-100">
                        <MessageSquareQuote className="w-3 h-3 text-amber-600 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{snippets[0]}</span>
                      </div>
                    )}
                    {onApplyLocation && (
                      <button
                        type="button"
                        disabled={applyingUrl === place.url}
                        onClick={async () => {
                          setApplyingUrl(place.url);
                          setAppliedUrl(null);
                          try {
                            await onApplyLocation(place.url, place.name);
                            setAppliedUrl(place.url);
                          } finally {
                            setApplyingUrl(null);
                          }
                        }}
                        className="w-full py-1 px-2 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-3xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {applyingUrl === place.url ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        )}
                        <span>
                          {appliedUrl === place.url
                            ? 'تم التثبيت كموقع المكتب'
                            : 'تثبيت كموقع المكتب'}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
