import React from "react";
import { FaGift, FaStar } from "react-icons/fa";
import { FiTrendingUp } from "react-icons/fi";
// import Navigation from "@/components/Navigation";
import CategoryCard from "@/components/CategoryCard";
import {
  Shirt,
  Smartphone,
  ShoppingBag,
  Coffee,
  Users,
  Award,
  Truck,
  Star,
  Gift,
  CheckCircle,
  Clock,
  Palette,
  Package,
  Headphones,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { CorporateGiftingHero } from "./Home/CorporateGiftingHero";
import { Feature, FeaturesSection } from "./Home/ChooseBigGift";
import CallToAction from "./Home/CallToAction";
import { CategoriesSection } from "./Home/CategoriesSection";
import { ProductThemes, Theme } from "./Home/ProductTheme";
import CallToActionCatelogue from "./Home/CallToActionCatelogue";
import AboutUs from "./Home/AboutComponent";
import VisionMission from "./Home/VissionMission";
import CoreValues from "./Home/CoreValue";
import LatestInsights from "./Home/LatestInsight";
import Newsletter from "./Home/NewsLetter";
import { TrustedCompaniesSection } from "./Home/TrustedCompanies";

import TestimonialsCarousel from "./Home/ClientsTestimonials";
import FAQSection from "./Home/FrequentlyAskedQuestions";
import ContactSupport from "./Home/ContactSupport";
import GoogleReviews from "./Home/GoogleReviews";
import InstagramFeed from "./Home/InstagramComponent";
import GetInTouch from "./Home/GetInTouch";
import OfficeLocation from "./Home/OfficeLocation";
import Footer from "./Home/Footer";
import { Reveal } from "@/components/ui/Reveal";
import ChatFloating from "../Floating/ChatFloating";
import Navbar from "../Navbar/Navbar";
import { GiftBoxHero } from "../HomeHero/GiftBoxHero";
import { UnwrapHero } from "../HomeHero/UnwrapHero";
import { BannerHero } from "../HomeHero/BannerHero";
import { PressHero } from "../HomeHero/PressHero";
import { AskBiggyHero } from "../HomeHero/AskBiggyHero";
import { BigTypeHero } from "../HomeHero/BigTypeHero";
import { MilestoneHero } from "../HomeHero/MilestoneHero";
import { SpotlightHero } from "../HomeHero/SpotlightHero";
import { FlipBoardHero } from "../HomeHero/FlipBoardHero";
import { VendingHero } from "../HomeHero/VendingHero";
import { VersionSwitcher } from "../PageHeader/VersionSwitcher";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "../../lib/store";
import { fetchThemes, selectThemes } from "../../lib/features/themesSlice";
// import Navbar from "@/components/Navbar/Navbar";
/** TEMPORARY while the home hero designs are under review. */
const HERO_VERSIONS = [
  { id: "current", label: "Current" },
  { id: "box", label: "Build your box" },
  { id: "unwrap", label: "Unwrap" },
  { id: "banners", label: "Seasonal banners" },
  { id: "press", label: "Branding press" },
  { id: "biggy", label: "Ask BIGGY" },
  { id: "type", label: "Big type" },
  { id: "milestones", label: "Milestones" },
  { id: "spotlight", label: "Spotlight" },
  { id: "board", label: "Flip board" },
  { id: "vending", label: "Vending machine" },
];
const HERO_VERSION_KEY = "biggift-home-hero-version";
/** Every version after the current hero. */
const NEW_HEROES: Record<string, React.ComponentType> = {
  box: GiftBoxHero,
  unwrap: UnwrapHero,
  banners: BannerHero,
  press: PressHero,
  biggy: AskBiggyHero,
  type: BigTypeHero,
  milestones: MilestoneHero,
  spotlight: SpotlightHero,
  board: FlipBoardHero,
  vending: VendingHero,
};

const HomeScreen: React.FC = () => {
  const [hero, setHero] = React.useState(() => localStorage.getItem(HERO_VERSION_KEY) ?? "current");
  const chooseHero = (id: string) => {
    localStorage.setItem(HERO_VERSION_KEY, id);
    window.scrollTo({ top: 0, behavior: "instant" });
    setHero(id);
  };
  const navigate = useNavigate();
  const categories = [
    {
      title: "Apparels",
      description:
        "Professional corporate clothing, uniforms, and branded apparel for your team.",
      icon: Shirt,
      image:
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=300&fit=crop",
      link: `/products?category=${encodeURIComponent("Apparels")}`,
    },
    {
      title: "Electronics",
      description:
        "Latest tech gadgets, accessories, and electronic devices for modern professionals.",
      icon: Smartphone,
      image:
        "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=300&fit=crop",
      link: `/products?category=${encodeURIComponent("Electronics")}`,
    },
    {
      title: "Bags",
      description:
        "Premium bags, briefcases, and travel accessories for business professionals.",
      icon: ShoppingBag,
      image:
        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=300&fit=crop",
      link: `/products?category=${encodeURIComponent("Bags")}`,
    },
    {
      title: "Drinkware",
      description:
        "Custom mugs, bottles, and drinkware solutions for office and promotional use.",
      icon: Coffee,
      image:
        "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&h=300&fit=crop",
      link: `/products?category=${encodeURIComponent("Drinkware")}`,
    },
    {
      title: "Welcome Kits",
      description:
        "Comprehensive welcome packages and gift sets for new employees and clients.",
      icon: Gift,
      image:
        "https://images.unsplash.com/photo-1527576539890-dfa815648363?w=400&h=300&fit=crop",
      link: `/products?category=${encodeURIComponent("Welcome Kits")}`,
    },
  ];

  const { publicCategories = [] } = useSelector(
    (state: RootState) => state.categories ?? { publicCategories: [] }
  );

  const displayCategories = publicCategories.slice(0, 5).map((cat) => ({
    title: cat.name,
    description: cat.description || `Explore our collection of premium ${cat.name}.`,
    image: cat.image_url || "/placeholder.svg",
    link: `/products?category=${encodeURIComponent(cat.name)}`,
  }));

  const finalCategories = displayCategories.length > 0 ? displayCategories : categories.slice(0, 5);

  const heroData = {
    badge: {
      text: "Corporate Gifting Made Simple",
      icon: Gift,
      color: "red" as const,
    },
    heading: {
      title: "Premium Custom",
      highlight: "Corporate Gifts",
    },
    description: {
      text: "Transform your corporate relationships with personalized, high-quality branded merchandise. From employee appreciation to client gifts, we make gifting effortless.",
    },
    actions: {
      primaryLabel: "Request Brand Store",
      secondaryLabel: "Explore Catalogue",
      onPrimaryClick: () => navigate('/brand-store#brand-store-form'),
      onSecondaryClick: () => navigate('/catalogue'),
    },
    imageCard: {
      imageSrc: "/lovable-uploads/corp.png",
      badges: ["24h", "Order Confirmed", "Rating"],
      alt: "Premium Corporate Gift Set",
    },
    stats: [
      {
        icon: Users,
        value: "500+",
        label: "Happy Clients",
        color: "red" as const,
      },
      {
        icon: Gift,
        value: "10K+",
        label: "Products Delivered",
        color: "yellow" as const,
      },
      {
        icon: CheckCircle,
        value: "10K+",
        label: "Satisfaction Rate",
        color: "green" as const,
      },
    ],
  };
  const features = [
    {
      icon: ShieldCheck,
      title: "Quality Assured",
      description:
        "Premium products with rigorous quality checks and international standards compliance.",
      color: "blue",
    },
    {
      icon: Clock,
      title: "Fast Delivery",
      description:
        "Express shipping options and on-time delivery guaranteed for urgent requirements.",
      color: "green",
    },
    {
      icon: Palette,
      title: "Custom Branding",
      description:
        "Professional design services and unlimited customization options for your brand.",
      color: "yellow",
    },
    {
      icon: Package,
      title: "Bulk Orders",
      description:
        "Competitive pricing for large quantities with flexible payment terms.",
      color: "purple",
    },
    {
      icon: Headphones,
      title: "24/7 Support",
      description:
        "Dedicated account managers and round-the-clock customer support.",
      color: "teal",
    },
    {
      icon: Star,
      title: "Trusted Partner",
      description:
        "ISO certified processes and trusted by Fortune 500 companies worldwide.",
      color: "pink",
    },
  ] satisfies Feature[];

  const themes: Theme[] = [
    {
      title: "Eco-Friendly",
      description: "Sustainable and environmentally conscious gift options.",
      image:
        "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80",
      features: ["Custom branding", "Product categories", "Employee dashboard"],
      link: "/themes",
    },
    {
      title: "Women's Day",
      description: "Special curated gifts to celebrate and honor women.",
      image:
        "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
      features: ["Custom branding", "Product categories", "Employee dashboard"],
      link: "/themes",
    },
    {
      title: "Birthdays",
      description: "Personalized birthday gifts for employees and clients.",
      image:
        "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=800&q=80",
      features: ["Custom branding", "Product categories", "Employee dashboard"],
      link: "/themes",
    },
  ];

  const dispatch = useDispatch<AppDispatch>();
  const rawThemes = useSelector(selectThemes);

  React.useEffect(() => {
    dispatch(fetchThemes({ page: 1, page_size: 3 }));
  }, [dispatch]);

  const displayThemes = rawThemes.slice(0, 3).map((theme) => ({
    title: theme.title,
    description: theme.description,
    image: theme.thumbnail_image_url || theme.image_url || "/placeholder.svg",
    features: theme.key_features || [],
    link: `/themes/${theme.slug}`,
  }));

  const finalThemes = displayThemes.length > 0 ? displayThemes : themes.slice(0, 3);

  const NewHero = NEW_HEROES[hero];

  return (
    <>
      <Helmet>
        <title>BIGGIFT - Premium Corporate Gifts & Business Solutions</title>
        <meta
          name="description"
          content="Professional corporate gifts, custom branded merchandise, and business gift solutions. Strengthen your business relationships with premium quality gifts."
        />
        <meta
          name="keywords"
          content="corporate gifts, business gifts, branded merchandise, promotional products, custom gifts, employee gifts, client gifts"
        />
        <meta property="og:title" content="BIGGIFT - Premium Corporate Gifts" />
        <meta
          property="og:description"
          content="Professional corporate gifts, custom branded merchandise, and business gift solutions."
        />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href="/" />
      </Helmet>

      <div className="min-h-screen bg-gray-50">
        
        {/* Floating Components */}
        <ChatFloating />
        {NewHero ? <NewHero key={hero} /> : <CorporateGiftingHero {...heroData} />}
        <VersionSwitcher options={HERO_VERSIONS} value={hero} onChange={chooseHero} />
        <Reveal>
          <TrustedCompaniesSection />
        </Reveal>

        <Reveal>
          <FeaturesSection
            heading="Why Choose"
            headingHighlight="BIGGIFT?"
            subheading="We make corporate gifting simple, reliable, and impactful. Here's what sets us apart from the competition."
            features={features}
          />
        </Reveal>
        <Reveal>
          <CallToAction />
        </Reveal>
        <Reveal>
          <CategoriesSection
            heading="Our"
            headingHighlight="Product Categories"
            subheading="Discover our extensive range of corporate gifts designed to impress clients and motivate employees."
            categories={finalCategories}
          />
        </Reveal>

        <Reveal>
          <ProductThemes themes={finalThemes} />
        </Reveal>
        <Reveal>
          <CallToActionCatelogue />
        </Reveal>
        <Reveal>
          <AboutUs />
        </Reveal>
        <Reveal>
          <VisionMission />
        </Reveal>
        <Reveal>
          <CoreValues />
        </Reveal>
        <Reveal>
          <LatestInsights />
        </Reveal>
        <Reveal>
          <Newsletter />
        </Reveal>
        <Reveal>
          <TestimonialsCarousel />
        </Reveal>
        <Reveal>
          <FAQSection />
        </Reveal>
        <Reveal>
          <ContactSupport />
        </Reveal>
        <Reveal>
          <GoogleReviews />
        </Reveal>
        <Reveal>
          <InstagramFeed />
        </Reveal>
        <Reveal>
          <GetInTouch />
        </Reveal>
        <Reveal>
          <OfficeLocation />
        </Reveal>
        <Footer />
      </div>
    </>
  );
};

export default HomeScreen;
