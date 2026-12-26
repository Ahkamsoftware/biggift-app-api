
          
import { Mail, Phone, MapPin, Clock, Eye } from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaPinterestP, FaThreads, FaXTwitter } from "react-icons/fa6";
import { Link } from "react-router-dom";

import tm from "@/assets/images/big_gift_tm.svg";
import wm from "@/assets/images/big_gift_watermark.svg";
import { brandConfig } from "@/config/brandConfig";
import { useNewsletter } from "@/hooks/useNewsletter";

// Only networks with a real profile URL in brandConfig are shown.
const SOCIAL_LINKS = [
  { Icon: FaInstagram, href: brandConfig.social.instagram, label: "Instagram" },
  { Icon: FaFacebookF, href: brandConfig.social.facebook, label: "Facebook" },
  { Icon: FaLinkedinIn, href: brandConfig.social.linkedin, label: "LinkedIn" },
  { Icon: FaThreads, href: brandConfig.social.threads, label: "Threads" },
  { Icon: FaPinterestP, href: brandConfig.social.pinterest, label: "Pinterest" },
  { Icon: FaXTwitter, href: brandConfig.social.twitter, label: "X (Twitter)" },
].filter((link) => !!link.href);

export default function Footer() {
  const newsletter = useNewsletter("footer");
  return (
    <footer className="bg-gray-800 dark:bg-[#121215] dark:border-t dark:border-white/5 text-gray-400 relative overflow-hidden">
      {/* Background watermark - BIGGIFT text */}
    <div className="absolute inset-0 flex justify-end items-center opacity-5 pointer-events-none z-0">
    <img
      src={wm}
      alt="BigGift Watermark"
      className="w-[500px] h-auto object-contain"
    />
  </div>
      
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-8 relative z-10">
        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-8 lg:gap-12">
          
          {/* Left Column - Brand + Description + Contact */}
          <div className="lg:col-span-2 space-y-6">
            {/* Logo & Brand */}
            <div className="flex items-center gap-2">
  <img
    src={tm}
    alt="BigGift Logo"
    className="h-15 w-15 object-contain"
  />
  <span className="text-brand-600 font-bold text-xl">MULTI MARKETING</span>
</div>

            
            {/* Description */}
            <p className="text-gray-300 text-sm leading-relaxed">
              Your trusted partner for premium corporate gifting solutions. We help businesses build stronger relationships through thoughtfully curated, high-quality branded merchandise.
            </p>
            
            {/* Get in Touch Section */}
            <div className="space-y-4">
              <h4 className="text-white font-semibold text-lg">Get in Touch</h4>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="text-brand-600 h-4 w-4 shrink-0 mt-1" />
                  <div>
                    <a
                      href={brandConfig.contact.addressMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      <address className="not-italic">
                        {brandConfig.contact.addressLines.map((line) => (
                          <span key={line} className="block">{line}</span>
                        ))}
                      </address>
                      <span className="sr-only">(opens Google Maps in a new tab)</span>
                    </a>
                    <a
                      href={brandConfig.contact.officeStreetViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-1.5 text-xs text-brand-600 hover:text-white transition-colors"
                    >
                      <Eye className="w-3 h-3" />
                      Office View
                    </a>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <Phone className="text-brand-600 h-4 w-4 shrink-0 mt-1" />
                  <div className="text-gray-400">
                    <div><a href="tel:+917848992992" className="hover:text-white transition-colors">+91 7848992992</a></div>
                    <div><a href="tel:+919341362214" className="hover:text-white transition-colors">+91 9341362214</a></div>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <Mail className="text-brand-600 h-4 w-4 shrink-0 mt-1" />
                  <div className="text-gray-400">
                    <div><a href="mailto:admin@multimarketing.in" className="hover:text-white transition-colors">admin@multimarketing.in</a></div>
                    <div><a href="mailto:raj@multimarketing.in" className="hover:text-white transition-colors">raj@multimarketing.in</a></div>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <Clock className="text-brand-600 h-4 w-4 shrink-0 mt-1" />
                  <div className="text-gray-400">
                    <div>Mon–Fri: 9:00AM–7:00PM</div>
                    <div>Sat: 10:00AM–4:00PM</div>
                  </div>
                </div>
              </div>
            </div>

            
          </div>
          
          {/* Right Side - Navigation + Newsletter */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Navigation Links Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              
              {/* Company */}
              <div className="space-y-4">
                <h4 className="text-white font-semibold text-base">Company</h4>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><Link to="/about-us" className="hover:text-white transition-colors">About Us</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Our Team</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Careers</Link></li>
                  <li><Link to="/blog" className="hover:text-white transition-colors">Press & Media</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Sustainability</Link></li>
                </ul>
              </div>
              
              {/* Services */}
              <div className="space-y-4">
                <h4 className="text-white font-semibold text-base">Services</h4>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><Link to="/products" className="hover:text-white transition-colors">Corporate Gifts</Link></li>
                  <li><Link to="/brand-store" className="hover:text-white transition-colors">Brand Store Setup</Link></li>
                  <li><Link to="/products" className="hover:text-white transition-colors">Custom Branding</Link></li>
                  <li><Link to="/products" className="hover:text-white transition-colors">Bulk Orders</Link></li>
                  <li><Link to="/products" className="hover:text-white transition-colors">Design Services</Link></li>
                </ul>
              </div>
              
              {/* Support */}
              <div className="space-y-4">
                <h4 className="text-white font-semibold text-base">Support</h4>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Help Center</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Contact Us</Link></li>
                  <li><Link to="/products" className="hover:text-white transition-colors">Track Order</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Returns</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">FAQ</Link></li>
                </ul>
              </div>
              
              {/* Legal */}
              <div className="space-y-4">
                <h4 className="text-white font-semibold text-base">Legal</h4>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Terms of Service</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Cookie Policy</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Refund Policy</Link></li>
                  <li><Link to="/about-us" className="hover:text-white transition-colors">Shipping Policy</Link></li>
                </ul>
              </div>
            </div>
            {/* Social Links - Moved here */}
            <div className="space-y-4 pt-6 border-t border-gray-700">
              <h4 className="text-white font-semibold text-base">Follow Us</h4>
              <div className="flex flex-wrap gap-3">
                {SOCIAL_LINKS.map(({ Icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`BIGGIFT on ${label}`}
                    className="w-10 h-10 bg-gray-700 hover:bg-brand-600 rounded-lg flex items-center justify-center transition-colors duration-200"
                  >
                    <Icon className="w-5 h-5 text-white" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

       {/* Newsletter Section */}
<div className="w-full  py-10 ">
  <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
    
    {/* Left: Title + Description */}
    <div className="flex flex-col text-center md:text-left">
      <h4 className="text-white font-semibold text-lg">Stay Updated</h4>
      <p className="text-sm text-gray-400">
        Subscribe to our newsletter for the latest updates and offers.
      </p>
    </div>

    {/* Right: Email + Button */}
    <form onSubmit={newsletter.submit} noValidate className="flex w-full max-w-md">
      <label htmlFor="footer-newsletter-email" className="sr-only">Email for newsletter</label>
      <input
        id="footer-newsletter-email"
        type="email"
        autoComplete="email"
        value={newsletter.email}
        onChange={(e) => newsletter.setEmail(e.target.value)}
        placeholder="Enter your email"
        className="min-w-0 flex-1 px-4 py-3 bg-gray-700 text-white placeholder-gray-400 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-600 border-0"
      />
      <button
        type="submit"
        disabled={newsletter.submitting}
        className="shrink-0 px-4 sm:px-6 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold rounded-r-lg transition-colors duration-200"
      >
        {newsletter.submitting ? "…" : "Subscribe"}
      </button>
    </form>

  </div>
</div>


          </div>
        </div>
        
        {/* Copyright */}
        <div className="mt-12 pt-6 border-t border-gray-700">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-400">
            <p>Copyright © {new Date().getFullYear()} BIGGIFT. A Brand of MULTI MARKETING Company. All Rights Reserved.</p>
            <p>
              Developed and maintained by{' '}
              <a
                href="https://www.ahkamintellectualsolutions.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-600 hover:text-white underline-offset-2 hover:underline transition-colors"
              >
                Ahkam
              </a>
            </p>
            <div className="flex items-center gap-4">
              <span>ISO 9001:2015 Certified</span>
              <span>|</span>
              <span>GST:27ABCDEF1234F1Z5</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
