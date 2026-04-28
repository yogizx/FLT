import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Settings, LogOut, User, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { auth, signOut } from '../firebase';

const Sidebar = ({ isAdmin = false, isOpen, toggleSidebar }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toggleSidebar && toggleSidebar();
      navigate(isAdmin ? '/admin/login' : '/login');
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const adminLinks = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/admin/dashboard' },
    { name: 'Users',     icon: Users,           path: '/admin/users' },
    { name: 'Settings',  icon: Settings,         path: '/admin/settings' },
  ];

  const userLinks = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { name: 'Profile',   icon: User,            path: '/profile' },
  ];

  const links = isAdmin ? adminLinks : userLinks;

  return (
    <>
      {/* Mobile backdrop — animated fade */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-brand-dark/40 backdrop-blur-sm z-40 lg:hidden"
            onClick={toggleSidebar}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Sidebar panel */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 bg-white border-r border-slate-100 w-[280px] lg:w-72 z-50 flex flex-col',
          'transition-transform duration-300 ease-in-out',
          'lg:translate-x-0',
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
        aria-label="Sidebar navigation"
      >
        <div className="flex flex-col h-full overflow-y-auto p-5 sm:p-6 lg:p-8">

          {/* Logo + Close */}
          <div className="flex items-center justify-between mb-8 lg:mb-12">
            <div className="min-w-0">
              <h1 className="text-base font-bold text-brand-dark leading-tight truncate">FaithAndLifeTech</h1>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-0.5">
                {isAdmin ? 'Admin Console' : 'One Breathable Sanctuary'}
              </p>
            </div>
            <button
              className="lg:hidden p-2.5 text-slate-400 hover:text-brand-dark hover:bg-slate-50 rounded-xl transition-colors flex-shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center ml-2"
              onClick={toggleSidebar}
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1" aria-label="Main navigation">
            {links.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 text-sm font-medium min-h-[48px]',
                    isActive
                      ? 'bg-brand-accent/10 text-brand-accent font-semibold'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-brand-dark'
                  )
                }
                onClick={() => {
                  if (window.innerWidth < 1024) toggleSidebar();
                }}
              >
                {({ isActive }) => (
                  <>
                    <link.icon
                      size={19}
                      className={clsx(
                        'flex-shrink-0 transition-colors',
                        isActive ? 'text-brand-accent' : 'text-slate-400'
                      )}
                    />
                    <span>{link.name}</span>
                    {isActive && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-accent" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Logout */}
          <div className="pt-6 border-t border-slate-50">
            <button
              className="flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-500 transition-all w-full text-left text-sm font-medium min-h-[48px]"
              onClick={handleLogout}
            >
              <LogOut size={19} className="flex-shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
