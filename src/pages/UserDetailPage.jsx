import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, Heart, Zap, Mail, Phone, Calendar, Shield, MessageSquare, Target, CheckCircle2, Loader2, Globe, Sparkles } from 'lucide-react';
import Card from '../components/Card';
import { db, doc, getDoc, setDoc, runTransaction } from '../firebase';
import { clsx } from 'clsx';
import {
  createEmptyMonthlyFormData,
  normalizeMonthlyFormData,
  getMonthKey,
  getMonthLabelFromKey,
  getMonthKeyFromDateString,
  createMonthlyArchiveRecord,
  sortMonthlyReports,
  hasMonthlyContent
} from '../utils/monthlyData';
import { syncMonthlyReportsFromServer } from '../utils/monthlyReportsApi';

/* ── UI HELPERS (Defined first for stability) ──────────── */

const ActivitySlot = ({ label, content }) => (
  <div className="space-y-3">
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 text-xs font-bold text-slate-600 leading-relaxed shadow-sm min-h-[80px]">
      {content || "No data provided yet."}
    </div>
  </div>
);

const BeliefCard = ({ num, label, content }) => (
  <Card className="p-6 border-none bg-white shadow-soft rounded-[1.5rem] space-y-3 hover:border-indigo-100 items-start transition-all border border-transparent border-dashed">
    <p className="text-indigo-600 font-black text-xs tracking-tighter">{num}. {label}</p>
    <p className="text-slate-600 text-[13px] font-medium leading-normal">{content || "Not yet explored."}</p>
  </Card>
);

const BulletItem = ({ text }) => (
  <li className="flex items-start gap-3 text-slate-500 text-sm font-medium">
    <div className="w-1.5 h-1.5 rounded-full bg-indigo-200 mt-1.5 flex-shrink-0" />
    <span>{text}</span>
  </li>
);

const ContactItem = ({ name, role, icon: Icon }) => (
  <div className="bg-white rounded-xl p-4 flex items-center justify-between border border-white/20 shadow-sm">
    <div className="min-w-0">
      <h5 className="text-[13px] font-black text-brand-dark leading-none truncate">{name || "Unnamed Contact"}</h5>
      <p className="text-[10px] text-slate-400 font-bold mt-1.5 truncate">{role || "Support Role"}</p>
    </div>
    <div className="text-slate-300 flex-shrink-0 ml-2">
      <Icon size={14} />
    </div>
  </div>
);

/* ── MAIN COMPONENT ────────────────────────────────────── */

const UserDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [memberData, setMemberData] = useState(createEmptyMonthlyFormData());
  const [monthlyReports, setMonthlyReports] = useState([]);
  const [activeMonthLabel, setActiveMonthLabel] = useState(getMonthLabelFromKey(getMonthKey()));
  const [loading, setLoading] = useState(true);
  const [themeText, setThemeText] = useState('');
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  const ensureMonthlyDocumentStateClient = async (uid) => {
    const now = new Date();
    const currentMonthKey = getMonthKey(now);
    const currentMonthLabel = getMonthLabelFromKey(currentMonthKey);
    const userDataRef = doc(db, 'userData', uid);

    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(userDataRef);
      const emptyData = createEmptyMonthlyFormData();

      if (!snapshot.exists()) {
        transaction.set(userDataRef, {
          ...emptyData,
          activeMonthKey: currentMonthKey,
          activeMonthLabel: currentMonthLabel,
          monthlyReports: [],
          lastUpdated: now.toISOString()
        }, { merge: true });
        return;
      }

      const data = snapshot.data() || {};
      const savedMonthKey = data.activeMonthKey || getMonthKeyFromDateString(data.lastUpdated) || currentMonthKey;

      if (savedMonthKey === currentMonthKey) {
        transaction.set(userDataRef, {
          activeMonthKey: currentMonthKey,
          activeMonthLabel: currentMonthLabel
        }, { merge: true });
        return;
      }

      const normalizedCurrentData = normalizeMonthlyFormData(data);
      const existingReports = Array.isArray(data.monthlyReports) ? data.monthlyReports : [];
      const reportsWithoutCurrent = existingReports.filter((report) => report?.monthKey !== savedMonthKey);
      const shouldArchive = hasMonthlyContent(normalizedCurrentData);
      const archivedRecord = createMonthlyArchiveRecord(normalizedCurrentData, savedMonthKey);
      const nextMonthlyReports = shouldArchive
        ? sortMonthlyReports([archivedRecord, ...reportsWithoutCurrent])
        : sortMonthlyReports(reportsWithoutCurrent);

      transaction.set(userDataRef, {
        ...emptyData,
        activeMonthKey: currentMonthKey,
        activeMonthLabel: currentMonthLabel,
        monthlyReports: nextMonthlyReports,
        lastUpdated: now.toISOString(),
        isSubmitted: false
      }, { merge: true });
    });
  };

  useEffect(() => {
    const fetchUser = async () => {
      try {
        let syncPayload = null;
        try {
          syncPayload = await syncMonthlyReportsFromServer(id);
        } catch (serverError) {
          console.warn('Backend monthly sync unavailable in admin page, using Firestore fallback.', serverError);
          await ensureMonthlyDocumentStateClient(id);
        }

        const userDoc = await getDoc(doc(db, "users", id));
        const dataDoc = await getDoc(doc(db, "userData", id));
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const dashboardData = dataDoc.exists() ? dataDoc.data() : {};
          const currentData = syncPayload?.currentData || dashboardData;
          const archiveData = syncPayload?.monthlyReports || dashboardData.monthlyReports || [];
          const resolvedMonthLabel = syncPayload?.activeMonthLabel
            || dashboardData.activeMonthLabel
            || getMonthLabelFromKey(dashboardData.activeMonthKey || getMonthKey());

          setUser({ id: userDoc.id, ...userData });
          setMemberData(normalizeMonthlyFormData(currentData));
          setMonthlyReports(sortMonthlyReports(Array.isArray(archiveData) ? archiveData : []));
          setActiveMonthLabel(resolvedMonthLabel);

          // Priority to userData theme, fallback to profile theme
          setThemeText(currentData.monthlyTheme || userData.monthlyTheme || "Cultivating Mindfulness & Inner Stillness in Daily Tasks");
        }
      } catch (err) {
        console.error("Error fetching member details:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [id]);

  const handleSaveTheme = async () => {
    if (!id) return;
    setIsSavingTheme(true);
    try {
      // Save to both collections for guaranteed sync
      const themeData = { monthlyTheme: themeText };
      
      await Promise.all([
        setDoc(doc(db, "users", id), themeData, { merge: true }),
        setDoc(doc(db, "userData", id), themeData, { merge: true })
      ]);

      setToast({ visible: true, message: 'Monthly Theme Synchronized Successfully!', type: 'success' });
      setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
    } catch (err) {
      console.error("Error saving theme:", err);
      setToast({ visible: true, message: 'Failed to sync theme.', type: 'error' });
    } finally {
      setIsSavingTheme(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4">
      <Loader2 className="w-10 h-10 text-brand-accent animate-spin" />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Accessing Member Vault...</p>
    </div>
  );

  if (!user) return (
    <div className="p-20 text-center space-y-4">
      <h3 className="text-xl font-black text-slate-300 uppercase tracking-widest">Member Not Found</h3>
      <button onClick={() => navigate('/admin/users')} className="text-brand-accent font-bold hover:underline">Return to User List</button>
    </div>
  );

  const beliefQuestions = [
    "Identify 'stuck' areas", "Emotional feelings", "Physical sensations", 
    "Past experiences", "Core limiting belief", "Origins of belief", 
    "Cost of belief", "Life without belief", "New empowering belief"
  ];

  return (
    <>
      <div className="max-w-6xl mx-auto space-y-10 pb-20 animate-in fade-in duration-700">
        
        {/* HEADER SECTION */}
        <div className="flex items-start justify-between">
          <div className="space-y-4">
            <button 
              onClick={() => navigate('/admin/users')}
              className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-brand-accent transition-colors"
            >
              <ChevronLeft size={14} /> Back to Members
            </button>
            <div className="space-y-1">
              <h1 className="text-4xl font-black text-brand-dark tracking-tight leading-none">{user.fullName || 'Member Profile'}</h1>
              <p className="text-slate-500 font-medium whitespace-nowrap">User Profile & Monthly Reflection Data</p>
            </div>
          </div>
          <div className="h-16 w-16 rounded-full overflow-hidden ring-4 ring-slate-100 shadow-xl bg-brand-dark flex items-center justify-center text-white font-black flex-shrink-0">
            {user.photoURL ? (
                <img src={user.photoURL} className="h-full w-full object-cover" alt="" />
            ) : (
                <span className="text-xl">{(user.fullName || 'M').charAt(0).toUpperCase()}</span>
            )}
          </div>
        </div>

        {/* TOP GRID: Theme and Life Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Theme of the Month */}
          <Card className="lg:col-span-4 p-8 border-none bg-white shadow-soft rounded-[2.5rem] flex flex-col h-full border-2 border-transparent focus-within:border-brand-accent/20 transition-all">
            <div className="flex items-start gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-brand-accent/10 flex items-center justify-center text-brand-accent">
                <Sparkles size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-brand-dark tracking-tight">Theme of the Month</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Active Focus</p>
              </div>
            </div>
            
            <textarea 
              value={themeText}
              onChange={(e) => setThemeText(e.target.value)}
              className="flex-1 bg-slate-50 rounded-3xl p-6 border border-slate-100 mb-8 font-medium text-slate-700 leading-relaxed outline-none focus:bg-white focus:ring-4 focus:ring-brand-accent/5 transition-all resize-none min-h-[160px] text-sm"
              placeholder="Enter monthly theme..."
            />

            <button 
              onClick={handleSaveTheme}
              disabled={isSavingTheme}
              className="w-full bg-brand-dark text-white font-black uppercase text-[10px] tracking-[0.2em] py-5 rounded-2xl flex items-center justify-center gap-2 hover:scale-105 transition-all shadow-xl shadow-brand-dark/20 disabled:opacity-50"
            >
              {isSavingTheme ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {isSavingTheme ? 'Saving...' : 'Save Theme'}
            </button>
          </Card>

          {/* Life Balancing Activity - Map to Drainers/Nurturers */}
          <Card className="lg:col-span-8 p-10 border-none bg-white shadow-soft rounded-[2.5rem]">
            <div className="flex items-center gap-4 mb-10">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
                <Globe size={24} />
              </div>
              <h3 className="text-2xl font-bold text-brand-dark tracking-tight">Energy Audit Summary</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
               <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-2">
                    <Zap size={14} /> Top 3 Energy Drainers
                  </h4>
                  <div className="space-y-2">
                    {(memberData?.drainers || []).filter(v => v.trim()).slice(0, 3).map((v, i) => (
                      <div key={i} className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl text-xs font-bold text-rose-700 leading-tight">
                        {v}
                      </div>
                    ))}
                    {!(memberData?.drainers?.filter(v => v.trim()).length > 0) && (
                      <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-xs font-medium text-slate-400">No drainers identified yet.</div>
                    )}
                  </div>
               </div>
               <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                    <Heart size={14} /> Top 3 Energy Nurturers
                  </h4>
                  <div className="space-y-2">
                    {(memberData?.nurturers || []).filter(v => v.trim()).slice(0, 3).map((v, i) => (
                      <div key={i} className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl text-xs font-bold text-emerald-700 leading-tight">
                        {v}
                      </div>
                    ))}
                    {!(memberData?.nurturers?.filter(v => v.trim()).length > 0) && (
                      <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-xs font-medium text-slate-400">No nurturers identified yet.</div>
                    )}
                  </div>
               </div>
            </div>
          </Card>
        </div>

        {/* LIMITING BELIEF EXERCISE (9 CARDS) - Map to limitingBeliefs array */}
        <div className="space-y-8 relative z-0">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-brand-accent/10 flex items-center justify-center text-brand-accent">
               <Shield size={20} />
             </div>
             <h3 className="text-2xl font-bold text-brand-dark tracking-tight">Limiting Belief Exercise</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {beliefQuestions.map((question, i) => (
               <BeliefCard 
                  key={i}
                  num={i + 1 < 10 ? `0${i+1}` : i+1} 
                  label={question} 
                  content={memberData?.limitingBeliefs?.[i]} 
               />
             ))}
          </div>
        </div>

        {/* MONTHLY PLANNING CANVAS */}
        <div className="space-y-8">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
               <Calendar size={20} />
             </div>
             <h3 className="text-2xl font-bold text-brand-dark tracking-tight">Monthly Planning Canvas</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
             {/* Gratitudes & Achievements */}
             <div className="lg:col-span-4 space-y-8">
                <Card className="p-8 border-none bg-white shadow-soft rounded-[2.5rem]">
                   <h4 className="flex items-center gap-2 text-indigo-600 font-bold mb-4">
                      <Heart size={18} fill="currentColor" /> Monthly Gratitudes
                   </h4>
                   <ul className="space-y-4 font-medium">
                      {(memberData?.gratitudes || []).filter(v => v.trim()).map((v, i) => (
                        <BulletItem key={i} text={v} />
                      ))}
                      {!(memberData?.gratitudes?.filter(v => v.trim()).length > 0) && (
                        <p className="text-xs text-slate-300">No gratitudes recorded yet.</p>
                      )}
                   </ul>
                </Card>

                <Card className="p-8 border-none bg-white shadow-soft rounded-[2.5rem]">
                   <h4 className="flex items-center gap-2 text-indigo-600 font-bold mb-4">
                      <Shield size={18} /> Top 3 Achievements
                   </h4>
                   <ul className="space-y-4 font-medium">
                      {(memberData?.achievements || []).filter(v => v.trim()).map((v, i) => (
                        <BulletItem key={i} text={v} />
                      ))}
                      {!(memberData?.achievements?.filter(v => v.trim()).length > 0) && (
                        <p className="text-xs text-slate-300">No achievements recorded yet.</p>
                      )}
                   </ul>
                </Card>
             </div>

             {/* Kindness & Transformation */}
             <div className="lg:col-span-4 space-y-8 self-start">
                <Card className="p-8 border-none bg-white shadow-soft rounded-[2.5rem] flex flex-col">
                   <h4 className="flex items-center gap-2 text-indigo-600 font-bold mb-4">
                      <Sparkles size={18} /> Act of Kindness
                   </h4>
                   <p className="text-slate-500 text-sm font-medium leading-relaxed flex-1 italic break-words">
                      {memberData?.kindness ? `"${memberData.kindness}"` : "The member hasn't recorded their act of kindness for this month yet."}
                   </p>
                </Card>

                <Card className="p-8 border-none bg-white shadow-soft rounded-[2.5rem]">
                   <h4 className="flex items-center gap-2 text-indigo-600 font-bold mb-4">
                      <Zap size={18} /> Thought Transformation
                   </h4>
                   <div className="space-y-6">
                      {(memberData?.thoughtTransformation || []).filter(v => (v?.old || '').trim() || (v?.new || '').trim()).map((thought, i) => (
                        <div key={i} className="space-y-2">
                           <p className="text-slate-400 line-through italic text-xs break-words">{thought.old || '...'}</p>
                           <p className="text-indigo-600 font-black text-sm break-words">{thought.new || '...'}</p>
                        </div>
                      ))}
                      {!(memberData?.thoughtTransformation?.filter(v => (v?.old || '').trim() || (v?.new || '').trim()).length > 0) && (
                        <p className="text-xs text-slate-300">No thought transformations recorded yet.</p>
                      )}
                   </div>
                </Card>
             </div>

             {/* Help Contacts */}
             <Card className="lg:col-span-4 p-8 border-none bg-slate-50 shadow-soft rounded-[2.5rem] space-y-6">
                <h4 className="flex items-center gap-2 text-brand-dark font-black uppercase text-[10px] tracking-[0.2em] mb-2 opacity-50">
                   <MessageSquare size={14} /> Help Contacts
                </h4>
                
                <div className="space-y-4">
                   {(memberData?.helpContacts || []).filter(v => (v?.name || '').trim()).map((contact, i) => (
                     <ContactItem 
                        key={i}
                        name={contact.name} 
                        role={contact.reason} 
                        icon={Shield} 
                     />
                   ))}
                   {!(memberData?.helpContacts?.filter(v => (v?.name || '').trim()).length > 0) && (
                      <p className="text-xs text-slate-300">No support contacts listed.</p>
                   )}
                </div>

                <div className="mt-8 rounded-2xl overflow-hidden aspect-video relative group border border-white">
                  <img 
                    src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&q=80&w=400" 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    alt="Nature"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                </div>
             </Card>
          </div>
        </div>

        {/* MONTHLY REPORT ARCHIVE (READ-ONLY) */}
        <div className="space-y-8 relative z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-accent/10 flex items-center justify-center text-brand-accent">
              <Calendar size={20} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-brand-dark tracking-tight">Monthly Report Archive</h3>
              <p className="text-xs text-slate-400 font-medium mt-1">Locked historical records (admin and user can view only).</p>
            </div>
          </div>

          <Card className="p-6 border-none bg-white shadow-soft rounded-[2rem]">
            <p className="text-[10px] font-black text-brand-accent uppercase tracking-widest">Current Editable Month</p>
            <p className="text-xl font-black text-brand-dark mt-1">{activeMonthLabel}</p>
          </Card>

          {monthlyReports.length === 0 && (
            <Card className="p-8 border-none bg-white shadow-soft rounded-[2rem] text-center">
              <h4 className="text-lg font-bold text-brand-dark">No archived month available yet.</h4>
              <p className="text-xs text-slate-400 mt-2">When the month changes, this user&apos;s completed data will appear here automatically.</p>
            </Card>
          )}

          <div className="space-y-5">
            {monthlyReports.map((report) => {
              const reportData = normalizeMonthlyFormData(report);
              const drainers = reportData.drainers.filter((item) => item.trim());
              const nurturers = reportData.nurturers.filter((item) => item.trim());
              const gratitudes = reportData.gratitudes.filter((item) => item.trim());
              const achievements = reportData.achievements.filter((item) => item.trim());
              const transformedThoughts = reportData.thoughtTransformation.filter((item) => item.old.trim() || item.new.trim());
              const helpContacts = reportData.helpContacts.filter((item) => item.name.trim() || item.reason.trim() || item.deadline.trim());

              return (
                <Card key={report.monthKey} className="p-6 border-none bg-white shadow-soft rounded-[2rem] space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-xl font-bold text-brand-dark">{report.monthLabel || getMonthLabelFromKey(report.monthKey)}</h4>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl">
                      Locked
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 max-h-[520px] overflow-y-auto custom-scrollbar">
                      <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Life Balance</p>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Energy Drainers</p>
                        {drainers.length > 0 ? (
                          <ul className="space-y-1.5">
                            {drainers.map((item, index) => (
                              <li key={`dr-${index}`} className="text-xs text-slate-600 font-medium">{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">No entries.</p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Energy Nurturers</p>
                        {nurturers.length > 0 ? (
                          <ul className="space-y-1.5">
                            {nurturers.map((item, index) => (
                              <li key={`nu-${index}`} className="text-xs text-slate-600 font-medium">{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">No entries.</p>
                        )}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 max-h-[520px] overflow-y-auto custom-scrollbar">
                      <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Beliefs</p>
                      <ul className="space-y-1.5">
                        {reportData.limitingBeliefs.map((item, index) => (
                          <li key={`bl-${index}`} className="text-xs text-slate-600 font-medium">
                            <span className="font-black text-brand-dark mr-1">{index + 1}.</span>
                            {item.trim() || 'No response.'}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 max-h-[520px] overflow-y-auto custom-scrollbar">
                      <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Monthly Plan</p>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Gratitudes</p>
                        {gratitudes.length > 0 ? (
                          <ul className="space-y-1.5">
                            {gratitudes.map((item, index) => (
                              <li key={`gr-${index}`} className="text-xs text-slate-600 font-medium">{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">No entries.</p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Achievements</p>
                        {achievements.length > 0 ? (
                          <ul className="space-y-1.5">
                            {achievements.map((item, index) => (
                              <li key={`ac-${index}`} className="text-xs text-slate-600 font-medium">{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">No entries.</p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Act of Kindness</p>
                        <p className="text-xs text-slate-600 font-medium">{reportData.kindness.trim() || 'No entry.'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Thought Transformation</p>
                        {transformedThoughts.length > 0 ? (
                          <ul className="space-y-1.5">
                            {transformedThoughts.map((item, index) => (
                              <li key={`tt-${index}`} className="text-xs text-slate-600 font-medium">
                                {item.old || '...'} {'->'} {item.new || '...'}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">No entries.</p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Help Contacts</p>
                        {helpContacts.length > 0 ? (
                          <ul className="space-y-1.5">
                            {helpContacts.map((item, index) => (
                              <li key={`hc-${index}`} className="text-xs text-slate-600 font-medium">
                                <span className="font-black text-brand-dark">{item.name || 'Unnamed'}</span>
                                <span className="text-slate-400"> | </span>
                                {item.reason || 'No reason'}
                                <span className="text-slate-400"> | </span>
                                {item.deadline || 'No deadline'}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">No entries.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

      </div>

      {/* Toast Notification */}
      <div className={clsx(
        'fixed bottom-8 right-8 z-50 flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl font-bold text-sm transition-all duration-500 border border-white/20',
        toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none',
        toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
      )}>
        <CheckCircle2 size={18} />
        {toast.message}
      </div>
    </>
  );
};

export default UserDetailPage;
