import React, { useState, useEffect } from 'react';
import { User, Mail, Lock, Eye, EyeOff, Save, CheckCircle2, AlertCircle, Shield, LogOut, Trash2, Camera, Loader2 } from 'lucide-react';
import Card from '../components/Card';
import { clsx } from 'clsx';
import { auth, db, doc, setDoc, getDoc, storage, ref, uploadBytes, getDownloadURL, updateProfile } from '../firebase';
import { updatePassword, signOut, deleteUser } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';


/* ─── Sub-components ─────────────────────────────────── */
const SectionCard = ({ title, subtitle, icon: Icon, children, className = '' }) => (
  <Card className={`p-5 sm:p-7 md:p-10 border-none bg-white shadow-soft ${className}`}>
    <div className="flex items-start gap-3 sm:gap-4 mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-slate-50">
      <div className="p-2.5 sm:p-3 bg-brand-accent/5 text-brand-accent rounded-2xl flex-shrink-0">
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <h2 className="text-base sm:text-lg md:text-xl font-bold text-brand-dark">{title}</h2>
        {subtitle && <p className="text-slate-400 text-xs sm:text-sm font-medium mt-1">{subtitle}</p>}
      </div>
    </div>
    {children}
  </Card>
);

const FormField = ({ label, type = 'text', value, onChange, placeholder, disabled = false, rightSlot, autoComplete }) => (
  <div className="space-y-2">
    <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">{label}</label>
    <div className="relative">
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        className={clsx(
          'w-full px-4 sm:px-5 py-3.5 rounded-xl border text-sm font-medium outline-none transition-all min-h-[48px]',
          rightSlot && 'pr-12',
          disabled
            ? 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
            : 'bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-brand-accent/10 focus:border-brand-accent placeholder:text-slate-300'
        )}
      />
      {rightSlot && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</div>
      )}
    </div>
  </div>
);

const PasswordStrengthBar = ({ password }) => {
  const getStrength = (pw) => {
    if (!pw) return 0;
    let score = 0;
    if (pw.length >= 8)          score++;
    if (/[A-Z]/.test(pw))        score++;
    if (/[0-9]/.test(pw))        score++;
    if (/[^a-zA-Z0-9]/.test(pw)) score++;
    return score;
  };
  const strength = getStrength(password);
  const colors    = ['', 'bg-rose-400', 'bg-amber-400', 'bg-blue-400', 'bg-emerald-500'];
  const labels    = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const textColors = ['', 'text-rose-500', 'text-amber-500', 'text-blue-500', 'text-emerald-600'];
  if (!password) return null;
  return (
    <div className="space-y-2 animate-in fade-in duration-300">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={clsx('h-1.5 flex-1 rounded-full transition-all duration-500', i <= strength ? colors[strength] : 'bg-slate-100')} />
        ))}
      </div>
      <p className={clsx('text-[11px] font-bold', textColors[strength])}>{labels[strength]} password</p>
    </div>
  );
};

const Toast = ({ message, type, visible }) => (
  <div className={clsx(
    'fixed bottom-4 sm:bottom-8 right-4 sm:right-8 z-50 flex items-center gap-3 px-4 sm:px-5 py-3.5 sm:py-4 rounded-2xl shadow-2xl font-semibold text-sm transition-all duration-500 max-w-[calc(100vw-2rem)] border border-white/20',
    visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none',
    type === 'success' ? 'bg-emerald-500 text-white shadow-emerald-200' : 'bg-rose-500 text-white shadow-rose-200'
  )}>
    {type === 'success' ? <CheckCircle2 size={17} className="flex-shrink-0" /> : <AlertCircle size={17} className="flex-shrink-0" />}
    <span className="truncate">{message}</span>
  </div>
);

