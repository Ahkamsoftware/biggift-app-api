import React from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/store';
import { Navigate, Outlet } from 'react-router-dom';

const AdminProtectedRoute = () => {
  const { user, token } = useSelector((state: RootState) => state.auth);

  const isAdminLoggedIn = user && token; // You can add role validation here if needed

  if (!isAdminLoggedIn) {
    // Not logged in, redirect to admin login
    return <Navigate to="/admin/login" replace />;
  }

  // Logged in, render nested routes
  return <Outlet />;
};

export default AdminProtectedRoute;
