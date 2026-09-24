import React, { useState } from 'react';

interface EgyptPostLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  withBorder?: boolean;
  withShadow?: boolean;
}

export const EgyptPostLogo: React.FC<EgyptPostLogoProps> = ({
  className = '',
  size = 'md',
  withBorder = true,
  withShadow = true,
}) => {
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    xs: 'w-6 h-6 rounded-md',
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-10 h-10 rounded-xl',
    lg: 'w-14 h-14 rounded-2xl',
    xl: 'w-20 h-20 rounded-3xl',
  }[size];

  if (hasError) {
    return (
      <div
        className={`${sizeClasses} bg-emerald-800 text-amber-400 flex items-center justify-center font-black text-xs shrink-0 select-none ${
          withBorder ? 'border border-emerald-700' : ''
        } ${withShadow ? 'shadow-sm' : ''} ${className}`}
        title="البريد المصري - Egypt Post"
      >
        <span>بريد</span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#00823B] shrink-0 flex items-center justify-center ${sizeClasses} ${
        withBorder ? 'border border-emerald-700/60 ring-1 ring-white/20' : ''
      } ${withShadow ? 'shadow-sm' : ''} ${className}`}
      title="الهيئة القومية للبريد المصري - Egypt Post"
    >
      <img
        src="/egypt_post_logo.jpg"
        alt="شعار البريد المصري - Egypt Post"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover select-none"
      />
    </div>
  );
};
