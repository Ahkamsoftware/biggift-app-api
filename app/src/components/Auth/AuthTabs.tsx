import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

interface AuthTabsProps {
  activeTab: 'login' | 'register';
  onTabChange: (value: 'login' | 'register') => void;
}

const AuthTabs: React.FC<AuthTabsProps> = ({ activeTab, onTabChange }) => {
  return (
    <Tabs value={activeTab} onValueChange={(val) => onTabChange(val as 'login' | 'register')} className="w-full">
      <TabsList className="grid w-full grid-cols-2 mb-8 h-12 p-1 bg-gray-100 rounded-lg">
        <TabsTrigger
          value="login"
          className="h-full rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors data-[state=active]:bg-brand-600 data-[state=active]:text-white data-[state=active]:shadow-sm data-[state=active]:hover:text-white"
        >
          Login
        </TabsTrigger>
        <TabsTrigger
          value="register"
          className="h-full rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors data-[state=active]:bg-brand-600 data-[state=active]:text-white data-[state=active]:shadow-sm data-[state=active]:hover:text-white"
        >
          Register
        </TabsTrigger>
      </TabsList>

      <TabsContent value="login" className="mt-0">
        <LoginForm />
      </TabsContent>

      <TabsContent value="register" className="mt-0">
        <RegisterForm />
      </TabsContent>
    </Tabs>
  );
};

export default AuthTabs;
