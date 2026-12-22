
'use client';

import React from 'react';

export default function StatCard({
  title,
  value,
  icon: Icon,
  colorBg,
  colorText,
  subtitle,
  onClick,
}) {
  const isClickable = Boolean(onClick);

  return (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick?.();
        }
      }}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      className={`bg-white p-6 rounded-xl border border-portal-border shadow-sm flex items-center justify-between transition-all hover:shadow-md ${
        isClickable
          ? 'cursor-pointer hover:border-portal-primary focus:outline-none focus:ring-2 focus:ring-portal-primary'
          : ''
      }`}
    >
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {title}
        </p>

        <p className="text-3xl font-extrabold text-portal-foreground tracking-tight">
          {value !== undefined ? value : '-'}
        </p>

        {subtitle && (
          <p className="text-xs text-slate-400">{subtitle}</p>
        )}
      </div>

      {Icon && (
        <div
          className={`w-12 h-12 rounded-xl ${
            colorBg || 'bg-portal-primary/10'
          } ${
            colorText || 'text-portal-primary'
          } flex items-center justify-center flex-shrink-0`}
        >
          <Icon className="w-6 h-6" />
        </div>
      )}
    </div>
  );
}
