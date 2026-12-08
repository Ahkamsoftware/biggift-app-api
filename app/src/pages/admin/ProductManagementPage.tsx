// import React, { useState } from "react";
// import AdminLayout from "@/components/admin/AdminLayout";
// import { Input } from "@/components/ui/input";
// import { Button } from "@/components/ui/button";
// import { Card } from "@/components/ui/card";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import AddProductDialog from "@/components/admin/AddProductDialog";
// import { Search, Edit2, Trash2, Eye } from "lucide-react";

// interface Product {
//   id: string;
//   name: string;
//   category: string;
//   subcategory: string;
//   price: number;
//   stock: number;
//   orders: number;
//   rating: number;
//   status: "Active" | "Draft";
//   image: string;
// }

// // Custom Badge component
// interface BadgeProps {
//   children: React.ReactNode;
//   variant?: "success" | "secondary";
// }

// function Badge({ children, variant = "secondary" }: BadgeProps) {
//   const baseClasses = "px-2 py-1 rounded-full text-xs font-medium";
//   const variants = {
//     success: "bg-success-100 text-success-800",
//     secondary: "bg-gray-100 text-gray-800",
//   };

//   return (
//     <span className={`${baseClasses} ${variants[variant]}`}>{children}</span>
//   );
// }

// const ProductManagementPage: React.FC = () => {
//   const [isAddProductOpen, setIsAddProductOpen] = React.useState(false);

//   const products: Product[] = [
//     {
//       id: "1",
//       name: "Corporate T-Shirt",
//       category: "Apparel",
//       subcategory: "T-Shirts",
//       price: 499,
//       stock: 245,
//       orders: 1245,
//       rating: 4.5,
//       status: "Active",
//       image: "/public/lovable-uploads/corp.png",
//     },
//     {
//       id: "2",
//       name: "Custom Notebook",
//       category: "Stationary",
//       subcategory: "Notebooks",
//       price: 299,
//       stock: 189,
//       orders: 892,
//       rating: 4.3,
//       status: "Active",
//       image: "/public/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png",
//     },
//     {
//       id: "3",
//       name: "Coffee Mug",
//       category: "Drinkware",
//       subcategory: "Mugs",
//       price: 199,
//       stock: 167,
//       orders: 834,
//       rating: 4.3,
//       status: "Active",
//       image: "/public/lovable-uploads/f418f720-5bf4-4a9d-8c98-5fec61db60d7.png",
//     },
//     {
//       id: "4",
//       name: "Power Bank",
//       category: "Technology",
//       subcategory: "Power Banks",
//       price: 1299,
//       stock: 0,
//       orders: 0,
//       rating: 4.5,
//       status: "Draft",
//       image: "/public/lovable-uploads/dfd9fa59-a6fd-46e0-aadb-1e945425eb44.png",
//     },
//   ];
//   const [activeTab, setActiveTab] = useState("Normal User");
//   return (
//     <AdminLayout>
//       <div className="p-6 space-y-6">
//         {/* Header */}
//         <div className="flex justify-between items-center">
//           <div>
//             <h1 className="text-2xl font-bold text-gray-900">
//               Product Management
//             </h1>
//             <p className="text-gray-600">
//               Manage products, categories, and inventory
//             </p>
//           </div>
//           <Button
//             className="bg-brand-600 hover:bg-brand-700 px-12 text-white"
//             onClick={() => setIsAddProductOpen(true)}
//           >
//             + Add New Product
//           </Button>
//         </div>

//         {/* Add Product Dialog */}
//         <AddProductDialog
//           open={isAddProductOpen}
//           onOpenChange={setIsAddProductOpen}
//         />

//         <div>
//           {/* Tab Headers */}
//           <div className="flex w-fit  border-b bg-brand-100 rounded-sm border-gray-200">
//             <button
//               onClick={() => setActiveTab("Normal User")}
//               className={`px-24 py-2 text-sm font-medium border-b-2 transition ${
//                 activeTab === "Normal User"
//                   ? "text-white bg-brand-600 rounded-md"
//                   : "text-gray-600 border-transparent hover:text-brand-600 hover:border-brand-600"
//               }`}
//             >
//               Normal User
//             </button>

