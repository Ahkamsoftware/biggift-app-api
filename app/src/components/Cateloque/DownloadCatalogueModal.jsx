import React, { useState } from "react";
import { Download } from "lucide-react";

const INITIAL = { name: "", email: "", phone: "", company: "", requirements: "" };

function validate({ name, email, phone, company }) {
  const errors = {};
  if (!name.trim()) errors.name = "Full Name is required";
  if (!company.trim()) errors.company = "Company Name is required";
  if (!/^[6-9]\d{9}$/.test(phone || "")) errors.phone = "Valid phone number required";
  if (!/^[\w-.]+@[\w-]+\.\w{2,}$/.test(email || "")) errors.email = "Valid email required";
  return errors;
}

export default function DownloadCatalogueModal({ open, onClose, onSubmit }) {
  const [fields, setFields] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function handleChange(e) {
    const { name, value } = e.target;
    setFields(f => ({ ...f, [name]: value }));
    if (touched[name]) setErrors(errors => ({ ...errors, [name]: undefined }));
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched(t => ({ ...t, [name]: true }));
    setErrors(errors => ({ ...errors, ...validate(fields) }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate(fields);
    setErrors(errs);
    setTouched({ name: true, email: true, phone: true, company: true });
    if (Object.keys(errs).length === 0) {
      setSubmitting(true);
      onSubmit(fields);
      setSubmitting(false);
      setFields(INITIAL);
      setTouched({});
      onClose();
    }
  }

  return (
   <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
  <div className="bg-white rounded-xl p-5 sm:p-8 shadow-xl w-[calc(100%-2rem)] sm:w-1/2 max-w-[600px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
  
           <button
      onClick={onClose}
      aria-label="Close popup"
      className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-gray-700"
    >
      &times;
    </button>
     <div className="flex items-center justify-between mb-4">
  <h2 className="font-bold text-xl m-0">Download Premium Corporate Collection</h2>
  <button
    aria-label="Close"
    onClick={onClose}
    className="text-2xl text-gray-400 hover:text-gray-700"
  >
    &times;
  </button>
</div>

        <p className="mb-5 text-gray-500">
          Please provide your details to download this catalogue. We’ll also send you updates about new products and special offers.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Full Name *</label>
              <input
                name="name"
                value={fields.name}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter your name"
                className={`w-full px-4 py-2 rounded-lg border ${errors.name && touched.name ? "border-destructive" : "border-gray-200"}`}
                required
              />
              {errors.name && touched.name && <div className="text-xs text-destructive">{errors.name}</div>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Email Address *</label>
              <input
                type="email"
                name="email"
                value={fields.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter your email"
                className={`w-full px-4 py-2 rounded-lg border ${errors.email && touched.email ? "border-destructive" : "border-gray-200"}`}
                required
              />
              {errors.email && touched.email && <div className="text-xs text-destructive">{errors.email}</div>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Phone Number *</label>
              <input
                name="phone"
                value={fields.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter phone number"
                className={`w-full px-4 py-2 rounded-lg border ${errors.phone && touched.phone ? "border-destructive" : "border-gray-200"}`}
                required
              />
              {errors.phone && touched.phone && <div className="text-xs text-destructive">{errors.phone}</div>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Company Name *</label>
              <input
                name="company"
                value={fields.company}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter company name"
                className={`w-full px-4 py-2 rounded-lg border ${errors.company && touched.company ? "border-destructive" : "border-gray-200"}`}
                required
              />
              {errors.company && touched.company && <div className="text-xs text-destructive">{errors.company}</div>}
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Specific Requirements (Optional)
            </label>
            <textarea
              name="requirements"
              value={fields.requirements}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg border border-gray-200"
              placeholder="Tell us about your specific gifting requirements..."
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="mt-3 w-full bg-brand-600 text-white py-3 rounded-lg font-semibold text-base flex items-center justify-center gap-2 shadow-md hover:bg-brand-600 transition"
          >
            <Download size={20} /> Download PDF Catalogue
          </button>
        </form>
      </div>
    </div>
  );
}
