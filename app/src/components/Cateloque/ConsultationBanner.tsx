import React from 'react';

const ConsultationBanner: React.FC = () => (
  <div className="bg-pink-100 p-8 rounded-lg flex flex-col items-center shadow mt-8 mb-12">
    <h3 className="text-xl font-bold mb-2">Need a Custom Catalogue?</h3>
    <p className="text-center text-gray-600 mb-4">Looking for specific products or customized pricing? We can create a personalized catalogue tailored to your requirements and budget.</p>
    <div className="flex gap-4">
      <button className="bg-primary text-white px-4 py-2 rounded">Request Custom Catalogue</button>
      <button className="bg-white text-primary px-4 py-2 rounded border border-primary">Contact Sales Team</button>
    </div>
  </div>
);

export default ConsultationBanner;
