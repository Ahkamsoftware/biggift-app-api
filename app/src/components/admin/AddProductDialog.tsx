import { apiErrorMessage } from "@/lib/apiError";
import { notify } from "@/lib/notify";
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/lib/store";
import {
  attachOptionToSubcategory,
  fetchOptions,
  fetchSubcategoryOptions,
} from "@/lib/features/optionsSlice";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import optionApi from "@/api/optionApi";
import { OptionMultiSelect } from "./OptionMultiSelect";
import productMultiStepApi from "@/api/productMultiStepApi";
import vendorAdminApi, { VendorResponseSchema } from "@/api/vendorAdminApi";
import { themeMultiStepApi } from "@/api/themeMultiStepApi";
import { categoryApi } from "@/api/categoryApi";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, Upload, Eye, Plus, Search } from "lucide-react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { CategorySelectWithModal } from "@/components/admin/CategorySelectWithModal";
import { SubCategorySelectWithModal } from "@/components/admin/SubCategorySelectWithModal";
import { useToast } from "@/hooks/use-toast";
import { BrandingAreaEditor } from "@/components/BrandingAreaEditor/BrandingAreaEditor";
import { Textarea } from '@/components/ui/textarea';
interface AddProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId?: number;
  themeId?: number;
  initialProductType?: string;
}

interface Specification {
  name: string;
  value: string;
}

interface BrandingArea {
  name: string;
  checked: boolean;
}

interface UploadedImage {
  id: string;
  name: string;
  size: number;
  file: File;
  progress: number;
  status: "uploading" | "success" | "error";
  colorOptionValueId?: number | null;
  /** Set for images that already live on the server. */
  url?: string;
}

