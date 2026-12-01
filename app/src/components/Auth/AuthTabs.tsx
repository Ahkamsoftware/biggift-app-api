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
      <TabsList className="grid w-full grid-cols-2 mb-8 bg-red-300 rounded-lg overflow-hidden">
        <TabsTrigger
          value="login"
          className="text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-black"
        >
          Login
        </TabsTrigger>
        <TabsTrigger
          value="register"
          className="text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-black"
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
