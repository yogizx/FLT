import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';

const DashboardLayout = ({ isAdmin = false }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const isAdminUserDetailRoute = isAdmin && /^\/admin\/users\/[^/]+$/.test(location.pathname);

  const getTitle = () => {
    const path = location.pathname;
    if (path.includes('dashboard')) return 'Dashboard';
    if (path.includes('users')) return 'Users';
    if (path.includes('profile')) return 'Profile';
    if (path.includes('settings')) return 'Settings';
    return 'FaithAndLifeTech';
  };

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  return (
    <div className="min-h-screen bg-brand-light overflow-y-auto relative">
      <Sidebar
        isAdmin={isAdmin}
        isOpen={isSidebarOpen}
        toggleSidebar={toggleSidebar}
      />

      <div className="flex min-h-screen flex-col lg:ml-72">
        <div className={isAdminUserDetailRoute ? 'lg:hidden' : ''}>
          <Navbar
            title={getTitle()}
            toggleSidebar={toggleSidebar}
            isAdmin={isAdmin}
          />
        </div>

        <main
          className={`flex-1 overflow-x-hidden px-4 py-6 md:px-8 md:py-8 ${
            isAdminUserDetailRoute ? 'lg:px-10 lg:py-10 xl:px-12 xl:py-12' : ''
          }`}
        >
          <Outlet />
        </main>

        {!isAdminUserDetailRoute && (
          <footer className="border-t border-slate-100 px-4 py-4 text-center text-[10px] font-bold uppercase tracking-widest text-slate-400 md:px-8 md:py-6">
            Copyright 2024 FaithAndLifeTech | Privacy | Security | Support
          </footer>
        )}
      </div>
    </div>
  );
};

export default DashboardLayout;