/** Open an uploaded image (server copy, or the local file) in a new tab. */
const openImagePreview = (image: UploadedImage) => {
  if (image.url) {
    window.open(image.url, "_blank", "noopener,noreferrer");
    return;
  }
  if (image.file && image.file.size > 0) {
    const objectUrl = URL.createObjectURL(image.file);
    window.open(objectUrl, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  }
};

interface Theme {
  id: string;
  name: string;
  description: string;
}
interface Product {
  id: string;
  name: string;
  sku: string;
  stock: string;
  category: string;
}
export default function AddProductDialog({
  open,
  onOpenChange,
  productId,
  themeId,
  initialProductType,
}: AddProductDialogProps) {
  const dispatch = useDispatch<AppDispatch>();
  const options = useSelector((state: RootState) => state.options.options);
  const [productType, setProductType] = React.useState<string>("");
  const [brandStore, setBrandStore] = React.useState<string>("");
  const [themeType, setThemeType] = React.useState<string>("");
  const [colorMode, setColorMode] = React.useState<string>("random");
  const [selectedUploadColor, setSelectedUploadColor] = React.useState<string>("");
  const [activeTab, setActiveTab] = React.useState<string>("basic");
  const [selectedCategory, setSelectedCategory] = React.useState("");
  const [selectedSubCategory, setSelectedSubCategory] = React.useState("");
  const [createdProductId, setCreatedProductId] = React.useState<number | null>(null);

  const subcategoryOptions = useSelector((state: RootState) => state.options.subcategoryOptions);

  React.useEffect(() => {
    if (selectedSubCategory) {
      dispatch(fetchSubcategoryOptions(Number(selectedSubCategory)));
    }
  }, [selectedSubCategory, dispatch]);


  const [completeProduct, setCompleteProduct] = React.useState<any>(null);
  const [activeVendors, setActiveVendors] = React.useState<VendorResponseSchema[]>([]);
  // Theme creation dialog
  const [isCreateThemeDialogOpen, setIsCreateThemeDialogOpen] =
    React.useState(false);
  const [existingThemes, setExistingThemes] = React.useState<Theme[]>([]);
  // status of the theme being edited (published themes must be unpublished first)
  const [themeStatus, setThemeStatus] = React.useState("");
  const [themeSelectOpen, setThemeSelectOpen] = React.useState(false);
  const [themeQuery, setThemeQuery] = React.useState("");
  const { toast } = useToast();
  // Multi-select states
  const [selectedColors, setSelectedColors] = React.useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = React.useState<string[]>([]);

  const [specifications, setSpecifications] = React.useState<Specification[]>([
    { name: "", value: "" },
  ]);

  const [uploadedImages, setUploadedImages] = React.useState<UploadedImage[]>(
    [],
  );
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const themeFileInputRef = React.useRef<HTMLInputElement>(null);

  const [brandingAreas, setBrandingAreas] = React.useState<BrandingArea[]>([]);
  const [brandingAreaInput, setBrandingAreaInput] = React.useState<string>("");

  interface ProductBrandingArea {
    id?: number;
    name: string;
    reference_image_id: number;
    x_coordinate: number;
    y_coordinate: number;
    width: number;
    height: number;
    customization_price: number | string;
    corners?: number[][] | null;
    surface?: 'flat' | 'cylinder' | 'fabric' | null;
    curvature?: number | null;
    print_method?: 'print' | 'embroidery' | 'engrave' | 'emboss' | null;
  }

  const [isCustomizable, setIsCustomizable] = React.useState<boolean>(false);
  const [customBrandingAreas, setCustomBrandingAreas] = React.useState<ProductBrandingArea[]>([]);

  // State for branding area editor form
  const [newAreaName, setNewAreaName] = React.useState<string>("");
  const [selectedRefImageId, setSelectedRefImageId] = React.useState<string>("");
  const [newAreaX, setNewAreaX] = React.useState<string>("0");
  const [newAreaY, setNewAreaY] = React.useState<string>("0");
  const [newAreaWidth, setNewAreaWidth] = React.useState<string>("100");
  const [newAreaHeight, setNewAreaHeight] = React.useState<string>("100");
  const [newAreaPrice, setNewAreaPrice] = React.useState<string>("0");

  const [themeFormData, setThemeFormData] = React.useState({
    themeName: "",
    themeId: "BG:Th-001",
    themeDescription: "",
    themeMetaDescription: "",
    keyFeatures: "",
  });
  const [keyFeatures, setKeyFeatures] = React.useState<string[]>([]);
  const [keyFeatureInput, setKeyFeatureInput] = React.useState<string>("");
  const [selectedProducts, setSelectedProducts] = React.useState<Product[]>([]);
  // Add these states at the top
  const [selectedCategories, setSelectedCategories] = React.useState<string[]>([]);
  const [categories, setCategories] = React.useState<{ value: string; label: string }[]>([]);
  const [availableProducts, setAvailableProducts] = React.useState<Product[]>([]);

  const [filteredProducts, setFilteredProducts] = React.useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = React.useState<string>("");

  React.useEffect(() => {
    if (productType === "themes" && activeTab === "products") {
      const fetchPublicProducts = async () => {
        try {
          // only live public products can go into a theme; fetch every page (the API caps a page at 100)
          const items: Awaited<ReturnType<typeof productMultiStepApi.listAdminProducts>>["data"] = [];
          for (let page = 1; page <= 50; page++) {
            const res = await productMultiStepApi.listAdminProducts({ visibility: 'PUBLIC', status: 'PUBLISHED', page, page_size: 100 });
            items.push(...(res.data || []));
            const totalPages = (res as { meta?: { total_pages?: number } }).meta?.total_pages ?? 1;
            if (page >= totalPages || (res.data || []).length === 0) break;
          }
          
          const fetchedProducts = items.map((item: any) => ({
            id: String(item.id),
            name: item.name || item.product_name || "Unknown Product",
            sku: item.sku || `SKU-${item.id}`,
            stock: item.stock?.toString() || "0",
            category: item.subcategory?.category?.name || "Uncategorized",
          }));
          
          setAvailableProducts(fetchedProducts);
          setFilteredProducts(fetchedProducts);

          const uniqueCategories = Array.from(new Set(fetchedProducts.map((p: Product) => p.category))).map(catName => ({
            value: catName as string,
            label: catName as string
          }));
          setCategories(uniqueCategories);
        } catch (error) {
          console.error("Failed to fetch public products for mapping:", error);
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to load products for mapping.",
          });
        }
      };

      fetchPublicProducts();
    }
  }, [productType, activeTab]);
  // Handle category selection
  const handleCategoryToggle = (category: string) => {
    setSelectedCategories((prev) => {
      const newCategories = prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category];

      // Filter products based on selected categories
      if (newCategories.length === 0) {
        setFilteredProducts(availableProducts);
      } else {
        setFilteredProducts(
          availableProducts.filter((product) =>
            newCategories.includes(product.category),
          ),
        );
      }

      return newCategories;
    });
  };

  // Handle individual product selection
  const handleProductSelect = (productId: string) => {
    const product = availableProducts.find((p) => p.id === productId);
    if (product && !selectedProducts.some((p) => p.id === productId)) {
      setSelectedProducts([...selectedProducts, product]);
      setSelectedProductId("");
    }
  };

  // Add these handler functions
  const handleAddKeyFeature = () => {
    const trimmedValue = keyFeatureInput.trim();

    if (!trimmedValue) {
      notify.error("Please enter a key feature");
      return;
    }

    // Check for duplicates (case-insensitive)
    const isDuplicate = keyFeatures.some(
      (feature) => feature.toLowerCase() === trimmedValue.toLowerCase(),
    );

    if (isDuplicate) {
      notify.error("This key feature already exists");
      return;
    }

    setKeyFeatures([...keyFeatures, trimmedValue]);
    setKeyFeatureInput("");
  };

  const handleRemoveKeyFeature = (index: number) => {
    setKeyFeatures(keyFeatures.filter((_, i) => i !== index));
  };

  // Reset state when dialog opens
  React.useEffect(() => {
    if (open) {
      setProductType(initialProductType || "");
      setBrandStore("");
      setThemeType(themeId ? String(themeId) : "");
      setColorMode("random");
      setActiveTab("basic");
      setSelectedColors([]);
      setSelectedSizes([]);
      setSpecifications([
        { name: "", value: "" },
      ]);
      setUploadedImages([]);
      setBrandingAreas([]);
      setBrandingAreaInput("");
      setIsCustomizable(false);
      setCustomBrandingAreas([]);
      setNewAreaName("");
      setSelectedRefImageId("");
      setNewAreaX("0");
      setNewAreaY("0");
      setNewAreaWidth("100");
      setNewAreaHeight("100");
      setNewAreaPrice("0");
      setKeyFeatures([]);
      setKeyFeatureInput("");
      setSelectedCategories([]);
      setFilteredProducts(availableProducts);
      setSelectedProductId("");
      setSelectedProducts([]);
      setThemeFormData({
        themeName: "",
        themeId: "BG:Th-001",
        themeDescription: "",
        themeMetaDescription: "",
        keyFeatures: "",
      });
      setCreatedProductId(productId || null);
      setCompleteProduct(null);
      dispatch(fetchOptions());

      // Fetch active B2B brand stores
      vendorAdminApi.listVendors({ status: ["ACTIVE"] })
        .then((res) => {
          const list = (res as any).items || res.data || [];
          setActiveVendors(list);
        })
        .catch((err) => console.error("Failed to load active vendors:", err));

      if (productType === "themes" || initialProductType === "themes") {
        themeMultiStepApi.listThemes()
          .then((res) => {
            const list: { id: number | string; title: string; description?: string | null }[] = res.themes || [];
            setExistingThemes(list.map((t) => ({
              id: String(t.id),
              name: t.title,
              description: t.description || "",
            })));
          })
          .catch(err => console.error("Failed to load themes:", err));

        productMultiStepApi.listAdminProducts({ status: 'PUBLISHED' })
          .then((res) => {
            const items = res.data.map((item: any) => ({
              id: String(item.id),
              name: item.name,
              sku: item.sku || 'N/A',
              stock: `Rs.${item.base_price}`,
              category: item.subcategory?.category?.slug || 'other',
            }));
            setAvailableProducts(items);
            setFilteredProducts(items);
          })
          .catch(err => console.error("Failed to load published products:", err));

        const tId = themeId || (themeType ? Number(themeType) : null);
        if (tId) {
          themeMultiStepApi.getThemeDetails(tId)
            .then((theme) => {
              setThemeStatus(theme.status || "");
              setThemeFormData({
                themeName: theme.title || "",
                themeId: `BG:Th-${String(theme.id).padStart(3, '0')}`,
                themeDescription: theme.description || "",
                themeMetaDescription: theme.meta_description || "",
                keyFeatures: "",
              });
              setKeyFeatures(theme.key_features || []);
              
              if (theme.thumbnail_image_url) {
                setUploadedImages([
                  {
                    id: 'theme-thumbnail',
                    name: theme.thumbnail_image_url.split('/').pop() || 'thumbnail.jpg',
                    size: 0,
                    file: new File([], 'thumbnail.jpg'),
                    progress: 100,
                    status: 'success',
                    url: theme.thumbnail_image_url,
                  }
                ]);
              } else {
                setUploadedImages([]);
              }

              if (theme.products) {
                setSelectedProducts(theme.products.map(p => ({
                  id: String(p.product_id),
                  name: p.product_name,
                  sku: p.sku,
                  stock: `Rs.${p.base_price}`,
                  category: 'N/A',
                })));
              } else {
                setSelectedProducts([]);
              }
            })
            .catch(err => console.error("Failed to load theme details:", err));
        }
      }

      if (productId) {
        productMultiStepApi.getCompleteProduct(productId)
          .then((product) => {
            setCompleteProduct(product);

            // Determine product type
            if (product.product_visibility === "VENDOR") {
              setProductType("brandstore");
              if (product.vendor_ids && product.vendor_ids.length > 0) {
                setBrandStore(String(product.vendor_ids[0]));
              }
            } else {
              setProductType("normal");
            }

            // Prefill basic form fields
            setProductForm({
              productName: product.product_name,
              brand: product.brand || "",
              basePrice: String(product.compare_price || ""),
              comparePrice: String(product.base_price || ""),
              gstPercentage: String(product.gst_percentage || "18"),
              stock: String(product.stock || "0"),
              shortDescription: product.short_description || "",
              fullDescription: product.full_description || "",
              metaTitle: product.meta_title || "",
              metaDescription: product.meta_description || "",
            });

            // Prefill category and subcategory
            setSelectedCategory(String(product.category_id));
            setSelectedSubCategory(String(product.subcategory_id));

            // Prefill specifications
            if (product.specifications) {
              const specsArray = Object.entries(product.specifications).map(([name, value]) => ({
                name,
                value,
              }));
              setSpecifications(specsArray.length > 0 ? specsArray : [{ name: "", value: "" }]);
            }

            // Prefill uploaded images
            if (product.images) {
              const mappedImages = product.images.map((img) => ({
                id: String(img.id),
                name: img.image_url.split("/").pop() || "image.png",
                size: img.file_size || 0,
                file: new File([], "image.png"),
                progress: 100,
                status: "success" as const,
                colorOptionValueId: img.color_option_value_id || null,
                url: img.image_url,
              }));
              setUploadedImages(mappedImages);
            }

            // Prefill branding areas
            if (product.branding_areas) {
              const mappedAreas = product.branding_areas.map((area) => ({
                name: area.area_name,
                checked: true,
              }));
              setBrandingAreas(mappedAreas);
            }
          })
          .catch((err) => {
            console.error("Failed to load product details for edit:", err);
            toast({
              variant: "destructive",
              title: "Error",
              description: "Failed to load product details for edit",
            });
          });
      }
    }
  }, [open, dispatch, productId]);

  React.useEffect(() => {
    const prodId = createdProductId || productId;
    if (open && prodId && activeTab === "branding") {
      productMultiStepApi.getStep4Customization(prodId)
        .then((res) => {
          setIsCustomizable(res.is_customizable);
          if (res.branding_areas) {
            setCustomBrandingAreas(
              res.branding_areas.map((area) => ({
                id: area.id,
                name: area.name,
                reference_image_id: area.reference_image.id,
                x_coordinate: area.x_coordinate,
                y_coordinate: area.y_coordinate,
                width: area.width,
                height: area.height,
                customization_price: area.customization_price,
                corners: area.corners ?? null,
                surface: area.surface ?? null,
                curvature: area.curvature ?? null,
                print_method: area.print_method ?? null,
              }))
            );
          } else {
            setCustomBrandingAreas([]);
          }
        })
        .catch((err) => console.error("Failed to load step 4 customization:", err));
    }
  }, [open, activeTab, createdProductId, productId]);

  React.useEffect(() => {
    if (productType === "themes" && themeType && themeType !== "new") {
      const tId = Number(themeType);
      if (!Number.isNaN(tId)) {
        themeMultiStepApi.getThemeDetails(tId)
          .then((theme) => {
            setThemeStatus(theme.status || "");
            setThemeFormData({
              themeName: theme.title || "",
              themeId: `BG:Th-${String(theme.id).padStart(3, '0')}`,
              themeDescription: theme.description || "",
              themeMetaDescription: theme.meta_description || "",
              keyFeatures: "",
            });
            setKeyFeatures(theme.key_features || []);
            
            if (theme.thumbnail_image_url) {
              setUploadedImages([
                {
                  id: 'theme-thumbnail',
                  name: theme.thumbnail_image_url.split('/').pop() || 'thumbnail.jpg',
                  size: 0,
                  file: new File([], 'thumbnail.jpg'),
                  progress: 100,
                  status: 'success',
                  url: theme.thumbnail_image_url,
                }
              ]);
            } else {
              setUploadedImages([]);
            }

            if (theme.products) {
              setSelectedProducts(theme.products.map(p => ({
                id: String(p.product_id),
                name: p.product_name,
                sku: p.sku,
                stock: `Rs.${p.base_price}`,
                category: 'N/A',
              })));
            } else {
              setSelectedProducts([]);
            }
          })
          .catch(err => console.error("Failed to load theme details:", err));
      }
    }
  }, [productType, themeType]);

  // Hook to resolve options after completeProduct and options load
  React.useEffect(() => {
    if (completeProduct && options.length > 0) {
      const colorOption = options.find(
        (o) =>
          o.name.toLowerCase() === "color" || o.name.toLowerCase() === "colour",
      );
      const sizeOption = options.find((o) => o.name.toLowerCase() === "size");

      const matchedColorIds: string[] = [];
      const matchedSizeIds: string[] = [];

      if (completeProduct.variants && completeProduct.variants.length > 0) {
        completeProduct.variants.forEach((v: any) => {
          const combName = v.combination_name || "";
          const parts = combName.split(" | ");
          parts.forEach((part: string) => {
            const subparts = part.split(": ");
            if (subparts.length === 2) {
              const optName = subparts[0].trim().toLowerCase();
              const optVal = subparts[1].trim();

              if (optName === "color" || optName === "colours" || optName === "colour") {
                const found = colorOption?.values?.find(
                  (val) => val.value.trim().toLowerCase() === optVal.toLowerCase()
                );
                if (found) {
                  const idStr = String(found.id);
                  if (!matchedColorIds.includes(idStr)) {
                    matchedColorIds.push(idStr);
                  }
                }
              } else if (optName === "size") {
                const found = sizeOption?.values?.find(
                  (val) => val.value.trim().toLowerCase() === optVal.toLowerCase()
                );
                if (found) {
                  const idStr = String(found.id);
                  if (!matchedSizeIds.includes(idStr)) {
                    matchedSizeIds.push(idStr);
                  }
                }
              }
            }
          });
        });
      }
      setSelectedColors(matchedColorIds);
      setSelectedSizes(matchedSizeIds);
    }
  }, [completeProduct, options]);

  const colorOption = options.find(
    (o) =>
      o.name.toLowerCase() === "color" || o.name.toLowerCase() === "colour",
  );
  const availableColors =
    colorOption?.values?.map((val) => ({
      value: String(val.id),
      label: val.value,
    })) || [];

  const sizeOption = options.find((o) => o.name.toLowerCase() === "size");
  const availableSizes =
    sizeOption?.values?.map((val) => ({
      value: String(val.id),
      label: val.value,
    })) || [];

  /** Add a value to a master option (Color / Size), creating the option if it is missing. */
  const createMasterValue = async (kind: "Color" | "Size", name: string) => {
    const existing = kind === "Color" ? colorOption : sizeOption;
    const option = existing ?? (await optionApi.createOption(kind));
    const created = await optionApi.createOptionValue(option.id, name, option.values?.length ?? 0);
    await dispatch(fetchOptions());
    toast({ title: `${kind === "Color" ? "Colour" : "Size"} added`, description: `“${name}” is now in the master list.` });
    return String(created.id);
  };

  const currentSubcategoryOptions = selectedSubCategory ? (subcategoryOptions?.[Number(selectedSubCategory)] || []) : [];
  const subcategoryHasColor = React.useMemo(() => {
    if (!currentSubcategoryOptions) return false;
    return currentSubcategoryOptions.some(
      (opt) =>
        opt.option?.name?.toLowerCase() === "color" ||
        opt.option?.name?.toLowerCase() === "colour"
    );
  }, [currentSubcategoryOptions]);

  const selectedColorsList = React.useMemo(() => {
    return selectedColors.map(id => {
      const found = availableColors.find(c => c.value === id);
      return {
        id: id,
        label: found ? found.label : `Color ID ${id}`
      };
    });
  }, [selectedColors, availableColors]);

  // Load the real theme list whenever the dialog is in theme mode (also when chosen from "Add product to")
  React.useEffect(() => {
    if (!open || productType !== "themes") return;
    let alive = true;
    themeMultiStepApi
      .listThemes()
      .then((res) => {
        if (!alive) return;
        setExistingThemes(
          (res.themes || []).map((t: any) => ({ id: String(t.id), name: t.title, description: t.description || "" })),
        );
      })
      .catch((err) => console.error("Failed to load themes:", err));
    return () => {
      alive = false;
    };
  }, [open, productType]);

  // Handle theme type change
  const handleThemeTypeChange = (value: string) => {
    setThemeType(value);
    setThemeStatus("");
    
    // Reset theme specific state when switching themes
    setThemeFormData({
      themeName: "",
      themeId: "BG:Th-001",
      themeDescription: "",
      themeMetaDescription: "",
      keyFeatures: "",
    });
    setKeyFeatures([]);
    setUploadedImages([]);
    setSelectedProducts([]);
    setActiveTab("basic");
    
    if (value === "new") {
      setIsCreateThemeDialogOpen(true);
    }
  };

  const handleProductTypeChange = (value: string) => {
    setProductType(value);
    setBrandStore("");
    setThemeType("");
    setColorMode("random");
    setActiveTab("basic");
    setSelectedColors([]);
    setSelectedSizes([]);
    setSpecifications([{ name: "", value: "" }]);
    setUploadedImages([]);
    setBrandingAreas([]);
    setBrandingAreaInput("");
    setIsCustomizable(false);
    setCustomBrandingAreas([]);
    setNewAreaName("");
    setSelectedRefImageId("");
    setNewAreaX("0");
    setNewAreaY("0");
    setNewAreaWidth("100");
    setNewAreaHeight("100");
    setNewAreaPrice("0");
    setKeyFeatures([]);
    setKeyFeatureInput("");
    setSelectedCategories([]);
    setFilteredProducts(availableProducts);
    setSelectedProductId("");
    setSelectedProducts([]);
    setThemeFormData({
      themeName: "",
      themeId: "BG:Th-001",
      themeDescription: "",
      themeMetaDescription: "",
      keyFeatures: "",
    });
    setProductForm({
      productName: "",
      brand: "",
      basePrice: "",
      comparePrice: "",
      gstPercentage: "18",
      stock: "",
      shortDescription: "",
      fullDescription: "",
      metaTitle: "",
      metaDescription: "",
    });
    setSelectedCategory("");
    setSelectedSubCategory("");
  };

  // Handle color selection
  const handleColorToggle = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color],
    );
  };

  // Handle size selection
  const handleSizeToggle = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  };

  // File upload handler
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    if (colorMode === "color" && !selectedUploadColor) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please select a color option value first.",
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) {
        notify.error("Please upload only image files");
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        notify.error("File size should not exceed 2MB");
        return;
      }

      const newImage: UploadedImage = {
        id: Date.now().toString() + Math.random(),
        name: file.name,
        size: file.size,
        file: file,
        progress: 0,
        status: "uploading",
        colorOptionValueId: colorMode === "color" && selectedUploadColor ? Number(selectedUploadColor) : null,
      };

      setUploadedImages((prev) => [...prev, newImage]);
      simulateUpload(newImage.id);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const simulateUpload = (imageId: string) => {
    const interval = setInterval(() => {
      setUploadedImages((prev) =>
        prev.map((img) => {
          if (img.id === imageId) {
            const newProgress = img.progress + 10;
            if (newProgress >= 100) {
              clearInterval(interval);
              return { ...img, progress: 100, status: "success" };
            }
            return { ...img, progress: newProgress };
          }
          return img;
        }),
      );
    }, 200);
  };

  const handleRemoveImage = async (id: string) => {
    const img = uploadedImages.find((i) => i.id === id);
    const prodId = createdProductId || productId;
    // an image already saved on the server must be deleted there too, or it comes back on the next save
    const isSaved = !!img?.url && !(img.file && img.file.size > 0) && /^\d+$/.test(id);
    if (isSaved && prodId && productType !== "themes") {
      try {
        await productMultiStepApi.deleteStep3Image(prodId, Number(id));
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: apiErrorMessage(error, "Failed to remove the image") });
        return;
      }
    }
    setUploadedImages((prev) => prev.filter((i) => i.id !== id));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const handleAddSpecification = () => {
    setSpecifications([...specifications, { name: "", value: "" }]);
  };

  const handleRemoveSpecification = (index: number) => {
    setSpecifications(specifications.filter((_, i) => i !== index));
  };

  const handleSpecificationChange = (
    index: number,
    field: "name" | "value",
    value: string,
  ) => {
    const updated = [...specifications];
    updated[index][field] = value;
    setSpecifications(updated);
  };

  const handleAddBrandingArea = () => {
    const trimmedValue = brandingAreaInput.trim();

    if (!trimmedValue) {
      notify.error("Please enter a branding area");
      return;
    }

    const isDuplicate = brandingAreas.some(
      (area) => area.name.toLowerCase() === trimmedValue.toLowerCase(),
    );

    if (isDuplicate) {
      notify.error("This branding area already exists");
      return;
    }

    setBrandingAreas([...brandingAreas, { name: trimmedValue, checked: true }]);
    setBrandingAreaInput("");
  };

  const handleRemoveBrandingArea = (index: number) => {
    setBrandingAreas(brandingAreas.filter((_, i) => i !== index));
  };

  const handleAddCustomBrandingArea = () => {
    const name = newAreaName.trim();
    if (!name) {
      toast({ variant: "destructive", title: "Validation Error", description: "Area name is required" });
      return;
    }
    if (!selectedRefImageId) {
      toast({ variant: "destructive", title: "Validation Error", description: "Reference image is required" });
      return;
    }
    const x = parseInt(newAreaX) || 0;
    const y = parseInt(newAreaY) || 0;
    const w = parseInt(newAreaWidth) || 0;
    const h = parseInt(newAreaHeight) || 0;
    const price = parseFloat(newAreaPrice) || 0;

    if (x < 0 || y < 0) {
      toast({ variant: "destructive", title: "Validation Error", description: "Coordinates must be non-negative" });
      return;
    }
    if (w <= 0 || h <= 0) {
      toast({ variant: "destructive", title: "Validation Error", description: "Width and height must be positive" });
      return;
    }
    if (price < 0) {
      toast({ variant: "destructive", title: "Validation Error", description: "Price cannot be negative" });
      return;
    }

    const duplicate = customBrandingAreas.some(area => area.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      toast({ variant: "destructive", title: "Validation Error", description: "A branding area with this name already exists" });
      return;
    }

    setCustomBrandingAreas(prev => [
      ...prev,
      {
        name,
        reference_image_id: Number(selectedRefImageId),
        x_coordinate: x,
        y_coordinate: y,
        width: w,
        height: h,
        customization_price: price
      }
    ]);

    // Reset editor fields
    setNewAreaName("");
    setSelectedRefImageId("");
    setNewAreaX("0");
    setNewAreaY("0");
    setNewAreaWidth("100");
    setNewAreaHeight("100");
    setNewAreaPrice("0");
    
    toast({ title: "Success", description: `Added branding area: ${name}` });
  };

  const handleRemoveCustomBrandingArea = (index: number) => {
    setCustomBrandingAreas(prev => prev.filter((_, i) => i !== index));
  };

  const handleRemoveProduct = (index: number) => {
    setSelectedProducts(selectedProducts.filter((_, i) => i !== index));
  };

  const handleCreateTheme = async () => {
    try {
      if (!themeFormData.themeName.trim()) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Theme name is required",
        });
        return;
      }

      if (themeFormData.themeDescription.trim().length < 10) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Theme description must be at least 10 characters long.",
        });
        return;
      }

      const response = await themeMultiStepApi.createStep1({
        theme_name: themeFormData.themeName,
        theme_description: themeFormData.themeDescription,
        theme_type: 'PLATFORM',
        meta_description: themeFormData.themeMetaDescription || null,
        key_features: keyFeatures,
        is_featured: false,
      });

      // Reload themes list and select the newly created one
      const listRes = await themeMultiStepApi.listThemes();
      const list = listRes.themes || [];
      setExistingThemes(list.map((t: any) => ({
        id: String(t.id),
        name: t.title,
        description: t.description || "",
      })));

      setThemeType(String(response.theme_id));
      setIsCreateThemeDialogOpen(false);
      
      toast({
        title: "Theme Created",
        description: "Draft theme created. You can now fill step-by-step details.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          apiErrorMessage(error, "Failed to create theme draft"),
      });
    }
  };

  const handleThemeFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    if (!file.type.startsWith("image/")) {
      toast({ variant: "destructive", title: "Validation Error", description: "Please upload only image files" });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Validation Error", description: "File size should not exceed 2MB" });
      return;
    }

    const tId = Number(themeType) || themeId;
    if (!tId) {
      toast({ variant: "destructive", title: "Error", description: "Please select/create a theme first" });
      return;
    }

    const uploadId = 'theme-upload-' + Date.now();
    setUploadedImages([{
      id: uploadId,
      name: file.name,
      size: file.size,
      file: file,
      progress: 10,
      status: "uploading",
    }]);

    try {
      let progress = 10;
      const interval = setInterval(() => {
        progress = Math.min(progress + 20, 90);
        setUploadedImages(prev => prev.map(img => img.id === uploadId ? { ...img, progress } : img));
      }, 100);

      const response = await themeMultiStepApi.uploadThumbnail(tId, file);
      clearInterval(interval);

      setUploadedImages([{
        id: 'theme-thumbnail',
        name: response.thumbnail_image_url?.split('/').pop() || 'thumbnail.jpg',
        size: file.size,
        file: new File([], 'thumbnail.jpg'),
        progress: 100,
        status: "success",
        url: response.thumbnail_image_url || undefined,
      }]);

      toast({ title: "Success", description: "Theme thumbnail uploaded successfully" });
    } catch (error) {
      setUploadedImages([]);
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: apiErrorMessage(error, "Failed to upload theme thumbnail"),
      });
    }
  };

  const handleThemeThumbnailDelete = async () => {
    const tId = Number(themeType) || themeId;
    if (!tId) return;
    try {
      await themeMultiStepApi.deleteThumbnail(tId);
      setUploadedImages([]);
      toast({ title: "Success", description: "Thumbnail deleted successfully" });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: apiErrorMessage(error, "Failed to delete thumbnail"),
      });
    }
  };

  const handleThemeSave = async (closeOnSuccess = false) => {
    try {
      const tId = Number(themeType) || themeId;
      if (!tId) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Please select or create a theme first.",
        });
        return;
      }

      if (activeTab === "basic") {
        if (!themeFormData.themeName.trim()) {
          toast({
            variant: "destructive",
            title: "Validation Error",
            description: "Theme name is required",
          });
          return;
        }

        if (themeFormData.themeDescription.trim().length < 10) {
          toast({
            variant: "destructive",
            title: "Validation Error",
            description: "Theme description must be at least 10 characters long.",
          });
          return;
        }

        await themeMultiStepApi.updateStep1(tId, {
          theme_name: themeFormData.themeName.trim(),
          theme_description: themeFormData.themeDescription,
          theme_type: 'PLATFORM',
          meta_description: themeFormData.themeMetaDescription || null,
          key_features: keyFeatures,
          is_featured: false,
        });

        // keep the theme selector's label in step with a rename
        setExistingThemes((prev) =>
          prev.map((t) => (t.id === String(tId) ? { ...t, name: themeFormData.themeName.trim() } : t)),
        );

        toast({
          title: "Success",
          description: closeOnSuccess
            ? "Basic details saved as draft."
            : "Basic details saved. Moving to Image & Media step.",
        });

        if (closeOnSuccess) {
          onOpenChange(false);
        } else {
          setActiveTab("media");
        }
      } else if (activeTab === "media") {
        if (uploadedImages.length === 0) {
          toast({
            variant: "destructive",
            title: "Validation Error",
            description: "Theme thumbnail is required.",
          });
          return;
        }

        toast({
          title: "Success",
          description: closeOnSuccess
            ? "Media details saved as draft."
            : "Media details saved. Moving to Map Products step.",
        });

        if (closeOnSuccess) {
          onOpenChange(false);
        } else {
          setActiveTab("products");
        }
      } else if (activeTab === "products") {
        if (selectedProducts.length === 0) {
          toast({
            variant: "destructive",
            title: "Validation Error",
            description: "Please select at least one product.",
          });
          return;
        }

        await themeMultiStepApi.mapProducts(tId, selectedProducts.map(p => Number(p.id)));

        const validation = await themeMultiStepApi.validatePublish(tId);

        if (closeOnSuccess) {
          toast({
            title: "Success",
            description: "Product mapping saved as draft.",
          });
          onOpenChange(false);
        } else {
          if (validation.is_valid || validation.can_publish) {
            await themeMultiStepApi.publishTheme(tId);
            toast({
              title: "Success",
              description: "Theme published successfully!",
            });
            onOpenChange(false);
          } else {
            const errorMsg = validation.errors?.map((e: any) => e.message).join(", ") || "";
            toast({
              title: "Saved as Draft",
              description: `Theme saved as draft, but cannot publish yet: ${errorMsg}`,
            });
            onOpenChange(false);
          }
        }
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error?.response?.data?.details?.[0]?.message ||
          apiErrorMessage(error, "Failed to save theme step"),
      });
    }
  };

  // a published product can't be edited (the API refuses): say so up front and offer to unpublish
  const isProductLive = !!productId && productType !== "themes" && completeProduct?.status === "PUBLISHED";
  const selectedThemeId = productType === "themes" && themeType && themeType !== "new" ? Number(themeType) : null;
  const isThemeLive = !!selectedThemeId && themeStatus === "PUBLISHED";
  const isLivePublished = isProductLive || isThemeLive;
  const [unpublishing, setUnpublishing] = React.useState(false);
  const handleUnpublishToEdit = async () => {
    setUnpublishing(true);
    try {
      if (isThemeLive && selectedThemeId) {
        await themeMultiStepApi.unpublishTheme(selectedThemeId);
        setThemeStatus("DRAFT");
        toast({ title: "Theme unpublished", description: "Make your changes, then publish it again from Map Products." });
        return;
      }
      if (!productId) return;
      await productMultiStepApi.unpublishProduct(productId);
      setCompleteProduct((prev: typeof completeProduct) => (prev ? { ...prev, status: "DRAFT" } : prev));
      toast({ title: "Product unpublished", description: "Make your changes, then publish it again from Branding Areas." });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: apiErrorMessage(error, "Failed to unpublish the product") });
    } finally {
      setUnpublishing(false);
    }
  };

  const getDialogTitle = () => {
    if (productId) return productType === "brandstore" ? "Edit Brand Store Product" : "Edit Product";
    if (themeId) return "Edit Theme";
    if (productType === "normal") return "Add Product for Normal Users";
    if (productType === "brandstore")
      return "Add Product to a Brand Store";
    if (productType === "themes") return "Add Theme";
    return "Add New Product";
  };
  const colorOptionId = options.find(
    (o) => o.name.toLowerCase() === "color",
  )?.id;

  const sizeOptionId = options.find((o) => o.name.toLowerCase() === "size")?.id;
  const [productForm, setProductForm] = React.useState({
    productName: "",
    brand: "",
    basePrice: "", // actual price / MRP
    comparePrice: "", // offer price / selling price
    gstPercentage: "18",
    stock: "",
    shortDescription: "",
    fullDescription: "",
    metaTitle: "",
    metaDescription: "",
  });
  const handleSaveStep1 = async (closeOnSuccess = false) => {
    try {
      if (!productForm.productName.trim()) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Product name is required",
        });
        return;
      }

      if (!selectedCategory || !selectedSubCategory) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Please select category and subcategory",
        });
        return;
      }

      if (productType === "brandstore" && !brandStore) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Please select a brand store",
        });
        return;
      }

      const selectedOptionValueIds = [
        ...selectedColors.map(Number),
        ...selectedSizes.map(Number),
      ].filter((id) => !Number.isNaN(id));

      if (selectedOptionValueIds.length === 0) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Please select at least one color or size",
        });
        return;
      }

      const colorOptionId = options.find(
        (o) => o.name.toLowerCase() === "color",
      )?.id;

      const sizeOptionId = options.find(
        (o) => o.name.toLowerCase() === "size",
      )?.id;

      const existingSubcategoryOptions = await optionApi.getSubcategoryOptions(
        Number(selectedSubCategory),
      );

      const alreadyAttachedOptionIds = existingSubcategoryOptions.map(
        (item) => item.option_id,
      );

      if (colorOptionId && !alreadyAttachedOptionIds.includes(colorOptionId)) {
        await dispatch(
          attachOptionToSubcategory({
            subcategoryId: Number(selectedSubCategory),
            optionId: colorOptionId,
            isRequired: true,
            displayOrder: 1,
          }),
        ).unwrap();
      }

      if (sizeOptionId && !alreadyAttachedOptionIds.includes(sizeOptionId)) {
        await dispatch(
          attachOptionToSubcategory({
            subcategoryId: Number(selectedSubCategory),
            optionId: sizeOptionId,
            isRequired: true,
            displayOrder: 2,
          }),
        ).unwrap();
      }

      let responseId: number;

      if (productId) {
        const step1Response = await productMultiStepApi.updateStep1(productId, {
          product_name: productForm.productName,
          brand: productForm.brand || null,
          category_id: Number(selectedCategory),
          subcategory_id: Number(selectedSubCategory),
          base_price: Number(productForm.comparePrice) || 0,
          compare_price: Number(productForm.basePrice) || 0,
          gst_percentage: Number(productForm.gstPercentage) || 18,
          stock: Number(productForm.stock) || 0,
          selected_option_value_ids: selectedOptionValueIds,
          product_visibility: productType === "brandstore" ? "VENDOR" : "PUBLIC",
          vendor_ids: productType === "brandstore" && brandStore ? [Number(brandStore)] : [],
        });
        responseId = step1Response.id;
      } else {
        const step1Response = await productMultiStepApi.createStep1({
          product_name: productForm.productName,
          brand: productForm.brand || null,
          category_id: Number(selectedCategory),
          subcategory_id: Number(selectedSubCategory),
          base_price: Number(productForm.comparePrice) || 0,
          compare_price: Number(productForm.basePrice) || 0,
          gst_percentage: Number(productForm.gstPercentage) || 18,
          stock: Number(productForm.stock) || 0,
          selected_option_value_ids: selectedOptionValueIds,
          product_visibility: productType === "brandstore" ? "VENDOR" : "PUBLIC",
          vendor_ids: productType === "brandstore" && brandStore ? [Number(brandStore)] : [],
        });
        responseId = step1Response.id;
      }

      setCreatedProductId(responseId);

      toast({
        title: "Success",
        description: closeOnSuccess
          ? "Basic details saved as draft."
          : "Basic details saved. Moving to Description step.",
      });

      if (closeOnSuccess) {
        onOpenChange(false);
      } else {
        setActiveTab("description");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error?.response?.data?.details?.[0]?.message ||
          apiErrorMessage(error, "Failed to save basic details"),
      });
    }
  };

  const handleSaveStep2 = async (closeOnSuccess = false) => {
    try {
      const prodId = createdProductId || productId;
      if (!prodId) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Please save Basic Details first.",
        });
        return;
      }

      if (productForm.fullDescription.trim().length < 50) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Description must contain at least 50 characters",
        });
        return;
      }

      await productMultiStepApi.updateStep2(prodId, {
        short_description: productForm.shortDescription || null,
        full_description: productForm.fullDescription,
        meta_title: productForm.metaTitle || productForm.productName,
        meta_description: productForm.metaDescription || null,
        specifications: specifications.reduce(
          (acc, spec) => {
            if (spec.name.trim() && spec.value.trim()) {
              acc[spec.name] = spec.value;
            }
            return acc;
          },
          {} as Record<string, string>,
        ),
      });

      toast({
        title: "Success",
        description: closeOnSuccess
          ? "Description saved as draft."
          : "Description saved. Moving to Image & Media step.",
      });

      if (closeOnSuccess) {
        onOpenChange(false);
      } else {
        setActiveTab("media");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error?.response?.data?.details?.[0]?.message ||
          apiErrorMessage(error, "Failed to save description"),
      });
    }
  };

  const handleSaveStep3 = async (closeOnSuccess = false) => {
    try {
      const prodId = createdProductId || productId;
      if (!prodId) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Please save Basic Details first.",
        });
        return;
      }

      const newImagesToUpload = uploadedImages.filter(
        (img) => img.file && img.file.size > 0
      );

      for (let i = 0; i < newImagesToUpload.length; i++) {
        await productMultiStepApi.uploadStep3Image(
          prodId,
          newImagesToUpload[i].file,
          newImagesToUpload[i].colorOptionValueId || null,
          uploadedImages.indexOf(newImagesToUpload[i]) === 0,
        );
      }

      const product = await productMultiStepApi.getCompleteProduct(prodId);
      setCompleteProduct(product);

      const mappedImages = product.images.map((img) => ({
        id: String(img.id),
        name: img.image_url.split("/").pop() || "image.png",
        size: img.file_size || 0,
        file: new File([], "image.png"),
        progress: 100,
        status: "success" as const,
        colorOptionValueId: img.color_option_value_id || null,
        url: img.image_url,
      }));
      setUploadedImages(mappedImages);

      toast({
        title: "Success",
        description: closeOnSuccess
          ? "Images saved as draft."
          : "Images saved. Moving to Branding Areas step.",
      });

      if (closeOnSuccess) {
        onOpenChange(false);
      } else {
        setActiveTab("branding");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error?.response?.data?.details?.[0]?.message ||
          apiErrorMessage(error, "Failed to upload images"),
      });
    }
  };
  const handleSaveStep4 = async (intent: "draft" | "publish" = "publish") => {
    try {
      const prodId = createdProductId || productId;
      if (!prodId) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Please save Basic Details first.",
        });
        return;
      }

      if (isCustomizable && customBrandingAreas.length === 0) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Please add at least one branding area, or disable customization.",
        });
        return;
      }

      // Configure Step 4 customization via API
      await productMultiStepApi.configureStep4Customization(
        prodId,
        {
          is_customizable: isCustomizable,
          branding_areas: isCustomizable ? customBrandingAreas.map((area) => ({
            name: area.name,
            reference_image_id: area.reference_image_id,
            x_coordinate: area.x_coordinate,
            y_coordinate: area.y_coordinate,
            width: area.width,
            height: area.height,
            customization_price: Number(area.customization_price) || 0,
            corners: area.corners ?? null,
            surface: area.surface ?? null,
            curvature: area.curvature ?? null,
            print_method: area.print_method ?? null,
          })) : [],
        }
      );

      // Verify validation/completeness using the backend publish validation
      const validation = await productMultiStepApi.validateProduct(prodId);
      
      if (intent === "draft") {
        toast({
          title: "Success",
          description: "Product customization saved as draft.",
        });
        onOpenChange(false);
      } else {
        if (validation.is_valid) {
          // If valid for publishing, publish it!
          await productMultiStepApi.publishProduct(prodId);
          toast({
            title: "Success",
            description: "Product customization configured and product published successfully!",
          });
          onOpenChange(false);
        } else {
          const errorMsg = validation.errors?.map(e => e.message).join(", ") || "";
          toast({
            title: "Saved as Draft",
            description: `Customization saved, but product is not ready to publish: ${errorMsg}`,
          });
          onOpenChange(false);
        }
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error?.response?.data?.details?.[0]?.message ||
          apiErrorMessage(error, "Failed to save customization configurations"),
      });
    }
  };
  const handleMarkAsDraft = () => {
        if (productType === "themes") {
          handleThemeSave(true);
        } else {
          if (activeTab === "basic") {
            handleSaveStep1(true);
          } else if (activeTab === "description") {
            handleSaveStep2(true);
          } else if (activeTab === "media") {
            handleSaveStep3(true);
          } else if (activeTab === "branding") {
            handleSaveStep4("draft");
          }
        }
      };

      const handleSaveAndContinue = () => {
        if (productType === "themes") {
          handleThemeSave(false);
        } else {
          if (activeTab === "basic") {
            handleSaveStep1(false);
          } else if (activeTab === "description") {
            handleSaveStep2(false);
          } else if (activeTab === "media") {
            handleSaveStep3(false);
          } else if (activeTab === "branding") {
            handleSaveStep4("publish");
          }
        }
      };

      return (
        <>
          <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent layout="sections" className="sm:max-w-[650px]">
              <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
                <DialogTitle className="text-lg font-semibold">
                  {getDialogTitle()}
                </DialogTitle>
                <DialogDescription className="text-sm text-gray-600">
                  {productId || themeId
                    ? "Update the details below and save each step."
                    : "Create a new product with complete details and branding options."}
                </DialogDescription>
              </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">

              <div className="mt-4 space-y-4">
                {/* The whole form shows from the start; it unlocks once "Add product to" is chosen */}
                {(
                  <>
                    {isLivePublished && (
                      <div role="status" className="flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
                        <p>This {isThemeLive ? "theme" : "product"} is live. Unpublish it to make changes, then publish it again from the last step.</p>
                        <Button type="button" size="sm" variant="outline" onClick={handleUnpublishToEdit} disabled={unpublishing} className="shrink-0">
                          {unpublishing ? "Unpublishing…" : "Unpublish to edit"}
                        </Button>
                      </div>
                    )}

                    {/* Product Type Selection - Show above tabs only when activeTab is basic */}
                    {activeTab === "basic" && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-sm text-gray-700 font-medium">
                            Add product to
                          </label>
                          <Select
                            value={productType}
                            onValueChange={
                              productId
                                ? (v) => {
                                    // editing: only switch visibility, keep everything already filled in
                                    setProductType(v);
                                    if (v !== "brandstore") setBrandStore("");
                                  }
                                : handleProductTypeChange
                            }
                            disabled={isProductLive}
                          >
                            <SelectTrigger className="bg-white">
                              <SelectValue placeholder="Select add product" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="normal">
                                Add Product for Normal User
                              </SelectItem>
                              <SelectItem value="brandstore">
                                Add product to Brand Store
                              </SelectItem>
                              {!productId && <SelectItem value="themes">Add Themes</SelectItem>}
                            </SelectContent>
                          </Select>
                          {!productType && (
                            <p className="text-xs text-muted-foreground">Choose where to add the product to unlock the form.</p>
                          )}
                        </div>

                        {/* Conditional Second Dropdown */}
                        {productType === "brandstore" && (
                          <div className="space-y-1">
                            <label className="text-sm text-gray-700 font-medium">
                              Select Brand Store
                            </label>
                            <Select
                              value={brandStore}
                              onValueChange={setBrandStore}
                            >
                              <SelectTrigger className="bg-white">
                                <SelectValue placeholder="Select Brand Store" />
                              </SelectTrigger>
                              <SelectContent>
                                {activeVendors.map((vendor) => (
                                  <SelectItem key={vendor.id} value={String(vendor.id)}>
                                    {vendor.company_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {productType === "themes" && (
                          <div className="space-y-1">
                            <label className="text-sm text-gray-700 font-medium">
                              Select Themes
                            </label>
                            <Select
                              value={themeType === "new" ? "" : themeType}
                              onValueChange={handleThemeTypeChange}
                              open={themeSelectOpen}
                              onOpenChange={(o) => {
                                setThemeSelectOpen(o);
                                if (!o) setThemeQuery("");
                              }}
                            >
                              <SelectTrigger className="bg-white">
                                <SelectValue placeholder="Select or create a theme" />
                              </SelectTrigger>
                              <SelectContent className="p-0">
                                <div className="border-b p-2">
                                  <div className="relative">
                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                    <Input
                                      placeholder="Search theme"
                                      value={themeQuery}
                                      onChange={(e) => setThemeQuery(e.target.value)}
                                      onKeyDown={(e) => e.stopPropagation()}
                                      className="h-9 bg-white pl-9"
                                    />
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setThemeSelectOpen(false);
                                    handleThemeTypeChange("new");
                                  }}
                                  className="flex w-full items-center gap-3 bg-brand-600 px-4 py-2.5 text-sm text-white transition-colors hover:bg-brand-700"
                                >
                                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                                    <Plus className="h-3.5 w-3.5" />
                                  </span>
                                  <span className="font-medium">Create new theme</span>
                                </button>
                                <div className="py-1">
                                  {existingThemes.filter((t) => t.name.toLowerCase().includes(themeQuery.trim().toLowerCase())).length === 0 ? (
                                    <p className="px-4 py-6 text-center text-sm text-gray-500">
                                      {existingThemes.length === 0 ? "No themes yet. Create the first one above." : "No themes match your search."}
                                    </p>
                                  ) : (
                                    existingThemes
                                      .filter((t) => t.name.toLowerCase().includes(themeQuery.trim().toLowerCase()))
                                      .map((theme) => (
                                        <SelectItem key={theme.id} value={theme.id}>
                                          {theme.name}
                                        </SelectItem>
                                      ))
                                  )}
                                </div>
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Tabs for Normal User & Brand Store Products */}
                    {productType !== "themes" && (
                      <fieldset
                        disabled={!productType || isLivePublished}
                        aria-disabled={!productType || isLivePublished}
                        className={!productType || isLivePublished ? "pointer-events-none select-none opacity-50 transition-opacity" : "transition-opacity"}
                      >
                      <Tabs
                        value={activeTab}
                        onValueChange={setActiveTab}
                        className="w-full"
                      >
                        <TabsList className="grid w-full grid-cols-4 bg-brand-100 sticky -top-5 z-20 shadow-[0_0_0_8px_hsl(var(--background))]">
                          <TabsTrigger
                            value="basic"
                            className="data-[state=active]:bg-brand-600 data-[state=active]:text-white"
                          >
                            Basic Details
                          </TabsTrigger>
                          <TabsTrigger
                            value="description"
                            disabled={!createdProductId}
                            className="data-[state=active]:bg-brand-600 data-[state=active]:text-white"
                          >
                            Description
                          </TabsTrigger>
                          <TabsTrigger
                            value="media"
                            disabled={!createdProductId}
                            className="data-[state=active]:bg-brand-600 data-[state=active]:text-white"
                          >
                            Image & Media
                          </TabsTrigger>
                          <TabsTrigger
                            value="branding"
                            disabled={!createdProductId}
                            className="data-[state=active]:bg-brand-600 data-[state=active]:text-white"
                          >
                            Branding Areas
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="basic" className="mt-4 space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">
                                Product Name*
                              </label>
                              <Input
                                placeholder="Enter Product Name"
                                className="bg-surface"
                                value={productForm.productName}
                                onChange={(e) =>
                                  setProductForm({
                                    ...productForm,
                                    productName: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">Product ID</label>
                              <Input
                                value={
                                  createdProductId || productId
                                    ? `BG-P-${String(createdProductId || productId).padStart(3, "0")}`
                                    : "Assigned when saved"
                                }
                                readOnly
                                className="bg-surface"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">
                                {productType === "brandstore"
                                  ? "Actual Price (₹)*"
                                  : "Default Price (₹)*"}
                              </label>
                              <Input
                                type="number"
                                placeholder="Enter Actual Price"
                                className="bg-surface"
                                value={productForm.basePrice}
                                onChange={(e) =>
                                  setProductForm({
                                    ...productForm,
                                    basePrice: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">
                                Offer Price (₹)*
                              </label>
                              <Input
                                type="number"
                                placeholder="Enter Offer Price"
                                className="bg-surface"
                                value={productForm.comparePrice}
                                onChange={(e) =>
                                  setProductForm({
                                    ...productForm,
                                    comparePrice: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">GST %</label>
                              <Input
                                className="bg-surface"
                                value={productForm.gstPercentage}
                                onChange={(e) =>
                                  setProductForm({
                                    ...productForm,
                                    gstPercentage: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">
                                Stock Availability
                              </label>
                              <Input
                                type="number"
                                placeholder="Enter Stock Availability"
                                className="bg-surface"
                                value={productForm.stock}
                                onChange={(e) =>
                                  setProductForm({
                                    ...productForm,
                                    stock: e.target.value,
                                  })
                                }
                              />
                            </div>
                            {/* <div className="grid grid-cols-2 gap-4">
  <CategorySelectWithModal
    value={selectedCategory}
    onChange={setSelectedCategory}
  />
  
  <SubCategorySelectWithModal
    value={selectedSubCategory}
    onChange={setSelectedSubCategory}
    categoryId={selectedCategory}
  />
</div> */}
                            <div className="space-y-1">
                              <CategorySelectWithModal
                                value={selectedCategory}
                                onChange={setSelectedCategory}
                              />
                            </div>

                            <div className="space-y-1">
                              <SubCategorySelectWithModal
                                value={selectedSubCategory}
                                onChange={setSelectedSubCategory}
                                categoryId={selectedCategory}
                              />
                            </div>

                            {selectedSubCategory && (
                              <>
                                {/* Multi-select Colors */}
                                <div className="space-y-1">
                                  <OptionMultiSelect
                                    label="Colours Available"
                                    noun="colour"
                                    items={availableColors}
                                    selected={selectedColors}
                                    onToggle={handleColorToggle}
                                    onCreate={(name) => createMasterValue("Color", name)}
                                  />
                                  {selectedColors.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                      {selectedColors.map((color) => (
                                        <span
                                          key={color}
                                          className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-xs rounded-full"
                                        >
                                          {
                                            availableColors.find(
                                              (c) => c.value === color,
                                            )?.label
                                          }
                                          <button aria-label="Close"
                                            onClick={() => handleColorToggle(color)}
                                            className="text-gray-500 hover:text-gray-700"
                                          >
                                            <X className="h-3 w-3" />
                                          </button>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Multi-select Sizes */}
                                <div className="space-y-1">
                                  <OptionMultiSelect
                                    label="Sizes Available"
                                    noun="size"
                                    items={availableSizes}
                                    selected={selectedSizes}
                                    onToggle={handleSizeToggle}
                                    onCreate={(name) => createMasterValue("Size", name)}
                                  />
                                  {selectedSizes.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                      {selectedSizes.map((size) => (
                                        <span
                                          key={size}
                                          className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-xs rounded-full"
                                        >
                                          {
                                            availableSizes.find((s) => s.value === size)
                                              ?.label
                                          }
                                          <button aria-label="Close"
                                            onClick={() => handleSizeToggle(size)}
                                            className="text-gray-500 hover:text-gray-700"
                                          >
                                            <X className="h-3 w-3" />
                                          </button>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </>
                            )}
                          </div>

                          {/* {productType === "brandstore" && (
                        <div className="space-y-4">
                          <div className="space-y-1">
                            <label className="text-sm text-gray-700">
                              Meta Description
                            </label>
                            <Textarea className="min-h-[80px] p-3 bg-surface resize-none"
                              placeholder="Enter Meta Description for SEO"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-sm text-gray-700">Open Colours</label>
                            <Select>
                              <SelectTrigger className="bg-surface">
                                <SelectValue placeholder="Add Open/Custom" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="custom">Custom Color</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <label className="text-sm text-gray-700">
                                Specification
                              </label>
                              <button
                                className="text-sm text-brand-600 hover:text-brand-700"
                                onClick={handleAddSpecification}
                              >
                                Add Specification
                              </button>
                            </div>
                            <div className="space-y-2">
                              {specifications.map((spec, index) => (
                                <div key={index} className="grid grid-cols-2 gap-2">
                                  <Input
                                    placeholder="Specification Name 1"
                                    className="bg-surface"
                                    value={spec.name}
                                    onChange={(e) =>
                                      handleSpecificationChange(
                                        index,
                                        "name",
                                        e.target.value
                                      )
                                    }
                                  />
                                  <div className="flex gap-2">
                                    <Input
                                      placeholder="Specification 1"
                                      className="bg-surface"
                                      value={spec.value}
                                      onChange={(e) =>
                                        handleSpecificationChange(
                                          index,
                                          "value",
                                          e.target.value
                                        )
                                      }
                                    />
                                    <Button aria-label="Remove"
                                      variant="ghost"
                                      size="icon"
                                      className="shrink-0"
                                      onClick={() => handleRemoveSpecification(index)}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )} */}
                        </TabsContent>

                        <TabsContent value="description" className="mt-4 space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm text-gray-700">
                              Description*
                            </label>
                            <Textarea className="min-h-[120px] p-3 bg-surface resize-none"
                              placeholder="Describe the product: material, use, what makes it a good gift (at least 50 characters)"
                              value={productForm.fullDescription}
                              onChange={(e) =>
                                setProductForm({
                                  ...productForm,
                                  fullDescription: e.target.value,
                                })
                              }
                            />
                            <p
                              className={`text-xs ${
                                productForm.fullDescription.trim().length >= 50 ? "text-muted-foreground" : "text-amber-600"
                              }`}
                            >
                              {productForm.fullDescription.trim().length}/50 characters minimum
                            </p>
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm text-gray-700">
                              Meta Description
                            </label>
                            <Textarea className="min-h-[100px] p-3 bg-surface resize-none"
                              placeholder="Enter Meta Description for SEO"
                              value={productForm.metaDescription}
                              onChange={(e) =>
                                setProductForm({
                                  ...productForm,
                                  metaDescription: e.target.value,
                                })
                              }
                            />
                          </div>

                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <label className="text-sm text-gray-700">
                                Specification
                              </label>

                              <button
                                type="button"
                                className="text-sm text-brand-600 hover:text-brand-700"
                                onClick={handleAddSpecification}
                              >
                                Add Specification
                              </button>
                            </div>

                            <div className="space-y-2">
                              {specifications.map((spec, index) => (
                                <div key={index} className="grid grid-cols-2 gap-2">
                                  <Input
                                    placeholder="Specification Name 1"
                                    className="bg-surface"
                                    value={spec.name}
                                    onChange={(e) =>
                                      handleSpecificationChange(
                                        index,
                                        "name",
                                        e.target.value,
                                      )
                                    }
                                  />

                                  <div className="flex gap-2">
                                    <Input
                                      placeholder="Specification 1"
                                      className="bg-surface"
                                      value={spec.value}
                                      onChange={(e) =>
                                        handleSpecificationChange(
                                          index,
                                          "value",
                                          e.target.value,
                                        )
                                      }
                                    />

                                    <Button aria-label="Remove"
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="shrink-0"
                                      onClick={() =>
                                        handleRemoveSpecification(index)
                                      }
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </TabsContent>

                        <TabsContent value="media" className="mt-4">
                          <div className="space-y-4">
                            {subcategoryHasColor && (
                              <div className="space-y-2">
                                <RadioGroup
                                  value={colorMode}
                                  onValueChange={setColorMode}
                                >
                                  <div className="flex items-center space-x-4">
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="random" id="random" />
                                      <Label htmlFor="random" className="text-sm">
                                        General Image
                                      </Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="color" id="color" />
                                      <Label htmlFor="color" className="text-sm">
                                        By Colour
                                      </Label>
                                    </div>
                                  </div>
                                </RadioGroup>

                                {colorMode === "color" && (
                                  <div className="mt-3 space-y-1">
                                    <label className="text-sm text-gray-700 font-medium">
                                      Select Colour
                                    </label>
                                    {selectedColorsList.length > 0 ? (
                                      <Select
                                        value={selectedUploadColor}
                                        onValueChange={setSelectedUploadColor}
                                      >
                                        <SelectTrigger className="bg-surface w-full">
                                          <SelectValue placeholder="Choose a Colour" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {selectedColorsList.map((color) => (
                                            <SelectItem key={color.id} value={color.id}>
                                              {color.label}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    ) : (
                                      <div className="text-xs text-brand-600 mt-1 font-medium">
                                        Please select at least one colour in Basic Details first.
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* File Upload Area */}
                            <div
                              className={`border-2 border-dashed border-gray-300 rounded-lg p-8 transition-colors ${
                                colorMode === "color" && !selectedUploadColor
                                  ? "cursor-not-allowed opacity-50 bg-gray-50"
                                  : "cursor-pointer hover:border-brand-600"
                              }`}
                              onClick={() => {
                                if (colorMode === "color" && !selectedUploadColor) {
                                  toast({
                                    variant: "destructive",
                                    title: "Validation Error",
                                    description: "Please select a color option value first.",
                                  });
                                  return;
                                }
                                fileInputRef.current?.click();
                              }}
                            >
                              <div className="flex flex-col items-center justify-center text-center">
                                <Upload className="w-10 h-10 text-gray-400 mb-2" />
                                <p className="text-sm text-gray-600">
                                  <span className="text-brand-600 underline cursor-pointer">
                                    Click to upload
                                  </span>{" "}
                                  or drag and drop
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  JPEG, PNG or WebP, max size 2MB
                                </p>
                              </div>
                            </div>

                            <input
                              ref={fileInputRef}
                              type="file"
                              multiple
                              accept="image/*"
                              onChange={handleFileSelect}
                              className="hidden"
                            />

                            {/* Uploaded Files List */}
                            {uploadedImages.length > 0 && (
                              <div className="space-y-2">
                                {uploadedImages.map((image, index) => (
                                  <div
                                    key={image.id}
                                    className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                                  >
                                    <div className="flex items-center gap-3 flex-1">
                                      <div className="text-lg font-semibold text-gray-600">
                                        {index + 1}
                                      </div>
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-gray-900">
                                          {image.status === "error"
                                            ? "Upload Failed"
                                            : image.status === "uploading"
                                              ? "Uploading..."
                                              : image.name}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                          {formatFileSize(image.size)}
                                          {image.colorOptionValueId && (
                                            <span className="ml-2 font-semibold text-gray-700">
                                              • Colour: {availableColors.find(c => c.value === String(image.colorOptionValueId))?.label || image.colorOptionValueId}
                                            </span>
                                          )}
                                        </p>
                                        {image.status === "uploading" && (
                                          <div className="w-32 h-1 bg-gray-200 rounded-full mt-1">
                                            <div
                                              className="h-full bg-brand-600 rounded-full transition-all"
                                              style={{
                                                width: `${image.progress}%`,
                                              }}
                                            ></div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      {image.status === "success" && (
                                        <Button aria-label="View image"
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="text-gray-400 hover:text-gray-600"
                                          onClick={() => openImagePreview(image)}
                                          disabled={!image.url && !(image.file && image.file.size > 0)}
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Button>
                                      )}
                                      <Button aria-label="Remove"
                                        variant="ghost"
                                        size="icon"
                                        className="text-brand-600 hover:text-brand-700"
                                        onClick={() => handleRemoveImage(image.id)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </TabsContent>

                        <TabsContent value="branding" className="mt-4">
                          <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg mb-4">
                            <div className="space-y-0.5">
                              <Label htmlFor="customization-toggle" className="text-sm font-semibold text-gray-900">
                                Enable Customization
                              </Label>
                              <p className="text-xs text-gray-500">
                                Allow users to add custom logo/branding text to this product
                              </p>
                            </div>
                            <Switch
                              id="customization-toggle"
                              checked={isCustomizable}
                              onCheckedChange={setIsCustomizable}
                            />
                          </div>

                          {isCustomizable && (
                            <BrandingAreaEditor
                              images={completeProduct?.images || []}
                              savedAreas={customBrandingAreas as any}
                              onChange={(areas) => setCustomBrandingAreas(areas as any)}
                            />
                          )}
                        </TabsContent>
                      </Tabs>
                      </fieldset>
                    )}

                    {/* Themes Form */}
                    {productType === "themes" && (
                        <fieldset
                          disabled={!themeType || themeType === "new" || isThemeLive}
                          aria-disabled={!themeType || themeType === "new" || isThemeLive}
                          className={!themeType || themeType === "new" || isThemeLive ? "pointer-events-none select-none opacity-50 transition-opacity" : "transition-opacity"}
                        >
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                          <TabsList className="grid w-full grid-cols-3 bg-brand-100 sticky -top-5 z-20 shadow-[0_0_0_8px_hsl(var(--background))]">
                            <TabsTrigger
                              value="basic"
                              className="data-[state=active]:bg-brand-600 data-[state=active]:text-white"
                            >
                              Basic Details
                            </TabsTrigger>
                            <TabsTrigger
                              value="media"
                              className="data-[state=active]:bg-brand-600 data-[state=active]:text-white"
                            >
                              Image & Media
                            </TabsTrigger>
                            <TabsTrigger
                              value="products"
                              className="data-[state=active]:bg-brand-600 data-[state=active]:text-white"
                            >
                              Map Products
                            </TabsTrigger>
                          </TabsList>

                          <TabsContent value="basic" className="mt-4 space-y-4">
                            {/* <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
                        <p className="text-sm text-blue-800">
                          Selected Theme: <strong>{existingThemes.find(t => t.id === themeType)?.name}</strong>
                        </p>
                      </div> */}

                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-sm text-gray-700">
                                  Theme Name*
                                </label>
                                <Input
                                  placeholder="Enter Theme Name"
                                  className="bg-surface"
                                  value={themeFormData.themeName}
                                  onChange={(e) =>
                                    setThemeFormData({
                                      ...themeFormData,
                                      themeName: e.target.value,
                                    })
                                  }
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-sm text-gray-700">
                                  Theme ID
                                </label>
                                <Input
                                  value={themeFormData.themeId}
                                  readOnly
                                  className="bg-surface"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">
                                Theme Description
                              </label>
                              <Textarea className="min-h-[100px] p-3 bg-surface resize-none"
                                placeholder="Type your description here..."
                                value={themeFormData.themeDescription}
                                onChange={(e) =>
                                  setThemeFormData({
                                    ...themeFormData,
                                    themeDescription: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700">
                                Theme Meta Description
                              </label>
                              <Textarea className="min-h-[80px] p-3 bg-surface resize-none"
                                placeholder="Enter Meta Description for SEO"
                                value={themeFormData.themeMetaDescription}
                                onChange={(e) =>
                                  setThemeFormData({
                                    ...themeFormData,
                                    themeMetaDescription: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <div className="space-y-3">
                              <label className="text-sm text-gray-900 font-medium">
                                Key Features
                              </label>

                              <Input
                                placeholder="Enter Key features"
                                className="bg-surface border-gray-200"
                                value={keyFeatureInput}
                                onChange={(e) => setKeyFeatureInput(e.target.value)}
                                onKeyPress={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleAddKeyFeature();
                                  }
                                }}
                              />

                              <Button
                                type="button"
                                className="bg-brand-600 hover:bg-brand-700 text-white px-8"
                                onClick={handleAddKeyFeature}
                              >
                                Add
                              </Button>

                              {keyFeatures.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-3">
                                  {keyFeatures.map((feature, index) => (
                                    <span
                                      key={index}
                                      className="inline-flex items-center gap-2 px-4 py-2 bg-brand-100 text-gray-900 rounded-md text-sm"
                                    >
                                      {feature}
                                      <button aria-label="Close"
                                        onClick={() =>
                                          handleRemoveKeyFeature(index)
                                        }
                                        className="text-gray-600 hover:text-gray-900"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </TabsContent>

                          <TabsContent value="media" className="mt-4">
                            <div className="space-y-4">
                              <div className="space-y-1">
                                <label className="text-sm text-gray-700">
                                  Add Thumbnail to Theme
                                </label>
                                {uploadedImages.length > 0 ? (
                                  <div className="space-y-2">
                                    {uploadedImages.map((image) => (
                                      <div
                                        key={image.id}
                                        className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                                      >
                                        <div className="flex items-center gap-3 flex-1">
                                          <div className="text-lg font-semibold text-gray-600">
                                            1
                                          </div>
                                          <div className="flex-1">
                                            <p className="text-sm font-medium text-gray-900">
                                              {image.status === "error"
                                                ? "Upload Failed"
                                                : image.status === "uploading"
                                                  ? "Uploading..."
                                                  : image.name}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                              {formatFileSize(image.size)}
                                            </p>
                                            {image.status === "uploading" && (
                                              <div className="w-32 h-1 bg-gray-200 rounded-full mt-1">
                                                <div
                                                  className="h-full bg-brand-600 rounded-full transition-all"
                                                  style={{
                                                    width: `${image.progress}%`,
                                                  }}
                                                ></div>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        <div className="flex gap-2">
                                          <Button aria-label="Remove"
                                            variant="ghost"
                                            size="icon"
                                            className="text-brand-600 hover:text-brand-700"
                                            onClick={handleThemeThumbnailDelete}
                                          >
                                            <X className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => themeFileInputRef.current?.click()}
                                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 cursor-pointer hover:border-brand-600"
                                  >
                                    <div className="flex flex-col items-center justify-center text-center">
                                      <Upload className="w-10 h-10 text-gray-400 mb-2" />
                                      <p className="text-sm text-gray-600">
                                        <span className="text-brand-600 underline cursor-pointer">
                                          Click to upload
                                        </span>{" "}
                                        or drag and drop
                                      </p>
                                      <p className="text-xs text-gray-500 mt-1">
                                        JPEG, PNG or WebP, max size 2MB
                                      </p>
                                    </div>
                                  </div>
                                )}
                                <input
                                  type="file"
                                  ref={themeFileInputRef}
                                  onChange={handleThemeFileSelect}
                                  className="hidden"
                                  accept="image/*"
                                />
                              </div>
                            </div>
                          </TabsContent>
                          <TabsContent value="products" className="mt-4 space-y-4">
                            <div className="space-y-2">
                              <label className="text-sm text-gray-700 font-medium">
                                Select by Category
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {categories.map((category) => (
                                  <Button
                                    key={category.value}
                                    variant="outline"
                                    type="button"
                                    onClick={() =>
                                      handleCategoryToggle(category.value)
                                    }
                                    className={`${selectedCategories.includes(category.value)
                                      ? "bg-brand-600 text-white hover:bg-brand-700 border-brand-600"
                                      : "bg-white text-gray-700 hover:bg-gray-50"
                                      }`}
                                  >
                                    {category.label}
                                  </Button>
                                ))}
                              </div>
                              {selectedCategories.length > 0 && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Showing {filteredProducts.length} products from
                                  selected categories
                                </p>
                              )}
                            </div>

                            <div className="space-y-1">
                              <label className="text-sm text-gray-700 font-medium">
                                Or select individual Products:
                              </label>
                              <Select
                                value={selectedProductId}
                                onValueChange={handleProductSelect}
                              >
                                <SelectTrigger className="bg-white">
                                  <SelectValue placeholder="Choose Products" />
                                </SelectTrigger>
                                <SelectContent>
                                  {filteredProducts.length > 0 ? (
                                    filteredProducts.map((product) => (
                                      <SelectItem
                                        key={product.id}
                                        value={product.id}
                                        disabled={selectedProducts.some(
                                          (p) => p.id === product.id,
                                        )}
                                      >
                                        <div className="flex items-center justify-between w-full">
                                          <span>{product.name}</span>
                                          {selectedProducts.some(
                                            (p) => p.id === product.id,
                                          ) && (
                                              <span className="text-xs text-success-600 ml-2">
                                                (Added)
                                              </span>
                                            )}
                                        </div>
                                      </SelectItem>
                                    ))
                                  ) : (
                                    <SelectItem value="no-products" disabled>
                                      No products available
                                    </SelectItem>
                                  )}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-sm text-gray-700 font-medium">
                                  Selected Products ({selectedProducts.length})
                                </label>
                                {selectedProducts.length > 0 && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedProducts([])}
                                    className="text-brand-600 hover:text-brand-700 text-xs"
                                  >
                                    Clear All
                                  </Button>
                                )}
                              </div>

                              {selectedProducts.length > 0 ? (
                                <div className="space-y-2">
                                  {selectedProducts.map((product, index) => (
                                    <div
                                      key={product.id}
                                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                                    >
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-gray-900">
                                          {product.name}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                          Category:{" "}
                                          {
                                            categories.find(
                                              (c) => c.value === product.category,
                                            )?.label
                                          }
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-4">
                                        <span className="text-sm text-gray-600 font-mono">
                                          {product.sku}
                                        </span>
                                        <span className="text-sm text-gray-600 font-semibold">
                                          {product.stock}
                                        </span>
                                        <Button aria-label="Remove"
                                          variant="ghost"
                                          size="icon"
                                          className="text-brand-600 hover:text-brand-700 hover:bg-brand-50"
                                          onClick={() => handleRemoveProduct(index)}
                                        >
                                          <X className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
                                  <p className="text-sm text-gray-500">
                                    No products selected yet
                                  </p>
                                  <p className="text-xs text-gray-400 mt-1">
                                    Select categories or choose individual products
                                    to add
                                  </p>
                                </div>
                              )}
                            </div>
                          </TabsContent>

                          {/* <TabsContent value="products" className="mt-4 space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm text-gray-700">
                          Select by Category
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            className="bg-brand-600 text-white hover:bg-brand-700"
                          >
                            Apparel
                          </Button>
                          <Button variant="outline">Electronics</Button>
                          <Button variant="outline">Home Applicants</Button>
                          <Button variant="outline" className="text-xs">
                            Eco - friendly
                          </Button>
                          <Button variant="outline" className="text-xs">
                            Drinkware
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-sm text-gray-700">
                          Or select individual Products:
                        </label>
                        <Select>
                          <SelectTrigger className="bg-white">
                            <SelectValue placeholder="Choose Products" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="product1">Product 1</SelectItem>
                            <SelectItem value="product2">Product 2</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm text-gray-700 font-medium">
                          Selected Products ({selectedProducts.length})
                        </label>
                        <div className="space-y-2">
                          {selectedProducts.map((product, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                            >
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900">
                                  {product.name}
                                </p>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-sm text-gray-600">
                                  {product.sku}
                                </span>
                                <span className="text-sm text-gray-600">
                                  {product.stock}
                                </span>
                                <Button aria-label="Remove"
                                  variant="ghost"
                                  size="icon"
                                  className="text-brand-600 hover:text-brand-700"
                                  onClick={() => handleRemoveProduct(index)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </TabsContent> */}
                        </Tabs>
                        </fieldset>
                      )}
                  </>
                )}
              </div>
            </div>

              {(
                <div data-dialog-footer="" className="flex justify-between gap-3">
                  <Button
                    variant="outline"
                    className="text-brand-600 border-brand-600 hover:bg-brand-50"
                    onClick={handleMarkAsDraft}
                    disabled={!productType || isLivePublished || (productType === "themes" && (!themeType || themeType === "new"))}
                  >
                    {activeTab === "branding" ? "Save Draft" : "Mark As Draft"}
                  </Button>
                  <Button
                    className="bg-brand-600 hover:bg-brand-700 text-white px-8"
                    onClick={handleSaveAndContinue}
                    disabled={!productType || isLivePublished || (productType === "themes" && (!themeType || themeType === "new"))}
                  >
                    {activeTab === "branding" ? "Publish Product" : "Save & Continue"}
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Nested Dialog for Create New Theme */}
          <Dialog
            open={isCreateThemeDialogOpen}
            onOpenChange={setIsCreateThemeDialogOpen}
          >
            <DialogContent layout="sections" className="sm:max-w-[500px]">
              <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
                <DialogTitle className="text-lg font-semibold">
                  Create New Theme
                </DialogTitle>
                <DialogDescription className="text-sm text-gray-600">
                  Add a new theme to your collection
                </DialogDescription>
              </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">

              <div className="space-y-4 mt-4">
                <div className="space-y-1">
                  <label className="text-sm text-gray-700 font-medium">
                    Theme Name*
                  </label>
                  <Input
                    placeholder="Enter Theme Name"
                    className="bg-surface"
                    value={themeFormData.themeName}
                    onChange={(e) =>
                      setThemeFormData({
                        ...themeFormData,
                        themeName: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm text-gray-700 font-medium">
                    Theme Description
                  </label>
                  <Textarea className="min-h-[100px] p-3 bg-surface resize-none"
                    placeholder="Describe your theme..."
                    value={themeFormData.themeDescription}
                    onChange={(e) =>
                      setThemeFormData({
                        ...themeFormData,
                        themeDescription: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              </div>
<div className="flex justify-end gap-3 shrink-0 flex-wrap items-center px-6 py-4 border-t bg-gray-50/70">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsCreateThemeDialogOpen(false);
                    setThemeType("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  className="bg-brand-600 hover:bg-brand-700 text-white"
                  onClick={handleCreateTheme}
                  disabled={!themeFormData.themeName.trim()}
                >
                  Create Theme
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      );
}
