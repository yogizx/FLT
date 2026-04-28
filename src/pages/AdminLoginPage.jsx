import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, ShieldCheck, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { auth, db, doc, getDoc, signInWithEmailAndPassword, signOut } from '../firebase';

const AdminLoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields to continue.');
      return;
    }

    setIsLoading(true);
    try {
      // 1. Authenticate with Firebase
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Check Role in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      if (userDoc.exists() && userDoc.data().role === 'admin') {
        // SUCCESS: Redirect to Admin Dashboard
        navigate('/admin/dashboard');
      } else {
        // FAILURE: Unauthorized role
        await signOut(auth); // Log them out immediately
        setError('Access Denied. You do not have administrator privileges.');
      }
    } catch (err) {
      console.error("Admin Login Error:", err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Invalid admin credentials. Please try again.');
      } else {
        setError('Authentication failed. Please try again later.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 py-10 sm:p-6 relative overflow-x-hidden overflow-y-auto">
      {/* Decorative background — clipped so they never cause horizontal scroll */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(900px,200vw)] h-[min(900px,200vw)] border border-slate-200/80 rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(650px,160vw)] h-[min(650px,160vw)] border border-slate-200/60 rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(400px,120vw)] h-[min(400px,120vw)] border border-slate-100 rounded-full" />
        <div className="absolute top-0 left-0 w-48 sm:w-64 h-48 sm:h-64 bg-brand-accent/[0.03] rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-64 sm:w-96 h-64 sm:h-96 bg-brand-dark/[0.03] rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      </div>

      {/* Brand Header */}
      <div className="mb-8 sm:mb-10 flex flex-col items-center z-10 space-y-4">
        <div className="h-14 w-14 sm:h-16 sm:w-16 bg-brand-dark rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-brand-dark/30">
          <ShieldCheck size={28} />
        </div>
        <div className="text-center">
          <h1 className="text-xl sm:text-2xl font-bold text-brand-dark tracking-tight">FaithAndLifeTech</h1>
          <p className="text-[11px] text-brand-accent font-black uppercase tracking-[0.3em] mt-1">Admin Console</p>
        </div>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-sm sm:max-w-md z-10">
        <div className="bg-white rounded-2xl sm:rounded-[2rem] shadow-2xl shadow-slate-200/80 border border-slate-100/50 p-6 sm:p-8 md:p-10 space-y-5 sm:space-y-6">

          {/* Card Header */}
          <div className="text-center space-y-2">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-brand-dark tracking-tight">Admin Login</h2>
            <p className="text-slate-500 text-sm font-medium">Manage user insights and monthly themes</p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="flex items-start gap-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl px-4 py-3 text-sm font-semibold animate-in fade-in slide-in-from-top-2 duration-300">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleLogin}>
            {/* Email */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@faithandlife.tech"
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-brand-accent/10 focus:border-brand-accent outline-none transition-all text-sm font-medium placeholder:text-slate-300 min-h-[48px]"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">
                  Password
                </label>
                <button
                  type="button"
                  className="text-[11px] font-bold text-brand-accent uppercase tracking-widest hover:text-brand-dark transition-colors py-1"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-brand-accent/10 focus:border-brand-accent outline-none transition-all text-sm font-medium placeholder:text-slate-300 min-h-[48px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-600 transition-colors p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Keep signed in */}
            <button
              type="button"
              onClick={() => setKeepSignedIn(!keepSignedIn)}
              className="flex items-center gap-3 group w-full min-h-[44px]"
              aria-pressed={keepSignedIn}
            >
              <div className={`w-10 h-5 rounded-full transition-all duration-300 relative flex items-center flex-shrink-0 ${keepSignedIn ? 'bg-brand-accent' : 'bg-slate-200'}`}>
                <div className={`absolute w-3.5 h-3.5 bg-white rounded-full shadow-sm transition-all duration-300 ${keepSignedIn ? 'left-[23px]' : 'left-[3px]'}`} />
              </div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider group-hover:text-slate-600 transition-colors">
                Keep me signed in
              </span>
            </button>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-brand-dark hover:bg-brand-dark/90 text-white font-bold rounded-xl text-sm sm:text-base flex items-center justify-center gap-3 shadow-xl shadow-brand-dark/20 hover:shadow-brand-dark/30 hover:scale-[1.01] active:scale-95 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed disabled:scale-100 min-h-[52px]"
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  Sign In to Console
                  <span className="ml-1">→</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Note */}
          <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-[0.2em] leading-relaxed pt-2 border-t border-slate-50">
            Authorized personnel only · Access is monitored
          </p>
        </div>
      </div>

      {/* Bottom Links */}
      <div className="mt-8 flex flex-wrap gap-5 sm:gap-10 justify-center text-[10px] font-bold text-slate-400 uppercase tracking-widest z-10">
        <span className="hover:text-brand-accent cursor-pointer transition-colors py-1">System Status</span>
        <span className="hover:text-brand-accent cursor-pointer transition-colors py-1">Terms of Use</span>
      </div>
    </div>
  );
};

export default AdminLoginPage;
