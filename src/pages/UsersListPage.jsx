import React, { useState, useEffect } from 'react';
import { Search, Eye, Filter, ChevronLeft, ChevronRight, UserPlus, ArrowUpRight, CheckCircle2, Loader2, Mail, Phone, Calendar } from 'lucide-react';
import Card from '../components/Card';
import { Link } from 'react-router-dom';
import { clsx } from 'clsx';
import { db, collection, onSnapshot, query, orderBy } from '../firebase';

const UsersListPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  // Real-time synchronization for the users list
  useEffect(() => {
    const q = query(collection(db, "users"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs
        .map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            name: data.fullName || 'Member',
            email: data.email || 'No Email',
            phone: data.phone || 'Not provided',
            photoURL: data.photoURL || null,
            status: data.isVerified ? 'VERIFIED' : 'PENDING',
            joinDate: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : 'N/A'
          };
        })
        .filter(u => u.role !== 'admin');
      
      setUsers(usersData);
      setLoading(false);
    }, (error) => {
      console.error("Users sync error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleResendVerification = (email) => {
    // Simulated Mail Trigger
    setToast({ visible: true, message: `Verification mail dispatched to ${email}`, type: 'success' });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3500);
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.phone.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: users.length,
    verified: users.filter(u => u.isVerified).length,
    pending: users.filter(u => !u.isVerified).length,
    verificationRate: users.length > 0 ? Math.round((users.filter(u => u.isVerified).length / users.length) * 100) : 0
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
      <Loader2 className="w-10 h-10 text-brand-accent animate-spin" />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hydrating member list...</p>
    </div>
  );

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-black text-brand-accent uppercase tracking-[0.3em]">Management</p>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-brand-dark tracking-tight mt-0.5">Platform Members</h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium">Real-time overview of all registered FaithAndLifeTech participants.</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name, email, or phone number..."
          className="w-full pl-14 pr-6 py-5 bg-white rounded-[2rem] border border-slate-100 shadow-soft text-sm font-bold outline-none focus:ring-8 focus:ring-brand-accent/5 focus:border-brand-accent transition-all placeholder:text-slate-300"
        />
      </div>

      {/* Main Table Card */}
      <Card className="p-0 border-none shadow-soft overflow-hidden bg-white rounded-[2rem]">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-50">
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Member Identity</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Info</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Joined On</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-brand-dark flex items-center justify-center overflow-hidden ring-4 ring-slate-50 flex-shrink-0">
                        {user.photoURL ? (
                          <img src={user.photoURL} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-white font-black text-xs">{user.name.charAt(0)}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-black text-brand-dark block group-hover:text-brand-accent transition-colors truncate">{user.name}</span>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">ID: {user.id.substring(0,8).toUpperCase()}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                        <Mail size={12} className="text-slate-300" /> {user.email}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                        <Phone size={12} className="text-slate-300" /> {user.phone}
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                      <Calendar size={14} className="text-slate-300" /> {user.joinDate}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-2">
                      <span className={clsx(
                        "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black tracking-widest uppercase border",
                        user.isVerified 
                          ? "bg-emerald-50 text-emerald-600 border-emerald-100" 
                          : "bg-amber-50 text-amber-600 border-amber-100"
                      )}>
                        <div className={clsx("w-1.5 h-1.5 rounded-full", user.isVerified ? "" : "animate-pulse", user.isVerified ? "bg-emerald-500" : "bg-amber-500")} />
                        {user.status}
                      </span>
                      {!user.isVerified && (
                        <button 
                          onClick={() => handleResendVerification(user.email)}
                          className="block text-[10px] font-black text-brand-accent uppercase tracking-widest hover:underline px-1"
                        >
                          Resend Mail
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <Link 
                      to={`/admin/users/${user.id}`}
                      className="p-2 hover:bg-brand-accent/10 text-slate-400 hover:text-brand-accent rounded-xl transition-all inline-block"
                    >
                      <Eye size={18} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredUsers.length === 0 && (
          <div className="p-20 text-center space-y-3">
            <p className="text-slate-300 font-black text-sm uppercase tracking-widest">No Members Found</p>
            <p className="text-slate-400 text-xs font-medium">Try searching with a different keyword.</p>
          </div>
        )}
      </Card>

      {/* Dynamic Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-brand-dark rounded-[2rem] p-8 text-white relative overflow-hidden h-full">
           <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl" />
           <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2">Platform Population</p>
           <h3 className="text-4xl font-black mb-1">{stats.total}</h3>
           <p className="text-xs font-medium text-white/60">Total Registered Members</p>
        </div>
        
        <div className="bg-white border border-slate-100 rounded-[2rem] p-8 h-full">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Verified Community</p>
           <div className="flex items-end gap-3">
             <h3 className="text-4xl font-black text-brand-dark">{stats.verified}</h3>
             <span className="text-emerald-500 font-black text-xs mb-1.5 flex items-center gap-1">
               <ArrowUpRight size={14} /> {stats.verificationRate}%
             </span>
           </div>
           <p className="text-xs font-medium text-slate-400 mt-1">Users with verified emails</p>
        </div>

        <div className="bg-white border border-slate-100 rounded-[2rem] p-8 h-full flex flex-col justify-center">
           <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status Report</p>
                <h4 className="text-xl font-black text-brand-dark">Active Syncing</h4>
              </div>
              <div className="h-12 w-12 bg-brand-accent/10 rounded-2xl flex items-center justify-center text-brand-accent">
                <CheckCircle2 size={24} />
              </div>
           </div>
        </div>
      </div>

      {/* Persistence Notification */}
      <div className={clsx(
        'fixed bottom-8 right-8 z-50 flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl font-bold text-sm transition-all duration-500 border border-white/20',
        toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none',
        toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
      )}>
        <CheckCircle2 size={18} />
        {toast.message}
      </div>
    </div>
  );
};

export default UsersListPage;
