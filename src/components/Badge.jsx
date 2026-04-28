import React from 'react';
import { clsx } from 'clsx';

const Badge = ({ children, variant = 'info', className }) => {
  const variants = {
    success: "bg-emerald-50 text-emerald-600 border-emerald-100",
    warning: "bg-amber-50 text-amber-600 border-amber-100",
    danger: "bg-rose-50 text-rose-600 border-rose-100",
    info: "bg-blue-50 text-blue-600 border-blue-100",
    neutral: "bg-slate-50 text-slate-600 border-slate-100",
  };

  return (
    <span className={clsx(
      "px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize",
      variants[variant],
      className
    )}>
      {children}
    </span>
  );
};

export default Badge;
