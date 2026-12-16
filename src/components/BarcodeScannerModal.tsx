import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  QrCode,
  Printer,
  Search,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  X,
  History,
} from 'lucide-react';
import { SurveyResponseRecord } from '../types/survey';

interface BarcodeScannerModalProps {
  onClose?: () => void;
  onSelectResponse?: (response: SurveyResponseRecord) => void;
}

interface AuditLog {
  id: string;
  action: 'SCAN' | 'LOOKUP' | 'PRINT_LABEL' | 'GENERATE_UID';
  officeCode: string;
  dispatchId: string;
  secureUid: string;
  timestamp: string;
  status: 'SUCCESS' | 'NOT_FOUND' | 'DENIED';
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  onClose,
  onSelectResponse,
}) => {
  const [activeMode, setActiveMode] = useState<'scan' | 'generate'>('scan');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [searchResult, setSearchResult] = useState<SurveyResponseRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    {
      id: 'log-1',
      action: 'SCAN',
      officeCode: 'EGP-PO-11511-001',
      dispatchId: 'DSP-11511-A',
      secureUid: 'UID-A98F12C4',
      timestamp: new Date(Date.now() - 3600000).toLocaleString('ar-EG'),
      status: 'SUCCESS',
    },
  ]);

  // Generated Label State
  const [labelOfficeCode, setLabelOfficeCode] = useState('EGP-PO-11511-001');
  const [labelDispatchId, setLabelDispatchId] = useState('DSP-11511-A');
  const [labelSecureUid, setLabelSecureUid] = useState('UID-' + Math.random().toString(36).substring(2, 10).toUpperCase());

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Generate new secure IDs
  const handleGenerateNewUid = () => {
    const randomHex = Math.random().toString(36).substring(2, 10).toUpperCase();
    const newUid = `UID-${randomHex}`;
    setLabelSecureUid(newUid);

    // Audit log
    const log: AuditLog = {
      id: `log-${Date.now()}`,
      action: 'GENERATE_UID',
      officeCode: labelOfficeCode,
      dispatchId: labelDispatchId,
      secureUid: newUid,
      timestamp: new Date().toLocaleString('ar-EG'),
      status: 'SUCCESS',
    };
    setAuditLogs(prev => [log, ...prev]);
  };

  // Lookup barcode in DB
  const handleLookup = async (codeToLookup: string) => {
    const query = codeToLookup.trim();
    if (!query) return;

    setErrorMessage(null);
    try {
      const res = await fetch(`/api/responses?search=${encodeURIComponent(query)}`).then(r => r.json());
      if (res.success && res.responses && res.responses.length > 0) {
        const found = res.responses[0];
        setSearchResult(found);

        // Audit log
        const log: AuditLog = {
          id: `log-${Date.now()}`,
          action: 'LOOKUP',
          officeCode: found.office_code,
          dispatchId: `DSP-${found.answers?.postal_code || '00000'}`,
          secureUid: `UID-${found.id.slice(5, 13).toUpperCase()}`,
          timestamp: new Date().toLocaleString('ar-EG'),
          status: 'SUCCESS',
        };
        setAuditLogs(prev => [log, ...prev]);
      } else {
        setSearchResult(null);
        setErrorMessage(`لم يتم العثور على أي استبيان مطابق للرمز: ${query}`);

        const log: AuditLog = {
          id: `log-${Date.now()}`,
          action: 'LOOKUP',
          officeCode: query,
          dispatchId: 'DSP-UNKNOWN',
          secureUid: 'UNKNOWN',
          timestamp: new Date().toLocaleString('ar-EG'),
          status: 'NOT_FOUND',
        };
        setAuditLogs(prev => [log, ...prev]);
      }
    } catch (e: any) {
      setErrorMessage('خطأ في الاتصال بقاعدة البيانات: ' + e.message);
    }
  };

  // Camera scanner handling
  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setErrorMessage('تعذر الوصول إلى الكاميرا. يمكنك استخدام القارئ اليدوي أو كتابة الكود.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handlePrintLabel = () => {
    window.print();
    const log: AuditLog = {
      id: `log-${Date.now()}`,
      action: 'PRINT_LABEL',
      officeCode: labelOfficeCode,
      dispatchId: labelDispatchId,
      secureUid: labelSecureUid,
      timestamp: new Date().toLocaleString('ar-EG'),
      status: 'SUCCESS',
    };
    setAuditLogs(prev => [log, ...prev]);
  };

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 space-y-6">
      {/* Top Heading */}
      <div className="flex items-center justify-between border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-800" />
            <span>نظام الباركود وقارئ الاستبيانات والملصقات الحرارية</span>
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            توليد وتتبع الأكواد الآمنة والملصقات المتوافقة مع الطابعات الحرارية (بدون أي بيانات شخصية)
          </p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Security Rule Reminder Banner */}
      <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-3 text-xs text-emerald-950 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">معايير الأمان الإلزامية:</span> يحتوي الباركود والملصق فقط على
          (SampleID / كود الاستبيان، AliquotID، و Secure UID)، ويُحظر تماماً تضمين أي بيانات شخصية أو سرية.
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex gap-2 border-b border-stone-200 pb-2">
        <button
          onClick={() => setActiveMode('scan')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeMode === 'scan'
              ? 'bg-emerald-800 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          قارئ الباركود والبحث الميداني
        </button>
        <button
          onClick={() => setActiveMode('generate')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeMode === 'generate'
              ? 'bg-emerald-800 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          مولد الملصقات الحرارية (Thermal Labels)
        </button>
      </div>

      {/* Tab 1: Scanner & DB Lookup */}
      {activeMode === 'scan' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Scanner Input Card */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-stone-900">المسح الضوئي والإدخال</h3>

            {/* Camera feed */}
            <div className="relative bg-stone-900 rounded-lg overflow-hidden h-48 flex items-center justify-center">
              {cameraActive ? (
                <>
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <div className="absolute inset-0 border-2 border-emerald-400 border-dashed rounded-lg pointer-events-none opacity-80" />
                </>
              ) : (
                <div className="text-center text-stone-400 p-4">
                  <Camera className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-2xs">الكاميرا متوقفة حالياً</p>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-800 text-white rounded-lg text-xs font-semibold hover:bg-emerald-900"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>تشغيل كاميرا المسح</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="flex-1 py-2 bg-stone-700 text-white rounded-lg text-xs font-semibold hover:bg-stone-800"
                >
                  إيقاف الكاميرا
                </button>
              )}
            </div>

            {/* Manual input */}
            <div className="pt-2 border-t border-stone-200">
              <label className="block text-2xs font-semibold text-stone-600 mb-1">
                أو أدخل كود الباركود / الاستجابة يدويًا (أو استخدم قارئ USB):
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="مثال: EGP-PO-11511-001"
                  value={barcodeInput}
                  onChange={e => setBarcodeInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleLookup(barcodeInput)}
                  className="flex-1 px-3 py-1.5 text-xs border rounded-lg font-mono"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => handleLookup(barcodeInput)}
                  className="px-3 py-1.5 bg-stone-800 text-white rounded-lg text-xs font-semibold hover:bg-stone-900"
                >
                  بحث
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded text-2xs text-red-700">
                {errorMessage}
              </div>
            )}
          </div>

          {/* Search Result Card */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-stone-900">نتيجة الفحص وقاعدة البيانات</h3>

            {searchResult ? (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-950 text-xs">{searchResult.office_name}</span>
                    <span className="px-2 py-0.5 rounded text-2xs font-mono font-bold bg-emerald-200 text-emerald-900">
                      {searchResult.response_id}
                    </span>
                  </div>
                  <div className="text-2xs text-emerald-900 mt-1">
                    كود: <span className="font-mono">{searchResult.office_code}</span> | {searchResult.governorate} — {searchResult.postal_sector}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-2xs text-stone-700 bg-stone-50 p-3 rounded-lg border border-stone-200">
                  <div>
                    <span className="text-stone-500 block">مدير المكتب:</span>
                    <span className="font-semibold">{searchResult.manager_name}</span>
                  </div>
                  <div>
                    <span className="text-stone-500 block">درجة المكتب:</span>
                    <span className="font-semibold">{searchResult.office_class}</span>
                  </div>
                  <div>
                    <span className="text-stone-500 block">تاريخ الاعتماد:</span>
                    <span className="font-mono">{new Date(searchResult.submitted_at || '').toLocaleDateString('ar-EG')}</span>
                  </div>
                  <div>
                    <span className="text-stone-500 block">الشبابيك العاملة:</span>
                    <span className="font-mono">{searchResult.answers?.active_service_windows}</span>
                  </div>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => {
                      setLabelOfficeCode(searchResult.office_code);
                      setLabelDispatchId(`DSP-${searchResult.answers?.postal_code || '00000'}`);
                      setActiveMode('generate');
                    }}
                    className="flex-1 py-1.5 bg-emerald-800 text-white rounded text-xs font-semibold hover:bg-emerald-900"
                  >
                    توليد ملصق باركود لهذا المكتب
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-48 border border-dashed border-stone-300 rounded-lg flex flex-col items-center justify-center text-center p-4 text-stone-400">
                <Search className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-xs">لم يتم فحص أي كود بعد.</p>
                <p className="text-2xs mt-1">قم بتوجيه الكاميرا إلى الباركود أو أدخل الكود يدويًا.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Thermal Label Generator */}
      {activeMode === 'generate' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Controls */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-stone-900">إعدادات الملصق الحراري</h3>

            <div>
              <label className="block text-2xs font-semibold text-stone-700 mb-1">
                كود المكتب البريدي / رقم الاستجابة:
              </label>
              <input
                type="text"
                value={labelOfficeCode}
                onChange={e => setLabelOfficeCode(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border rounded font-mono"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-2xs font-semibold text-stone-700 mb-1">
                كود الإرسالية وحصر المكاتب (Dispatch ID):
              </label>
              <input
                type="text"
                value={labelDispatchId}
                onChange={e => setLabelDispatchId(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border rounded font-mono"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-2xs font-semibold text-stone-700 mb-1">
                Secure UID (المعرّف الآمن المشفر):
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={labelSecureUid}
                  className="flex-1 px-3 py-1.5 text-xs border rounded font-mono bg-stone-50"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={handleGenerateNewUid}
                  className="p-1.5 bg-stone-100 hover:bg-stone-200 rounded text-stone-700"
                  title="توليد كود UID جديد"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handlePrintLabel}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-stone-900 text-white rounded-lg text-xs font-bold hover:bg-stone-800 shadow-sm"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الملصق الحراري (58mm / 80mm)</span>
              </button>
            </div>
          </div>

          {/* Thermal Label Preview */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-stone-900">معاينة الملصق (Thermal 58mm Label)</h3>

            <div className="w-64 mx-auto bg-white border-2 border-dashed border-stone-400 p-4 rounded text-center font-mono space-y-2 shadow-sm text-stone-900">
              <div className="text-xs font-bold tracking-tight border-b border-stone-300 pb-1 text-emerald-950">
                البريد المصري — EGYPTIAN POST
              </div>

              {/* Barcode visual representation */}
              <div className="h-10 bg-black text-white flex items-center justify-center text-3xs tracking-widest px-1">
                || | ||| | |||| | || |
              </div>

              <div className="text-2xs text-left space-y-0.5 font-bold">
                <div>Office Code: {labelOfficeCode}</div>
                <div>Dispatch ID: {labelDispatchId}</div>
                <div>Secure UID: {labelSecureUid}</div>
              </div>

              {/* QR visual representation */}
              <div className="w-16 h-16 mx-auto bg-stone-900 flex items-center justify-center text-white text-3xs font-bold p-1">
                [ QR CODE ]
              </div>

              <div className="text-3xs text-stone-500 pt-1 border-t border-stone-200">
                OFFICIAL SURVEY LABEL | NO CITIZEN PII
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Table */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs space-y-3">
        <h3 className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-stone-500" />
          <span>سجل تدقيق العمليات (Audit Logging)</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-2xs text-stone-700">
            <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
              <tr>
                <th className="py-2 px-3">الوقت</th>
                <th className="py-2 px-3">نوع العملية</th>
                <th className="py-2 px-3">كود المكتب / الاستجابة</th>
                <th className="py-2 px-3">كود الإرسالية</th>
                <th className="py-2 px-3">Secure UID</th>
                <th className="py-2 px-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-mono">
              {auditLogs.map(log => (
                <tr key={log.id}>
                  <td className="py-2 px-3 text-stone-500">{log.timestamp}</td>
                  <td className="py-2 px-3 font-semibold text-stone-900">{log.action}</td>
                  <td className="py-2 px-3">{log.officeCode}</td>
                  <td className="py-2 px-3">{log.dispatchId}</td>
                  <td className="py-2 px-3">{log.secureUid}</td>
                  <td className="py-2 px-3">
                    <span className={`px-1.5 py-0.5 rounded text-3xs font-bold ${
                      log.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
