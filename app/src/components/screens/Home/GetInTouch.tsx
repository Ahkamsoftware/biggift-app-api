import { apiErrorMessage } from "@/lib/apiError";
import React, { useRef, useState } from "react"
import { confettiFrom, tieRibbon } from "@/lib/celebrate"
import { RibbonParts } from "@/components/ui/gift-cta"
import { MapPin, Phone, Mail, Clock, Eye } from "lucide-react"
import axiosClient from "../../../api/axiosClient"
import { useToast } from "../../../hooks/use-toast"
import Dropdown from "@/components/atoms/Dropdown"
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { brandConfig } from "@/config/brandConfig";

export default function GetInTouch() {
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    subject: "",
    message: ""
  })
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const submitRef = useRef<HTMLButtonElement>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await axiosClient.post("/api/v1/public/enquiries", formData)
      tieRibbon(submitRef.current)
      confettiFrom(submitRef.current)
      toast({
        title: "Message Sent!",
        description: "We've received your enquiry and will get back to you shortly.",
      })
      setFormData({
        full_name: "",
        email: "",
        phone_number: "",
        subject: "",
        message: ""
      })
    } catch (error) {
      toast({
        title: "Failed to send message",
        description: apiErrorMessage(error, "Please try again later."),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <section id="get-in-touch" className="w-full py-16 px-6 lg:px-20 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold">Get In <span className="text-primary">Touch</span></h2>
          <p className="text-gray-600 mt-2">
            Ready To Elevate Your Corporate Gifting? Let’s Discuss Your Needs
            <br />
            And Create Something Amazing Together.
          </p>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Form */}
          <div className="bg-white p-8 rounded-xl shadow">
            <h3 className="text-lg font-semibold mb-6">Send Us A Message</h3>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {/* Full name + Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Full Name *</label>
                  <Input
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                    placeholder="Your full name" size="lg" className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Email Address *</label>
                  <Input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="your.email@company.com" size="lg" className="mt-1"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="text-sm font-medium">Phone Number *</label>
                <Input
                  type="tel"
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  required
                  placeholder="e.g. 98765 43210" size="lg" className="mt-1"
                />
              </div>

              {/* Subject */}
              <div>
                <label className="text-sm font-medium">Subject *</label>
                <Dropdown
                  name="subject"
                  value={formData.subject}
                  onChange={(value) => setFormData(prev => ({ ...prev, subject: value }))}
                  options={["Corporate Gifting", "Bulk Orders", "Other"]}
                  placeholder="Select one.."
                  required
                  className="mt-1"
                  triggerClassName="rounded-lg"
                />
              </div>

              {/* Message */}
              <div>
                <label className="text-sm font-medium">Message *</label>
                <Textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  placeholder="Please provide details about your corporate gifting needs, including quantity, budget, and timeline..." size="lg" className="mt-1 resize-none"
                  rows={5}
                  maxLength={1000}
                />
                <p className="text-xs text-gray-400 mt-1">{formData.message.length}/1000 characters</p>
              </div>

              {/* Button */}
              <button
                ref={submitRef}
                type="submit"
                disabled={loading}
                className="gift-ribbon w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white py-3 rounded-lg font-semibold transition-all hover:shadow-lg active:scale-[0.98]"
              >
                {loading ? "Sending..." : "Send Message"}
                <RibbonParts />
              </button>
            </form>
          </div>

          {/* Right: Contact Info */}
          <div className="space-y-5">
            <h3 className="text-lg font-semibold">Contact Information</h3>
            <p className="text-gray-600">
              We’re here to help you find the perfect corporate gifts. Reach out
              to us through any of the channels below.
            </p>

            {/* Cards */}
            <div className="bg-white p-6 rounded-xl shadow">
              <div className="flex items-start gap-3">
                <MapPin className="text-brand-600 w-6 h-6 mt-1" />
                <div>
                  <h4 className="font-semibold">{brandConfig.contact.officeName}</h4>
                  <address className="not-italic text-sm text-gray-600">
                    {brandConfig.contact.addressLines.map((line) => (
                      <span key={line} className="block">{line}</span>
                    ))}
                  </address>
                  <div className="flex items-center gap-4 mt-2">
                    <a
                      href="#office-location"
                      className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      View on map
                    </a>
                    <span className="text-gray-300">|</span>
                    <a
                      href={brandConfig.contact.officeStreetViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Office View
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow">
              <div className="flex items-start gap-3">
                <Phone className="text-brand-600 w-6 h-6 mt-1" />
                <div>
                  <h4 className="font-semibold">Phone Numbers</h4>
                  <p className="text-sm text-gray-600">+91 7848992992</p>
                  <p className="text-sm text-gray-600">+91 7848999090</p>
                  <p className="text-sm text-gray-600">
                    <strong>Toll-free:</strong> 93413 62214
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow">
              <div className="flex items-start gap-3">
                <Mail className="text-brand-600 w-6 h-6 mt-1" />
                <div>
                  <h4 className="font-semibold">Email Us</h4>
                  <p className="text-sm text-gray-600">admin@multimarketing.in</p>
                  <p className="text-sm text-gray-600">support@multimarketing.in</p>
                  <p className="text-sm text-gray-600">connect@multimarketing.in</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow">
              <div className="flex items-start gap-3">
                <Clock className="text-brand-600 w-6 h-6 mt-1" />
                <div>
                  <h4 className="font-semibold">Business Hours</h4>
                  <p className="text-sm text-gray-600">
                    Monday - Friday: 9:00 AM - 7:00 PM
                  </p>
                  <p className="text-sm text-gray-600">
                    Saturday: 9:30 AM - 7:00 PM
                  </p>
                  <p className="text-sm text-gray-600">Sunday: Closed</p>
                </div>
              </div>
            </div>

            {/* Urgent Orders */}
            <div className="bg-brand-50 border border-brand-600 p-5 rounded-xl">
              <h4 className="font-semibold text-brand-600">Urgent Orders?</h4>
              <p className="text-sm text-brand-700">
                For urgent or same-day orders, please call our priority line at{" "}
                <span className="font-bold text-brand-600">+91 93413 62214</span>{" "}
                or email{" "}
                <span className="font-bold text-brand-600">
                  raj@multimarketing.in
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
