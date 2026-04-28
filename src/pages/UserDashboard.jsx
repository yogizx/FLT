import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Sparkles, Brain, Target, Calendar,
  ChevronRight, ChevronLeft, Heart, UserPlus, Zap,
  CheckCircle2, Compass, Layout, Send, FileText, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from '../components/Card';
import Button from '../components/Button';
import { clsx } from 'clsx';
import { db, doc, setDoc, onSnapshot, runTransaction } from '../firebase';
import { useAuth } from '../context/AuthContext';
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

const UserDashboard = () => {
  const { user } = useAuth();
  
  useEffect(() => {
    if (user?.monthlyTheme) {
      console.log("Dashboard: New Monthly Theme detected:", user.monthlyTheme);
    }
  }, [user?.monthlyTheme]);

  const [activeSection, setActiveSection] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [formData, setFormData] = useState(createEmptyMonthlyFormData());
  const [monthlyReports, setMonthlyReports] = useState([]);
  const [activeMonthKey, setActiveMonthKey] = useState(getMonthKey());
  const [activeMonthLabel, setActiveMonthLabel] = useState(getMonthLabelFromKey(getMonthKey()));

  const ensureMonthlyDocumentStateClient = useCallback(async (uid) => {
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
  }, []);

  const syncMonthlyWorkspace = useCallback(async (uid) => {
    try {
      const payload = await syncMonthlyReportsFromServer(uid);
      const resolvedMonthKey = payload.activeMonthKey || getMonthKey();
      setFormData(normalizeMonthlyFormData(payload.currentData || {}));
      setMonthlyReports(sortMonthlyReports(Array.isArray(payload.monthlyReports) ? payload.monthlyReports : []));
      setActiveMonthKey(resolvedMonthKey);
      setActiveMonthLabel(payload.activeMonthLabel || getMonthLabelFromKey(resolvedMonthKey));
    } catch (serverError) {
      console.warn('Backend monthly sync unavailable, falling back to Firestore transaction.', serverError);
      await ensureMonthlyDocumentStateClient(uid);
    }
  }, [ensureMonthlyDocumentStateClient]);

  // Listen to data from Firestore in real-time
  const userUid = user?.uid;
  useEffect(() => {
    if (!userUid) return;

    let unsubscribe = null;
    let isCancelled = false;
    setIsBootstrapping(true);

    const syncDashboardData = async () => {
      try {
        await syncMonthlyWorkspace(userUid);
        if (isCancelled) return;

        unsubscribe = onSnapshot(doc(db, "userData", userUid), (docSnap) => {
          if (!docSnap.exists()) {
            setFormData(createEmptyMonthlyFormData());
            setMonthlyReports([]);
            setActiveMonthKey(getMonthKey());
            setActiveMonthLabel(getMonthLabelFromKey(getMonthKey()));
            setIsBootstrapping(false);
            return;
          }

          const data = docSnap.data() || {};
          const resolvedMonthKey = data.activeMonthKey || getMonthKey();
          const resolvedMonthLabel = data.activeMonthLabel || getMonthLabelFromKey(resolvedMonthKey);

          setFormData(normalizeMonthlyFormData(data));
          setMonthlyReports(sortMonthlyReports(Array.isArray(data.monthlyReports) ? data.monthlyReports : []));
          setActiveMonthKey(resolvedMonthKey);
          setActiveMonthLabel(resolvedMonthLabel);
          setIsBootstrapping(false);
          console.log("Dashboard: Real-time update synced.");
        }, (err) => {
          console.error("Error listening to userData:", err);
          setIsBootstrapping(false);
        });
      } catch (err) {
        console.error("Error preparing monthly data:", err);
        setIsBootstrapping(false);
      }
    };

    syncDashboardData();

    return () => {
      isCancelled = true;
      console.log("Dashboard: Cleaning up sync.");
      if (unsubscribe) unsubscribe();
    };
  }, [userUid, syncMonthlyWorkspace]);

  const handleSave = async (isFinal = false) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const currentMonthKey = getMonthKey();
      const currentMonthLabel = getMonthLabelFromKey(currentMonthKey);
      const { monthlyTheme: _ignoredMonthlyTheme, ...formDataWithoutTheme } = formData;
      await setDoc(doc(db, "userData", user.uid), {
        ...formDataWithoutTheme,
        monthlyTheme: user?.monthlyTheme || formData.monthlyTheme || '',
        activeMonthKey: currentMonthKey,
        activeMonthLabel: currentMonthLabel,
        lastUpdated: new Date().toISOString(),
        isSubmitted: isFinal || formData.isSubmitted || false
      }, { merge: true });
      if (isFinal) {
        alert('All data securely synchronized with your profile.');
      }
    } catch (err) {
      console.error("Error saving data:", err);
      alert('Failed to save data. Please check your connection.');
    } finally {
      setIsSaving(false);
    }
  };


  const sections = [
    { id: 'overview',          label: 'Overview',        icon: Layout },
    { id: 'life-balance',      label: 'Life Balance',    icon: Compass },
    { id: 'limiting-beliefs',  label: 'Beliefs',         icon: Brain },
    { id: 'monthly-planning',  label: 'Monthly Plan',    icon: Calendar },
    { id: 'monthly-reports',   label: 'Monthly Reports', icon: FileText },
  ];

  const handleInputChange = useCallback((category, index, value, field = null) => {
    setFormData(prev => {
      if (field) {
        const newArray = prev[category].map((item, i) =>
          i === index ? { ...item, [field]: value } : item
        );
        return { ...prev, [category]: newArray };
      } else if (Array.isArray(prev[category])) {
        const newArray = prev[category].map((item, i) => i === index ? value : item);
        return { ...prev, [category]: newArray };
      } else {
        return { ...prev, [category]: value };
      }
    });
  }, []);

  const progress = useMemo(() => {
    const drainers = formData.drainers || [];
    const nurturers = formData.nurturers || [];
    const limitingBeliefs = formData.limitingBeliefs || [];
    const gratitudes = formData.gratitudes || [];
    const achievements = formData.achievements || [];
    const thoughtTransformation = formData.thoughtTransformation || [];
    const helpContacts = formData.helpContacts || [];

    const lb = drainers.filter(v => v?.trim?.()).length + nurturers.filter(v => v?.trim?.()).length;
    const lbel = limitingBeliefs.filter(v => v?.trim?.()).length;
    const mp =
      gratitudes.filter(v => v?.trim?.()).length +
      achievements.filter(v => v?.trim?.()).length +
      ((formData.kindness || '').trim() ? 1 : 0) +
      thoughtTransformation.reduce((a, c) => a + (c.old?.trim?.() ? 1 : 0) + (c.new?.trim?.() ? 1 : 0), 0) +
      helpContacts.reduce((a, c) => a + (c.name?.trim?.() ? 1 : 0) + (c.reason?.trim?.() ? 1 : 0) + (c.deadline?.trim?.() ? 1 : 0), 0);
    
    return {
      'life-balance':     Math.round((lb   / 40) * 100) || 0,
      'limiting-beliefs': Math.round((lbel /  9) * 100) || 0,
      'monthly-planning': Math.round((mp   / 29) * 100) || 0,
    };
  }, [formData]);

  const overallProgress = Math.round(
    (progress['life-balance'] + progress['limiting-beliefs'] + progress['monthly-planning']) / 3
  );

  const containerVariants = {
    hidden:  { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: 'easeOut' } },
    exit:    { opacity: 0, x: -20, transition: { duration: 0.3, ease: 'easeIn' } }
  };

  /* ─── Overview ─────────────────────────────────────── */
  const renderOverview = () => {
    const activeTheme = user?.monthlyTheme || formData.monthlyTheme || "Cultivating Mindfulness & Inner Stillness in Daily Tasks";

    return (
      <motion.div
        key="overview"
        variants={containerVariants}
        initial="hidden" animate="visible" exit="exit"
        className="space-y-8 sm:space-y-10"
      >
      {/* Hero banner */}
      <div 
        key={`${user?.monthlyTheme}-${formData.monthlyTheme}`}
        className="relative rounded-2xl sm:rounded-[2rem] overflow-hidden bg-gradient-to-br from-[#1a237e] to-[#4f46e5] p-6 sm:p-10 md:p-14 text-white shadow-2xl"
      >
        <div className="absolute top-0 right-0 h-full w-1/2 bg-white/10 backdrop-blur-3xl rounded-l-full translate-x-1/4 pointer-events-none" />
        <div className="relative z-10 space-y-4 sm:space-y-5">
          <div className="flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 backdrop-blur-sm px-3 py-1.5 rounded-full w-fit">
            <Sparkles className="text-amber-400 flex-shrink-0" size={13} />
            <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.25em] text-amber-200">Current Theme</p>
          </div>
          <h1 className="dashboard-heading text-xl sm:text-3xl md:text-4xl lg:text-5xl leading-tight max-w-2xl text-white drop-shadow-lg">
            {activeTheme}
          </h1>
          <p className="text-white/80 text-sm sm:text-base max-w-xl font-medium leading-relaxed">
            { (activeTheme)
              ? "Your sanctuary focus has been updated. Align your daily actions with this month's guided theme."
              : "Welcome back. This month, we focus on identifying energy leaks and reinforcing your internal sanctuary through guided reflection."}
          </p>
        </div>
      </div>

      {/* Section cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {sections.filter((section) => ['life-balance', 'limiting-beliefs', 'monthly-planning'].includes(section.id)).map((section, idx) => (
          <Card
            key={section.id}
            className="p-5 sm:p-6 md:p-8 border-none bg-white shadow-soft hover:shadow-xl hover:-translate-y-1 transition-all group overflow-hidden relative cursor-pointer"
            onClick={() => setActiveSection(sections.findIndex(s => s.id === section.id))}
          >
            <div className="flex flex-col h-full justify-between gap-6 relative z-10">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-brand-accent/5 text-brand-accent rounded-2xl group-hover:bg-brand-accent group-hover:text-white transition-all duration-500">
                  <section.icon size={22} />
                </div>
                <span className={clsx(
                  'text-2xl font-black transition-colors duration-500',
                  progress[section.id] === 100 ? 'text-emerald-500' : 'text-slate-100 group-hover:text-brand-accent/20'
                )}>
                  {progress[section.id]}%
                </span>
              </div>
              <div>
                <h3 className="dashboard-heading text-base sm:text-lg text-brand-dark mb-1">{section.label}</h3>
                <p className="text-xs text-slate-400 font-medium">
                  {progress[section.id] === 100 ? 'Section complete' : 'Continue your progress'}
                </p>
              </div>
              <div className="space-y-3">
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <motion.div
                    className="bg-brand-accent h-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress[section.id]}%` }}
                    transition={{ duration: 1, ease: 'easeOut', delay: 0.5 + idx * 0.1 }}
                  />
                </div>
                <div className="flex items-center justify-between text-brand-accent font-bold text-[10px] uppercase tracking-widest">
                  <span>Open Section</span>
                  <ChevronRight size={14} />
                </div>
              </div>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] text-brand-dark transition-transform duration-700 group-hover:scale-125 group-hover:-rotate-12 pointer-events-none">
              <section.icon size={100} />
            </div>
          </Card>
        ))}
        <Card
          className="p-5 sm:p-6 md:p-8 border-none bg-white shadow-soft hover:shadow-xl hover:-translate-y-1 transition-all group overflow-hidden relative cursor-pointer"
          onClick={() => setActiveSection(sections.findIndex((s) => s.id === 'monthly-reports'))}
        >
          <div className="flex flex-col h-full justify-between gap-6 relative z-10">
            <div className="flex items-center justify-between">
              <div className="p-3 bg-brand-accent/5 text-brand-accent rounded-2xl group-hover:bg-brand-accent group-hover:text-white transition-all duration-500">
                <FileText size={22} />
              </div>
              <span className="text-2xl font-black transition-colors duration-500 text-brand-accent/70">
                {monthlyReports.length}
              </span>
            </div>
            <div>
              <h3 className="dashboard-heading text-base sm:text-lg text-brand-dark mb-1">Monthly Reports</h3>
              <p className="text-xs text-slate-400 font-medium">
                Browse past months in read-only mode
              </p>
            </div>
            <div className="flex items-center justify-between text-brand-accent font-bold text-[10px] uppercase tracking-widest">
              <span>Open Archive</span>
              <ChevronRight size={14} />
            </div>
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-[0.03] text-brand-dark transition-transform duration-700 group-hover:scale-125 group-hover:-rotate-12 pointer-events-none">
            <FileText size={100} />
          </div>
        </Card>
      </div>
      </motion.div>
    );
  };

  /* ─── Life Balance ──────────────────────────────────── */
  const renderLifeBalance = () => (
    <motion.div
      key="life-balance"
      variants={containerVariants}
      initial="hidden" animate="visible" exit="exit"
      className="space-y-6 sm:space-y-8"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="dashboard-heading text-xl sm:text-2xl md:text-3xl text-brand-dark">Life Balance Inquiry</h2>
          <p className="dashboard-subheading mt-1 text-sm">Audit your energy across 40 distinct points of connection.</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 bg-white p-2 rounded-2xl shadow-soft border border-slate-100 self-start md:self-auto">
          <div className="px-3 py-2 bg-rose-50 rounded-xl flex items-center gap-1.5">
            <Zap size={13} className="text-rose-500 flex-shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold text-rose-600 whitespace-nowrap">
              Drainers: {formData.drainers.filter(v => v.trim()).length}/20
            </span>
          </div>
          <div className="px-3 py-2 bg-indigo-50 rounded-xl flex items-center gap-1.5">
            <Heart size={13} className="text-indigo-500 flex-shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold text-indigo-600 whitespace-nowrap">
              Nurturers: {formData.nurturers.filter(v => v.trim()).length}/20
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Drainers */}
        <div className="flex flex-col bg-white rounded-2xl sm:rounded-[2rem] p-5 sm:p-7 md:p-8 border border-slate-100 shadow-soft overflow-hidden">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-rose-500 text-white rounded-2xl shadow-lg shadow-rose-200 flex-shrink-0"><Zap size={20} /></div>
            <div>
              <h3 className="dashboard-heading text-base sm:text-lg text-brand-dark">Energy Drainers</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">What consumes your vitality?</p>
            </div>
          </div>
          <div className="overflow-y-auto max-h-[50vh] lg:max-h-[55vh] pr-1 space-y-3 custom-scrollbar">
            {formData.drainers.map((val, i) => (
              <div key={i} className="flex gap-3 items-center group">
                <span className="text-[10px] font-black text-slate-200 group-focus-within:text-rose-400 transition-colors w-4 flex-shrink-0">{i + 1 < 10 ? `0${i+1}` : i+1}</span>
                <input
                  value={val}
                  onChange={(e) => handleInputChange('drainers', i, e.target.value)}
                  placeholder="e.g. Unclear social expectations"
                  className="w-full bg-slate-50/50 border border-transparent rounded-xl sm:rounded-2xl px-4 py-3 text-sm font-medium outline-none focus:bg-white focus:ring-4 focus:ring-rose-500/5 focus:border-rose-100 transition-all min-h-[44px]"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Nurturers */}
        <div className="flex flex-col bg-white rounded-2xl sm:rounded-[2rem] p-5 sm:p-7 md:p-8 border border-slate-100 shadow-soft overflow-hidden">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-indigo-500 text-white rounded-2xl shadow-lg shadow-indigo-200 flex-shrink-0"><Heart size={20} /></div>
            <div>
              <h3 className="dashboard-heading text-base sm:text-lg text-brand-dark">Energy Nurturers</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">What restores your person?</p>
            </div>
          </div>
          <div className="overflow-y-auto max-h-[50vh] lg:max-h-[55vh] pr-1 space-y-3 custom-scrollbar">
            {formData.nurturers.map((val, i) => (
              <div key={i} className="flex gap-3 items-center group">
                <span className="text-[10px] font-black text-slate-200 group-focus-within:text-indigo-400 transition-colors w-4 flex-shrink-0">{i + 1 < 10 ? `0${i+1}` : i+1}</span>
                <input
                  value={val}
                  onChange={(e) => handleInputChange('nurturers', i, e.target.value)}
                  placeholder="e.g. 15 minutes of deep reading"
                  className="w-full bg-slate-50/50 border border-transparent rounded-xl sm:rounded-2xl px-4 py-3 text-sm font-medium outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-100 transition-all min-h-[44px]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
        <Button 
          variant="ghost" 
          onClick={() => handleSave(false)}
          disabled={isSaving}
          className="font-bold text-slate-400 uppercase tracking-widest text-[10px] hover:text-brand-dark min-h-[44px]"
        >
          {isSaving ? 'Saving...' : 'Save as Draft'}
        </Button>
        <Button
          className="bg-brand-dark px-6 py-3.5 sm:px-8 sm:py-4 rounded-2xl shadow-xl shadow-brand-dark/20 font-bold flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform w-full sm:w-auto min-h-[44px]"
          onClick={() => {
            handleSave(false);
            setActiveSection(2);
          }}
        >
          Save & Continue <ChevronRight size={18} />
        </Button>
      </div>

    </motion.div>
  );

  /* ─── Limiting Beliefs ──────────────────────────────── */
  const renderLimitingBeliefs = () => {
    const questions = [
      "Identify the 'stuck' areas in your life right now — what is not flowing as well as you might like?",
      "What feelings arise when you think of this area (be as specific as possible)?",
      "Describe the physical sensations in your body when you focus on these feelings.",
      "Is there a past experience linked to this feeling or area of life?",
      "Define the core limiting belief that you think is holding this pattern in place.",
      "Where did this belief come from? Is it yours or inherited?",
      "What is the cost of keeping this belief? (emotional, financial, relational)",
      "What would your life look like if you didn't have this belief?",
      "If you could rewrite this belief into something empowering, what would it be?"
    ];

    return (
      <motion.div
        key="limiting-beliefs"
        variants={containerVariants}
        initial="hidden" animate="visible" exit="exit"
        className="space-y-6 sm:space-y-10 pb-6 sm:pb-10"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="h-11 w-11 sm:h-14 sm:w-14 bg-white rounded-2xl flex items-center justify-center text-brand-dark shadow-soft border border-slate-50 flex-shrink-0">
              <Brain size={22} />
            </div>
            <div>
              <h2 className="dashboard-heading text-lg sm:text-2xl md:text-3xl text-brand-dark leading-tight">Limiting Belief Breakthrough</h2>
              <p className="dashboard-subheading mt-0.5 text-xs sm:text-sm">Navigate through 9 layers of introspection to dismantle barriers.</p>
            </div>
          </div>
          <div className="hidden sm:flex flex-col items-end flex-shrink-0">
            <span className="text-[10px] font-black text-brand-accent uppercase tracking-[0.2em] mb-2">Step 3 of 4</span>
            <div className="w-36 bg-slate-100 h-2 rounded-full overflow-hidden">
              <motion.div className="bg-brand-accent h-full" initial={{ width: 0 }} animate={{ width: '75%' }} />
            </div>
          </div>
        </div>

        <div className="space-y-6 sm:space-y-10 max-w-3xl mx-auto">
          {questions.map((q, i) => (
            <div key={i} className="group space-y-4">
              <label className="text-sm sm:text-base font-bold tracking-tight text-brand-dark flex items-start gap-3 sm:gap-4 leading-relaxed">
                <span className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-brand-accent/5 text-brand-accent rounded-xl sm:rounded-2xl flex items-center justify-center tabular-nums text-xs font-black shadow-sm group-focus-within:bg-brand-accent group-focus-within:text-white transition-all duration-300">
                  {i + 1}
                </span>
                <span className="pt-1">{q}</span>
              </label>
              <textarea
                value={formData.limitingBeliefs[i]}
                onChange={(e) => handleInputChange('limitingBeliefs', i, e.target.value)}
                className="w-full bg-white border border-slate-100 rounded-2xl p-4 sm:p-6 text-slate-600 font-medium outline-none focus:ring-4 focus:ring-brand-accent/5 focus:border-brand-accent/20 min-h-[90px] sm:min-h-[130px] transition-all shadow-soft text-sm leading-relaxed placeholder:text-slate-300"
                placeholder="Share your deepest reflections here..."
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 py-6 sm:py-8 border-t border-slate-100 max-w-3xl mx-auto">
          <Button
            variant="ghost"
            className="font-bold text-slate-400 flex items-center gap-2 hover:text-brand-dark justify-center sm:justify-start min-h-[44px]"
            onClick={() => setActiveSection(1)}
          >
            <ChevronLeft size={18} /> Life Balance Section
          </Button>
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <Button 
              variant="ghost" 
              onClick={() => handleSave(false)}
              disabled={isSaving}
              className="font-bold text-slate-400 uppercase tracking-widest text-[10px] hover:text-brand-dark min-h-[44px]"
            >
              {isSaving ? 'Saving...' : 'Save Draft'}
            </Button>
            <Button
              className="bg-brand-dark px-6 py-3.5 sm:px-8 sm:py-4 rounded-2xl shadow-xl shadow-brand-dark/10 font-bold flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto"
              onClick={() => {
                handleSave(false);
                setActiveSection(3);
              }}
            >
              Next: Monthly Plan <ChevronRight size={18} />
            </Button>
          </div>

        </div>
      </motion.div>
    );
  };

  /* ─── Monthly Planning ──────────────────────────────── */
  const renderMonthlyPlanning = () => (
    <motion.div
      key="monthly-planning"
      variants={containerVariants}
      initial="hidden" animate="visible" exit="exit"
      className="space-y-6 sm:space-y-10 pb-10 sm:pb-16"
    >
      <div className="flex items-center gap-3 sm:gap-5">
        <div className="h-11 w-11 sm:h-14 sm:w-14 bg-brand-accent/10 rounded-2xl sm:rounded-3xl flex items-center justify-center text-brand-accent flex-shrink-0">
          <Calendar size={22} />
        </div>
        <div>
          <h2 className="dashboard-heading text-lg sm:text-2xl md:text-3xl text-brand-dark leading-tight">Monthly Integration Plan</h2>
          <p className="dashboard-subheading text-xs sm:text-sm mt-0.5">Solidify your breakthroughs into a structured roadmap for the next 30 days.</p>
        </div>
      </div>

      {/* Gratitudes */}
      <section className="space-y-4 sm:space-y-6 bg-slate-50/50 p-4 sm:p-7 md:p-10 rounded-2xl sm:rounded-[2.5rem] border border-white">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 sm:pb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Heart size={16} fill="currentColor" />
            </div>
            <h3 className="dashboard-heading text-lg sm:text-xl text-brand-dark">10 Gratitudes</h3>
          </div>
          <span className="hidden sm:inline-block text-[10px] font-black text-brand-accent uppercase tracking-[0.2em] bg-white px-4 py-2 rounded-full border border-slate-50">Soul Calibration</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {formData.gratitudes.map((val, i) => (
            <div key={i} className="flex items-center gap-3 bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-100 hover:shadow-md focus-within:ring-4 focus-within:ring-brand-accent/5 transition-all">
              <span className="text-[10px] font-black text-slate-200 w-5 flex-shrink-0">{i + 1 < 10 ? `0${i+1}` : i+1}.</span>
              <input
                value={val}
                onChange={(e) => handleInputChange('gratitudes', i, e.target.value)}
                className="bg-transparent border-none outline-none text-sm font-semibold text-slate-700 w-full placeholder:text-slate-200 min-h-[36px]"
                placeholder="I am deeply grateful for..."
              />
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Achievements */}
        <section className="space-y-4 sm:space-y-6 bg-white p-4 sm:p-7 md:p-10 rounded-2xl sm:rounded-[2.5rem] border border-slate-100 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center border border-amber-100/50 flex-shrink-0">
              <Target size={20} />
            </div>
            <h3 className="dashboard-heading text-base sm:text-lg text-brand-dark">Top 3 Achievements</h3>
          </div>
          <div className="space-y-3">
            {formData.achievements.map((val, i) => (
              <input
                key={i}
                value={val}
                onChange={(e) => handleInputChange('achievements', i, e.target.value)}
                className="w-full bg-slate-50/50 border border-transparent rounded-xl sm:rounded-2xl px-5 py-4 text-sm font-bold text-brand-dark outline-none focus:bg-white focus:ring-4 focus:ring-amber-500/5 focus:border-amber-100 transition-all min-h-[48px]"
                placeholder={`Major Milestone ${i + 1}`}
              />
            ))}
          </div>
        </section>

        {/* Random Act of Kindness */}
        <section className="space-y-4 sm:space-y-6 bg-white p-4 sm:p-7 md:p-10 rounded-2xl sm:rounded-[2.5rem] border border-slate-100 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center border border-emerald-100/50 flex-shrink-0">
              <UserPlus size={20} />
            </div>
            <h3 className="dashboard-heading text-base sm:text-lg text-brand-dark">Act of Kindness</h3>
          </div>
          <textarea
            value={formData.kindness}
            onChange={(e) => handleInputChange('kindness', null, e.target.value)}
            className="w-full bg-slate-50/50 border border-transparent rounded-2xl p-5 text-sm font-semibold text-slate-700 outline-none focus:bg-white focus:ring-4 focus:ring-emerald-500/5 transition-all min-h-[130px] leading-relaxed"
            placeholder="How will you show kindness this month?"
          />
        </section>
      </div>

      {/* Thought Transformation */}
      <section className="bg-brand-dark rounded-2xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-12 text-white overflow-hidden relative shadow-2xl">
        <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none text-white hidden lg:block">
          <Brain size={220} />
        </div>
        <div className="relative z-10 border-b border-white/10 pb-6 sm:pb-8 mb-6 sm:mb-8 space-y-2">
          <h3 className="dashboard-heading text-lg sm:text-2xl text-white">Thought Evolution</h3>
          <p className="text-white/50 font-medium text-sm max-w-md">Transmute restrictive internal dialogues into empowering core truths.</p>
        </div>
        <div className="space-y-6 sm:space-y-8 relative z-10">
          {formData.thoughtTransformation.map((thought, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-11 items-center gap-3 sm:gap-5">
              <div className="md:col-span-5 space-y-2">
                <div className="flex items-center gap-2 ml-1">
                  <span className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/30">Limiting Belief</p>
                </div>
                <input
                  value={thought.old}
                  onChange={(e) => handleInputChange('thoughtTransformation', i, e.target.value, 'old')}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-sm font-medium text-white/40 line-through outline-none focus:bg-white/10 focus:border-white/20 transition-all placeholder:text-white/20 min-h-[48px]"
                  placeholder="The old restrictive thought..."
                />
              </div>
              <div className="md:col-span-1 flex justify-center">
                <div className="h-9 w-9 bg-white/10 border border-white/5 rounded-full flex items-center justify-center rotate-90 md:rotate-0">
                  <ChevronRight size={16} className="text-brand-accent" />
                </div>
              </div>
              <div className="md:col-span-5 space-y-2">
                <div className="flex items-center gap-2 ml-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-brand-accent">New Reality</p>
                </div>
                <input
                  value={thought.new}
                  onChange={(e) => handleInputChange('thoughtTransformation', i, e.target.value, 'new')}
                  className="w-full bg-brand-accent/20 border border-brand-accent/40 rounded-2xl px-4 py-3.5 text-sm font-bold text-white outline-none focus:bg-brand-accent/30 focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-white/40 min-h-[48px]"
                  placeholder="The new empowering truth..."
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Support Network */}
      <section className="space-y-5 sm:space-y-7">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="p-3 bg-brand-accent/5 text-brand-accent rounded-2xl flex-shrink-0"><UserPlus size={22} /></div>
          <div>
            <h3 className="dashboard-heading text-lg sm:text-xl text-brand-dark">Support Network</h3>
            <p className="dashboard-subheading text-xs sm:text-sm">Identifying critical connections for your monthly journey.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {formData.helpContacts.map((contact, i) => (
            <div key={i} className="group p-5 sm:p-7 md:p-8 bg-white rounded-2xl sm:rounded-[2rem] border border-slate-100 space-y-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-500">
              <div className="space-y-5">
                {[
                  { label: 'Support Name', field: 'name', placeholder: 'e.g. John Doe', size: 'lg' },
                  { label: 'Reason / Goal', field: 'reason', placeholder: 'Specific intention...' },
                  { label: 'Target Deadline', field: 'deadline', placeholder: 'Date or timeline...' },
                ].map(({ label, field, placeholder, size }) => (
                  <div key={field} className="space-y-1.5 border-l-2 border-slate-50 pl-4 group-focus-within:border-brand-accent transition-colors">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{label}</p>
                    <input
                      value={contact[field]}
                      onChange={(e) => handleInputChange('helpContacts', i, e.target.value, field)}
                      className={`w-full bg-transparent border-none outline-none font-bold placeholder:text-slate-200 min-h-[36px] ${size === 'lg' ? 'text-lg text-brand-dark' : 'text-sm text-slate-500'}`}
                      placeholder={placeholder}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-5 border-t border-slate-50">
                <span className="text-[9px] font-black uppercase text-slate-300 tracking-[0.2em]">Priority Level</span>
                <div className="flex gap-2">
                  {[1, 2, 3].map(dot => (
                    <div key={dot} className={clsx(
                      'w-2.5 h-2.5 rounded-full transition-all duration-500',
                      dot <= (i + 1) ? 'bg-brand-accent scale-110 shadow-[0_0_10px_rgba(79,70,229,0.3)]' : 'bg-slate-100'
                    )} />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 py-6 sm:py-8 border-t border-slate-100">
        <Button
          variant="ghost"
          className="font-bold text-slate-400 flex items-center gap-2 hover:text-brand-dark px-0 justify-center sm:justify-start min-h-[44px]"
          onClick={() => setActiveSection(2)}
        >
          <div className="p-2 border border-slate-100 rounded-xl"><ChevronLeft size={15} /></div>
          Refine Beliefs Breakthrough
        </Button>
        <div className="flex flex-col-reverse sm:flex-row gap-3 items-center">
          <Button 
            variant="ghost" 
            onClick={() => handleSave(false)}
            disabled={isSaving}
            className="font-bold text-slate-400 uppercase tracking-widest text-[10px] hover:text-rose-500 min-h-[44px]"
          >
            {isSaving ? 'Saving...' : 'Save Progress'}
          </Button>
          <Button
            className="bg-brand-accent px-6 py-3.5 sm:px-10 sm:py-4 rounded-2xl shadow-2xl shadow-brand-accent/20 font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:scale-105 active:scale-95 transition-all w-full sm:w-auto min-h-[48px]"
            onClick={() => handleSave(true)}
            disabled={isSaving}
          >
            <Send size={15} /> Finish &amp; Submit
          </Button>
        </div>

      </div>
    </motion.div>
  );

  const renderMonthlyReports = () => (
    <motion.div
      key="monthly-reports"
      variants={containerVariants}
      initial="hidden" animate="visible" exit="exit"
      className="space-y-6 sm:space-y-8 pb-10"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="dashboard-heading text-xl sm:text-2xl md:text-3xl text-brand-dark">Monthly Reports Archive</h2>
          <p className="dashboard-subheading mt-1 text-sm">Past months are automatically preserved and locked as read-only records.</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl px-4 py-3 shadow-soft self-start sm:self-auto">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Archived Months</p>
          <p className="text-xl font-black text-brand-dark mt-0.5">{monthlyReports.length}</p>
        </div>
      </div>

      <Card className="p-5 sm:p-6 md:p-8 border-none bg-white shadow-soft rounded-2xl sm:rounded-[2rem]">
        <p className="text-[10px] font-black text-brand-accent uppercase tracking-[0.2em]">Current Editable Month</p>
        <h3 className="dashboard-heading text-lg sm:text-2xl text-brand-dark mt-2">{activeMonthLabel}</h3>
        <p className="text-slate-500 text-sm mt-1">All active inputs are saved under this month key: <span className="font-bold text-brand-dark">{activeMonthKey}</span></p>
      </Card>

      {monthlyReports.length === 0 && (
        <Card className="p-8 border-none bg-white shadow-soft rounded-2xl sm:rounded-[2rem] text-center">
          <h3 className="dashboard-heading text-xl text-brand-dark">No Archived Months Yet</h3>
          <p className="text-slate-400 text-sm mt-2">Your completed month will appear here automatically when a new month begins.</p>
        </Card>
      )}

      {monthlyReports.map((report) => {
        const data = normalizeMonthlyFormData(report);
        const drainers = data.drainers.filter((item) => item.trim());
        const nurturers = data.nurturers.filter((item) => item.trim());
        const beliefs = data.limitingBeliefs.filter((item) => item.trim());
        const gratitudes = data.gratitudes.filter((item) => item.trim());
        const achievements = data.achievements.filter((item) => item.trim());
        const transformedThoughts = data.thoughtTransformation.filter((item) => item.old.trim() || item.new.trim());
        const helpContacts = data.helpContacts.filter((item) => item.name.trim() || item.reason.trim() || item.deadline.trim());

        return (
          <Card key={report.monthKey} className="p-5 sm:p-6 md:p-8 border-none bg-white shadow-soft rounded-2xl sm:rounded-[2rem] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Read-Only Report</p>
                <h3 className="dashboard-heading text-lg sm:text-2xl text-brand-dark mt-1">{report.monthLabel || getMonthLabelFromKey(report.monthKey)}</h3>
              </div>
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-slate-50 text-slate-500 border border-slate-100">
                Locked
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-start">
              <section className="bg-slate-50/60 border border-slate-100 rounded-2xl p-4 sm:p-5 space-y-4 max-h-[520px] overflow-y-auto custom-scrollbar">
                <h4 className="text-xs font-black uppercase tracking-widest text-brand-dark">Life Balance</h4>
                <div>
                  <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-2">Energy Drainers</p>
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
                  <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2">Energy Nurturers</p>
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
              </section>

              <section className="bg-slate-50/60 border border-slate-100 rounded-2xl p-4 sm:p-5 space-y-3 max-h-[520px] overflow-y-auto custom-scrollbar">
                <h4 className="text-xs font-black uppercase tracking-widest text-brand-dark">Beliefs</h4>
                {beliefs.length > 0 ? (
                  <ul className="space-y-2">
                    {data.limitingBeliefs.map((item, index) => (
                      <li key={`bl-${index}`} className="text-xs text-slate-600 font-medium">
                        <span className="font-black text-brand-dark mr-1">{index + 1}.</span>
                        {item.trim() || 'No response.'}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">No entries.</p>
                )}
              </section>

              <section className="bg-slate-50/60 border border-slate-100 rounded-2xl p-4 sm:p-5 space-y-4 max-h-[520px] overflow-y-auto custom-scrollbar">
                <h4 className="text-xs font-black uppercase tracking-widest text-brand-dark">Monthly Plan</h4>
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
                  <p className="text-xs text-slate-600 font-medium">{data.kindness.trim() || 'No entry.'}</p>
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
              </section>
            </div>
          </Card>
        );
      })}
    </motion.div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case 0: return renderOverview();
      case 1: return renderLifeBalance();
      case 2: return renderLimitingBeliefs();
      case 3: return renderMonthlyPlanning();
      case 4: return renderMonthlyReports();
      default: return renderOverview();
    }
  };

  if (isBootstrapping) {
    return (
      <div className="max-w-6xl mx-auto min-h-[40vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-brand-accent animate-spin" />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Syncing monthly workspace...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6 pt-1">

      {/* Sticky Progress + Tabs */}
      <div className="sticky top-0 z-20 space-y-3 pt-2 pb-3 sm:pb-4 bg-brand-light/95 backdrop-blur-md border-b border-slate-100/70">

        {/* Progress Bar */}
        <div>
          <div className="flex items-center justify-between mb-2 px-1">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-ping" />
              <span className="text-[10px] font-black text-brand-dark uppercase tracking-[0.25em]">Journey Progress</span>
            </div>
            <div className="bg-white px-3 py-1 rounded-full border border-slate-100 shadow-sm">
              <span className="text-[10px] font-black text-brand-accent uppercase tracking-widest">{overallProgress}% Done</span>
            </div>
          </div>
          <div className="w-full bg-slate-200/50 h-1.5 rounded-full overflow-hidden border border-white">
            <motion.div
              className="bg-brand-accent h-full shadow-[0_0_12px_rgba(79,70,229,0.4)]"
              initial={{ width: 0 }}
              animate={{ width: `${overallProgress}%` }}
              transition={{ duration: 1.5, ease: 'circOut' }}
            />
          </div>
        </div>

        {/* Tab bar — scrollable on mobile */}
        <div className="flex bg-white p-1 sm:p-1.5 rounded-xl sm:rounded-2xl shadow-soft border border-slate-100/50 overflow-x-auto no-scrollbar gap-1">
          {sections.map((section, index) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(index)}
              className={clsx(
                'flex-1 flex items-center justify-center gap-1.5 sm:gap-2 px-2 py-2.5 sm:px-3 sm:py-3 rounded-lg sm:rounded-xl transition-all duration-300 min-w-[70px] sm:min-w-[110px] whitespace-nowrap group relative overflow-hidden min-h-[44px]',
                activeSection === index
                  ? 'bg-brand-dark text-white shadow-lg shadow-brand-dark/20'
                  : 'text-slate-400 hover:bg-slate-50 hover:text-brand-dark'
              )}
              aria-pressed={activeSection === index}
            >
              <section.icon size={15} className={clsx(
                'transition-all duration-300 flex-shrink-0',
                activeSection === index ? 'text-brand-accent' : 'text-slate-300 group-hover:text-brand-accent'
              )} />
              <span className="text-[10px] sm:text-xs font-bold tracking-tight">{section.label}</span>
              {progress[section.id] === 100 && (
                <CheckCircle2 size={12} className="text-emerald-400 flex-shrink-0" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="min-h-[60vh]">
        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default UserDashboard;
