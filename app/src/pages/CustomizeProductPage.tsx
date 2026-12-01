import React, { useEffect } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';
import { CustomizationTabs } from '../components/customization/CustomizationTabs';
import { LogoUpload } from '../components/customization/LogoUpload';
import { CustomTextInput } from '../components/customization/CustomTextInput';
import { FontSelector } from '../components/customization/FontSelector';
import { ColorSelector } from '../components/customization/ColorSelector';
import { LivePreview } from '../components/customization/LivePreview';
import { ActionButtons } from '../components/customization/ActionButtons';
import { RootState, AppDispatch } from '../lib/store';
import { fetchProducts } from '../lib/features/productsSlice';
import { fetchProductDetail } from '../lib/features/productDetailSlice';
import { setProductId, resetCustomization, initBrandingAreas, hydrateFromSavedDesign } from '../lib/features/customizationSlice';
import { Customization360Modal } from '../components/customization/Customization360Modal';

import Footer from '@/components/screens/Home/Footer';
import ContactUsFloating from '@/components/Floating/ContactUsFloating';
import ChatFloating from '@/components/Floating/ChatFloating';

export const CustomizeProductPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const hasHydrated = React.useRef(false);

  const numericId = parseInt(id?.replace('BGP-', '') || '0') || 0;

  const product = useSelector((state: RootState) =>
    state.products.products.find(p => p.id === numericId)
  );

  const productsLoading = useSelector((state: RootState) => state.products.loading);

  const productDetail = useSelector((state: RootState) => state.productDetail.product);

  useEffect(() => {
    if (id) {
      const numericId = parseInt(id.replace('BGP-', '')) || 0;
      dispatch(setProductId(numericId));
      dispatch(fetchProductDetail(id));
    }
    
    // Load products if not already loaded
    dispatch(fetchProducts());

    // Reset customization when component mounts
    return () => {
      dispatch(resetCustomization());
    };
  }, [id, dispatch]);

  useEffect(() => {
    if (productDetail?.brandingAreas && productDetail.brandingAreas.length > 0 && !hasHydrated.current) {
      hasHydrated.current = true;
      dispatch(initBrandingAreas(productDetail.brandingAreas));
      
      // Hydrate from saved design if arriving from the profile page
      if (location.state?.savedDesign) {
        const sd = location.state.savedDesign;
        // Small delay to ensure initBrandingAreas has flushed to the store
        setTimeout(() => {
          let zonesData = sd.zones_data || {};
          if (typeof zonesData === 'string') {
            try { zonesData = JSON.parse(zonesData); } catch (e) {}
          }
          dispatch(hydrateFromSavedDesign({
            zones: zonesData,
            color: sd.color_selection || null,
            description: sd.customization_description || null
          }));
        }, 50);
      }
    }
  }, [productDetail, dispatch, location.state]);

  if (productsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-corporate-red mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading product...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive mb-2">Product Not Found</h1>
          <p className="text-muted-foreground mb-4">
            The product you're looking for doesn't exist.
          </p>
          <Button onClick={() => navigate('/products')}>
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
        <div className="min-h-screen bg-background">
               {/* <ContactUsFloating /> */}
                <ChatFloating />
      {/* Header */}
      <div className="bg-background border-b border-border sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
           
            
            <div className="h-6 w-px bg-border" />
            
            <div>
              <nav className="text-sm text-muted-foreground flex items-center">
                <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
                <span className="mx-2">›</span>
                <Link to="/products" className="hover:text-foreground transition-colors">Products</Link>
                <span className="mx-2">›</span>
                <Link to={`/product/${id}`} className="hover:text-foreground transition-colors">{product.name}</Link>
                <span className="mx-2">›</span>
                <span className="text-corporate-red font-medium">Customize</span>
              </nav>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Panel - Customization Controls */}
        
            <div className="lg:col-span-1 space-y-6">
  <div>
    <h1 className="text-3xl font-bold text-foreground mb-2">Customize Your Product</h1>
  </div>

  <div className="space-y-6">
    <CustomizationTabs />
    <LogoUpload />
    <CustomTextInput />
    <FontSelector />
    <ColorSelector />
    <ActionButtons productId={numericId} productName={product.name} basePrice={product.price} />
  </div>
</div>

          {/* Right Panel - Live Preview */}
          <div className="lg:col-span-2">
            <LivePreview />
          </div>
        </div>
      </div>
    </div>
    <Customization360Modal />
    <Footer/>
    </>
 
  );
};