import React from 'react';
import { Link } from 'react-router-dom';

const NeedCustomCatalogue: React.FC = () => {
  return (
    <section className="bg-brand-100 py-16 px-4">
      <div className="container mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          Need a <span className="text-primary">Custom Catalogue?</span>
        </h2>
        <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
          Looking for specific products or customized pricing? Our team can create a personalized 
          catalogue tailored to your exact requirements and budget.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            to="/catalogue"
            className="bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary transition-all duration-300 transform hover:scale-105"
          >
            Request Custom Catalogue
          </Link>
          <Link
            to="/contact"
            className="border-2 border-gray-600 px-8 py-3 rounded-lg font-semibold hover:bg-primary hover:text-white transition-all duration-300"
          >
            Contact Sales Team
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NeedCustomCatalogue;