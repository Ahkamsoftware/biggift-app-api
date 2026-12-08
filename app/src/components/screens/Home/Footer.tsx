// import React, { useState } from 'react'
// import { 
//   MapPin, 
//   Phone, 
//   Mail, 
//   Clock, 
//   Facebook, 
//   Twitter, 
//   Instagram, 
//   Linkedin 
// } from 'lucide-react'
// import { cn } from '@/lib/utils'

// interface FooterProps {
//   className?: string
// }

// export function Footer({ className }: FooterProps) {
//   const [email, setEmail] = useState('')

//   const handleNewsletterSubmit = (e: React.FormEvent) => {
//     e.preventDefault()
//     console.log('Newsletter subscription:', email)
//     setEmail('')
//   }

//   return (
//     <footer className={cn('relative bg-gray-900 text-gray-300 py-16 overflow-hidden', className)}>
//       {/* Background Grey Logo positioned on right side */}
//       <div className="absolute inset-y-0 right-0 w-1/3 flex items-center justify-center pointer-events-none opacity-10">
//         <img
//           src="/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png"
//           alt="BigGift Background Logo"
//           className="w-full h-full object-contain"
//           style={{ filter: 'grayscale(1) brightness(0.5)' }}
//         />
//       </div>

//       <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//         <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
//           {/* Left Side - Brand Info, Description, Get in Touch */}
//           <div className="lg:col-span-5 space-y-6">
//             {/* Brand Section */}
//             <div className="flex items-center gap-3 mb-6">
//               <img
//                 src="/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png"
//                 alt="BigGift Logo"
//                 className="h-12 w-12 object-contain"
//               />
//               <span className="text-brand-600 text-xl font-bold">MULTI MARKETING</span>
//             </div>

//             <p className="text-gray-400 leading-relaxed">
//               Your trusted partner for premium corporate gifting solutions. We help businesses build stronger 
//               relationships through thoughtfully curated, high-quality branded merchandise.
//             </p>

//             {/* Get in Touch Section */}
//             <div>
//               <h3 className="text-white font-semibold text-lg mb-4">Get in Touch</h3>
//               <div className="space-y-3">
//                 <div className="flex items-start gap-3">
//                   <MapPin className="h-5 w-5 text-brand-600 mt-0.5 flex-shrink-0" />
//                   <span className="text-gray-400 text-sm">
//                     Lakkasandra, Lakkasandra Extension,<br />
//                     Wilson Garden, Bengaluru, Karnataka 560027
//                   </span>
//                 </div>

//                 <div className="flex items-center gap-3">
//                   <Phone className="h-5 w-5 text-brand-600 flex-shrink-0" />
//                   <div className="text-gray-400 text-sm space-y-1">
//                     <div>+91 7848992992</div>
//                     <div>+91 9341362214</div>
//                   </div>
//                 </div>

//                 <div className="flex items-center gap-3">
//                   <Mail className="h-5 w-5 text-brand-600 flex-shrink-0" />
//                   <div className="text-gray-400 text-sm space-y-1">
//                     <div>admin@multimarketing.in</div>
//                     <div>raj@multimarketing.in</div>
//                   </div>
//                 </div>

//                 <div className="flex items-center gap-3">
//                   <Clock className="h-5 w-5 text-brand-600 flex-shrink-0" />
//                   <div className="text-gray-400 text-sm space-y-1">
//                     <div>Mon-Fri: 9:00AM-7:00PM</div>
//                     <div>Sat: 10:00AM-4:00PM</div>
//                   </div>
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* Middle - Navigation Links */}
//           <div className="lg:col-span-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-6">
//             {/* Company */}
//             <div>
//               <h3 className="text-white font-semibold mb-4">Company</h3>
//               <ul className="space-y-2">
//                 {['About Us', 'Our Team', 'Careers', 'Press & Media', 'Sustainability'].map((link) => (
//                   <li key={link}>
//                     <a href="#" className="text-gray-400 hover:text-brand-600 transition-colors text-sm">
//                       {link}
//                     </a>
//                   </li>
//                 ))}
//               </ul>
//             </div>

//             {/* Services */}
//             <div>
//               <h3 className="text-white font-semibold mb-4">Services</h3>
//               <ul className="space-y-2">
//                 {['Corporate Gifts', 'Brand Store Setup', 'Custom Branding', 'Bulk Orders', 'Design Services'].map((link) => (
//                   <li key={link}>
//                     <a href="#" className="text-gray-400 hover:text-brand-600 transition-colors text-sm">
//                       {link}
//                     </a>
//                   </li>
//                 ))}
//               </ul>
//             </div>

//             {/* Support */}
//             <div>
//               <h3 className="text-white font-semibold mb-4">Support</h3>
//               <ul className="space-y-2">
//                 {['Help Center', 'Contact Us', 'Track Order', 'Returns', 'FAQ'].map((link) => (
//                   <li key={link}>
//                     <a href="#" className="text-gray-400 hover:text-brand-600 transition-colors text-sm">
//                       {link}
//                     </a>
//                   </li>
//                 ))}
//               </ul>
//             </div>

