import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Pages
const SignupPage      = lazy(() => import('./pages/SignupPage'));
const LoginPage       = lazy(() => import('./pages/LoginPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const AdminLoginPage  = lazy(() => import('./pages/AdminLoginPage'));
const UserDashboard   = lazy(() => import('./pages/UserDashboard'));
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'));
const AdminDashboard  = lazy(() => import('./pages/AdminDashboard'));
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'));
const UsersListPage   = lazy(() => import('./pages/UsersListPage'));
const UserDetailPage  = lazy(() => import('./pages/UserDetailPage'));

const PageLoader = () => (
  <div className="flex flex-col items-center justify-center min-h-screen gap-5 bg-brand-light">
    <div className="relative">
      <div className="w-14 h-14 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin" />
    </div>
    <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest animate-pulse">
      Loading your sanctuary...
    </p>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const ProtectedAdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  // Check if user exists AND has the admin role
  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
};

const App = () => (
  <AuthProvider>
    <Router>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Auth */}
          <Route element={
            <AuthLayout
              title="Build a better life with clarity and purpose"
              subtitle="Step into a breathable sanctuary designed to align your daily actions."
            />
          }>
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/login"  element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* User routes */}
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/profile"   element={<UserProfilePage />} />
          </Route>

          {/* Admin routes */}
          <Route element={<ProtectedAdminRoute><DashboardLayout isAdmin /></ProtectedAdminRoute>}>
            <Route path="/admin/dashboard"    element={<AdminDashboard />} />
            <Route path="/admin/users"        element={<UsersListPage />} />
            <Route path="/admin/users/:id"    element={<UserDetailPage />} />
            <Route path="/admin/settings"     element={<AdminSettingsPage />} />
          </Route>

          <Route path="/"  element={<Navigate to="/login" replace />} />
          <Route path="*"  element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </Router>
  </AuthProvider>
);

export default App;

