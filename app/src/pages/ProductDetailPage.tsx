import { Seo } from "@/components/Seo";
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '@/lib/store';
import {
  fetchProductDetail,
  setSelectedColor,
  setSelectedSize,
  setQuantity,
  setActiveImageIndex,
  resetProductDetail,
} from '@/lib/features/productDetailSlice';
import { addToCart } from '@/lib/features/cartSlice';
import { ProductBreadcrumb } from '@/components/product-detail/ProductBreadcrumb';
import { ProductGallery } from '@/components/product-detail/ProductGallery';
import { ProductInfo } from '@/components/product-detail/ProductInfo';
import { FeatureBadges } from '@/components/product-detail/FeatureBadges';
import { ProductTabs } from '@/components/product-detail/ProductTabs';
import { ContactButton } from '@/components/ui/ContactButton';
import { notify } from "@/lib/notify";

import Footer from '@/components/screens/Home/Footer';
import ChatFloating from '@/components/Floating/ChatFloating';
import { Reveal } from "@/components/ui/Reveal";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [activeTab, setActiveTab] = useState('description');

  const {
    product,
    loading,
    error,
    errorStatus,
    selectedColor,
    selectedSize,
    quantity,
    activeImageIndex,
  } = useSelector((state: RootState) => state.productDetail);

  useEffect(() => {
    if (id) {
      dispatch(fetchProductDetail(id));
    }
    return () => {
      dispatch(resetProductDetail());
    };
  }, [dispatch, id]);

  const handleAddToCart = () => {
    if (!product) return false;
    
    if (!selectedColor || !selectedSize) {
      notify.error('Please select color and size');
      return false;
    }

    dispatch(addToCart({
      product: {
        id: parseInt(product.id.replace('BGP-', '')) || parseInt(product.id) || 1,
        name: product.title,
        type: product.category || 'General',
        price: product.price,
        category: product.category || 'General',
        brand: 'BIGGIFT',
        gender: 'Unisex',
        sleeve: 'None',
        color: selectedColor,
        stock: true,
        image: product.images[0],
        customizationFee: 0,
        views: ['front'],
        images: { front: product.images[0] }
      },
      quantity: quantity,
      customization: undefined, // No customization from this page
    }));

    notify.success('Product added to cart!');
    return true;
  };

  const handleCustomize = () => {
    if (!product) return;
    navigate(`/products/${product.id}/customize`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    // Only a 404 means the product doesn't exist; anything else (rate limit, timeout,
    // offline, 5xx) is temporary and the shopper should be able to retry.
    const notFound = !error || errorStatus === 404;
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Seo title={notFound ? 'Product not found' : 'Product unavailable'} noindex />
        <div className="text-center max-w-md" role={notFound ? undefined : 'alert'}>
          <h1 className="text-2xl font-bold mb-4">
            {notFound ? 'Product not found' : "We couldn't load this product"}
          </h1>
          <p className="text-muted-foreground mb-6">
            {notFound
              ? 'This product may have been removed or the link is incorrect.'
              : error}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {!notFound && id && (
              <button
                onClick={() => dispatch(fetchProductDetail(id))}
                className="bg-primary text-primary-foreground px-6 py-2 rounded-md hover:bg-primary/90"
              >
                Try again
              </button>
            )}
            <button
              onClick={() => navigate('/products')}
              className={notFound
                ? 'bg-primary text-primary-foreground px-6 py-2 rounded-md hover:bg-primary/90'
                : 'border border-input px-6 py-2 rounded-md hover:bg-accent'}
            >
              Browse products
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Seo title={product.title} description={product.description?.text} image={product.images?.[0]} />
      <ChatFloating />
      <main className="container mx-auto px-4 py-6">
        <Reveal hero>
        <ProductBreadcrumb productTitle={product.title} category={product.category} />
        </Reveal>

        <Reveal>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Product Gallery */}
          <ProductGallery
            images={product.images}
            activeImageIndex={activeImageIndex}
            onImageChange={(index) => dispatch(setActiveImageIndex(index))}
          />

          {/* Product Info */}
          <div>
            <ProductInfo
              productId={parseInt(product.id.replace('BGP-', '')) || 0}
              title={product.title}
              productCode={product.id}
              price={product.price}
              originalPrice={product.originalPrice}
              discount={product.discount}
              stock={product.stock}
              colors={product.colors}
              sizes={product.sizes}
              selectedColor={selectedColor}
              selectedSize={selectedSize}
              quantity={quantity}
              onColorChange={(color) => dispatch(setSelectedColor(color))}
              onSizeChange={(size) => dispatch(setSelectedSize(size))}
              onQuantityChange={(qty) => dispatch(setQuantity(qty))}
              onAddToCart={handleAddToCart}
              onCustomize={handleCustomize}
            />

            {/* <FeatureBadges /> */}
          </div>
        </div>
   </Reveal>
   {/* Thumbnail Gallery + FeatureBadges Row */}
    <Reveal>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {/* Thumbnail Gallery */}
      <div className="w-full">
       <div className="grid grid-cols-4 gap-3">
  {product.images.map((image, index) => (
    <button
      key={index}
      onClick={() => dispatch(setActiveImageIndex(index))}
      className={`relative aspect-square rounded-md overflow-hidden border-2 transition-colors ${
        activeImageIndex === index
          ? "border-brand-600"
          : "border-transparent hover:border-gray-300"
      }`}
    >
      <img
        src={image}
        alt={`Product view ${index + 1}`}
        className="w-full h-full object-cover"
        onError={(e) => {
          e.currentTarget.src = "/placeholder.svg"
        }}
      />
    </button>
  ))}
</div>
      </div>

      {/* Feature Badges */}
      <div className="justify-end">
        <FeatureBadges />
      </div>
    </div>
    </Reveal>

        {/* Product Tabs */}
        <Reveal>
        <ProductTabs
          
          description={product.description}
          specifications={product.specifications}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
        </Reveal>
      </main>

     <Footer/>
    </div>
  );
}