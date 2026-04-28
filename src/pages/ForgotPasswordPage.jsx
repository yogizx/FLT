import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, ShieldCheck, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import InputField from '../components/InputField';
import Button from '../components/Button';
import { sendPasswordResetEmail, auth } from '../firebase';

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess(true);
    } catch (err) {
      console.error(err);
      setError('Failed to send reset email. Make sure the email is correct.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="space-y-6 text-center py-10">
        <div className="auth-pill mx-auto bg-emerald-50 text-emerald-600 border-emerald-100">
          <CheckCircle2 size={14} />
          Reset Email Sent
        </div>
        <h2 className="text-3xl font-black text-brand-dark leading-tight">Check your inbox</h2>
        <p className="text-slate-500 leading-relaxed max-w-sm mx-auto">
          We&apos;ve sent password reset instructions to <strong>{email}</strong>.
        </p>
        <div className="pt-4">
          <Link to="/login" className="text-sm font-bold text-brand-dark hover:underline flex items-center justify-center gap-2">
            <ArrowLeft size={16} /> Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4 text-center sm:text-left">
        <div className="auth-pill mx-auto sm:mx-0">
          <ShieldCheck size={14} />
          Account Security
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-brand-dark leading-tight">
            Reset Password
          </h2>
          <p className="text-sm text-slate-500">
            Enter your email and we&apos;ll send you a link to get back into your account.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertCircle size={18} className="shrink-0" />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      <form className="space-y-6" onSubmit={handleReset}>
        <InputField
          label="Email address"
          placeholder="name@company.com"
          icon={Mail}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Button 
          className="w-full rounded-2xl py-3.5 text-base font-semibold" 
          variant="primary" 
          type="submit"
          disabled={loading}
        >
          {loading ? <Loader2 className="animate-spin mr-2" size={18} /> : 'Send Reset Link'}
        </Button>
      </form>

      <div className="text-center">
        <Link to="/login" className="text-sm font-bold text-slate-500 hover:text-brand-dark flex items-center justify-center gap-2">
          <ArrowLeft size={16} /> Back to Login
        </Link>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
