import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { RootState, AppDispatch } from '../lib/store';
import { loadBrandStoreData } from '../lib/features/brandStorreSlice';

// Components
import ChatFloating from '../components/Floating/ChatFloating';
import StoreCarousel from '../components/BrandStore/StoreCarousel';
import Footer from '@/components/screens/Home/Footer';
import { StorefrontHeader } from '@/components/PageHeader/StorefrontHeader';
import { SpotlightCards } from '@/components/PageHeader/SpotlightCards';
import StatsSection from '@/components/BrandStore/StatsSection';
import HowItWorksStep from '@/components/BrandStore/HowItWorksStep';
import RequestBrandStoreForm from '@/components/BrandStore/RequestBrandStoreForm';
import WhyChooseCard from '@/components/BrandStore/WhyChooseCard';
import ConsultationBanner from '@/components/BrandStore/ConsulationBanner';
import { Clock, Lock, Package, Palette, Shield, ShieldCheck, Star, Store, Truck, Users, Zap, type LucideIcon } from 'lucide-react';
import { Reveal } from "@/components/ui/Reveal";

const storeFeatures = [
  { icon: Store, title: "Branded Storefront", text: "Your company colors, logo, and curated product selection" },
  { icon: Users, title: "Employee Portal", text: "Easy ordering for all team members with approval workflows" },
  { icon: ShieldCheck, title: "Admin Control", text: "Complete control over budgets, approvals, and reporting" },
];

/** Icon names as they appear in the features data. */
const featureIcons: Record<string, LucideIcon> = {
  store: Store,
  palette: Palette,
  shield: Shield,
  package: Package,
  truck: Truck,
  lock: Lock,
};

const BrandStorePage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const { brandStores, features, isLoading } = useSelector((state: RootState) => state.brandStore);

  const howItWorksSteps = [
    {
      step: 1,
      title: "Submit Request",
      description: "Fill out the requirement form and share your corporate gifting needs with our expert team",
      icon: "📝"
    },
    {
      step: 2,
      title: "Consultation",
      description: "We schedule a personal portal setup meeting to understand your unique business requirements",
      icon: "🤝"
    },
    {
      step: 3,
      title: "Store Setup",
      description: "We create your personalized brand store with curated products and custom branding elements",
      icon: "🛠️"
    },
    {
      step: 4,
      title: "Go Live",
      description: "Your team starts using their dedicated corporate store with seamless ordering capabilities",
      icon: "🚀"
    }
  ];
    const whyChooseFeatures = [
    {
    title: "24/7 Availability",
    icon: <Clock className="h-10 w-10" />, // outlined style, white color
  },
  {
    title: "Quick Setup",
    icon: <Zap className="h-10 w-10" />,
  },
  {
    title: "Premium Quality",
    icon: <Star className="h-10 w-10" />,
  },
  ];

  useEffect(() => {
    dispatch(loadBrandStoreData());
    // dispatch(loadFeatures());
  }, [dispatch]);

  // Scroll to the form section when navigated here with '#brand-store-form' hash
  useEffect(() => {
    if (location.hash === '#brand-store-form') {
      const timer = setTimeout(() => {
        const el = document.getElementById('brand-store-form');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [location.hash, isLoading]);



  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading brand stores...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main>
        <StorefrontHeader />

        <section aria-label="What your brand store includes" className="container mx-auto max-w-7xl px-4 pt-12">
          <SpotlightCards className="md:grid-cols-3" cards={storeFeatures} />
        </section>

        {/* Brand Store Glimpses */}
        <Reveal>
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-4">Brand Store <span className="text-primary">Glimpses</span></h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                See how different organizations have customized their brand stores. 
                Each store reflects the unique identity and requirements of our clients.
              </p>
            </div>

            <section className="py-12">
              <div className="container mx-auto px-4">
                <StoreCarousel stores={brandStores} />
              </div>
            </section>
          </div>
        </section>
        </Reveal>

        {/* Stats Section */}
        <Reveal>
        <StatsSection />
        </Reveal>

        {/* Consultation Banner */}
        <Reveal>
        <div className="container mx-auto px-4">
          <ConsultationBanner
            title="Ready to Create Your Brand Store?"
            description="Join these successful organizations and transform your corporate gifting experience. Let's discuss your unique requirements and create a tailored solution."
            buttonText="Request Brand Store Demo"
          />
        </div>
        </Reveal>

        {/* How It Works */}
        <Reveal>
        <section className="py-16 bg-secondary">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-4">How Brand Store <span className="text-primary">Works</span></h2>
              <p className="text-xl text-muted-foreground">
                Simple steps to get your branded merchandise store up and running
              </p>
            </div>

           <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {howItWorksSteps.map((step) => (
                <HowItWorksStep
                  key={step.step}
                  step={step.step}
                  title={step.title}
                  description={step.description}
                  icon={step.icon}
                />
              ))}
            </div>
          </div>
        </section>
        </Reveal>

        {/* Features */}
        <Reveal>
        <section className="py-16 bg-brand-50">
          <div className="container mx-auto max-w-6xl px-4">
            <div className="text-center mb-12">
              <h2 className="text-2xl md:text-3xl font-bold mb-3">
                Powerful Features For <span className="text-primary">Your Team</span>
              </h2>
              <p className="text-gray-600">
                Everything you need to manage corporate gifting at scale
              </p>
            </div>

            <SpotlightCards
              className="sm:grid-cols-2 md:grid-cols-3"
              cards={features.map(({ icon, title, description }) => ({ icon: featureIcons[icon] ?? Star, title, text: description }))}
            />
          </div>
        </section>
        </Reveal>

        {/* Request Form */}
        <Reveal>
        <div id="brand-store-form" className="scroll-mt-24">
          <RequestBrandStoreForm />
        </div>
        </Reveal>

        {/* Why Choose Us */}
        <Reveal>
        <section className="py-16 bg-brand-600 text-primary-foreground">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-4">Why Choose BIGGIFT Brand Store?</h2>
              <p className="text-xl opacity-90">
                Experience the difference with our premium corporate gifting platform
              </p>
            </div>

           <div className="grid md:grid-cols-3 gap-8">
      {whyChooseFeatures.map((feature, index) => (
        <WhyChooseCard
          key={index}
          title={feature.title}
          icon={feature.icon}
        />
      ))}
    </div>
          </div>
        </section>
        </Reveal>
      </main>

      <Footer />
      <ChatFloating />
    </div>
  );
};

export default BrandStorePage;
