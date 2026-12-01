import React from "react";
import Location from "../../assets/images/location.png";
import Clock from "../../assets/images/clock.png";
import Mail from "../../assets/images/mail.png";
import Phone from "../../assets/images/phone.png";
import FooterBg from "../../assets/images/footer-bg.png";
import FaceBook from "../../assets/images/facebook.png";
import InstaGram from "../../assets/images/instagram.png";
import Twitter from "../../assets/images/twitter.png";
import LinkedIn from "../../assets/images/linkedin.png";
import logo from "../../assets/images/big_gift_tm.svg";
import { brandConfig } from "@/config/brandConfig";

const Footer = () => {
  return (
    <div className="bg-[#111828] relative pt-8 w-full overflow-hidden" style={{ zIndex: 100 }}>
      {/* Background Image */}
      <img
        src={FooterBg}
        alt="Footer Background"
        className="absolute bottom-0 right-0 w-[200px] sm:w-[280px] lg:w-[450px] opacity-5 pointer-events-none select-none"
      />

      {/* Top Section - Company Columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-10 px-6 sm:px-10 lg:px-24 pb-4 relative z-10">
        {/* Col 1 - Company Intro */}
        <div>
          <div className="flex items-center gap-4">
            <img
              className="h-12 w-auto"
              src={logo}
              
              alt="Big Gift Logo"
            />
            <p className="text-[#DA251C] font-bold text-[20px] sm:text-[22px]">
              {brandConfig.companyName}
            </p>
          </div>
          <p className="text-[#717987] text-[15px] mt-3 leading-6">
            Your trusted partner for premium corporate gifting solutions. We help
            businesses build stronger relationships through thoughtfully curated,
            high-quality branded merchandise.
          </p>
        </div>

        {/* Col 2 - Company */}
        <div>
          <p className="text-[#B6B8BD] font-bold text-[18px] pb-3">Company</p>
          <ul className="text-[#68707F]">
            <li className="pb-2"><a href="/about" className="hover:text-blue-600">About Us</a></li>
            <li className="pb-2"><a href="/team" className="hover:text-blue-600">Our Team</a></li>
            <li className="pb-2"><a href="/careers" className="hover:text-blue-600">Careers</a></li>
            <li className="pb-2"><a href="/press-media" className="hover:text-blue-600">Press & Media</a></li>
            <li className="pb-2"><a href="/sustainability" className="hover:text-blue-600">Sustainability</a></li>
          </ul>
        </div>

        {/* Col 3 - Services */}
        <div>
          <p className="text-[#B6B8BD] font-bold text-[18px] pb-3">Services</p>
          <ul className="text-[#68707F]">
            <li className="pb-2"><a href="/corporate-gifts" className="hover:text-blue-600">Corporate Gifts</a></li>
            <li className="pb-2"><a href="/brand-store" className="hover:text-blue-600">Brand Store Setup</a></li>
            <li className="pb-2"><a href="/custom-branding" className="hover:text-blue-600">Custom Branding</a></li>
            <li className="pb-2"><a href="/bulk-orders" className="hover:text-blue-600">Bulk Orders</a></li>
            <li className="pb-2"><a href="/design-services" className="hover:text-blue-600">Design Services</a></li>
          </ul>
        </div>

        {/* Col 4 - Support */}
        <div>
          <p className="text-[#B6B8BD] font-bold text-[18px] pb-3">Support</p>
          <ul className="text-[#68707F]">
            <li className="pb-2"><a href="/help-center" className="hover:text-blue-600">Help Center</a></li>
            <li className="pb-2"><a href="/contact" className="hover:text-blue-600">Contact Us</a></li>
            <li className="pb-2"><a href="/track-order" className="hover:text-blue-600">Track Order</a></li>
            <li className="pb-2"><a href="/returns" className="hover:text-blue-600">Returns</a></li>
            <li className="pb-2"><a href="/faq" className="hover:text-blue-600">FAQ</a></li>
          </ul>
        </div>

        {/* Col 5 - Legal */}
        <div>
          <p className="text-[#B6B8BD] font-bold text-[18px] pb-3">Legal</p>
          <ul className="text-[#68707F]">
            <li className="pb-2"><a href="/privacy-policy" className="hover:text-blue-600">Privacy Policy</a></li>
            <li className="pb-2"><a href="/terms" className="hover:text-blue-600">Terms of Service</a></li>
            <li className="pb-2"><a href="/cookie-policy" className="hover:text-blue-600">Cookie Policy</a></li>
            <li className="pb-2"><a href="/refund-policy" className="hover:text-blue-600">Refund Policy</a></li>
            <li className="pb-2"><a href="/shipping-policy" className="hover:text-blue-600">Shipping Policy</a></li>
          </ul>
        </div>
      </div>

      {/* Middle Section - Contact + Subscribe */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2.7fr_3fr_3fr] gap-10 px-6 sm:px-10 lg:px-24 pb-10 relative z-10">
        {/* Get in Touch */}
        <div>
          <p className="text-[#B6B8BD] font-bold text-[18px] pb-3">Get in Touch</p>

          {/* Address */}
          <div className="flex py-2 items-start">
            <img src={Location} alt="Location" className="w-7 h-7 mt-1" />
            <a
              href="https://www.google.com/maps?q=Lakkasandra,+Lakkasandra+Extension,+Wilson+Garden,+Bengaluru,+Karnataka+560027"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#6E7684] text-[14px] font-medium leading-6 ps-3 hover:text-blue-600"
            >
              Lakkasandra, Lakkasandra Extension, Wilson Garden, Bengaluru,
              Karnataka 560027
            </a>
          </div>

          {/* Phone */}
          <div className="flex pb-2 items-start">
            <img src={Phone} alt="Phone" className="w-7 h-7 mt-1" />
            <div className="ps-3">
              <a href="tel:+917848992992" className="block text-[#6E7684] hover:text-blue-600 text-[14px]">
                +91 7848992992
              </a>
              <a href="tel:+919341362214" className="block text-[#6E7684] hover:text-blue-600 text-[14px]">
                +91 9341362214
              </a>
            </div>
          </div>

          {/* Email */}
          <div className="flex pb-2 items-start">
            <img src={Mail} alt="Mail" className="w-7 h-7 mt-1" />
            <div className="ps-3">
              <a href="mailto:admin@multimarketing.in" className="block text-[#6E7684] hover:text-blue-600 text-[14px]">
                admin@multimarketing.in
              </a>
              <a href="mailto:raj@multimarketing.in" className="block text-[#6E7684] hover:text-blue-600 text-[14px]">
                raj@multimarketing.in
              </a>
            </div>
          </div>

          {/* Working Hours */}
          <div className="flex pb-2 items-start">
            <img src={Clock} alt="Clock" className="w-7 h-7 mt-1" />
            <p className="text-[#6E7684] text-[14px] ps-3 leading-6">
              Mon-Fri: 9:00AM-7:00PM
              <br />
              Sat: 10:00AM-4:00PM
            </p>
          </div>
        </div>

        {/* Follow Us + Stay Updated */}
        <div>
          <p className="text-[#B6B8BD] font-bold text-[18px] pb-3">Follow Us</p>
          <div className="flex gap-4 flex-wrap">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">
              <img src={FaceBook} alt="Facebook" className="w-8 h-8 hover:opacity-80" />
            </a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer">
              <img src={Twitter} alt="Twitter" className="w-8 h-8 hover:opacity-80" />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">
              <img src={InstaGram} alt="Instagram" className="w-8 h-8 hover:opacity-80" />
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer">
              <img src={LinkedIn} alt="LinkedIn" className="w-8 h-8 hover:opacity-80" />
            </a>
          </div>

          <div className="mt-8">
            <p className="text-[#B6B8BD] font-bold text-[18px] pb-3">Stay Updated</p>
            <p className="text-[#717987] text-[15px]">
              Subscribe to our newsletter for the latest updates and offers.
            </p>
          </div>
        </div>

        {/* Subscribe Input */}
        <div className="flex items-center justify-center lg:justify-end">
          <div className="bg-[#2A3646] rounded-sm opacity-70 flex w-full sm:w-auto">
            <input
              placeholder="Enter your email"
              className="bg-[#2A3646] text-white text-sm rounded-l-sm py-3 px-4 w-full sm:w-56 outline-none"
            />
            <button className="bg-[#DC2E2D] py-3 px-5 text-white rounded-r-sm font-semibold whitespace-nowrap">
              Subscribe
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <hr className="border border-[#E3CECE4D]" />
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 py-6 px-6 sm:px-14 text-center sm:text-left">
        <p className="text-[#FFFFFF] text-[13px]">
          {brandConfig.copyrightText}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-16">
          <p className="text-[#636B7A] text-[12px] font-bold">
            ISO 9001:2015 Certified
          </p>
          <p className="text-[#636B7A] text-[12px] font-bold">
            GST:27ABCDE1234F1Z5
          </p>
        </div>
      </div>
    </div>
  );
};

export default Footer;
