import { ThemeToggle } from "@/theme/ThemeToggle";
import React, { useState } from 'react';
import { RootState } from '@/lib/store';
import { Navigate, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FaArrowLeft } from 'react-icons/fa';
import { useMenu } from '@/contexts/MenuContext';
import AuthTabs from '@/components/Auth/AuthTabs';
import ChatFloating from '@/components/Floating/ChatFloating';
import Footer from '@/components/screens/Home/Footer';

export function NormalUserLoginPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const { goHome } = useMenu();
  const navigate = useNavigate();

  // Track active tab (default = login)
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  // If user is already logged in, redirect to home
  // if (user) {
  //   return <Navigate to="/" replace />;
  // }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => {
              goHome();
              navigate('/');
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium"
          >
            <FaArrowLeft />
            Back to Home
          </button>
          <ThemeToggle />
        </div>

        {/* Hero Section */}
        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="text-center mb-1">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Welcome Back
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                {activeTab === 'login'
                  ? 'Login To Your BIGGIFT Account'
                  : 'Register In To Your BIGGIFT Account'}
              </p>
            </div>
          </div>
        </section>

      {/* Auth Section */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="flex justify-center">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-border p-5 sm:p-8">
              {/* Pass tab state & setter */}
              <AuthTabs activeTab={activeTab} onTabChange={setActiveTab} />
            </div>
          </div>
        </div>
      </section>

      {/* Floating Buttons */}
      <ChatFloating />
      </div>
      <Footer />
    </div>
  );
}
