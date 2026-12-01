import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Wallet,
  Filter,
  Download,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import Footer from '@/components/screens/Home/Footer';

const ClientEmployeeTransactionHistory = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('All');

  const stats = [
    {
      label: 'Total Received',
      value: '3,500',
      icon: TrendingUp,
      iconColor: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      label: 'Total Spent',
      value: '880',
      icon: TrendingDown,
      iconColor: 'text-red-600',
      bgColor: 'bg-red-100'
    },
    {
      label: 'Net Balance',
      value: '2,620',
      icon: Wallet,
      iconColor: 'text-blue-600',
      bgColor: 'bg-blue-100'
    }
  ];

  const transactions = [
    {
      id: 1,
      name: 'Corporate T-Shirt - Navy Blue',
      date: '2025-01-20',
      orderId: 'ORD-2025-001',
      amount: '-180',
      type: 'spent',
      status: 'Completed',
      statusColor: 'bg-green-100 text-green-700'
    },
    {
      id: 2,
      name: 'Corporate T-Shirt - Navy Blue',
      date: '2025-01-20',
      orderId: 'ORD-2025-001',
      amount: '+2500',
      type: 'received',
      status: 'Completed',
      statusColor: 'bg-green-100 text-green-700'
    },
    {
      id: 3,
      name: 'Corporate T-Shirt - Navy Blue',
      date: '2025-01-20',
      orderId: 'ORD-2025-001',
      amount: '-180',
      type: 'spent',
      status: 'Completed',
      statusColor: 'bg-green-100 text-green-700'
    },
    {
      id: 4,
      name: 'Corporate T-Shirt - Navy Blue',
      date: '2025-01-20',
      orderId: 'ORD-2025-001',
      amount: '-180',
      type: 'spent',
      status: 'Completed',
      statusColor: 'bg-red-100 text-red-700' // Visual match for red completed badge
    },
    {
      id: 5,
      name: 'Corporate T-Shirt - Navy Blue',
      date: '2025-01-20',
      orderId: 'ORD-2025-001',
      amount: '-180',
      type: 'spent',
      status: 'Pending',
      statusColor: 'bg-gray-600 text-white'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <img src="/lovable-uploads/corp.png" alt="Oracle" className="h-6 sm:h-8 object-contain" />
            <div className="h-8 w-px bg-gray-300 mx-2 hidden sm:block"></div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-800 hidden sm:block tracking-wide">
              BIGGY <span className="text-gray-500 font-normal">BRAND STORE</span>
            </h1>
          </div>
          <div className="flex items-center gap-4 flex-1 justify-end">
            <div className="relative max-w-md w-full hidden md:block">
              <input
                type="text"
                placeholder="Search Products"
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            </div>
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-white font-semibold shadow-sm">
                J
              </div>
              <div className="hidden lg:block text-sm">
                <div className="font-semibold text-gray-900">John Smith</div>
                <div className="text-xs text-gray-500">Oracle India</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Back and Title */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 mb-8">
          <button
            onClick={() => navigate('/client-employee/dashboard')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back To Store</span>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Transaction History</h1>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index} className="p-6 border-none shadow-sm flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${stat.bgColor}`}>
                <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
              </div>
              <div>
                <p className="text-gray-500 text-sm font-medium">{stat.label}</p>
                <h2 className={`text-2xl font-bold ${stat.label === 'Net Balance' ? 'text-blue-600' : stat.label === 'Total Spent' ? 'text-red-600' : 'text-green-600'}`}>
                  {stat.value}
                </h2>
              </div>
            </Card>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="bg-red-50 p-4 rounded-xl flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
          <div className="flex items-center gap-4 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search transactions"
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-red-500"
              />
            </div>

            <div className="flex gap-2">
              {['All', 'Received', 'Spent'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 w-full md:w-auto">
            <Button variant="outline" className="bg-white border-gray-200 text-gray-600 hover:bg-gray-50 gap-2">
              <Filter className="w-4 h-4" />
              Filter
            </Button>
            <Button variant="outline" className="bg-white border-gray-200 text-gray-600 hover:bg-gray-50 gap-2">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Recent Transactions List */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Transactions</h2>
          <div className="space-y-4">
            {transactions.map((tx) => (
              <Card key={tx.id} className="p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${tx.type === 'received' ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                      {tx.type === 'received' ? (
                        <TrendingUp className="w-5 h-5 text-green-600" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{tx.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {tx.date} • {tx.orderId}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 w-full md:w-auto pl-14 md:pl-0">
                    <span className={`font-bold text-lg ${tx.type === 'received' ? 'text-green-600' : 'text-red-600'
                      }`}>
                      {tx.amount} Points
                    </span>
                    <Badge className={`${tx.statusColor} border-none px-3 py-1 font-medium`}>
                      {tx.status}
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

      </main>

      {/* Footer */}
      <Footer />

      {/* Contact Trigger (Visual only based on image) */}
      <div className="fixed left-0 top-1/2 -translate-y-1/2 bg-red-600 text-white py-3 px-1 rounded-r-md writing-mode-vertical text-xs font-bold cursor-pointer hover:bg-red-700 transition-colors shadow-lg z-40 hidden md:block" style={{ writingMode: 'vertical-rl' }}>
        Contact Us
      </div>
    </div>
  );
};

export default ClientEmployeeTransactionHistory;
