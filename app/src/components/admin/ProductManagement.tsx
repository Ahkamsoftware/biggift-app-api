import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Edit, Trash2, Search, X, AlertTriangle } from "lucide-react";
import { productFormSchema, type ProductFormData } from "@/schemas/adminFormSchema";
import { sanitizeInput, validateUrl } from "@/utils/sanitize";
import { useToast } from "@/hooks/use-toast";

interface Product {
  id: number;
  name: string;
  price: number;
  categories: string[];
  description: string;
  image: string;
  stock: number;
}

const ProductManagement = () => {
  const { toast } = useToast();
  
  const availableCategories = [
    "Apparels",
    "Electronics", 
    "Drinkware",
    "Bags",
    "Welcome Kits",
    "Office Supplies",
    "Tech Accessories",
    "Promotional Items"
  ];

  const [products, setProducts] = useState<Product[]>([
    {
      id: 1,
      name: "Corporate T-Shirt",
      price: 29.99,
      categories: ["Apparels"],
      description: "High-quality corporate branded t-shirt",
      image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop",
      stock: 50
    },
    {
      id: 2,
      name: "Wireless Mouse",
      price: 49.99,
      categories: ["Electronics", "Tech Accessories"],
      description: "Ergonomic wireless mouse with company logo",
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=400&fit=crop",
      stock: 25
    },
    {
      id: 3,
      name: "Coffee Mug",
      price: 15.99,
      categories: ["Drinkware"],
      description: "Ceramic coffee mug with custom branding",
      image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&h=400&fit=crop",
      stock: 100
    },
    {
      id: 4,
      name: "Professional Laptop Bag",
      price: 899.99,
      categories: ["Bags"],
      description: "High-quality laptop bag for business professionals",
      image: "https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=400&h=400&fit=crop",
      stock: 15
    }
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    categories: [] as string[],
    description: "",
    image: "",
    stock: ""
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.categories.some(cat => cat.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAddProduct = () => {
    setEditingProduct(null);
    setFormData({
      name: "",
      price: "",
      categories: [],
      description: "",
      image: "",
      stock: ""
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      price: product.price.toString(),
      categories: product.categories,
      description: product.description,
      image: product.image,
      stock: product.stock.toString()
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  const handleDeleteProduct = (id: number) => {
    setProducts(products.filter(product => product.id !== id));
    toast({
      title: "Product Deleted",
      description: "The product has been successfully removed.",
    });
  };

  const handleInputChange = (field: string, value: string) => {
    // Sanitize input
    const sanitizedValue = sanitizeInput(value);
    
    setFormData(prev => ({
      ...prev,
      [field]: sanitizedValue
    }));

    // Clear error when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = (): boolean => {
    try {
      // Validate image URL if provided
      if (formData.image && !validateUrl(formData.image)) {
        setFormErrors({ image: "Please enter a valid image URL" });
        return false;
      }

      const validationData: ProductFormData = {
        name: formData.name,
        price: parseFloat(formData.price),
        categories: formData.categories,
        description: formData.description,
        image: formData.image,
        stock: parseInt(formData.stock)
      };

      productFormSchema.parse(validationData);
      setFormErrors({});
      return true;
    } catch (error: any) {
      const newErrors: Record<string, string> = {};
      error.errors?.forEach((err: any) => {
        newErrors[err.path[0]] = err.message;
      });
      setFormErrors(newErrors);
      return false;
    }
  };

  const handleCategorySelect = (category: string) => {
    if (!formData.categories.includes(category)) {
      setFormData(prev => ({
        ...prev,
        categories: [...prev.categories, category]
      }));
    }
  };

  const handleCategoryRemove = (categoryToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      categories: prev.categories.filter(cat => cat !== categoryToRemove)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please check the form for errors.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 500));

      const productData = {
        name: sanitizeInput(formData.name),
        price: parseFloat(formData.price),
        categories: formData.categories,
        description: sanitizeInput(formData.description),
        image: formData.image || "/placeholder.svg",
        stock: parseInt(formData.stock)
      };

      if (editingProduct) {
        setProducts(products.map(product =>
          product.id === editingProduct.id
            ? { ...productData, id: editingProduct.id }
            : product
        ));
        toast({
          title: "Product Updated",
          description: "The product has been successfully updated.",
        });
      } else {
        const newProduct = {
          ...productData,
          id: Math.max(...products.map(p => p.id), 0) + 1
        };
        setProducts([...products, newProduct]);
        toast({
          title: "Product Added",
          description: "The new product has been successfully added.",
        });
      }

      setIsDialogOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save product. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Product Management</CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleAddProduct}>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent layout="sections" className="max-w-md">
              <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
                <DialogTitle>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </DialogTitle>
                <DialogDescription>
                  {editingProduct ? "Update product details" : "Add a new product to your catalog"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 flex flex-col flex-1 min-h-0">
<div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-8 py-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className={formErrors.name ? 'border-destructive' : ''}
                    disabled={isSubmitting}
                    maxLength={100}
                    required
                  />
                  {formErrors.name && <p className="text-destructive text-sm">{formErrors.name}</p>}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="price">Price *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="999999"
                    value={formData.price}
                    onChange={(e) => handleInputChange('price', e.target.value)}
                    className={formErrors.price ? 'border-destructive' : ''}
                    disabled={isSubmitting}
                    required
                  />
                  {formErrors.price && <p className="text-destructive text-sm">{formErrors.price}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="categories">Categories *</Label>
                  <Select onValueChange={handleCategorySelect} disabled={isSubmitting}>
                    <SelectTrigger className={formErrors.categories ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Select categories" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableCategories
                        .filter(cat => !formData.categories.includes(cat))
                        .map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {formData.categories.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formData.categories.map((category) => (
                        <Badge key={category} variant="secondary" className="flex items-center gap-1">
                          {category}
                          <X 
                            className="h-3 w-3 cursor-pointer" 
                            onClick={() => !isSubmitting && handleCategoryRemove(category)}
                          />
                        </Badge>
                      ))}
                    </div>
                  )}
                  {formErrors.categories && <p className="text-destructive text-sm">{formErrors.categories}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stock">Stock *</Label>
                  <Input
                    id="stock"
                    type="number"
                    min="0"
                    max="99999"
                    value={formData.stock}
                    onChange={(e) => handleInputChange('stock', e.target.value)}
                    className={formErrors.stock ? 'border-destructive' : ''}
                    disabled={isSubmitting}
                    required
                  />
                  {formErrors.stock && <p className="text-destructive text-sm">{formErrors.stock}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    className={formErrors.description ? 'border-destructive' : ''}
                    disabled={isSubmitting}
                    maxLength={500}
                    required
                  />
                  <p className="text-sm text-gray-500">{formData.description.length}/500 characters</p>
                  {formErrors.description && <p className="text-destructive text-sm">{formErrors.description}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image">Image URL</Label>
                  <Input
                    id="image"
                    type="url"
                    value={formData.image}
                    onChange={(e) => handleInputChange('image', e.target.value)}
                    className={formErrors.image ? 'border-destructive' : ''}
                    disabled={isSubmitting}
                    placeholder="https://example.com/image.jpg"
                  />
                  {formErrors.image && <p className="text-destructive text-sm">{formErrors.image}</p>}
                </div>

                
              </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50/70"><Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : editingProduct ? "Update Product" : "Add Product"}
                </Button></div></form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {/* Search */}
        <div className="flex items-center space-x-2 mb-6">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(sanitizeInput(e.target.value))}
            className="max-w-sm"
            maxLength={100}
          />
        </div>

        {/* Products Table */}
        <div className="space-y-4">
          {filteredProducts.map((product) => (
            <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center space-x-4">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-16 h-16 object-cover rounded"
                  onError={(e) => {
                    e.currentTarget.src = "/placeholder.svg";
                  }}
                />
                <div>
                  <h3 className="font-medium">{product.name}</h3>
                  <p className="text-sm text-muted-foreground">{product.description}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <div className="flex flex-wrap gap-1">
                      {product.categories.map((category) => (
                        <Badge key={category} variant="secondary">
                          {category}
                        </Badge>
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">Stock: {product.stock}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg">₹{product.price}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleEditProduct(product)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="text-brand-600 hover:text-brand-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="flex items-center space-x-2">
                        <AlertTriangle className="h-5 w-5 text-brand-600" />
                        <span>Delete Product</span>
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete "{product.name}"? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDeleteProduct(product.id)}
                        className="bg-destructive hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProductManagement;
