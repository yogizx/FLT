import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Activity, TrendingUp, MessageSquare, Zap, Loader2, Calendar, CheckCircle2, ArrowUpRight } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import { db, collection, onSnapshot, query, orderBy, limit } from '../firebase';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [usersCount, setUsersCount] = useState(0);
  const [recentUsers, setRecentUsers] = useState([]);
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [monthlyData, setMonthlyData] = useState([]);

  useEffect(() => {
    // 1. Listen for total users & compute stats
    const unsubscribeUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const allUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const members = allUsers.filter(u => u.role !== 'admin');
      
      setUsersCount(members.length);
      const verified = members.filter(u => u.isVerified).length;
      setVerifiedCount(verified);

      // Compute monthly data for the chart
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const now = new Date();
      const last6Months = [];
      
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        last6Months.push({
          label: months[d.getMonth()],
          month: d.getMonth(),
          year: d.getFullYear(),
          count: 0
        });
      }

      members.forEach(user => {
        if (user.createdAt) {
          // Handle both timestamp and ISO string
          const date = typeof user.createdAt === 'string' ? new Date(user.createdAt) : user.createdAt.toDate ? user.createdAt.toDate() : new Date(user.createdAt);
          const m = date.getMonth();
          const y = date.getFullYear();
          
          const monthMatch = last6Months.find(d => d.month === m && d.year === y);
          if (monthMatch) {
            monthMatch.count++;
          }
        }
      });

      setMonthlyData(last6Months.map(d => ({ label: d.label, value: d.count })));
      setLoading(false);
    });

    // 2. Listen for the most recent users (excluding admins)
    const qRecent = query(collection(db, "users"), orderBy("createdAt", "desc"));
    const unsubscribeRecent = onSnapshot(qRecent, (snapshot) => {
      const membersData = snapshot.docs
        .map(doc => {
          const data = doc.data();
          return { id: doc.id, ...data };
        })
        .filter(u => u.role !== 'admin')
        .slice(0, 4) // Only top 4 recent members
        .map(u => {
          const createdDate = u.createdAt ? (typeof u.createdAt === 'string' ? new Date(u.createdAt) : u.createdAt.toDate ? u.createdAt.toDate() : new Date(u.createdAt)) : new Date();
          const diffMs = new Date() - createdDate;
          const diffMins = Math.floor(diffMs / 60000);
          const timeStr = diffMins < 60 ? `${diffMins}m ago` : `${Math.floor(diffMins/60)}h ago`;

          return {
            id: u.id,
            name: u.fullName || 'Member',
            status: u.isVerified ? 'VERIFIED' : 'PENDING',
            time: timeStr,
            photoURL: u.photoURL,
            initials: (u.fullName || 'M').charAt(0)
          };
        });
      setRecentUsers(membersData);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeRecent();
    };
  }, []);

  const stats = [
    {
      label: 'Total Platform Users',
      value: usersCount.toLocaleString(),
      change: 'Real-Time',
      changeLabel: 'database sync',
      icon: Users,
      iconBg: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      accent: 'from-indigo-500 to-violet-500',
    },
    {
      label: 'Verified Members',
      value: verifiedCount.toLocaleString(),
      change: `${usersCount > 0 ? Math.round((verifiedCount / usersCount) * 100) : 0}%`,
      changeLabel: 'verification rate',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      accent: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Engagement Score',
      value: 'High',
      change: 'Healthy',
      changeLabel: 'system status',
      icon: TrendingUp,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      accent: 'from-amber-400 to-orange-500',
    },
  ];

  const maxBar = Math.max(...monthlyData.map(d => d.value), 1);

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
      <Loader2 className="w-10 h-10 text-brand-accent animate-spin" />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Syncing Community Intel...</p>
    </div>
  );

  return (
    <div className="space-y-6 sm:space-y-8 pb-12 animate-in fade-in duration-700">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-black text-brand-accent uppercase tracking-[0.3em]">Command Center</p>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-brand-dark tracking-tight leading-none mt-1">Community Overview</h1>
          <p className="text-slate-500 font-medium text-sm md:text-base max-w-2xl mt-4">
            Monitoring FaithAndLifeTech's growing population and verified member credentials.
          </p>
        </div>
        <Button 
          onClick={() => navigate('/admin/users')}
          className="bg-brand-dark text-white rounded-2xl px-6 py-4 font-bold shadow-xl shadow-brand-dark/20 hover:scale-105 active:scale-95 transition-all min-h-[56px] flex items-center gap-2 group"
        >
          <Users size={18} className="group-hover:rotate-12 transition-transform" />
          Manage Users
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {stats.map((stat, i) => (
          <Card key={i} className="p-8 border-none bg-white shadow-soft hover:shadow-xl hover:-translate-y-1 transition-all duration-500 group overflow-hidden relative rounded-[2rem]">
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.accent} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
            <div className="flex items-start justify-between mb-8">
              <div className={`p-4 rounded-2xl ${stat.iconBg} ${stat.iconColor} transition-transform duration-300 group-hover:scale-110 shadow-sm border border-black/5`}>
                <stat.icon size={22} />
              </div>
              <div className="text-right">
                <span className="bg-slate-50 text-brand-accent px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase border border-slate-100">
                  {stat.change}
                </span>
                <span className="text-[10px] text-slate-400 font-bold mt-2 block uppercase tracking-tight">{stat.changeLabel}</span>
              </div>
            </div>
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
            <h3 className="text-4xl font-black text-brand-dark mt-2 tabular-nums tracking-tighter">{stat.value}</h3>
          </Card>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Activity Summary */}
        <Card className="lg:col-span-8 p-8 border-none bg-white shadow-soft overflow-hidden rounded-[2.5rem]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-10">
            <div>
              <h3 className="text-xl font-bold text-brand-dark">Growth Analytics</h3>
              <p className="text-xs text-slate-400 font-medium mt-1 uppercase tracking-widest">User registrations by month</p>
            </div>
            <div className="flex gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span className="px-4 py-2 bg-white text-brand-dark rounded-lg text-[10px] font-black uppercase tracking-widest shadow-sm">Real-time Data</span>
            </div>
          </div>
          <div className="flex items-end gap-3 h-52 px-4">
            {monthlyData.map((bar, i) => {
              const isMax = bar.value === maxBar && maxBar > 0;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-3 group">
                  <div className="w-full flex flex-col justify-end h-full">
                    <div className="relative w-full flex flex-col items-center group/bar">
                      <div
                        className={`w-full rounded-2xl transition-all duration-700 group-hover:opacity-100 ${
                          isMax ? 'bg-brand-dark shadow-lg shadow-brand-dark/20' : 'bg-brand-accent/20 group-hover:bg-brand-accent/40'
                        }`}
                        style={{ height: `${(bar.value / maxBar) * 100}%`, minHeight: bar.value > 0 ? '4px' : '0px' }}
                      >
                        {/* Tooltip */}
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-brand-dark text-white text-[10px] font-black py-1 px-2.5 rounded-lg opacity-0 group-hover/bar:opacity-100 transition-opacity whitespace-nowrap z-10">
                          {bar.value} Users
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Live Activity Feed */}
        <Card className="lg:col-span-4 p-8 border-none bg-white shadow-soft flex flex-col rounded-[2.5rem]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-brand-dark tracking-tight">Recent Users</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Direct from database</p>
            </div>
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
          </div>
          
          <div className="space-y-1 flex-1">
            {recentUsers.length === 0 ? (
              <div className="py-10 text-center text-slate-300 text-xs font-bold uppercase tracking-widest">No users found</div>
            ) : recentUsers.map((user, i) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 transition-all group cursor-pointer border border-transparent hover:border-slate-100 gap-3"
                onClick={() => navigate('/admin/users')}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-11 w-11 rounded-[14px] overflow-hidden ring-4 ring-slate-50 flex-shrink-0 bg-brand-dark flex items-center justify-center text-white text-xs font-black">
                    {user.photoURL
                      ? <img src={user.photoURL} className="h-full w-full object-cover" alt="" />
                      : <span>{user.initials}</span>
                    }
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h4 className="text-sm font-black text-brand-dark truncate leading-none">{user.name}</h4>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter truncate">{user.status}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  <span className="text-[10px] text-brand-accent font-black uppercase tracking-widest">{user.time}</span>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => navigate('/admin/users')}
            className="w-full mt-8 py-4 bg-slate-50 hover:bg-brand-accent/10 hover:text-brand-accent text-slate-500 font-bold uppercase text-[10px] tracking-[0.2em] transition-all rounded-xl border border-slate-100 flex items-center justify-center gap-2"
          >
            Audit All Members
            <ArrowUpRight size={14} />
          </button>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
