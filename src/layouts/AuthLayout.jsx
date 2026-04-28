import React from 'react';
import { Outlet } from 'react-router-dom';
import { ShieldCheck, Sparkles, Wind } from 'lucide-react';

const AuthLayout = ({ title, subtitle }) => {
  const stats = [
    { label: 'Guided flow', value: '4 focused steps' },
    { label: 'Secure access', value: 'Email and Google' },
    { label: 'Reflection sync', value: 'Any device' },
  ];

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.08fr_0.92fr] bg-slate-100">
      <div className="hidden lg:flex relative bg-auth-gradient p-14 xl:p-16 flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_32%),radial-gradient(circle_at_bottom_left,rgba(79,70,229,0.28),transparent_30%)]" />
        <div className="absolute top-[-14%] right-[-8%] h-[28rem] w-[28rem] rounded-full border border-white/10 bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-18%] left-[-10%] h-[24rem] w-[24rem] rounded-full bg-brand-accent/25 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[11px] font-black uppercase tracking-[0.24em] text-white/80 backdrop-blur-md">
            <Sparkles size={14} className="text-brand-accent" />
            Intentional growth
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tight text-white mb-3">FaithAndLifeTech</h1>
            <div className="h-1 w-14 rounded-full bg-brand-accent" />
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-10">
          <div className="space-y-6">
            <h2 className="text-5xl xl:text-6xl font-black tracking-tight text-white leading-[1.02]">
              {title}
            </h2>
            <p className="max-w-lg text-lg leading-relaxed text-white/72">
              {subtitle}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {stats.map((item) => (
              <div
                key={item.label}
                className="rounded-[1.75rem] border border-white/12 bg-white/10 px-5 py-5 backdrop-blur-md"
              >
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-white/45">
                  {item.label}
                </p>
                <p className="mt-3 text-lg font-bold leading-snug text-white">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-5 py-3 text-sm font-semibold text-white/90 backdrop-blur-md">
              <ShieldCheck size={18} className="text-brand-accent" />
              Protected sign-in
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-5 py-3 text-sm font-semibold text-white/90 backdrop-blur-md">
              <Wind size={18} />
              Calm, focused workflow
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex min-h-screen items-start justify-center bg-[linear-gradient(180deg,#f8faff_0%,#eef2ff_45%,#f8fafc_100%)] px-4 py-6 sm:px-8 lg:items-center lg:py-12 overflow-y-auto">
        <div className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_top,rgba(79,70,229,0.18),transparent_60%)] pointer-events-none" />
        <div className="absolute right-[-4rem] top-16 h-40 w-40 rounded-full bg-brand-accent/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 left-[-3rem] h-36 w-36 rounded-full bg-sky-200/30 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-lg">
          <div className="mb-6 text-center lg:hidden">
            <div className="auth-pill mb-3">
              <Sparkles size={14} />
              FaithAndLifeTech
            </div>
            <h1 className="text-2xl font-black tracking-tight text-brand-dark">Welcome in</h1>
          </div>

          <div className="auth-panel p-5 sm:p-8 md:p-10">
            <Outlet />
          </div>

          <p className="mt-5 text-center text-xs font-semibold text-slate-400">
            Protected access for personal reflection, progress tracking, and future Firebase sync.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
