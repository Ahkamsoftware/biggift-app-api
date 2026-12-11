import { ThemeToggle } from '@/theme/ThemeToggle';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, Plus, Minus, ArrowLeft } from 'lucide-react';
import Footer from '@/components/screens/Home/Footer';
import { Input } from '@/components/ui/input';

const ClientEmployeeOrders = () => {
  const navigate = useNavigate();

  // Mock Cart Data
  const [cartItems, setCartItems] = useState([
    {
      id: 1,
      name: 'Premium Cotton T-Shirt',
      desc: 'Logo on chest, Navy Blue, Size: L',
      price: 500,
      quantity: 2,
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=1780&auto=format&fit=crop'
    },
    {
      id: 2,
      name: 'Wireless Power Bank',
      desc: 'Company logo engraved, Black',
      price: 2000,
      quantity: 1,
      image: 'https://images.unsplash.com/photo-1609592424393-2c18d18d4d67?q=80&w=1780&auto=format&fit=crop'
    }
  ]);

  const updateQuantity = (id: number, change: number) => {
    setCartItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + change);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  // Calculations
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const gst = Math.round(subtotal * 0.18); // Assuming 18% GST
  const total = subtotal + gst;
  const biggyPoints = 3000; // Mock current points
  const balancePoints = biggyPoints - total;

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
              <Input
                type="text"
                placeholder="Search Products" className="pl-10 pr-4 bg-gray-50 rounded-lg"
              />
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            </div>
            <ThemeToggle />
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="w-10 h-10 bg-brand-600 rounded-full flex items-center justify-center text-white font-semibold shadow-sm">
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

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 mb-8">
          <button
            onClick={() => navigate('/client-employee/dashboard')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back To Store</span>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Shopping Cart</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Cart Items List */}
          <div className="lg:col-span-8 space-y-6">
            {cartItems.map((item) => (
              <Card key={item.id} className="p-6 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                <div className="w-32 h-32 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-gray-900">{item.name}</h3>
                  <p className="text-gray-500 text-sm mt-1">{item.desc}</p>
                  <p className="text-brand-600 text-xl font-bold mt-3">₹{item.price}</p>
                </div>

                <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-1 border border-gray-200">
                  <button aria-label="Decrease quantity"
                    onClick={() => updateQuantity(item.id, -1)}
                    className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm border border-gray-200 hover:bg-gray-50 text-gray-600"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center font-bold text-gray-900">{item.quantity}</span>
                  <button aria-label="Add"
                    onClick={() => updateQuantity(item.id, 1)}
                    className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm border border-gray-200 hover:bg-gray-50 text-gray-600"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </Card>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-4">
            <Card className="bg-brand-50 border-none shadow-sm p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>

              <div className="space-y-4 mb-6 border-b border-brand-100 pb-6">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-gray-900">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>GST (18%)</span>
                  <span className="font-medium text-gray-900">₹{gst}</span>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">Total</span>
                  <span className="text-lg font-bold text-gray-900">₹{total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">BIGGY Points</span>
                  <span className="text-lg font-bold text-gray-900">{total.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex justify-between items-center mb-8 pt-4 border-t border-brand-100">
                <span className="text-lg font-bold text-gray-900">Balance Points</span>
                <span className="text-lg font-bold text-gray-900">{balancePoints.toFixed(2)}</span>
              </div>

              <Button className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold h-12 text-base rounded-lg shadow-md">
                Place Order
              </Button>
            </Card>
          </div>

        </div>

      </main>

      {/* Footer */}
      <Footer />

      {/* Contact Trigger (Visual only based on image) */}
      <div className="fixed left-0 top-1/2 -translate-y-1/2 bg-brand-600 text-white py-3 px-1 rounded-r-md writing-mode-vertical text-xs font-bold cursor-pointer hover:bg-brand-700 transition-colors shadow-lg z-40 hidden md:block" style={{ writingMode: 'vertical-rl' }}>
        Contact Us
      </div>
    </div>
  );
};

export default ClientEmployeeOrders;
