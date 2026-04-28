import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Phone, Sparkles, User, AlertCircle, Loader2 } from 'lucide-react';
import InputField from '../components/InputField';
import Button from '../components/Button';
import GoogleIcon from '../components/GoogleIcon';
import { auth, googleProvider, signInWithPopup, createUserWithEmailAndPassword, db, doc, setDoc, sendEmailVerification } from '../firebase';

const SignupPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    const { fullName, phone, email, password, confirmPassword } = formData;

    if (!fullName || !email || !password) {
      setError('Name, email and password are required.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Send verification email using Firebase (now uses your custom SMTP)
      try {
        await sendEmailVerification(user);
      } catch (mailError) {
        console.error("Verification Mail Error:", mailError);
      }

      // Store extra user data in Firestore
      await setDoc(doc(db, "users", user.uid), {
        fullName,
        phone,
        email,
        photoURL: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150",
        isVerified: false,
        createdAt: new Date().toISOString()
      });

      setSuccess(true);
      // Wait 5 seconds and redirect to login
      setTimeout(() => navigate('/login'), 5000);
    } catch (err) {
      console.error("Signup Error:", err);
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already in use. Please try logging in or use a different email.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters.');
      } else if (err.code === 'auth/invalid-email') {
        setError('The email address is not valid.');
      } else {
        setError('Failed to create account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Store google user data if it doesn't exist
      await setDoc(doc(db, "users", user.uid), {
        fullName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        isVerified: user.emailVerified,
        createdAt: new Date().toISOString()
      }, { merge: true });

      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError('Failed to sign up with Google.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="space-y-6 text-center py-10">
        <div className="auth-pill mx-auto bg-emerald-50 text-emerald-600 border-emerald-100">
          <Sparkles size={14} />
          Account Created
        </div>
        <h2 className="text-3xl font-black text-brand-dark">Check your email</h2>
        <p className="text-slate-500 leading-relaxed max-w-sm mx-auto">
          We&apos;ve sent a verification link to <strong>{formData.email}</strong>. Please verify your email to access your sanctuary.
        </p>
        <p className="text-xs text-slate-400">Redirecting you to login in a few seconds...</p>
        <Button variant="outline" className="w-full" onClick={() => navigate('/login')}>
          Go to Login Now
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3 text-center sm:text-left">
        <div className="auth-pill mx-auto sm:mx-0">
          <Sparkles size={14} />
          Create Account
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-brand-dark leading-tight">
            Start Your Journey
          </h2>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertCircle size={18} className="shrink-0" />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSignup}>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Full name"
            placeholder="John Doe"
            icon={User}
            autoComplete="name"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
          />
          <InputField
            label="Phone number"
            placeholder="+1 (555) 000-0000"
            icon={Phone}
            type="tel"
            autoComplete="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
          />
        </div>

        <InputField
          label="Email address"
          placeholder="name@example.com"
          icon={Mail}
          type="email"
          autoComplete="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Password"
            placeholder="Min 8 characters"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            name="password"
            value={formData.password}
            onChange={handleChange}
          />
          <InputField
            label="Confirm password"
            placeholder="Repeat password"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
          />
        </div>

        <label
          htmlFor="terms"
          className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm leading-relaxed text-slate-500 cursor-pointer hover:bg-slate-100 transition-colors"
        >
          <input
            type="checkbox"
            id="terms"
            required
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-accent focus:ring-brand-accent/20"
          />
          <span>
            I agree to the{' '}
            <Link to="#" className="font-bold text-brand-dark hover:underline">Terms</Link> &{' '}
            <Link to="#" className="font-bold text-brand-dark hover:underline">Privacy</Link>.
          </span>
        </label>

        <Button 
          className="w-full rounded-2xl py-3.5 text-base font-semibold" 
          variant="primary" 
          type="submit"
          disabled={loading}
        >
          {loading ? <Loader2 className="animate-spin mr-2" size={18} /> : 'Create Account'}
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
        onClick={handleGoogleSignup}
        disabled={loading}
        className="w-full justify-center rounded-2xl border-slate-200 bg-white py-3.5 text-sm font-semibold shadow-sm hover:border-brand-accent/25 hover:bg-brand-accent/5 transition-all"
      >
        <GoogleIcon />
        Continue with Google
      </Button>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-brand-dark hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
};

export default SignupPage;

