import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Facebook, Twitter, Instagram, Linkedin } from 'lucide-react';
import { brandConfig } from '@/config/brandConfig';

export const ProductFooter = () => {
  const footerSections = [
    {
      title: 'Company',
      links: [
        'About Us',
        'Our Team', 
        'Careers',
        'Press & Media',
        'Sustainability'
      ]
    },
    {
      title: 'Services',
      links: [
        'Corporate Gifts',
        'Brand Store Setup',
        'Custom Branding',
        'Bulk Orders',
        'Design Services'
      ]
    },
    {
      title: 'Support',
      links: [
        'Help Center',
        'Contact Us',
        'Track Order',
        'Returns',
        'FAQ'
      ]
    },
    {
      title: 'Legal',
      links: [
        'Privacy Policy',
        'Terms of Service',
        'Cookie Policy',
        'Refund Policy',
        'Shipping Policy'
      ]
    }
  ];

  return (
    <footer className="bg-slate-900 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
          {/* Company Info */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-red-500 rounded flex items-center justify-center">
                <span className="text-white font-bold text-sm">BIG</span>
              </div>
              <span className="text-xl font-bold">{brandConfig.companyName}</span>
            </div>
            <p className="text-slate-300 mb-6 leading-relaxed">
              Your trusted partner for premium corporate gifting solutions. We help businesses build stronger relationships through thoughtfully curated, high-quality branded merchandise.
            </p>
            
            <div className="mb-6">
              <h4 className="font-semibold mb-3">Get In Touch</h4>
              <div className="space-y-2 text-sm text-slate-300">
                <p>Lakkasandra, Lakkasandra Extension,</p>
                <p>Wilson Garden, Bengaluru, Karnataka 560027</p>
                <p>+91 7848399992</p>
                <p>+91 9341362714</p>
                <p>admin@multimarketing.in</p>
                <p>care@multimarketing.in</p>
                <div className="mt-3">
                  <p>Mon-Fri: 9:00AM- 7:00PM</p>
                  <p>Sat: 10:00AM-4:00PM</p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Links */}
          {footerSections.map((section) => (
            <div key={section.title}>
              <h4 className="font-semibold mb-4">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-slate-300 hover:text-white transition-colors text-sm">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Social Media & Newsletter */}
        <div className="border-t border-slate-700 mt-8 pt-8">
          <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
            <div>
              <h4 className="font-semibold mb-3">Follow Us</h4>
              <div className="flex gap-3">
                <Button variant="outline" size="icon" className="border-slate-600 hover:bg-slate-800">
                  <Facebook className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="border-slate-600 hover:bg-slate-800">
                  <Twitter className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="border-slate-600 hover:bg-slate-800">
                  <Instagram className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="border-slate-600 hover:bg-slate-800">
                  <Linkedin className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 max-w-md">
              <h4 className="font-semibold mb-3">Stay Updated</h4>
              <p className="text-sm text-slate-300 mb-3">
                Subscribe to our newsletter for the latest updates and offers.
              </p>
              <div className="flex gap-2">
                <Input 
                  placeholder="Enter your email" 
                  className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-400"
                />
                <Button className="bg-red-500 hover:bg-red-600">
                  Subscribe
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-slate-700 mt-8 pt-6 text-center">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-slate-400">
            <p>{brandConfig.copyrightText}</p>
            <div className="flex gap-6">
              <span>ISO 9001:2015 Certified</span>
              <span>GST:29AABCM9234F2S</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};