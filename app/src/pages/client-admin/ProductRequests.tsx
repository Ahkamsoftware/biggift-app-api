// pages/client-admin/ProductRequests.tsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchMyProductRequests, submitProductRequest } from '@/lib/features/vendorProductRequestsSlice';
import productApi from '@/api/productApi';
import { useToast } from '@/hooks/use-toast';
import { 
  Upload, 
  Image as ImageIcon, 
  X, 
  Eye, 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  RefreshCw, 
  Info,
  Calendar,
  DollarSign
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface ProductRequestUI {
  id: number;
  productName: string;
  categoryName: string;
  categoryId: number | null;
  description: string;
  status: 'Approved' | 'Pending' | 'Rejected';
  date: string;
  imageUrlList: string[];
  notes?: string;
  expectedPrice: number | null;
  createdAt: string;
  updatedAt: string;
}

export default function ProductRequests() {
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // Redux store states
  const { 
    requests: rawRequests, 
    loading: listLoading, 
    actionLoading, 
    error: reduxError 
  } = useSelector((state: RootState) => state.vendorProductRequests);

  // Form states
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [description, setDescription] = useState('');
  
  // Local image files and their preview URLs
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  // Validation states
  const [errors, setErrors] = useState<{
    productName?: string;
    category?: string;
    description?: string;
    expectedPrice?: string;
    images?: string;
  }>({});

  // Categories list fetched from public products categories endpoint
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState(false);

  // Modal details state
  const [selectedRequest, setSelectedRequest] = useState<ProductRequestUI | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activePreviewImage, setActivePreviewImage] = useState<string | null>(null);

  // Fetch product requests and public categories on mount
  useEffect(() => {
    dispatch(fetchMyProductRequests({}));
    loadCategories();
  }, [dispatch]);

  // Clean up object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  const loadCategories = async () => {
    setCategoriesLoading(true);
    setCategoriesError(false);
    try {
      const data = await productApi.getPublicCategories();
      setCategoriesList(data || []);
    } catch (err) {
      console.error('Failed to load categories', err);
      setCategoriesError(true);
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Maps backend category ID to category Name
  const getCategoryName = (categoryId: number | null) => {
    if (!categoryId) return 'Other';
    const found = categoriesList.find((cat) => cat.id === categoryId);
    return found ? found.name : `Category #${categoryId}`;
  };

  // Map backend product requests to UI interface
  const requests: ProductRequestUI[] = useMemo(() => {
    if (!rawRequests) return [];
    return rawRequests.map((req) => {
      let mappedStatus: 'Approved' | 'Pending' | 'Rejected' = 'Pending';
      if (req.status === 'APPROVED' || req.status === 'COMPLETED') {
        mappedStatus = 'Approved';
      } else if (req.status === 'REJECTED') {
        mappedStatus = 'Rejected';
      }

      return {
        id: req.id,
        productName: req.product_name,
        categoryId: req.category_id,
        categoryName: getCategoryName(req.category_id),
        description: req.description,
        status: mappedStatus,
        date: req.created_at ? new Date(req.created_at).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }) : 'N/A',
        imageUrlList: req.reference_images || [],
        notes: req.admin_comments || undefined,
        expectedPrice: req.expected_price,
        createdAt: req.created_at,
        updatedAt: req.updated_at,
      };
    });
  }, [rawRequests, categoriesList]);

  // Status mapping for CSS and icons
  const getStatusConfig = (status: 'Approved' | 'Pending' | 'Rejected') => {
    switch (status) {
      case 'Approved':
        return {
          label: 'Approved',
          className: 'bg-success-50 text-success-700 border-success-200 hover:bg-success-50',
          icon: CheckCircle2,
        };
      case 'Rejected':
        return {
          label: 'Rejected',
          className: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50',
          icon: XCircle,
        };
      case 'Pending':
      default:
        return {
          label: 'Pending',
          className: 'bg-warning-50 text-warning-700 border-warning-200 hover:bg-warning-50',
          icon: Clock,
        };
    }
  };

  // Image Upload handler
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      const totalImages = imageFiles.length + selectedFiles.length;

      if (totalImages > 5) {
        setErrors((prev) => ({ ...prev, images: 'You can upload a maximum of 5 reference images.' }));
        toast({
          title: 'Limit Exceeded',
          description: 'Maximum of 5 images allowed.',
          variant: 'destructive',
        });
        return;
      }

      setErrors((prev) => ({ ...prev, images: undefined }));
      
      const newFiles = [...imageFiles, ...selectedFiles];
      setImageFiles(newFiles);

      // Create local preview URLs
      const newPreviews = selectedFiles.map((file) => URL.createObjectURL(file));
      setImagePreviews([...imagePreviews, ...newPreviews]);
    }
  };

  // Remove selected image
  const removeImage = (index: number) => {
    // Revoke the object URL to avoid leak
    URL.revokeObjectURL(imagePreviews[index]);

    const updatedFiles = imageFiles.filter((_, i) => i !== index);
    const updatedPreviews = imagePreviews.filter((_, i) => i !== index);

    setImageFiles(updatedFiles);
    setImagePreviews(updatedPreviews);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Validate form entries
  const validateForm = () => {
    const tempErrors: typeof errors = {};
    let isValid = true;

    if (!productName.trim()) {
      tempErrors.productName = 'Product name is required.';
      isValid = false;
    } else if (productName.length < 3) {
      tempErrors.productName = 'Product name must be at least 3 characters.';
      isValid = false;
    } else if (productName.length > 200) {
      tempErrors.productName = 'Product name cannot exceed 200 characters.';
      isValid = false;
    }

    if (!category) {
      tempErrors.category = 'Please select a category.';
      isValid = false;
    }

    if (!description.trim()) {
      tempErrors.description = 'Product description is required.';
      isValid = false;
    } else if (description.trim().length < 10) {
      tempErrors.description = 'Description must be at least 10 characters.';
      isValid = false;
    }

    if (expectedPrice) {
      const priceNum = Number(expectedPrice);
      if (isNaN(priceNum) || priceNum <= 0) {
        tempErrors.expectedPrice = 'Expected price must be a valid positive number.';
        isValid = false;
      }
    }

    setErrors(tempErrors);
    return isValid;
  };

  // Form submit handler
  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      // Convert image files to base64 strings
      let reference_images: string[] = [];
      if (imageFiles.length > 0) {
        reference_images = await Promise.all(imageFiles.map(file => fileToBase64(file)));
      }

      const payload = {
        product_name: productName.trim(),
        description: description.trim(),
        category_id: category !== 'other' ? Number(category) : null,
        expected_price: expectedPrice ? Number(expectedPrice) : null,
        reference_images: reference_images,
      };

      const result = await dispatch(submitProductRequest(payload));

      if (submitProductRequest.fulfilled.match(result)) {
        toast({
          title: 'Success!',
          description: 'Product addition request submitted successfully.',
        });
        clearForm();
        dispatch(fetchMyProductRequests({}));
      } else {
        toast({
          title: 'Error Submitting Request',
          description: (result.payload as string) || 'Failed to submit request. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };

  // Reset form inputs
  const clearForm = () => {
    setProductName('');
    setCategory('');
    setExpectedPrice('');
    setDescription('');
    setImageFiles([]);
    imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    setImagePreviews([]);
    setErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCardClick = (req: ProductRequestUI) => {
    setSelectedRequest(req);
    setIsModalOpen(true);
    setActivePreviewImage(req.imageUrlList && req.imageUrlList.length > 0 ? req.imageUrlList[0] : null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Product Addition Requests</h1>
          <p className="text-gray-500 mt-1">Submit suggestions or custom requests for new products to be listed in your store.</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600 bg-white border px-3 py-1.5 rounded-full shadow-sm">
          <Info className="w-4 h-4 text-brand-600" />
          <span>Requires review from BigGift admin</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Section - Submit Request Form */}
        <div className="lg:col-span-5">
          <Card className="shadow-lg border-gray-100/80">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-gray-900">New Request</CardTitle>
              <CardDescription>Specify the details of the product you want to request.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              
              {/* Product Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Product Name <span className="text-brand-600">*</span>
                </label>
                <Input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Custom Corporate Leather Diaries"
                  className={`bg-gray-50/50 border-gray-200 focus-visible:ring-brand-600 focus-visible:ring-1 h-11 ${
                    errors.productName ? 'border-destructive focus-visible:ring-destructive' : ''
                  }`}
                  disabled={actionLoading}
                />
                {errors.productName && (
                  <p className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.productName}
                  </p>
                )}
              </div>

              {/* Category Select */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Category <span className="text-brand-600">*</span>
                </label>
                {categoriesLoading ? (
                  <div className="flex items-center gap-2 h-11 px-3 border border-gray-200 bg-gray-50/50 rounded-lg text-sm text-gray-500">
                    <RefreshCw className="w-4 h-4 animate-spin text-brand-600" />
                    <span>Loading categories...</span>
                  </div>
                ) : (
                  <Select value={category} onValueChange={(val) => {
                    setCategory(val);
                    setErrors((prev) => ({ ...prev, category: undefined }));
                  }} disabled={actionLoading}>
                    <SelectTrigger className={`bg-gray-50/50 border-gray-200 h-11 ${
                      errors.category ? 'border-destructive' : ''
                    }`}>
                      <SelectValue placeholder="Select catalog category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoriesList.map((cat) => (
                        <SelectItem key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </SelectItem>
                      ))}
                      <SelectItem value="other">Other / Not Listed</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                {errors.category && (
                  <p className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.category}
                  </p>
                )}
                {categoriesError && (
                  <div className="mt-1 flex items-center justify-between text-xs text-warning-600 bg-warning-50 border border-warning-200 rounded p-1.5">
                    <span>Could not load server categories.</span>
                    <button onClick={loadCategories} className="underline hover:text-warning-800 font-medium">Retry</button>
                  </div>
                )}
              </div>

              {/* Expected Price */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Expected Price (INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₹</span>
                  <Input
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(e.target.value)}
                    placeholder="e.g. 450 (Optional)"
                    className={`bg-gray-50/50 border-gray-200 pl-7 h-11 ${
                      errors.expectedPrice ? 'border-destructive' : ''
                    }`}
                    disabled={actionLoading}
                  />
                </div>
                {errors.expectedPrice && (
                  <p className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.expectedPrice}
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Product Description <span className="text-brand-600">*</span>
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide details such as expected branding placement, sizes, specific materials, target delivery dates, or estimated quantities."
                  className={`bg-gray-50/50 border-gray-200 min-h-[120px] resize-none ${
                    errors.description ? 'border-destructive' : ''
                  }`}
                  disabled={actionLoading}
                />
                {errors.description && (
                  <p className="text-xs text-destructive mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.description}
                  </p>
                )}
              </div>

              {/* Reference Images */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Reference Images (Max 5)
                </label>
                
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="vendor-image-upload"
                  ref={fileInputRef}
                  disabled={imageFiles.length >= 5 || actionLoading}
                />

                <label
                  htmlFor="vendor-image-upload"
                  className={`flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:bg-gray-50/40 hover:border-gray-300 transition-all cursor-pointer ${
                    imageFiles.length >= 5 ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <Upload className="w-7 h-7 mb-2 text-gray-400" />
                  <p className="text-sm font-medium text-gray-700">Click to upload reference files</p>
                  <p className="text-xs text-gray-400 mt-0.5">PNG, JPG, JPEG up to 10MB each</p>
                </label>

                {/* Previews Row */}
                {imagePreviews.length > 0 && (
                  <div className="grid grid-cols-5 gap-3 mt-4">
                    {imagePreviews.map((src, index) => (
                      <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-gray-100 group shadow-sm bg-gray-50">
                        <img src={src} alt="preview" className="w-full h-full object-cover" />
                        <button aria-label="Remove image"
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-1 right-1 bg-destructive text-white rounded-full p-1 shadow hover:bg-destructive/90 transition-colors"
                          title="Remove image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex gap-3">
                <Button
                  variant="outline"
                  onClick={clearForm}
                  className="w-1/3 h-12 font-medium"
                  disabled={actionLoading}
                >
                  Clear
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={actionLoading}
                  className="w-2/3 bg-brand-600 hover:bg-brand-700 h-12 font-semibold text-white shadow transition-all disabled:opacity-60"
                >
                  {actionLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" /> Submitting...
                    </span>
                  ) : (
                    'Submit Request'
                  )}
                </Button>
              </div>

            </CardContent>
          </Card>
        </div>

        {/* Right Section - Request History */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Request History</h2>
            <Badge variant="outline" className="text-gray-500 font-medium">
              {requests.length} Requests
            </Badge>
          </div>

          {/* Loading state for list */}
          {listLoading && requests.length === 0 ? (
            <Card className="border border-gray-100">
              <CardContent className="flex flex-col items-center justify-center py-16 space-y-3">
                <RefreshCw className="w-8 h-8 animate-spin text-brand-600" />
                <p className="text-sm font-medium text-gray-500">Retrieving your requests history...</p>
              </CardContent>
            </Card>
          ) : reduxError ? (
            /* Error state for list */
            <Card className="border-rose-100 bg-rose-50/50">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                <AlertCircle className="w-10 h-10 text-rose-500" />
                <div>
                  <h3 className="font-semibold text-rose-950">Failed to load requests</h3>
                  <p className="text-sm text-rose-600 mt-1">{reduxError}</p>
                </div>
                <Button 
                  onClick={() => dispatch(fetchMyProductRequests({}))}
                  variant="outline"
                  className="border-rose-200 hover:bg-rose-100 text-rose-700"
                >
                  <RefreshCw className="w-4 h-4 mr-2" /> Retry Load
                </Button>
              </CardContent>
            </Card>
          ) : requests.length === 0 ? (
            /* Empty state */
            <Card className="border-dashed border-2 py-16 text-center bg-gray-50/20">
              <CardContent className="space-y-3">
                <ImageIcon className="w-12 h-12 mx-auto text-gray-300" />
                <h3 className="font-medium text-gray-700 text-base">No requests submitted yet</h3>
                <p className="text-sm text-gray-400 max-w-sm mx-auto">Your requested products will show up here. BigGift admins will review them shortly.</p>
              </CardContent>
            </Card>
          ) : (
            /* History List */
            <div className="space-y-4 max-h-[720px] overflow-y-auto pr-1">
              {requests.map((request) => {
                const config = getStatusConfig(request.status);
                const StatusIcon = config.icon;
                
                return (
                  <Card 
                    key={request.id} 
                    onClick={() => handleCardClick(request)}
                    className="border border-gray-150/70 hover:border-gray-300 hover:shadow-md transition-all cursor-pointer transform hover:-translate-y-0.5"
                  >
                    <CardContent className="p-5">
                      
                      {/* Name & Status */}
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="font-bold text-gray-900 text-base md:text-lg leading-tight hover:text-brand-600 transition-colors">
                          {request.productName}
                        </h3>
                        <Badge className={`flex items-center gap-1 border shrink-0 text-xs px-2.5 py-1 ${config.className}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {config.label}
                        </Badge>
                      </div>

                      {/* Expected Price & Category Info */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 mt-2 font-medium">
                        <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                          {request.categoryName}
                        </span>
                        
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {request.date}
                        </span>

                        {request.expectedPrice !== null && (
                          <span className="flex items-center gap-0.5 text-success-600 font-bold">
                            ₹{request.expectedPrice}
                          </span>
                        )}
                      </div>

                      {/* Short Description snippet */}
                      <p className="text-sm text-gray-600 line-clamp-2 mt-3 leading-relaxed">
                        {request.description}
                      </p>

                      {/* Bottom attachments indicator */}
                      <div className="flex items-center justify-between border-t pt-3 mt-4">
                        {request.imageUrlList && request.imageUrlList.length > 0 ? (
                          <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                            <ImageIcon className="w-4 h-4 text-gray-400" />
                            <span>{request.imageUrlList.length} attachment(s)</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">No attachments</span>
                        )}

                        <span className="text-xs font-semibold text-brand-600 flex items-center gap-0.5 group">
                          View details
                          <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                        </span>
                      </div>

                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Details View Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl overflow-y-auto max-h-[90vh]">
          {selectedRequest && (() => {
            const config = getStatusConfig(selectedRequest.status);
            const StatusIcon = config.icon;

            return (
              <div className="space-y-6">
                
                {/* Header */}
                <DialogHeader className="border-b pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <DialogTitle className="text-2xl font-bold text-gray-900 leading-tight">
                        {selectedRequest.productName}
                      </DialogTitle>
                      <DialogDescription className="flex items-center gap-1.5 mt-1">
                        <span>Submitted on {selectedRequest.date}</span>
                      </DialogDescription>
                    </div>
                    <Badge className={`flex items-center gap-1 w-fit shrink-0 border text-xs px-2.5 py-1 ${config.className}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {config.label}
                    </Badge>
                  </div>
                </DialogHeader>

                {/* Main Content Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-xl border">
                  <div>
                    <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Category</span>
                    <span className="font-semibold text-gray-900 text-sm mt-0.5 block">{selectedRequest.categoryName}</span>
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Expected Price</span>
                    <span className="font-semibold text-gray-900 text-sm mt-0.5 block">
                      {selectedRequest.expectedPrice !== null ? `₹${selectedRequest.expectedPrice}` : 'Not Specified'}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <h4 className="font-bold text-gray-900 text-sm">Product Description</h4>
                  <p className="text-gray-700 bg-white border p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedRequest.description}
                  </p>
                </div>

                {/* Admin Feedback Comments */}
                {selectedRequest.notes && (
                  <div className="bg-warning-50/70 border border-warning-200 rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-warning-800 font-bold text-sm">
                      <Info className="w-4 h-4" />
                      <span>Reviewer Feedback</span>
                    </div>
                    <p className="text-warning-800 text-sm leading-relaxed whitespace-pre-wrap pl-5.5">
                      {selectedRequest.notes}
                    </p>
                  </div>
                )}

                {/* Reference Images Gallery */}
                {selectedRequest.imageUrlList && selectedRequest.imageUrlList.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-gray-900 text-sm">Reference Gallery</h4>
                    
                    {/* Active Preview */}
                    {activePreviewImage && (
                      <div className="relative aspect-video max-h-[300px] w-full rounded-xl overflow-hidden border bg-black/5 flex items-center justify-center">
                        <img 
                          src={activePreviewImage} 
                          alt="preview-focused" 
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    )}

                    {/* Thumbnail Strip */}
                    <div className="flex gap-2.5 overflow-x-auto pb-1">
                      {selectedRequest.imageUrlList.map((url, i) => (
                        <button
                          key={i}
                          onClick={() => setActivePreviewImage(url)}
                          className={`relative w-20 h-20 rounded-lg overflow-hidden border shrink-0 bg-white hover:opacity-90 shadow-sm transition-all ${
                            activePreviewImage === url ? 'ring-2 ring-brand-600 border-transparent' : 'border-gray-200'
                          }`}
                        >
                          <img src={url} alt={`thumb-${i}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Footer Buttons */}
                <div className="flex justify-end pt-4 border-t">
                  <Button 
                    onClick={() => setIsModalOpen(false)}
                    className="bg-gray-900 text-white hover:bg-gray-800"
                  >
                    Close
                  </Button>
                </div>

              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
