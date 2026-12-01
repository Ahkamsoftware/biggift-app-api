import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Mail, Package, Heart, Edit2, ChevronRight, Eye, ShoppingCart, Trash2, Pencil } from 'lucide-react';
import Footer from '@/components/screens/Home/Footer';

const ClientEmployeeProfile = () => {
  const [activeTab, setActiveTab] = useState('Profile');

  const tabs = ['Profile', 'My Orders', 'Favorites', 'Address'];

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

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-8">
          <Link to="/client-employee/dashboard" className="hover:text-gray-900">Home</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="font-semibold text-gray-900">My Profile</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Column: Profile Card */}
          <div className="lg:col-span-4">
            <Card className="p-8 flex flex-col items-center text-center shadow-sm border border-gray-100">
              <div className="w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-white shadow-lg">
                <img
                  src="https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=1000&auto=format&fit=crop"
                  alt="John Doe"
                  className="w-full h-full object-cover"
                />
              </div>

              <h2 className="text-2xl font-bold text-gray-900 mb-1">John Doe</h2>
              <p className="text-gray-600 font-medium mb-1">Marketing Manager</p>
              <p className="text-gray-500 text-sm mb-6">Tech Solutions Inc.</p>

              <div className="w-full space-y-4 border-t border-gray-100 pt-6">
                <div className="flex items-center gap-3 text-gray-600">
                  <Mail className="w-5 h-5" />
                  <span className="text-sm">john.doe@company.com</span>
                </div>
                <div className="flex items-center gap-3 text-gray-600">
                  <Package className="w-5 h-5" />
                  <span className="text-sm">3 Orders</span>
                </div>
                <div className="flex items-center gap-3 text-gray-600">
                  <Heart className="w-5 h-5" />
                  <span className="text-sm">2 Favorites</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column: Profile Information */}
          <div className="lg:col-span-8">
            {/* Tabs */}
            <div className="bg-red-50 p-1 rounded-xl flex mb-6">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${activeTab === tab
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Profile Info Form */}
            {activeTab === 'Profile' && (
              <Card className="p-8 shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-xl font-bold text-gray-900">Profile Information</h2>
                  <Button variant="outline" className="flex items-center gap-2 text-gray-900 border-gray-200">
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Full Name</label>
                    <div className="bg-gray-100/50 rounded-lg px-4 py-3 text-gray-700 border border-gray-100">
                      John Doe
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Email Address</label>
                    <div className="bg-gray-100/50 rounded-lg px-4 py-3 text-gray-700 border border-gray-100">
                      john.doe@company.com
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Phone Number</label>
                    <div className="bg-gray-100/50 rounded-lg px-4 py-3 text-gray-700 border border-gray-100">
                      9454534777
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Company Name</label>
                    <div className="bg-gray-100/50 rounded-lg px-4 py-3 text-gray-700 border border-gray-100">
                      Tech Solutions Inc.
                    </div>
                  </div>

                  <div className="col-span-1 md:col-span-2 space-y-2">
                    <label className="text-sm font-medium text-gray-700">Designation</label>
                    <div className="bg-gray-100/50 rounded-lg px-4 py-3 text-gray-700 border border-gray-100">
                      Marketing Manager
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* My Orders Tab */}
            {activeTab === 'My Orders' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">My Orders</h2>

                {[
                  {
                    id: 'ORD-001',
                    date: '15/01/2024',
                    qty: 2,
                    total: '2550',
                    status: 'Delivered',
                    statusColor: 'bg-green-500 text-white',
                    items: 'Premium Welcome Kit',
                    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=200&auto=format&fit=crop',
                    showReorder: true
                  },
                  {
                    id: 'ORD-002',
                    date: '10/01/2024',
                    qty: 5,
                    total: '1250',
                    status: 'Out for Delivery',
                    statusColor: 'bg-blue-500 text-white',
                    items: 'Branded Water Bottle',
                    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?q=80&w=200&auto=format&fit=crop',
                    showReorder: false
                  },
                  {
                    id: 'ORD-003',
                    date: '15/01/2024',
                    qty: 1,
                    total: '3750',
                    status: 'Processing',
                    statusColor: 'bg-yellow-500 text-white',
                    items: 'Executive Desk Set',
                    image: 'https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?q=80&w=200&auto=format&fit=crop', // Replaced with a valid desk set like image
                    showReorder: false
                  }
                ].map((order) => (
                  <Card key={order.id} className="p-6 border border-gray-200 shadow-sm rounded-xl">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">Order #{order.id}</h3>
                        <p className="text-gray-500 text-sm">Placed on {order.date}</p>
                      </div>
                      <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${order.statusColor}`}>
                        {order.status}
                      </span>
                    </div>

                    <div className="flex items-start gap-4 mb-6">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-gray-100 flex-shrink-0">
                        <img src={order.image} alt="Order Item" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{order.items}</h4>
                        <p className="text-gray-500 text-sm mt-1">Qty: {order.qty}</p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t border-gray-100">
                      <div className="text-lg font-bold text-gray-900">
                        Total: ₹{order.total}
                      </div>
                      <div className="flex gap-3 w-full sm:w-auto">
                        <Button variant="outline" className="flex-1 sm:flex-none border-gray-300">
                          <Eye className="w-4 h-4 mr-2" />
                          View Details
                        </Button>
                        {order.showReorder && (
                          <Button variant="outline" className="flex-1 sm:flex-none border-gray-300">
                            <ShoppingCart className="w-4 h-4 mr-2" />
                            Reorder
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Favorites Tab */}
            {activeTab === 'Favorites' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">My Favorites</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {[
                    {
                      id: 1,
                      name: "Premium Welcome Kit",
                      price: "1250",
                      image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=300&auto=format&fit=crop"
                    },
                    {
                      id: 2,
                      name: "Eco Friendly Notebook",
                      price: "320",
                      image: "https://images.unsplash.com/photo-1544816155-12df9643f363?q=80&w=300&auto=format&fit=crop"
                    }
                  ].map((item) => (
                    <Card key={item.id} className="p-4 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                      <div className="relative h-48 rounded-lg overflow-hidden mb-4 bg-gray-100">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        <button className="absolute top-2 right-2 p-1.5 bg-white/80 hover:bg-white rounded-full text-gray-500 hover:text-red-500 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <h3 className="font-bold text-gray-900 mb-1">{item.name}</h3>
                      <p className="text-red-600 font-bold mb-4">₹ {item.price}</p>

                      <div className="flex gap-3">
                        <Button className="flex-1 bg-red-600 hover:bg-red-700 text-white">
                          Add to Cart
                        </Button>
                        <Button variant="outline" className="px-3 border-gray-200">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Address Tab */}
            {activeTab === 'Address' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Saved Address</h2>

                <div className="space-y-4">
                  {[
                    {
                      id: 1,
                      type: "Office",
                      isDefault: true,
                      name: "John Doe",
                      line1: "123 Business Park, Tech Hub",
                      line2: "Mumbai, Maharashtra - 400001"
                    },
                    {
                      id: 2,
                      type: "Home",
                      isDefault: false,
                      name: "John Doe",
                      line1: "456 Residential Area",
                      line2: "Mumbai, Maharashtra - 400002"
                    }
                  ].map((addr) => (
                    <Card key={addr.id} className="p-6 border border-gray-200 shadow-sm">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex gap-3">
                          <span className="px-3 py-1 bg-red-600 text-white text-xs font-bold rounded">
                            {addr.type}
                          </span>
                          {addr.isDefault && (
                            <span className="px-3 py-1 border border-gray-200 text-gray-500 text-xs font-medium rounded bg-white">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="h-8 w-8 p-0 border-gray-200">
                            <Pencil className="w-4 h-4 text-gray-700" />
                          </Button>
                          <Button variant="outline" size="sm" className="h-8 w-8 p-0 border-gray-200 hover:text-red-600 hover:border-red-200">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <h3 className="text-lg font-bold text-gray-900 mb-1">{addr.name}</h3>
                      <div className="text-gray-500 text-sm leading-relaxed">
                        <p>{addr.line1}</p>
                        <p>{addr.line2}</p>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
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

export default ClientEmployeeProfile;
