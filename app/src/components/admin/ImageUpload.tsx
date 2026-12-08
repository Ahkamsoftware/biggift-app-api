// components/admin/ImageUpload.tsx
import React from 'react';
import { Upload } from 'lucide-react';

interface ImageUploadProps {
  title: string;
  dimension: string;
  recommendedSize: string;
  value?: File | string | null;
  onChange: (file: File | null) => void;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  title,
  dimension,
  recommendedSize,
  value,
  onChange
}) => {
  const [preview, setPreview] = React.useState<string>('');

  React.useEffect(() => {
    if (value && typeof value !== 'string') {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(value);
    } else if (typeof value === 'string') {
      setPreview(value);
    }
  }, [value]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) onChange(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onChange(file);
  };

  return (
    <div className="mb-6">
      <h3 className="text-base font-semibold text-gray-900 mb-3">{title}</h3>
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-brand-600 transition-colors cursor-pointer"
      >
        <input
          type="file"
          accept="image/*"
          onChange={handleChange}
          className="hidden"
          id={`upload-${title}`}
        />
        <label htmlFor={`upload-${title}`} className="cursor-pointer">
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-32 mx-auto mb-3 rounded" />
          ) : (
            <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          )}
          <p className="text-sm">
            <span className="text-brand-600 font-medium">Click to upload</span>
            <span className="text-gray-500"> or drag and drop</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Recommended: {recommendedSize}, {dimension}
          </p>
        </label>
      </div>
    </div>
  );
};
