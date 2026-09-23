import React from 'react';
import { ArrowUp, ArrowDown, GripVertical } from 'lucide-react';

interface RankingComponentProps {
  items: string[];
  onChange: (rankedItems: string[]) => void;
  label?: string;
  description?: string;
}

export const RankingComponent: React.FC<RankingComponentProps> = ({
  items,
  onChange,
  label = 'طبيعة الشريحة الأكثر تعاملًا مع المكتب (ترتيب من 1 إلى 7 حسب الأكثر تركيزاً)',
  description = 'استخدم الأسهم لتحريك الشريحة للأعلى أو للأسفل بحيث يمثل المركز (1) الشريحة الأكثر تركيزاً والمركز (7) الشريحة الأقل.',
}) => {
  const moveItem = (index: number, direction: 'up' | 'down') => {
    const newItems = [...items];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newItems.length) return;

    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;

    onChange(newItems);
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-semibold text-stone-900">
          {label} <span className="text-red-500">*</span>
        </label>
        {description && <p className="text-xs text-stone-500 mt-0.5">{description}</p>}
      </div>

      <div className="space-y-2">
        {items.map((item, index) => {
          const rank = index + 1;
          const isFirst = index === 0;
          const isLast = index === items.length - 1;

          return (
            <div
              key={item}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                rank === 1
                  ? 'bg-emerald-50/70 border-emerald-300 shadow-xs'
                  : rank === 2
                  ? 'bg-emerald-50/40 border-emerald-200'
                  : 'bg-white border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs tabular-nums ${
                    rank === 1
                      ? 'bg-emerald-700 text-white'
                      : rank === 2
                      ? 'bg-emerald-600 text-white'
                      : rank === 3
                      ? 'bg-emerald-500 text-white'
                      : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {rank}
                </div>
                <span className="text-sm font-medium text-stone-800">{item}</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(index, 'up')}
                  disabled={isFirst}
                  className="p-1 rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="تحريك لأعلى"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(index, 'down')}
                  disabled={isLast}
                  className="p-1 rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="تحريك لأسفل"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
