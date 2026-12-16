import React, { useState } from 'react';
import { ShieldCheck, Lock, Eye, EyeOff, AlertCircle, Loader2, X } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { EgyptPostLogo } from './EgyptPostLogo';

export const AdminLoginModal: React.FC = () => {
  const { isLoginModalOpen, loginModalReason, closeLoginModal, login } = useAdminAuth();
  const [adminKey, setAdminKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isLoginModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminKey.trim()) {
      setErrorMessage('يرجى إدخال مفتاح الإدارة للمتابعة');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    const result = await login(adminKey.trim());
    setLoading(false);

    if (!result.success) {
      setErrorMessage(result.error || 'مفتاح الإدارة غير صحيح');
    } else {
      setAdminKey('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white border border-stone-200 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden text-right"
        dir="rtl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-emerald-950 text-white p-5 flex items-center justify-between border-b border-emerald-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-900/80 rounded-xl text-amber-300 border border-emerald-800">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">التحقق الإداري والرقابي</h3>
              <p className="text-2xs text-emerald-300">منظومة حصر واستطلاع المكاتب البريدية</p>
            </div>
          </div>
          <button
            onClick={closeLoginModal}
            className="text-emerald-300 hover:text-white p-1 rounded-lg hover:bg-emerald-900/60 transition-colors"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-start gap-3 p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-950">صلاحيات الإشراف المركزي مطلوبة</p>
              <p className="text-stone-600">
                {loginModalReason || 'يتطلب هذا الإجراء مصادقة إدارية معتمدة لحماية البيانات التشغيلية.'}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-stone-700">
              مفتاح الإدارة (Admin Secret Key)
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={adminKey}
                onChange={e => {
                  setAdminKey(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="أدخل مفتاح الإدارة المعتمد..."
                autoFocus
                disabled={loading}
                className="w-full pl-10 pr-3.5 py-2.5 text-xs font-mono bg-stone-50 border border-stone-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 transition-all text-stone-900 placeholder:text-stone-400"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1"
                title={showKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeLoginModal}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading || !adminKey.trim()}
              className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 active:bg-emerald-950 disabled:bg-stone-300 disabled:cursor-not-allowed rounded-xl transition-all shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري التحقق...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>تأكيد الدخول الإداري</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="bg-stone-50 px-6 py-3 border-t border-stone-200 flex items-center justify-between text-3xs text-stone-400">
          <div className="flex items-center gap-1.5">
            <EgyptPostLogo size="xs" />
            <span>منظومة الحصر الميداني</span>
          </div>
          <span>جلسة متصفح مشفرة ومؤقتة</span>
        </div>
      </div>
    </div>
  );
};