//             <button
//               onClick={() => setActiveTab("Brand Store")}
//               className={`px-24 py-2 text-sm font-medium border-b-2 transition ${
//                 activeTab === "Brand Store"
//                   ? "text-white bg-brand-600 rounded-md"
//                   : "text-gray-600 border-transparent hover:text-brand-600 hover:border-brand-600"
//               }`}
//             >
//               Brand Store
//             </button>

//             <button
//               onClick={() => setActiveTab("Themes")}
//               className={`px-24 py-2 text-sm font-medium border-b-2 transition ${
//                 activeTab === "Themes"
//                   ? "text-white bg-brand-600 rounded-md"
//                   : "text-gray-600 border-transparent hover:text-brand-600 hover:border-brand-600"
//               }`}
//             >
//               Themes
//             </button>
//           </div>

//           {/* Tab Content */}
//           <div className="mt-4 text-gray-700">
//             {activeTab === "Normal User" && <>
//               {/* Search and Filters */}
//         <div className="bg-brand-100 rounded-sm">
//           <div className="flex gap-4 items-center bg-pink-50/30 p-4 rounded-lg">
//             <div className="flex-1 relative">
//               <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
//               <Input placeholder="Search Products" className="pl-9 bg-white" />
//             </div>
//             <Select>
//               <SelectTrigger className="w-[180px] bg-white">
//                 <SelectValue placeholder="All Categories" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="all">All Categories</SelectItem>
//                 <SelectItem value="apparel">Apparel</SelectItem>
//                 <SelectItem value="stationary">Stationary</SelectItem>
//                 <SelectItem value="drinkware">Drinkware</SelectItem>
//                 <SelectItem value="technology">Technology</SelectItem>
//               </SelectContent>
//             </Select>
//             <Select>
//               <SelectTrigger className="w-[180px] bg-white">
//                 <SelectValue placeholder="All Status" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="all">All Status</SelectItem>
//                 <SelectItem value="active">Active</SelectItem>
//                 <SelectItem value="draft">Draft</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//         </div>

//         {/* Product Grid */}
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//           {products.map((product) => (
//             <Card key={product.id} className="overflow-hidden">
//               {/* Product Image */}
//               <div className="relative h-48 overflow-hidden">
//                 <img
//                   src={product.image}
//                   alt={product.name}
//                   className="w-full h-full object-cover"
//                 />
//                 <div className="absolute top-2 right-2">
//                   <Badge
//                     variant={
//                       product.status === "Active" ? "success" : "secondary"
//                     }
//                   >
//                     {product.status}
//                   </Badge>
//                 </div>
//               </div>

//               {/* Product Details */}
//               <div className="p-4">
//                 <div className="mb-3">
//                   <h3 className="text-lg font-semibold">{product.name}</h3>
//                   <div className="flex items-center space-x-2 text-sm text-gray-600">
//                     <span>{product.category}</span>
//                     <span>•</span>
//                     <span>{product.subcategory}</span>
//                   </div>
//                 </div>

//                 <div className="flex justify-between items-center mb-3">
//                   <div>
//                     <div className="text-lg font-bold">₹ {product.price}</div>
//                     <div className="text-sm text-gray-600">
//                       {product.stock} in stock
//                     </div>
//                   </div>
//                   <div className="text-right">
//                     <div className="text-sm text-gray-600">
//                       {product.orders} orders
//                     </div>
//                     <div className="flex items-center">
//                       <span className="text-yellow-400">★</span>
//                       <span className="ml-1">{product.rating}</span>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Action Buttons */}
//                 <div className="flex gap-2 mt-4">
//                   <Button variant="ghost" size="sm" className="flex-1">
//                     <Eye className="w-4 h-4 mr-2" />
//                     View
//                   </Button>
//                   <Button variant="ghost" size="sm" className="flex-1">
//                     <Edit2 className="w-4 h-4 mr-2" />
//                     Edit
//                   </Button>
//                   <Button
//                     variant="ghost"
//                     size="sm"
//                     className="flex-1 text-brand-600 hover:text-brand-700"
//                   >
//                     <Trash2 className="w-4 h-4 mr-2" />
//                     Delete
//                   </Button>
//                 </div>
//               </div>
//             </Card>
//           ))}
//         </div>
//             </>}
//             {activeTab === "Brand Store" && <p>👤 Profile tab content here.</p>}
//             {activeTab === "Themes" && <p>⚙️ Settings tab content here.</p>}
//           </div>
//         </div>


