import { notify } from "@/lib/notify";
import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { createVendorEmployee, bulkUploadEmployeesList } from '@/lib/features/userAdminSlice';
import { fetchMyVendorInfoThunk } from '@/lib/features/vendorAdminSlice';
import { Download, Upload, Edit, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

export default function EmployeeManagement() {
  const dispatch = useDispatch<AppDispatch>();
  const { loading } = useSelector((state: RootState) => state.userAdmin);
  const { myVendorInfo } = useSelector((state: RootState) => state.vendorAdmin);

  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');

  useEffect(() => {
    dispatch(fetchMyVendorInfoThunk());
  }, [dispatch]);
  const [csvFile, setCSVFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: '',
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCSVFile(e.target.files[0]);
    }
  };

  const handleDownloadSample = () => {
    const csvContent = 'Name,Email,Phone,Department\nJohn Doe,john@example.com,9876543210,Engineering\nJane Smith,jane@example.com,9876543211,Marketing';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'employee_sample.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const handleAddEmployee = async () => {
    if (!formData.fullName || !formData.email || !formData.department) {
      notify.error('Please fill in all required fields');
      return;
    }

    try {
      const vendorId = myVendorInfo?.id || 0;
      const result = await dispatch(createVendorEmployee({
        data: {
          full_name: formData.fullName,
          email: formData.email,
          phone_number: formData.phone,
          department: formData.department,
          vendor_id: vendorId,
        },
        vendorId: vendorId
      }));

      if (createVendorEmployee.fulfilled.match(result)) {
        notify.success('Employee added successfully!');
        setFormData({
          fullName: '',
          email: '',
          phone: '',
          department: '',
        });
      } else {
        notify.error((result.payload as string) || 'Failed to add employee');
      }
    } catch (err) {
      notify.error('Error adding employee');
    }
  };

  const handleBulkUpload = async () => {
    if (!csvFile) {
      notify.error('Please select a CSV file');
      return;
    }

    try {
      const vendorId = myVendorInfo?.id || null;
      const result = await dispatch(bulkUploadEmployeesList({
        file: csvFile,
        vendorId: vendorId,
        sendTestMail: false
      }));

      if (bulkUploadEmployeesList.fulfilled.match(result)) {
        notify.error(`Bulk upload processed successfully! Total: ${result.payload.total_rows}, Successful: ${result.payload.successful}, Failed: ${result.payload.failed}`);
        setCSVFile(null);
      } else {
        notify.error((result.payload as string) || 'Failed to upload CSV file');
      }
    } catch (err) {
      notify.error('Error uploading file');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Employee Management</h1>
        <p className="text-gray-600">Add or import employees for your brand store.</p>
      </div>

      {/* Tabs */}
      <div className="bg-brand-100 rounded-[16px] p-1">
        <div className="grid grid-cols-2 gap-1">
          <button
            onClick={() => setActiveTab('single')}
            className={`py-3 px-6 rounded-[12px] font-semibold text-base transition-all ${
              activeTab === 'single'
                ? 'bg-brand-600 text-white'
                : 'bg-transparent text-gray-700 hover:text-gray-900'
            }`}
          >
            Add Single Employee
          </button>
          <button
            onClick={() => setActiveTab('bulk')}
            className={`py-3 px-6 rounded-[12px] font-semibold text-base transition-all ${
              activeTab === 'bulk'
                ? 'bg-brand-600 text-white'
                : 'bg-transparent text-gray-700 hover:text-gray-900'
            }`}
          >
            Bulk Upload
          </button>
        </div>
      </div>

      {/* Content */}
      <Card className="border-gray-200 shadow-sm">
        <CardContent className="p-8">
          {/* Single Employee Form */}
          {activeTab === 'single' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Add Individual Employee</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Full Name */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Full Name *
                  </label>
                  <Input
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Enter full name"
                    className="bg-surface border-gray-200 h-12"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Email Address *
                  </label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Enter email address"
                    className="bg-surface border-gray-200 h-12"
                  />
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Phone Number
                  </label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Enter phone number"
                    className="bg-surface border-gray-200 h-12"
                  />
                </div>

                {/* Department */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Department *
                  </label>
                  <Input
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="e.g., Engineering, Marketing"
                    className="bg-surface border-gray-200 h-12"
                  />
                </div>
              </div>

              {/* Add Employee Button */}
              <div>
                <Button 
                  onClick={handleAddEmployee}
                  disabled={loading}
                  className="bg-brand-600 hover:bg-brand-700 h-12 px-8 font-semibold"
                >
                  {loading ? 'Adding...' : 'Add Employee'}
                </Button>
              </div>

              {/* Info Message */}
              <div className="border border-gray-300 rounded-xl p-4 bg-white">
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-5 h-5 rounded-full border-2 border-gray-700 flex items-center justify-center">
                      <span className="text-gray-700 font-bold text-sm">!</span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    The employee will receive an email with login credentials and instructions to access the brand store.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Upload */}
          {activeTab === 'bulk' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-gray-900">Bulk Employee Upload</h2>

              {/* Download Sample CSV Button */}
              <div className="flex items-start gap-4">
                <Button
                  variant="outline"
                  onClick={handleDownloadSample}
                  className="h-12 px-6 font-medium border-2"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Sample CSV
                </Button>
                <p className="text-sm text-gray-600 pt-3">
                  Download the sample file to see the required format
                </p>
              </div>

              {/* Upload CSV File */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Upload CSV File
                </label>
                <div className="flex items-center gap-4">
                  <label className="cursor-pointer">
                    <div className="flex items-center gap-2 px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors h-12">
                      <Upload className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">
                        Choose File
                      </span>
                    </div>
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                  <span className="text-sm text-gray-500">
                    {csvFile ? csvFile.name : 'No File Chosen'}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              {csvFile && (
                <div className="pt-2">
                  <Button
                    onClick={handleBulkUpload}
                    disabled={loading}
                    className="bg-brand-600 hover:bg-brand-700 h-12 px-8 font-semibold"
                  >
                    {loading ? 'Uploading & Processing...' : 'Upload and Import'}
                  </Button>
                </div>
              )}

              {/* Supported Format */}
              <p className="text-sm text-gray-600">
                Supported format: CSV with columns - Name, Email, Phone, Department
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
