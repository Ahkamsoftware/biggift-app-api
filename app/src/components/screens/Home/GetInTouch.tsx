import React, { useState } from "react"
import { MapPin, Phone, Mail, Clock } from "lucide-react"
import axiosClient from "../../../api/axiosClient"
import { useToast } from "../../../hooks/use-toast"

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await axiosClient.post("/api/v1/public/enquiries", formData)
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
    } catch (error: any) {
      toast({
        title: "Failed to send message",
        description: error.response?.data?.detail || error.response?.data?.message || "Please try again later.",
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
          <h2 className="text-2xl md:text-3xl font-bold">Get In Touch</h2>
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
                  <input
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                    placeholder="Your full name"
                    className="w-full border rounded-lg px-3 py-2 mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="your.email@company.com"
                    className="w-full border rounded-lg px-3 py-2 mt-1"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="text-sm font-medium">Phone Number *</label>
                <input
                  type="tel"
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  required
                  placeholder="+91 9500840572"
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              {/* Subject */}
              <div>
                <label className="text-sm font-medium">Subject *</label>
                <select 
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                >
                  <option value="">Select one..</option>
                  <option value="Corporate Gifting">Corporate Gifting</option>
                  <option value="Bulk Orders">Bulk Orders</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="text-sm font-medium">Message *</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  placeholder="Please provide details about your corporate gifting needs, including quantity, budget, and timeline..."
                  className="w-full border rounded-lg px-3 py-2 mt-1 resize-none"
                  rows={5}
                  maxLength={1000}
                />
                <p className="text-xs text-gray-400 mt-1">{formData.message.length}/1000 characters</p>
              </div>

              {/* Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-3 rounded-lg font-semibold"
              >
                {loading ? "Sending..." : "Send Message"}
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
                <MapPin className="text-red-600 w-6 h-6 mt-1" />
                <div>
                  <h4 className="font-semibold">Our Office</h4>
                  <p className="text-sm text-gray-600">
                    Lakkasandra, Lakkasandra Extension,<br/>
                    Wilson Garden, Bengaluru,<br/>
                    Karnataka 560027
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow">
              <div className="flex items-start gap-3">
                <Phone className="text-red-600 w-6 h-6 mt-1" />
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
                <Mail className="text-red-600 w-6 h-6 mt-1" />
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
                <Clock className="text-red-600 w-6 h-6 mt-1" />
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
            <div className="bg-red-50 border border-red-300 p-5 rounded-xl">
              <h4 className="font-semibold text-red-600">Urgent Orders?</h4>
              <p className="text-sm text-red-700">
                For urgent or same-day orders, please call our priority line at{" "}
                <span className="font-bold text-red-600">+91 93413 62214</span>{" "}
                or email{" "}
                <span className="font-bold text-red-600">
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