//       </div>
//     </AdminLayout>
//   );
// };

// export default ProductManagementPage;
// pages/ProductManagementPage.tsx

import React, { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import AddProductDialog from "@/components/admin/AddProductDialog";
import { Search, Edit2, Trash2, Eye, Star, Package, ShoppingCart, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import productMultiStepApi from "@/api/productMultiStepApi";
import vendorAdminApi, { VendorResponseSchema } from "@/api/vendorAdminApi";
import { themeMultiStepApi } from "@/api/themeMultiStepApi";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import TabGroup from "@/components/admin/TabGroup";
import { ProductDetailsModal } from "@/components/admin/ProductDetailsModal";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  stock: number;
  orders: number;
  rating: number;
  status: "Active" | "Draft";
  image: string;
  brandStore?: string;
  sku?: string;
}

interface Theme {
  id: string;
  name: string;
  description: string;
  products: number;
  views: number;
  status: "Active" | "Draft";
  thumbnail: string;
  category: string;
}

const ProductManagementPage: React.FC = () => {
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);
  const [isProductDetailsOpen, setIsProductDetailsOpen] = React.useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editProductId, setEditProductId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("normaluser");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [brandStoreFilter, setBrandStoreFilter] = useState("all");

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeVendors, setActiveVendors] = useState<VendorResponseSchema[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [editThemeId, setEditThemeId] = useState<number | null>(null);
  const [initialProductType, setInitialProductType] = useState<string>("");

  // Fetch active B2B vendors / brand stores for filtering
  useEffect(() => {
    if (activeTab === "brandstore") {
      vendorAdminApi.listVendors({ status: ["ACTIVE"] })
        .then((res) => {
          const vendorList = (res as any).items || res.data || [];
          setActiveVendors(vendorList);
        })
        .catch((err) => console.error("Failed to load active vendors:", err));
    }
  }, [activeTab]);

  // Fetch themes dynamically when activeTab is 'themes'
  const fetchThemesList = () => {
    setLoading(true);
    themeMultiStepApi.listThemes({ theme_type: 'PLATFORM' })
      .then((res) => {
        const items = (res.themes || []).map((t: any) => ({
          id: String(t.id),
          name: t.title,
          description: t.description || "",
          products: t.products_count || 0,
          views: 0,
          status: (t.status === "PUBLISHED" ? "Active" : "Draft") as "Active" | "Draft",
          thumbnail: t.thumbnail_image_url || "https://images.unsplash.com/photo-1497032628192-86f99bcd76bc?w=600&h=400&fit=crop",
          category: t.theme_type || "PLATFORM",
        }));
        setThemes(items);
      })
      .catch((err) => console.error("Failed to fetch themes:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (activeTab === "themes") {
      fetchThemesList();
    }
  }, [activeTab]);

  // Fetch products from backend based on tab and brand store filter
  const fetchProductsList = () => {
    if (activeTab === "themes") return;

    setLoading(true);
    const apiParams: any = {};

    if (activeTab === "normaluser") {
      apiParams.visibility = "PUBLIC";
    } else if (activeTab === "brandstore") {
      apiParams.visibility = "VENDOR";
      if (brandStoreFilter !== "all") {
        apiParams.vendor_id = Number(brandStoreFilter);
      }
    }

    productMultiStepApi.listAdminProducts(apiParams)
      .then((res) => {
        const items = res.data.map((item: any) => ({
          id: String(item.id),
          name: item.name,
          category: item.subcategory?.category?.name || "Uncategorized",
          subcategory: item.subcategory?.name || "N/A",
          price: Number(item.base_price),
          stock: item.stock || 0,
          orders: item.review_count * 3, // Mock orders count
          rating: Number(item.average_rating || 0),
          status: (item.status === "PUBLISHED" ? "Active" : "Draft") as "Active" | "Draft",
          image: item.thumbnail_url || (item.images?.[0]?.image_url) || "https://dummyimage.com/300x300",
          brandStore: item.brand_stores?.[0] || undefined,
          vendorId: item.vendor_ids?.[0] ? String(item.vendor_ids[0]) : undefined,
          sku: item.sku,
        }));
        setProducts(items);
      })
      .catch((err) => console.error("Failed to fetch products:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProductsList();
  }, [activeTab, brandStoreFilter]);

  // Removed static mock themes list

  // Get products based on active tab
  const currentProducts = products;

  // Filter functions
  const filteredProducts = currentProducts.filter((product) => {
    const matchesSearch =
      searchQuery === "" ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.brandStore && product.brandStore.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (product.sku && product.sku.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      categoryFilter === "all" ||
      product.category.toLowerCase() === categoryFilter.toLowerCase();

    const matchesStatus =
      statusFilter === "all" ||
      product.status.toLowerCase() === statusFilter.toLowerCase();

    const matchesBrandStore =
      brandStoreFilter === "all";

    return matchesSearch && matchesCategory && matchesStatus && matchesBrandStore;
  });

  const filteredThemes = themes.filter((theme) => {
    const matchesSearch =
      searchQuery === "" ||
      theme.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      theme.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" ||
      theme.category.toLowerCase() === categoryFilter.toLowerCase();

    const matchesStatus =
      statusFilter === "all" ||
      theme.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesCategory && matchesStatus;
  });
  const handleViewProduct = (product: Product) => {
    setSelectedProduct(product);
    setIsProductDetailsOpen(true);
  };
  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Product Management
            </h1>
            <p className="text-gray-500 text-sm">
              Manage products, categories, and inventory
            </p>
          </div>
          <Button
            className="bg-brand-600 hover:bg-brand-700 text-white"
            onClick={() => {
              if (activeTab === "themes") {
                setEditThemeId(null);
                setInitialProductType("themes");
                setIsAddProductOpen(true);
              } else {
                setEditProductId(null);
                setInitialProductType("");
                setIsAddProductOpen(true);
              }
            }}
          >
            {activeTab === "themes" ? "+ Add New Theme" : "+ Add New Product"}
          </Button>
        </div>
        <TabGroup
          tabs={[
            { id: 'normaluser', label: 'Normal User' },
            { id: 'brandstore', label: 'Brand Store' },
            { id: 'themes', label: 'Themes' },
          ]}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder={`Search ${activeTab === "normaluser"
            ? "Products"
            : activeTab === "brandstore"
              ? "Brand Store Products"
              : "Themes"
            }`}
          filters={[
            // Brand Store Filter (conditional)
            ...(activeTab === "brandstore" ? [{
              value: brandStoreFilter,
              onChange: setBrandStoreFilter,
              placeholder: 'All Brand Stores',
              width: 'w-[200px]',
              options: [
                { value: 'all', label: 'All Brand Stores' },
                ...activeVendors.map(vendor => ({ value: String(vendor.id), label: vendor.company_name })),
              ],
            }, {
              value: categoryFilter,
              onChange: setCategoryFilter,
              placeholder: 'All Categories',
              options: [
                { value: 'all', label: 'All Categories' },
                { value: 'apparel', label: 'Apparel' },
                { value: 'stationery', label: 'Stationery' },
                { value: 'drinkware', label: 'Drinkware' },
                { value: 'technology', label: 'Technology' },
              ]
            }] : []),

            // Category Filter (only for normaluser)
            ...(activeTab === "normaluser" ? [{
              value: categoryFilter,
              onChange: setCategoryFilter,
              placeholder: 'All Categories',
              options: [
                { value: 'all', label: 'All Categories' },
                { value: 'apparel', label: 'Apparel' },
                { value: 'stationery', label: 'Stationery' },
                { value: 'drinkware', label: 'Drinkware' },
                { value: 'technology', label: 'Technology' },
              ]
            }] : []),

            // Status Filter
            {
              value: statusFilter,
              onChange: setStatusFilter,
              placeholder: 'All Status',
              options: [
                { value: 'all', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'draft', label: 'Draft' },
              ],
            },
          ]}
        />

        {/* Tab Content - Products (Normal User & Brand Store) */}
        {(activeTab === "normaluser" || activeTab === "brandstore") && (
          <>
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => (
                    <Card
                      key={product.id}
                      className="overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-200"
                    >
                      <div className="relative h-64 bg-gradient-to-b from-gray-50 to-white overflow-hidden">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;

                            // Prevent infinite loop
                            target.onerror = null;

                            // Local fallback image
                            target.src = "https://dummyimage.com/300x300/cccccc/000000&text=No+Image";
                          }}
                        />
                        {/* Brand Store Badge - Top Left */}
                        {product.brandStore && (
                          <div className="absolute top-3 left-3">
                            <Badge className="bg-primary text-white  font-medium border-0">
                              {/* <Building2 className="w-3 h-3 mr-1" /> */}
                              {product.brandStore}
                            </Badge>
                          </div>
                        )}
                      </div>

                      <CardContent className="p-4">
                        <div className="mb-3">
                          {/* Product Name and Status Badge in Row */}
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h3 className="text-base font-semibold text-gray-900 flex-1 line-clamp-2">
                              {product.name}
                            </h3>
                            <Badge
                              className={
                                product.status === "Active"
                                  ? "bg-success-100 text-success-700 hover:bg-success-100 font-medium border-0 shrink-0"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-100 font-medium border-0 shrink-0"
                              }
                            >
                              {product.status}
                            </Badge>
                          </div>

                          {/* SKU if available */}
                          {product.sku && (
                            <div className="text-xs text-gray-500 mb-2">
                              SKU: {product.sku}
                            </div>
                          )}

                          {/* Category Badges */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge
                              variant="secondary"
                              className="bg-gray-50 text-gray-700 hover:bg-gray-50 font-normal text-xs border-0"
                            >
                              {product.category}
                            </Badge>
                            <Badge
                              variant="secondary"
                              className="bg-gray-50 text-gray-700 hover:bg-gray-50 font-normal text-xs border-0"
                            >
                              {product.subcategory}
                            </Badge>
                          </div>
                        </div>

                        <div className="mb-3">
                          <div className="text-xl font-bold text-gray-900 mb-2">
                            ₹ {product.price}
                          </div>

                          <div className="flex items-center justify-between text-sm text-gray-600">
                            <div className="flex items-center gap-1.5">
                              <Package className="w-4 h-4 text-gray-400" />
                              <span>{product.stock} in stock</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <ShoppingCart className="w-4 h-4 text-gray-400" />
                              <span>{product.orders} orders</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 mb-4">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm font-medium text-gray-900">
                            {product.rating}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-gray-700 hover:bg-gray-50 border-gray-300"
                            onClick={async () => {
                              try {
                                if (product.status === "Active") {
                                  await productMultiStepApi.unpublishProduct(Number(product.id));
                                  toast.success("Product unpublished successfully");
                                  fetchProductsList();
                                } else {
                                  const validation = await productMultiStepApi.validateProduct(Number(product.id));
                                  if (validation.is_valid) {
                                    await productMultiStepApi.publishProduct(Number(product.id));
                                    toast.success("Product published successfully");
                                    fetchProductsList();
                                  } else {
                                    const errorMsg = validation.errors?.map((e: any) => e.message).join(", ") || "Validation failed";
                                    toast.error(`Cannot publish: ${errorMsg}`);
                                  }
                                }
                              } catch (error: any) {
                                const errorMsg = error?.response?.data?.details?.[0]?.message || error?.response?.data?.message || `Failed to ${product.status === "Active" ? "unpublish" : "publish"} product`;
                                toast.error(errorMsg);
                              }
                            }}
                          >
                            {product.status === "Active" ? "Unpublish" : "Publish"}
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 text-gray-700 hover:bg-gray-50 border-gray-300"
                            onClick={() => handleViewProduct(product)}
                            title="View Product"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 text-gray-700 hover:bg-gray-50 border-gray-300"
                            onClick={() => {
                              setEditProductId(Number(product.id));
                              setIsAddProductOpen(true);
                            }}
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 text-brand-600 hover:bg-brand-50 hover:text-brand-700 border-gray-300 hover:border-brand-100"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {filteredProducts.length === 0 && (
                  <Card className="p-8 text-center">
                    <p className="text-gray-500">No products found</p>
                  </Card>
                )}
              </>
            )}
          </>
        )}

        {/* Tab Content - Themes */}
        {activeTab === "themes" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredThemes.map((theme) => (
                <Card
                  key={theme.id}
                  className="overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-200"
                >
                  <div className="relative h-48 bg-gray-100 overflow-hidden">
                    <img
                      src={theme.thumbnail}
                      alt={theme.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <CardContent className="p-4">
                    <div className="mb-3">
                      {/* Theme Name and Status Badge in Row */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="text-base font-semibold text-gray-900 flex-1">
                          {theme.name}
                        </h3>
                        <Badge
                          className={
                            theme.status === "Active"
                              ? "bg-success-100 text-success-700 hover:bg-success-100 font-medium border-0 shrink-0"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-100 font-medium border-0 shrink-0"
                          }
                        >
                          {theme.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {theme.description}
                      </p>
                    </div>

                    <div className="mb-3">
                      <Badge
                        variant="secondary"
                        className="bg-purple-50 text-purple-700 hover:bg-purple-50 font-normal text-xs border-0"
                      >
                        {theme.category}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                      <div className="flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-gray-400" />
                        <span>{theme.products} products</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Eye className="w-4 h-4 text-gray-400" />
                        <span>{theme.views} views</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-gray-700 hover:bg-gray-50 border-gray-300"
                        onClick={async () => {
                          try {
                            if (theme.status === "Active") {
                              await themeMultiStepApi.unpublishTheme(Number(theme.id));
                              toast.success("Theme unpublished successfully");
                            } else {
                              await themeMultiStepApi.publishTheme(Number(theme.id));
                              toast.success("Theme published successfully");
                            }
                            fetchThemesList();
                          } catch (err: any) {
                            alert(err?.response?.data?.message || "Action failed");
                          }
                        }}
                      >
                        <Eye className="w-4 h-4 mr-1.5" />
                        {theme.status === "Active" ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 text-gray-700 hover:bg-gray-50 border-gray-300"
                        onClick={() => {
                          setEditThemeId(Number(theme.id));
                          setInitialProductType("themes");
                          setIsAddProductOpen(true);
                        }}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 text-brand-600 hover:bg-brand-50 hover:text-brand-700 border-gray-300 hover:border-brand-100"
                        onClick={async () => {
                          if (confirm("Are you sure you want to delete this theme?")) {
                            try {
                              await themeMultiStepApi.deleteTheme(Number(theme.id));
                              fetchThemesList();
                            } catch (err: any) {
                              alert(err?.response?.data?.message || "Failed to delete theme. Only draft themes can be deleted.");
                            }
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredThemes.length === 0 && (
              <Card className="p-8 text-center">
                <p className="text-gray-500">No themes found</p>
              </Card>
            )}
          </>
        )}

        {/* Add Product Dialog */}
        <AddProductDialog
          open={isAddProductOpen}
          onOpenChange={(open) => {
            setIsAddProductOpen(open);
            if (!open) {
              setEditProductId(null);
              setEditThemeId(null);
              setInitialProductType("");
              if (activeTab === "themes") {
                fetchThemesList();
              }
            }
          }}
          productId={editProductId || undefined}
          themeId={editThemeId || undefined}
          initialProductType={initialProductType}
        />
      </div>
      <ProductDetailsModal
        open={isProductDetailsOpen}
        onClose={() => {
          setIsProductDetailsOpen(false);
          setSelectedProduct(null);
        }}
        product={selectedProduct}
      />
    </AdminLayout>
  );
};

export default ProductManagementPage;