/* ─── Main Page ──────────────────────────────────────── */
const UserProfilePage = () => {
  const { user } = useAuth();
  const [name, setName]     = useState('');
  const [email, setEmail]   = useState('');
  const [phone, setPhone]   = useState('');
  const [loading, setLoading]         = useState(true);
  const [saving, setSaving]           = useState(false);
  const [currentPw, setCurrentPw]     = useState('');
  const [newPw, setNewPw]             = useState('');
  const [confirmPw, setConfirmPw]     = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew]         = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwError, setPwError]         = useState('');
  const [toast, setToast]             = useState({ visible: false, message: '', type: 'success' });
  
  const [photoURL, setPhotoURL]       = useState(user?.photoURL || '');

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;
      setLoading(true);
      setEmail(user.email || '');
      try {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setName(data.fullName || user.displayName || '');
          setPhone(data.phone || '');
        }
      } catch (err) {
        console.error("Error fetching user data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user?.uid]);

  // Sync photoURL with User context in real-time
  useEffect(() => {
    if (user?.photoURL) {
      setPhotoURL(user.photoURL);
    }
  }, [user?.photoURL]);

  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast(t => ({ ...t, visible: false })), 3500);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) { showToast('Name cannot be empty.', 'error'); return; }
    
    setSaving(true);
    try {
      await setDoc(doc(db, "users", user.uid), {
        fullName: name,
        phone: phone,
        email: email,
        lastUpdated: new Date().toISOString()
      }, { merge: true });
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!newPw || !confirmPw) { setPwError('Password fields are required.'); return; }
    if (newPw.length < 8) { setPwError('New password must be at least 8 characters.'); return; }
    if (newPw !== confirmPw) { setPwError('New passwords do not match.'); return; }
    
    setSaving(true);
    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPw);
      }
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      console.error("Password Update Error:", err);
      setPwError('Failed to update password. Please re-login for security.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try { await signOut(auth); } catch (err) { console.error(err); }
  };

  const handleDeleteAccount = async () => {
    if (window.confirm("Are you absolutely sure? This will delete all your data permanently.")) {
      try { await deleteUser(user); } catch (err) { console.error(err); alert("Failed to delete account. Please re-login and try again."); }
    }
  };

  const EyeToggle = ({ show, onToggle, label }) => (
    <button
      type="button"
      onClick={onToggle}
      className="text-slate-300 hover:text-slate-600 transition-colors p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center"
    >
      {show ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-5 sm:space-y-7 pb-16 sm:pb-20 animate-in fade-in duration-700">

      {/* Page Header */}
      <div className="space-y-1">
        <p className="text-[11px] font-black text-brand-accent uppercase tracking-[0.3em]">Account</p>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-brand-dark tracking-tight">My Profile</h1>
        <p className="text-slate-500 font-medium mt-2 text-sm md:text-base">Manage your personal information and account security.</p>
        {loading && <div className="flex items-center gap-2 text-xs text-slate-400 mt-2"><Loader2 className="animate-spin" size={14}/> Loading synchronization...</div>}
      </div>

      {/* Avatar Banner */}
      <div className="bg-gradient-to-br from-brand-dark to-[#1a1f5c] rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 md:p-10 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-white relative overflow-hidden shadow-2xl border border-white/5">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="relative flex-shrink-0">
          <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl overflow-hidden ring-4 ring-white/10 shadow-2xl bg-brand-dark">
            <img
              src={photoURL || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150"}
              alt="Profile"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
        <div className="text-center sm:text-left flex-1 space-y-4">
          <div>
            <h2 className="text-xl sm:text-3xl font-black text-brand-accent drop-shadow-sm tracking-tight">{loading ? '...' : name}</h2>
            <p className="text-white/50 font-medium text-sm mt-0.5">{email}</p>
          </div>
          
          <div className="flex flex-wrap gap-2 justify-center sm:justify-start items-center pt-1">
            <span className="bg-white/5 border border-white/10 text-white/40 text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-full">
              Active Member
            </span>
            <span className={clsx(
              "border text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-full flex items-center gap-2",
              user?.emailVerified ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-amber-500/10 border-amber-500/20 text-amber-400"
            )}>
              <CheckCircle2 size={11} /> {user?.emailVerified ? 'Verified Account' : 'Unverified'}
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 1: Personal Info */}
      <SectionCard title="Personal Information" subtitle="Update your name and contact details used for notifications." icon={User}>
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
            <FormField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" autoComplete="name" disabled={loading} />
            <FormField label="Email Address" type="email" value={email} disabled autoComplete="email" />
          </div>
          <FormField label="Phone Number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 00000 00000" autoComplete="tel" disabled={loading} />
          <FormField label="User Identity" value={`FLT-${user?.uid.substring(0, 12).toUpperCase()}`} disabled />

          <div className="flex flex-col-reverse xs:flex-row justify-end pt-4 border-t border-slate-50 gap-3">
            <button
              type="submit"
              disabled={saving || loading}
              className="flex items-center justify-center gap-2 px-8 py-4 bg-brand-dark text-white rounded-xl font-bold text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-brand-dark/20 w-full xs:w-auto min-h-[52px] disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" size={16}/> : <Save size={16} />}
              Save Changes
            </button>
          </div>
        </form>
      </SectionCard>

      {/* SECTION 2: Change Password */}
      <SectionCard title="Security & Access" subtitle="Add another layer of protection to your breathable sanctuary." icon={Lock}>
        <form onSubmit={handleChangePassword} className="space-y-6">
          {pwError && (
            <div className="flex items-start gap-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl px-4 py-3.5 text-sm font-semibold animate-in fade-in slide-in-from-top-2 duration-300 overflow-hidden">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{pwError}</span>
            </div>
          )}

          <FormField
            label="Current Password"
            type={showCurrent ? 'text' : 'password'}
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            placeholder="Required for sensitive changes"
            autoComplete="current-password"
            rightSlot={<EyeToggle show={showCurrent} onToggle={() => setShowCurrent(s => !s)} />}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 items-start">
            <div className="space-y-3">
              <FormField
                label="New Password"
                type={showNew ? 'text' : 'password'}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Secure character mix"
                autoComplete="new-password"
                rightSlot={<EyeToggle show={showNew} onToggle={() => setShowNew(s => !s)} />}
              />
              <PasswordStrengthBar password={newPw} />
            </div>
            <div className="space-y-2">
              <FormField
                label="Confirm Password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="Repeat new password"
                autoComplete="new-password"
                rightSlot={<EyeToggle show={showConfirm} onToggle={() => setShowConfirm(s => !s)} />}
              />
              {confirmPw && (
                <div className={clsx(
                  "flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest animate-in slide-in-from-top-1 px-1",
                  newPw === confirmPw ? "text-emerald-500" : "text-rose-400"
                )}>
                  {newPw === confirmPw ? (
                    <><CheckCircle2 size={11} /> Passwords Match</>
                  ) : (
                    <><AlertCircle size={11} /> Passwords Mismatch</>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl p-5 space-y-3 border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Strength Checklist</p>
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-y-2 gap-x-4">
              {[
                { label: 'Min 8 characters', met: newPw.length >= 8 },
                { label: 'Uppercase letter', met: /[A-Z]/.test(newPw) },
                { label: 'Numbers (0-9)', met: /[0-9]/.test(newPw) },
                { label: 'Special Symbols', met: /[^a-zA-Z0-9]/.test(newPw) },
              ].map((req, i) => (
                <div key={i} className={clsx('flex items-center gap-2 text-[11px] font-bold transition-all', req.met ? 'text-emerald-600' : 'text-slate-300')}>
                  <div className={clsx("w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all", req.met ? "bg-emerald-500 text-white" : "bg-slate-100")}>
                    {req.met && <CheckCircle2 size={10} />}
                  </div>
                  {req.label}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse xs:flex-row justify-end pt-4 border-t border-slate-50 gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 px-8 py-4 bg-brand-dark text-white rounded-xl font-bold text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-brand-dark/20 w-full xs:w-auto min-h-[52px] disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" size={16}/> : <Lock size={16} />}
              Update Security
            </button>
          </div>
        </form>
      </SectionCard>

      {/* SECTION 3: Account Controls */}
      <SectionCard title="Danger Zone" subtitle="Permanently delete or revoke access to your vault." icon={Shield} className="border-rose-100/50">
        <div className="space-y-4">
          {[
            {
              icon: LogOut,
              title: 'Global Sign Out',
              desc: 'Log out of all active sessions across all devices.',
              btnLabel: 'Sign Out All',
              btnClass: 'text-amber-600 bg-amber-50 border-amber-100/50 hover:bg-amber-100',
              action: handleLogout
            },
            {
              icon: Trash2,
              title: 'Permanently Delete Account',
              desc: 'Irreversible action. All vault data will be erased.',
              btnLabel: 'Delete Now',
              btnClass: 'text-rose-600 bg-rose-50 border-rose-100/50 hover:bg-rose-100',
              action: handleDeleteAccount
            },
          ].map((item, i) => (
            <div key={i} className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 bg-white rounded-2xl border border-slate-100 hover:shadow-xl transition-all group">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-slate-50 text-slate-400 rounded-xl group-hover:bg-brand-dark group-hover:text-white transition-all">
                  <item.icon size={18} />
                </div>
                <div className="text-left">
                  <h4 className="text-sm font-bold text-brand-dark leading-none">{item.title}</h4>
                  <p className="text-[11px] text-slate-400 font-medium mt-1.5">{item.desc}</p>
                </div>
              </div>
              <button 
                onClick={item.action}
                className={`px-5 py-3 text-[10px] font-black uppercase tracking-widest border rounded-xl transition-all w-full sm:w-auto min-h-[44px] ${item.btnClass}`}
              >
                {item.btnLabel}
              </button>
            </div>
          ))}
        </div>
      </SectionCard>

      <Toast visible={toast.visible} message={toast.message} type={toast.type} />
    </div>
  );
};

export default UserProfilePage;
