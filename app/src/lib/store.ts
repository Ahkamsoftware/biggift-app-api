// src/redux/store.ts
import { configureStore } from '@reduxjs/toolkit';

// Import all your slices
import blogReducer from './features/blogSlice';
import categoriesReducer from './features/categoriesSlice';
import caseStudyReducer from './features/caseStudiesSlice';
import catalogueReducer from './features/catalogueSlice';
import brandStoreReducer from './features/brandStorreSlice';
import themesReducer from './features/themesSlice';
import aboutReducer from './features/aboutSlice';
import authReducer from './features/authSlice';
import cartReducer from './features/cartSlice';
import cartSubReducer from './features/cartSubSlice';
import profileReducer from './features/profileSlice';
import addressReducer from './features/addressSlice';
import favoritesReducer from './features/favoritesSlice';
import ordersReducer from './features/ordersSlice';
import productReducer from './features/productsSlice';
import productDetailReducer from './features/productDetailSlice';
import wishlistReducer from './features/wishlistSlice';
import customizationReducer from './features/customizationSlice';
import authenticationReducer from './features/authenticationSlice';
import optionsReducer from './features/optionsSlice';
import productMultiStepReducer from './features/productMultiStepSlice';
import userAdminReducer from './features/userAdminSlice';
import rbacReducer from './features/rbacSlice';
import vendorAdminReducer from './features/vendorAdminSlice';
import dashboardReducer from './features/dashboardSlice';
import enquiryAdminReducer from './features/enquiryAdminSlice';
import settingsReducer from './features/settingsSlice';
import ordersAdminReducer from './features/ordersAdminSlice';
import productRequestsAdminReducer from './features/productRequestsAdminSlice';
import walletAdminReducer from './features/walletAdminSlice';
import vendorOrdersReducer from './features/vendorOrdersSlice';
import vendorProductRequestsReducer from './features/vendorProductRequestsSlice';
import vendorCatalogReducer from './features/vendorCatalogSlice';

// Configure the Redux store with all slices
export const store = configureStore({
  reducer: {
    blog: blogReducer,
    categories: categoriesReducer,
    caseStudy: caseStudyReducer,
    catalogues: catalogueReducer,
      brandStore: brandStoreReducer,
       themes: themesReducer,
       about: aboutReducer,
       auth: authReducer,
       authentication: authenticationReducer,
        cart: cartReducer,
    profile: profileReducer,
    address: addressReducer,
    favorites: favoritesReducer,
    orders: ordersReducer,
    cartSub: cartSubReducer,
    products: productReducer,
    wishlist: wishlistReducer,
    customization: customizationReducer,
     productDetail: productDetailReducer,
    options: optionsReducer,
    productMultiStep: productMultiStepReducer,
    userAdmin: userAdminReducer,
    rbac: rbacReducer,
    vendorAdmin: vendorAdminReducer,
    dashboard: dashboardReducer,
    enquiryAdmin: enquiryAdminReducer,
    settings: settingsReducer,
    ordersAdmin: ordersAdminReducer,
    productRequestsAdmin: productRequestsAdminReducer,
    walletAdmin: walletAdminReducer,
    vendorOrders: vendorOrdersReducer,
    vendorProductRequests: vendorProductRequestsReducer,
    vendorCatalog: vendorCatalogReducer,
  },
 middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types for file uploads
        ignoredActions: ['customization/setLogo'],
        ignoredPaths: ['customization.logo'],
      },
    }),
});


export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