//             {/* Legal */}
//             <div>
//               <h3 className="text-white font-semibold mb-4">Legal</h3>
//               <ul className="space-y-2">
//                 {['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'Refund Policy', 'Shipping Policy'].map((link) => (
//                   <li key={link}>
//                     <a href="#" className="text-gray-400 hover:text-brand-600 transition-colors text-sm">
//                       {link}
//                     </a>
//                   </li>
//                 ))}
//               </ul>
//             </div>
//           </div>

          
//           {/* <div className="lg:col-span-3 space-y-6"> */}
          
//             {/* <div>
//               <h3 className="text-white font-semibold mb-4">Follow Us</h3>
//               <div className="flex gap-3">
//                 {[
//                   { Icon: Facebook, label: 'Facebook', href: '#' },
//                   { Icon: Twitter, label: 'Twitter', href: '#' },
//                   { Icon: Instagram, label: 'Instagram', href: '#' },
//                   { Icon: Linkedin, label: 'LinkedIn', href: '#' }
//                 ].map(({ Icon, label, href }) => (
//                   <a
//                     key={label}
//                     href={href}
//                     aria-label={label}
//                     className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center hover:bg-brand-600 transition-all duration-200 group"
//                   >
//                     <Icon className="h-5 w-5 text-gray-300 group-hover:text-white" />
//                   </a>
//                 ))}
//               </div>
//             </div> */}

           
//             {/* <div>
//               <h3 className="text-white font-semibold mb-4">Stay Updated</h3>
//               <p className="text-gray-400 text-sm mb-4">
//                 Subscribe to our newsletter for the latest updates and offers.
//               </p>
//               <form onSubmit={handleNewsletterSubmit} className="flex">
//                 <input
//                   type="email"
//                   value={email}
//                   onChange={(e) => setEmail(e.target.value)}
//                   placeholder="Enter your email"
//                   className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-l-lg text-white placeholder-gray-400 focus:outline-none focus:border-brand-600"
//                   required
//                 />
//                 <button
//                   type="submit"
//                   className="px-6 py-2 bg-brand-600 text-white rounded-r-lg hover:bg-brand-700 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 focus:ring-offset-gray-900"
//                 >
//                   Subscribe
//                 </button>
//               </form>
//             </div> */}
//           {/* </div> */}
//         </div>

//         {/* Copyright Section */}
//         <div className="border-t border-gray-700 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
//           <div className="text-gray-400 text-sm mb-4 md:mb-0">
//             Copyrights © 2025 BIGGIFT. A Brand of MULTI MARKETING Company. All Rights Reserved.
//           </div>
          
//           {/* Certification Badges */}
//           <div className="flex items-center gap-4 opacity-60">
//             <div className="text-xs text-gray-500">
//               ISO 9001:2015 Certified
//             </div>
//             <div className="text-xs text-gray-500">
//               GST:27AACDE1234F1Z5
//             </div>
//           </div>
//         </div>
//       </div>
//     </footer>
//   )
// }
import { Mail, Phone, MapPin, Clock, Facebook, Twitter, Instagram, Linkedin } from "lucide-react";
import { Link } from "react-router-dom";

import tm from "@/assets/images/big_gift_tm.svg";
import wm from "@/assets/images/big_gift_watermark.svg";

// src\assets\images\big_gift_tm.svg
export default function Footer() {
  return (
    <footer className="bg-gray-800 text-gray-400 relative overflow-hidden">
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
                  <span className="text-gray-400">
                    Lakkasandra, Lakkasandra Extension,<br />
                    Wilson Garden, Bengaluru, Karnataka 560027
                  </span>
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
              <div className="flex gap-3">
                {[
                  { Icon: Facebook, href: "https://facebook.com" },
                  { Icon: Twitter, href: "https://twitter.com" },
                  { Icon: Instagram, href: "https://instagram.com" },
                  { Icon: Linkedin, href: "https://linkedin.com" }
                ].map(({ Icon, href }, idx) => (
                  <a
                    key={idx}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 bg-gray-700 hover:bg-brand-600 rounded-lg flex items-center justify-center transition-colors duration-200"
                  >
                    <Icon className="w-5 h-5 text-white" />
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
    <form className="flex w-full max-w-md">
      <input
        type="email"
        placeholder="Enter your email"
        className="flex-1 px-4 py-3 bg-gray-700 text-white placeholder-gray-400 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-brand-600 border-0"
      />
      <button
        type="submit"
        className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-r-lg transition-colors duration-200"
      >
        Subscribe
      </button>
    </form>

  </div>
</div>


          </div>
        </div>
        
        {/* Copyright */}
        <div className="mt-12 pt-6 border-t border-gray-700">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-500">
            <p>Copyrights © 2025 BIGGIFT. A Brand of MULTI MARKETING Company. All Rights Reserved.</p>
            <p>
              Developed and maintained by{' '}
              <a
                href="https://www.ahkamintellectualsolutions.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-600 hover:text-brand-600 transition-colors"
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
