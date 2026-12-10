import { notify } from "@/lib/notify";
import axiosClient from "@/api/axiosClient";
import React, { useState } from "react";
import { Download } from "lucide-react";
import DownloadCatalogueModal from "./DownloadCatalogueModal";
import { Catalogue } from "../../lib/features/catalogueSlice";

export interface CatalogueCardProps {
  catalogue: Catalogue;
}

const CatalogueCard: React.FC<CatalogueCardProps> = ({ catalogue }) => {
  const [open, setOpen] = useState(false);

  const handleDownload = (formData: { name: string; email: string; phone: string; company: string }) => {
    // Open the file first, inside the click: browsers block window.open after an await.
    if (catalogue.file_url) {
      window.open(catalogue.file_url, "_blank", "noopener,noreferrer");
    }

    // Record the lead in the background; the download must not depend on it.
    axiosClient
      .post("/api/v1/public/enquiries", {
        full_name: formData.name.trim(),
        email: formData.email.trim(),
        phone_number: formData.phone.trim(),
        company_name: formData.company.trim() || null,
        subject: `Catalogue download: ${catalogue.title}`.slice(0, 255),
        message: `Requested the "${catalogue.title}" catalogue from the website.`,
      })
      .catch(() => {
        /* lead capture is best effort */
      });

    if (!catalogue.file_url) {
      notify.info("Thanks! Our team will email you this catalogue shortly.", catalogue.title);
    }
  };

  const imageUrl = catalogue.thumbnail_url || '/placeholder.svg';

  return (
    <div className="interactive-card group bg-white rounded-xl shadow-md overflow-hidden flex flex-col w-full max-w-sm min-h-[450px]">
      <div className="relative h-52 overflow-hidden">
        <img 
          src={imageUrl} 
          alt={catalogue.title} 
          className="card-zoom w-full h-52 object-cover" 
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.src.endsWith('/placeholder.svg')) img.src = '/placeholder.svg';
          }}
        />
        <div className="absolute top-3 left-3 right-3 flex justify-between">
          <div className="flex gap-2">
            {catalogue.category && (
              <span className="bg-white text-black text-xs px-3 py-1 rounded-lg font-bold shadow">
                {catalogue.category.name}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {catalogue.is_featured && (
              <span className="bg-brand-600 text-white text-xs px-3 py-1 rounded-lg font-bold shadow">
                Featured
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="p-5 flex flex-col gap-2 flex-grow">
        <h3 className="text-lg font-semibold">{catalogue.title}</h3>
        {catalogue.description && (
          <p className="text-sm text-gray-600 line-clamp-2">{catalogue.description}</p>
        )}

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-xs mt-2">
          {catalogue.pages && (
            <div className="flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-black" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 2H9a2 2 0 0 0-2 2v1H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a5 5 0 0 0-5-5zM9 4h8a3 3 0 0 1 3 3v1H6V6a2 2 0 0 1 3-2zm10 15H5v-7h14z" />
              </svg>
              {catalogue.pages} pages
            </div>
          )}
          {catalogue.product_count !== undefined && catalogue.product_count !== null && (
            <div className="flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-black" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
              {catalogue.product_count} products
            </div>
          )}
          {catalogue.published_at && (
            <div className="flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-black" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              {new Date(catalogue.published_at).toLocaleDateString()}
            </div>
          )}
        </div>

        {/* Price range */}
        {catalogue.price_range && (
          <div className="text-base font-bold text-brand-600 mt-3">{catalogue.price_range}</div>
        )}

        {/* Button */}
        <div className="mt-auto">
          <button
            onClick={() => setOpen(true)}
            className="mt-4 w-full flex items-center justify-center gap-2 bg-brand-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-brand-700 transition-all active:scale-[0.98]"
          >
            <Download size={20} /> Download Catalogue
          </button>
          <DownloadCatalogueModal
            open={open}
            onClose={() => setOpen(false)}
            onSubmit={handleDownload}
          />
        </div>
      </div>
    </div>
  );
};

export default CatalogueCard;
