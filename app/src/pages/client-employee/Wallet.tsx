import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Search, Wallet, ArrowLeft, Gift, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import Footer from '@/components/screens/Home/Footer';

const ClientEmployeeWallet = () => {
  const navigate = useNavigate();
  const [topUpAmount, setTopUpAmount] = useState('500');

  const quickSelectOptions = [
    { label: '500 Points', value: '500' },
    { label: '1000 Points', value: '1000' },
    { label: '2000 Points', value: '2000' },
    { label: '5000 Points', value: '5000' },
  ];

  const recentTopUps = [
    {
      id: 1,
      points: '1,000',
      status: 'Pending',
      date: '2 days ago',
      color: 'bg-yellow-100 text-yellow-700',
      borderColor: 'border-yellow-400'
    },
    {
      id: 2,
      points: '2,500',
      status: 'Added',
      date: '1 week ago',
      color: 'bg-green-100 text-green-700',
      borderColor: 'border-green-400'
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
          <h1 className="text-2xl font-bold text-gray-900">Voucher Top-Up</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Column (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <h2 className="text-lg font-bold text-gray-900">Current Balance</h2>

            {/* Wallet Card */}
            <Card className="bg-red-600 text-white p-6 rounded-2xl shadow-lg border-none overflow-hidden relative">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                    <Wallet className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Biggy Wallet</h2>
                    <p className="text-sm text-white/80">Digital Vouchers</p>
                  </div>
                </div>
                <Gift className="w-6 h-6 text-white/80" />
              </div>

              <div className="mt-8">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold">2,500</span>
                  <span className="text-lg font-medium opacity-90">Points</span>
                </div>
                <p className="text-sm mt-1 text-white/80">₹2,500 equivalent (1 Point = ₹1)</p>
              </div>
            </Card>

            {/* How Top-Up Works */}
            <Card className="p-6 rounded-2xl border-none shadow-sm bg-white">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-gray-100 p-2 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-gray-600" />
                </div>
                <h3 className="font-bold text-gray-900 text-lg">How Top-Up Works</h3>
              </div>

              <div className="space-y-6 relative">
                {/* Connecting Line */}
                <div className="absolute left-[15px] top-8 bottom-8 w-0.5 bg-gray-200 -z-10"></div>

                {[
                  { id: 1, text: "Enter a top-up request with the amount and reason." },
                  { id: 2, text: "Your need to pay a amount to all type of payment mode." },
                  { id: 3, text: "Vouchers will be added to your wallet upon." }
                ].map((step) => (
                  <div key={step.id} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm border-2 border-white">
                      {step.id}
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed pt-1">
                      {step.text}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column (8 cols) */}
          <div className="lg:col-span-8 space-y-8">

            {/* Request Voucher Top-Up Card */}
            <Card className="p-8 rounded-2xl shadow-sm border border-gray-100 bg-white">
              <div className="flex items-center gap-3 mb-8 pb-4 border-b border-gray-50">
                <Wallet className="w-6 h-6 text-gray-400" />
                <h2 className="text-lg font-bold text-gray-900">Request Voucher Top-Up</h2>
              </div>

              <div className="space-y-8">
                {/* Amount Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Request Amount (Biggy Points)
                  </label>
                  <Input
                    type="number"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    className="h-12 text-lg font-medium"
                    placeholder="Enter amount"
                  />
                  <p className="text-xs text-gray-500 mt-2 font-medium">1 Biggy Point = ₹1</p>
                </div>

                {/* Quick Select */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Quick Select
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {quickSelectOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setTopUpAmount(option.value)}
                        className={`py-2 px-3 rounded-lg text-sm font-medium transition-all border ${topUpAmount === option.value
                            ? 'bg-red-50 border-red-200 text-red-700 ring-1 ring-red-200'
                            : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Reason */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Reason For Request *
                  </label>
                  <Textarea
                    placeholder="Needed Reason"
                    className="min-h-[100px] resize-none"
                  />
                </div>

                <Button className="w-full bg-red-600 hover:bg-red-700 text-white font-bold h-12 text-base rounded-xl shadow-md transition-all hover:shadow-lg">
                  Pay Now
                </Button>
              </div>
            </Card>

            {/* Recent Top-Ups */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Recent Top-Ups</h2>
              <div className="space-y-4">
                {recentTopUps.map((topUp) => (
                  <div
                    key={topUp.id}
                    className={`flex items-center justify-between p-4 rounded-xl border-l-4 bg-gray-50/50 ${topUp.borderColor}`}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl font-bold text-gray-900">{topUp.points} Points</span>
                      </div>
                      <p className="text-sm text-gray-500">{topUp.status} {topUp.date}</p>
                    </div>
                    <Badge className={`${topUp.color} border-none px-3 py-1 font-medium`}>
                      {topUp.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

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

export default ClientEmployeeWallet;
