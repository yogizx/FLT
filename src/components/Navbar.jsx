import React, { useState, useEffect } from 'react';
import { Menu, Bell, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db, doc, getDoc } from '../firebase';

const Navbar = ({ title, toggleSidebar, isAdmin = false }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <header className="min-h-[60px] md:min-h-[72px] flex items-center justify-between px-3 sm:px-5 md:px-8 border-b border-slate-100/60 bg-brand-light/90 backdrop-blur-md sticky top-0 z-30 gap-2 sm:gap-3">
      {/* Left: Mobile menu toggle + page title */}
      <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
        <button
          className="lg:hidden p-2.5 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center flex-shrink-0"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>
        <h2 className="dashboard-heading text-sm sm:text-base text-brand-dark lg:hidden truncate max-w-[120px] sm:max-w-[160px]">{title}</h2>
      </div>

      {/* Right: Search + Actions */}
      <div className="flex items-center gap-2 sm:gap-3 md:gap-4 ml-auto flex-shrink-0">
        {/* Search bar — desktop only */}
        <div className="hidden md:flex items-center gap-3 bg-white border border-slate-100 shadow-soft px-4 py-2.5 rounded-2xl w-52 lg:w-72 xl:w-80 group transition-all focus-within:ring-4 focus-within:ring-brand-accent/10 focus-within:border-brand-accent">
          <Search size={16} className="text-slate-300 group-focus-within:text-brand-accent transition-colors flex-shrink-0" />
          <input
            type="text"
            placeholder="Search..."
            className="bg-transparent border-none outline-none text-sm text-slate-600 placeholder:text-slate-300 font-medium w-full min-w-0"
            aria-label="Search"
          />
        </div>

        {/* Bell notification */}
        <button
          className="relative p-2.5 text-slate-400 bg-white shadow-soft border border-slate-100 rounded-xl hover:text-brand-dark hover:border-brand-dark/10 transition-all flex-shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white" />
        </button>

        {/* Profile avatar */}
        <button
          onClick={() => !isAdmin && navigate('/profile')}
          className="flex items-center gap-2 group flex-shrink-0 min-h-[44px]"
          title={isAdmin ? 'Admin' : 'Go to Profile'}
          aria-label={isAdmin ? 'Admin user' : 'Go to profile'}
        >
          <div className="h-9 w-9 md:h-10 md:w-10 rounded-xl bg-brand-dark overflow-hidden ring-2 ring-white shadow-lg shadow-black/5 group-hover:ring-brand-accent/30 transition-all flex-shrink-0">
            <img
              src={user?.photoURL || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=48"}
              alt="Profile"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="hidden lg:block text-left">
            <p className="dashboard-heading text-sm text-brand-dark leading-tight">
              {isAdmin ? 'Admin User' : (user?.fullName || user?.displayName || 'Member User')}
            </p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              {isAdmin ? 'Administrator' : 'Member'}
            </p>
          </div>
        </button>
      </div>
    </header>
  );
};

export default Navbar;

