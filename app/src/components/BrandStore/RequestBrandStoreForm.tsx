import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../lib/store';
import { submitBrandStoreRequest, resetFormSubmission, BrandStoreFormData } from '../../lib/features/brandStorreSlice';
import { useToast } from '../../hooks/use-toast';

// Comprehensive list of free / consumer email providers
const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.co.uk',
  'yahoo.com.au', 'ymail.com', 'hotmail.com', 'hotmail.co.uk', 'hotmail.fr',
  'hotmail.in', 'live.com', 'live.in', 'live.co.uk', 'outlook.com',
  'outlook.in', 'msn.com', 'icloud.com', 'me.com', 'mac.com',
  'aol.com', 'rediffmail.com', 'protonmail.com', 'proton.me',
  'tutanota.com', 'zohomail.com', 'mail.com', 'inbox.com',
  'gmx.com', 'gmx.net', 'yandex.com', 'yandex.ru', 'qq.com',
  'naver.com', '163.com', '126.com', 'rocketmail.com', 'fastmail.com',
  'hushmail.com', 'lycos.com', 'excite.com', 'btinternet.com',
  'virginmedia.com', 'blueyonder.co.uk', 'shaw.ca', 'rogers.com',
  'telus.net', 'sympatico.ca', 'bell.net', 'sbcglobal.net',
  'bellsouth.net', 'comcast.net', 'verizon.net', 'att.net',
]);

const isBusinessEmail = (email: string): boolean => {
  const parts = email.toLowerCase().trim().split('@');
  if (parts.length !== 2 || !parts[1]) return false;
  return !FREE_EMAIL_DOMAINS.has(parts[1]);
};


const RequestBrandStoreForm: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  const { formSubmission } = useSelector((state: RootState) => state.brandStore);
  const [emailError, setEmailError] = useState<string>('');
  
  const [formData, setFormData] = useState<BrandStoreFormData>({
    companyName: '',
    contactName: '',
    businessEmail: '',
    phoneNumber: '',
    gstNumber: '',
    industry: '',
    numberOfEmployees: '',
    companyAddress: '',
  });

  const industries = [
    'Technology',
    'Healthcare',
    'Finance',
    'Education',
    'Retail',
    'Manufacturing',
    'Consulting',
    'Other'
  ];

  const employeeRanges = [
    '1-10',
    '11-50',
    '51-200',
    '201-500',
    '501-1000',
    '1000+'
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear email error as user types
    if (name === 'businessEmail') {
      setEmailError('');
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate business email before submitting
    if (!isBusinessEmail(formData.businessEmail)) {
      setEmailError('Please enter a valid business email. Personal email addresses (Gmail, Yahoo, Hotmail, etc.) are not accepted.');
      return;
    }

    try {
      await dispatch(submitBrandStoreRequest(formData)).unwrap();
      toast({
        title: "Request Submitted Successfully!",
        description: "We'll contact you within 24 hours to discuss your brand store requirements.",
      });
      // Reset form
      setFormData({
        companyName: '',
        contactName: '',
        businessEmail: '',
        phoneNumber: '',
        gstNumber: '',
        industry: '',
        numberOfEmployees: '',
        companyAddress: '',
      });
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: formSubmission.error || "Please try again later.",
        variant: "destructive",
      });
    }
  };

  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-foreground mb-4">Request Your Brand Store</h2>
            <p className="text-xl text-muted-foreground">
              Get started with your custom branded merchandise store today. 
              Fill out the form below and we'll create a personalized demo for you.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 bg-red-200 py-5 px-5 rounded-2xl">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="companyName" className="block text-sm font-medium text-foreground mb-2">
                  Company Name *
                </label>
                <input
                  type="text"
                  id="companyName"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                  placeholder="Enter your company name"
                />
              </div>

              <div>
                <label htmlFor="contactName" className="block text-sm font-medium text-foreground mb-2">
                  Contact Name *
                </label>
                <input
                  type="text"
                  id="contactName"
                  name="contactName"
                  value={formData.contactName}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                  placeholder="Enter contact person name"
                />
              </div>

              <div>
                <label htmlFor="businessEmail" className="block text-sm font-medium text-foreground mb-2">
                  Business Email *
                </label>
                <input
                  type="email"
                  id="businessEmail"
                  name="businessEmail"
                  value={formData.businessEmail}
                  onChange={handleInputChange}
                  onBlur={() => {
                    if (formData.businessEmail && !isBusinessEmail(formData.businessEmail)) {
                      setEmailError('Please enter a valid business email. Personal email addresses (Gmail, Yahoo, Hotmail, etc.) are not accepted.');
                    }
                  }}
                  required
                  className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition ${
                    emailError
                      ? 'border-red-500 focus:ring-red-400 bg-red-50'
                      : 'border-gray-300 focus:ring-primary focus:border-primary'
                  }`}
                  placeholder="e.g. john@yourcompany.com"
                />
                {emailError && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-start gap-1">
                    <svg className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10A8 8 0 11 2 10a8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {emailError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="phoneNumber" className="block text-sm font-medium text-foreground mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                  placeholder="Enter your phone number"
                />
              </div>

              <div>
                <label htmlFor="gstNumber" className="block text-sm font-medium text-foreground mb-2">
                  GST Number
                </label>
                <input
                  type="text"
                  id="gstNumber"
                  name="gstNumber"
                  value={formData.gstNumber}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                  placeholder="Enter your GST number"
                />
              </div>

              <div>
                <label htmlFor="industry" className="block text-sm font-medium text-foreground mb-2">
                  Industry *
                </label>
                <select
                  id="industry"
                  name="industry"
                  value={formData.industry}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="">Select your industry</option>
                  {industries.map((industry) => (
                    <option key={industry} value={industry}>{industry}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="numberOfEmployees" className="block text-sm font-medium text-foreground mb-2">
                  Number of Employees *
                </label>
                <select
                  id="numberOfEmployees"
                  name="numberOfEmployees"
                  value={formData.numberOfEmployees}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="">Select employee range</option>
                  {employeeRanges.map((range) => (
                    <option key={range} value={range}>{range}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="companyAddress" className="block text-sm font-medium text-foreground mb-2">
                Company Address *
              </label>
              <textarea
                id="companyAddress"
                name="companyAddress"
                value={formData.companyAddress}
                onChange={handleInputChange}
                required
                rows={4}
               className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
  placeholder="Enter your complete company address"
              />
            </div>

            <div className="text-center">
              <button
                type="submit"
                disabled={formSubmission.loading}
                className="bg-primary hover:bg-primary-hover text-primary-foreground px-8 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {formSubmission.loading ? 'Submitting...' : 'Continue To Requirements'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default RequestBrandStoreForm;