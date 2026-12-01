import React from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/store';
import { Navigate } from 'react-router-dom';
import AdminLoginPage from './pages/AdminLoginPage';

const AdminLoginRedirect = () => {
  const { user, token } = useSelector((state: RootState) => state.auth);
  const isAdminLoggedIn = user && token;

  if (isAdminLoggedIn) {
    console.log("User is logged in, redirecting to dashboard");
    console.log("User:", user);
    console.log("Token:", token);
    // If already logged in, redirect to dashboard
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <AdminLoginPage />;
};

export default AdminLoginRedirect;
