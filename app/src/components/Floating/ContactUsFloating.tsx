import React, { useState } from 'react';

const ContactUsFloating: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleContactClick = () => {
    setIsExpanded(!isExpanded);
    // You can add contact form modal or redirect logic here
    console.log('Contact us clicked');
  };

  return (
    <>
      <button
        onClick={handleContactClick}
        className="floating-contact hover:shadow-lg text-xs sm:text-sm md:text-base px-2 sm:px-3 py-4 sm:py-6 md:py-8"
        aria-label="Contact Us"
      >
        <span className="font-semibold tracking-wider">
          Contact Us
        </span>
      </button>

      {/* Optional: Contact Form Modal/Popup */}
      {isExpanded && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-card rounded-lg p-4 sm:p-6 w-full max-w-xs sm:max-w-md mx-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base sm:text-lg font-semibold text-foreground">Contact Us</h3>
              <button
                onClick={() => setIsExpanded(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                  Name
                </label>
                <input
                  type="text"
                  className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-ring text-sm"
                  placeholder="Your name"
                />
              </div>
              
              <div>
                <label className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-ring text-sm"
                  placeholder="Your email"
                />
              </div>
              
              <div>
                <label className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                  Message
                </label>
                <textarea
                  rows={3}
                  className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-ring text-sm"
                  placeholder="Your message"
                />
              </div>
              
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                <button
                  type="submit"
                  className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground py-2 rounded font-medium transition-colors text-sm"
                >
                  Send Message
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="flex-1 border border-border text-foreground hover:bg-accent py-2 rounded font-medium transition-colors text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ContactUsFloating;