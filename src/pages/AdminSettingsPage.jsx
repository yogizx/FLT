import React, { useState, useEffect } from 'react';
import Card from '../components/Card';
import Button from '../components/Button';
import { Shield, Lock, Save, CheckCircle2, AlertCircle, Loader2, Key } from 'lucide-react';
import { auth, db, doc, getDoc, setDoc } from '../firebase';
import { updatePassword } from 'firebase/auth';
import { clsx } from 'clsx';

const AdminSettingsPage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  // Security States
  const [isTwoStepEnabled, setIsTwoStepEnabled] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    const fetchSecuritySettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'system', 'security'));
        if (docSnap.exists()) {
          setIsTwoStepEnabled(docSnap.data().isTwoStepEnabled || false);
        }
      } catch (err) {
        console.error("Error fetching security settings:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSecuritySettings();
  }, []);

  const handleUpdateSecurity = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await setDoc(doc(db, 'system', 'security'), {
        isTwoStepEnabled,
        lastUpdated: new Date().toISOString()
      }, { merge: true });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving security settings:", err);
      setError('Failed to update security settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!newPassword || newPassword.length < 8) {
      setPwError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPassword);
        setNewPassword('');
        setConfirmPassword('');
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Password Update Error:", err);
      setPwError('Failed to update password. Please re-login for security.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <Loader2 className="w-10 h-10 text-brand-accent animate-spin" />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12 animate-in fade-in duration-700">
      <div>
        <p className="text-[11px] font-black text-brand-accent uppercase tracking-[0.3em]">Security Center</p>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-brand-dark tracking-tight mt-0.5">Admin Security</h1>
        <p className="text-slate-500 text-sm mt-1.5 font-medium">Protect the administrative access and platform integrity.</p>
      </div>

      {success && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 text-emerald-600 px-6 py-4 rounded-2xl animate-in slide-in-from-top-4 duration-500">
          <CheckCircle2 size={20} />
          <p className="font-bold text-sm uppercase tracking-widest leading-none">Security preferences updated!</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* 2-Step Verification Section */}
        <Card className="p-8 sm:p-10 border-none bg-white shadow-soft h-full flex flex-col">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-brand-dark mb-4 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-brand-accent/10 flex items-center justify-center text-brand-accent">
                <Shield size={20} />
              </span>
              Verification Control
            </h3>
            <p className="text-slate-400 text-sm font-medium leading-relaxed mb-8">
              Enable an additional layer of security for all administrator accounts when logging in.
            </p>

            <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100 transition-all group">
              <div>
                <h4 className="text-sm font-black text-brand-dark uppercase tracking-widest">2-Step Verification</h4>
                <p className={clsx("text-[10px] font-bold mt-1 uppercase tracking-tight", isTwoStepEnabled ? "text-emerald-500" : "text-slate-400")}>
                  {isTwoStepEnabled ? 'Currently Enabled' : 'Currently Disabled'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTwoStepEnabled(!isTwoStepEnabled)}
                disabled={saving}
                className={clsx(
                  "w-12 h-6 rounded-full relative transition-all duration-300",
                  isTwoStepEnabled ? "bg-emerald-500" : "bg-slate-200"
                )}
              >
                <div className={clsx(
                  "absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm",
                  isTwoStepEnabled ? "left-7" : "left-1"
                )} />
              </button>
            </div>
          </div>

          <div className="pt-8 mt-auto">
            <button
              onClick={handleUpdateSecurity}
              disabled={saving}
              className="w-full bg-brand-dark text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-brand-dark/90 transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" size={16}/> : <Save size={16} />}
              Update Policy
            </button>
          </div>
        </Card>

        {/* Change Password Section */}
        <Card className="p-8 sm:p-10 border-none bg-white shadow-soft">
          <h3 className="text-xl font-bold text-brand-dark mb-6 flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-brand-accent/10 flex items-center justify-center text-brand-accent">
              <Key size={20} />
            </span>
            Admin Password
          </h3>
          
          <form onSubmit={handleChangePassword} className="space-y-5">
            {pwError && (
              <div className="flex items-center gap-2 text-rose-500 text-xs font-bold uppercase tracking-tight bg-rose-50 p-3 rounded-lg border border-rose-100 italic">
                <AlertCircle size={14} /> {pwError}
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="********"
                className="w-full px-5 py-4 rounded-xl border border-slate-100 bg-slate-50/50 focus:bg-white focus:border-brand-accent outline-none transition-all font-bold text-brand-dark"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="********"
                className="w-full px-5 py-4 rounded-xl border border-slate-100 bg-slate-50/50 focus:bg-white focus:border-brand-accent outline-none transition-all font-bold text-brand-dark"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full border-2 border-brand-dark text-brand-dark font-black uppercase tracking-[0.2em] py-4 rounded-xl hover:bg-brand-dark hover:text-white transition-all disabled:opacity-50 text-[11px] mt-4"
            >
              {saving ? <Loader2 className="animate-spin mx-auto" size={16}/> : 'Change Security Key'}
            </button>
          </form>
        </Card>

      </div>
    </div>
  );
};

export default AdminSettingsPage;
