import React from 'react';
import { Check, ArrowUp, ArrowDown, Plus, Trash2 } from 'lucide-react';
import { SERVICES_CATALOG } from '../data/governorates';

interface ServicesRankingProps {
  selectedServices: string[];
  onChange: (services: string[]) => void;
}

export const ServicesRanking: React.FC<ServicesRankingProps> = ({
  selectedServices,
  onChange,
}) => {
  const allServices = [
    ...SERVICES_CATALOG.financial.map(s => `مالية: ${s}`),
    ...SERVICES_CATALOG.postal.map(s => `بريدية: ${s}`),
    ...SERVICES_CATALOG.governmental.map(s => `حكومية: ${s}`),
  ];

  const handleToggle = (service: string) => {
    if (selectedServices.includes(service)) {
      onChange(selectedServices.filter(s => s !== service));
    } else {
      if (selectedServices.length < 3) {
        onChange([...selectedServices, service]);
      }
    }
  };

  const moveRank = (index: number, direction: 'up' | 'down') => {
    const newItems = [...selectedServices];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;

    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;
    onChange(newItems);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-stone-900">
          الخدمات الأكثر طلبًا للعملاء في المكتب (حدد ورتب أهم 3 خدمات) <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-stone-500 mt-0.5">
          اختر 3 خدمات من القائمة بالأسفل، ثم قم بترتيبها من المركز الأول إلى الثالث حسب حجم الإقبال.
        </p>
      </div>

      {/* Selected Ranked Display */}
      <div className="bg-stone-50 border border-stone-200 rounded-lg p-3">
        <div className="text-xs font-semibold text-stone-600 mb-2">
          الترتيب المعتمد لأهم الخدمات ({selectedServices.length} من 3):
        </div>

        {selectedServices.length === 0 ? (
          <div className="text-xs text-stone-400 py-3 text-center border border-dashed border-stone-300 rounded-md">
            لم يتم اختيار أي خدمة بعد. انقر على أي 3 خدمات من القوائم أدناه لإضافتها هنا وترتيبها.
          </div>
        ) : (
          <div className="space-y-2">
            {selectedServices.map((service, idx) => {
              const rank = idx + 1;
              return (
                <div
                  key={service}
                  className="flex items-center justify-between p-2.5 bg-white border border-stone-200 rounded-md shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                        rank === 1
                          ? 'bg-amber-500 text-white'
                          : rank === 2
                          ? 'bg-stone-400 text-white'
                          : 'bg-amber-700 text-white'
                      }`}
                    >
                      {rank}
                    </span>
                    <span className="text-sm font-medium text-stone-800">{service}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveRank(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-20"
                      title="رفع الترتيب"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRank(idx, 'down')}
                      disabled={idx === selectedServices.length - 1}
                      className="p-1 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-20"
                      title="خفض الترتيب"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(service)}
                      className="p-1 rounded text-red-500 hover:bg-red-50"
                      title="إلغاء الاختيار"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Available Services categorized */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Financial */}
        <div className="border border-stone-200 rounded-lg p-3 bg-white">
          <div className="text-xs font-bold text-emerald-800 border-b border-stone-100 pb-1.5 mb-2">
            خدمات مالية
          </div>
          <div className="space-y-1.5">
            {SERVICES_CATALOG.financial.map(s => {
              const fullKey = `مالية: ${s}`;
              const isSelected = selectedServices.includes(fullKey);
              return (
                <button
                  type="button"
                  key={s}
                  onClick={() => handleToggle(fullKey)}
                  disabled={!isSelected && selectedServices.length >= 3}
                  className={`w-full text-right px-2.5 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-300'
                      : 'bg-stone-50 text-stone-700 hover:bg-stone-100 disabled:opacity-40'
                  }`}
                >
                  <span>{s}</span>
                  {isSelected ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Plus className="w-3 h-3 text-stone-400" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Postal */}
        <div className="border border-stone-200 rounded-lg p-3 bg-white">
          <div className="text-xs font-bold text-sky-800 border-b border-stone-100 pb-1.5 mb-2">
            خدمات بريدية
          </div>
          <div className="space-y-1.5">
            {SERVICES_CATALOG.postal.map(s => {
              const fullKey = `بريدية: ${s}`;
              const isSelected = selectedServices.includes(fullKey);
              return (
                <button
                  type="button"
                  key={s}
                  onClick={() => handleToggle(fullKey)}
                  disabled={!isSelected && selectedServices.length >= 3}
                  className={`w-full text-right px-2.5 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
                    isSelected
                      ? 'bg-sky-50 text-sky-900 font-bold border border-sky-300'
                      : 'bg-stone-50 text-stone-700 hover:bg-stone-100 disabled:opacity-40'
                  }`}
                >
                  <span>{s}</span>
                  {isSelected ? <Check className="w-3.5 h-3.5 text-sky-700" /> : <Plus className="w-3 h-3 text-stone-400" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Governmental */}
        <div className="border border-stone-200 rounded-lg p-3 bg-white">
          <div className="text-xs font-bold text-amber-800 border-b border-stone-100 pb-1.5 mb-2">
            خدمات حكومية
          </div>
          <div className="space-y-1.5">
            {SERVICES_CATALOG.governmental.map(s => {
              const fullKey = `حكومية: ${s}`;
              const isSelected = selectedServices.includes(fullKey);
              return (
                <button
                  type="button"
                  key={s}
                  onClick={() => handleToggle(fullKey)}
                  disabled={!isSelected && selectedServices.length >= 3}
                  className={`w-full text-right px-2.5 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
                    isSelected
                      ? 'bg-amber-50 text-amber-900 font-bold border border-amber-300'
                      : 'bg-stone-50 text-stone-700 hover:bg-stone-100 disabled:opacity-40'
                  }`}
                >
                  <span>{s}</span>
                  {isSelected ? <Check className="w-3.5 h-3.5 text-amber-700" /> : <Plus className="w-3 h-3 text-stone-400" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
