import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import InputField from '../components/InputField';
import Button from '../components/Button';
import GoogleIcon from '../components/GoogleIcon';
import { auth, googleProvider, signInWithPopup, signInWithEmailAndPassword } from '../firebase';

const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    
    setLoading(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, googleProvider);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError('Failed to sign in with Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4 text-center sm:text-left">
        <div className="auth-pill mx-auto sm:mx-0">
          <ShieldCheck size={14} />
          Secure Login
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-brand-dark leading-tight">
            Welcome back
          </h2>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertCircle size={18} className="shrink-0" />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      <form className="space-y-5" onSubmit={handleLogin}>
        <InputField
          label="Email address"
          placeholder="name@company.com"
          icon={Mail}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <InputField
          label="Password"
          placeholder="Enter your password"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label htmlFor="remember" className="flex items-center gap-3 text-sm text-slate-500 cursor-pointer">
            <input
              type="checkbox"
              id="remember"
              className="h-4 w-4 rounded border-slate-300 text-brand-accent focus:ring-brand-accent/20"
            />
            Remember me
          </label>

          <Link to="/forgot-password" size="sm" className="text-sm font-bold text-brand-dark hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button 
          className="w-full rounded-2xl py-3.5 text-base font-semibold" 
          variant="primary" 
          type="submit"
          disabled={loading}
        >
          {loading ? <Loader2 className="animate-spin mr-2" size={18} /> : 'Login'}
          {!loading && <ArrowRight size={18} />}
        </Button>
      </form>

      <div className="relative flex items-center justify-center text-[11px] font-black uppercase tracking-[0.24em] text-slate-400 py-2">
        <div className="absolute inset-x-0 top-1/2 border-t border-slate-200" />
        <span className="relative bg-white px-3 font-bold">OR</span>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="w-full justify-center rounded-2xl border-slate-200 bg-white py-3.5 text-sm font-semibold shadow-sm hover:border-brand-accent/25 hover:bg-brand-accent/5 transition-all"
      >
        <GoogleIcon />
        Continue with Google
      </Button>

      <p className="text-center text-sm text-slate-500">
        Don&apos;t have an account?{' '}
        <Link to="/signup" className="font-bold text-brand-dark hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
};

export default LoginPage;

