import React, { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Upload, X, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { RootState } from '../../lib/store';
import { setLogo } from '../../lib/features/customizationSlice';
import { useToast } from '../../hooks/use-toast';
import { apiService } from '../../api/api';

export const LogoUpload: React.FC = () => {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { activeZone } = useSelector((state: RootState) => state.customization);
  const activeZoneData = useSelector((state: RootState) => state.customization.zones[activeZone]);
  const logo = activeZoneData?.logo;
  const hasCustomText = !!activeZoneData?.customText?.trim();
  const [isUploading, setIsUploading] = useState(false);

  const processImageFile = useCallback(async (file: File) => {
    if (hasCustomText) return; // Prevent upload if text exists
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please upload an image file (PNG, JPG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please upload an image smaller than 10MB",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsUploading(true);
      const data = await apiService.uploadLogo(file);
      dispatch(setLogo(data.url));
      toast({
        title: "Logo Uploaded",
        description: "Your logo has been uploaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Failed to upload logo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  }, [dispatch, toast, hasCustomText]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (hasCustomText) return;
    const file = event.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  }, [processImageFile, hasCustomText]);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (hasCustomText) return;
    const file = event.dataTransfer.files[0];
    if (file) {
      processImageFile(file);
    }
  }, [processImageFile, hasCustomText]);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const removeLogo = () => {
    dispatch(setLogo(undefined));
  };

  const getLogoPreview = () => {
    if (logo instanceof File) {
      return URL.createObjectURL(logo);
    }
    return logo;
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium capitalize">Upload Logo ({activeZone})</div>

      {logo ? (
        <div className="space-y-3">
          <div className="relative w-full h-36 border border-dashed border-border rounded-lg flex items-center justify-center bg-muted/20">
            <img
              src={getLogoPreview()}
              alt="Logo preview"
              className="max-w-full max-h-full object-contain"
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={removeLogo}
            className="w-full text-destructive hover:text-destructive"
          >
            <X className="h-4 w-4 mr-2" />
            Remove Logo
          </Button>
        </div>
      ) : (
        <div
          className={`border-2 border-dashed rounded-lg px-6 py-8 text-center transition-colors ${
            hasCustomText 
              ? 'border-border bg-muted/50 cursor-not-allowed opacity-60' 
              : 'border-border hover:border-corporate-red/60 cursor-pointer'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => !hasCustomText && !isUploading && document.getElementById('logo-upload')?.click()}
        >
          {isUploading ? (
            <Loader2 className="h-5 w-5 mx-auto mb-2 text-muted-foreground animate-spin" />
          ) : (
            <Upload className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
          )}
          <p className="text-sm font-medium">{isUploading ? 'Uploading...' : 'Upload Logo Here'}</p>
          <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB each</p>
          {hasCustomText && (
            <p className="text-xs text-corporate-red font-medium mt-2">
              Remove Custom Text to upload a logo
            </p>
          )}
          <input 
            id="logo-upload" 
            type="file" 
            accept="image/*" 
            onChange={handleFileUpload} 
            className="hidden" 
            disabled={hasCustomText || isUploading}
          />
        </div>
      )}
    </div>
  );
};