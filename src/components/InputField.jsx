import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const InputField = ({ label, icon: Icon, error, className, ...props }) => {
  return (
    <div className={twMerge("flex flex-col gap-1.5 w-full", className)}>
      {label && (
        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon size={20} />
          </div>
        )}
        <input
          className={clsx(
            "w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-accent/20 focus:border-brand-accent outline-none transition-all placeholder:text-slate-400 bg-white",
            Icon && "pl-12",
            error && "border-red-500 focus:ring-red-500/20 focus:border-red-500"
          )}
          {...props}
        />
      </div>
      {error && <span className="text-xs text-red-500 font-medium ml-1">{error}</span>}
    </div>
  );
};

export default InputField;
