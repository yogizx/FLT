import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const Button = ({ children, variant = 'primary', className, ...props }) => {
  const baseClasses = "flex items-center justify-center gap-2 font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none min-h-[44px]";

  const variants = {
    primary:   "bg-brand-dark text-white hover:bg-brand-dark/90 px-5 py-2.5 rounded-xl",
    secondary: "bg-white text-brand-dark border border-slate-200 hover:bg-slate-50 px-5 py-2.5 rounded-xl",
    outline:   "bg-transparent text-brand-dark border border-brand-dark/20 hover:bg-brand-dark/5 px-5 py-2.5 rounded-xl",
    light:     "bg-brand-accent/10 text-brand-accent hover:bg-brand-accent/20 px-5 py-2.5 rounded-xl",
    ghost:     "bg-transparent text-slate-600 hover:bg-slate-100 px-4 py-2 rounded-lg",
  };

  return (
    <button
      className={twMerge(baseClasses, variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
