import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { RootState, AppDispatch } from '../lib/store';
import { loadBrandStoreData } from '../lib/features/brandStorreSlice';

// Components
import ChatFloating from '../components/Floating/ChatFloating';
import StoreCarousel from '../components/BrandStore/StoreCarousel';
import FeatureHighlightCard from '../components/BrandStore/FeatureHighlightCard';
import Footer from '@/components/screens/Home/Footer';
import HeroSection from '@/components/BrandStore/HeroSection';
import StatsSection from '@/components/BrandStore/StatsSection';
import HowItWorksStep from '@/components/BrandStore/HowItWorksStep';
import RequestBrandStoreForm from '@/components/BrandStore/RequestBrandStoreForm';
import WhyChooseCard from '@/components/BrandStore/WhyChooseCard';
import ConsultationBanner from '@/components/BrandStore/ConsulationBanner';
import { Clock, Star, Zap } from 'lucide-react';
import { Reveal } from "@/components/ui/Reveal";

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
        {/* Hero Section */}
        <Reveal hero>
        <HeroSection />
        </Reveal>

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
        <section className="py-16 bg-gray-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-2xl md:text-3xl font-bold mb-3">
                Powerful Features For <span className="text-primary">Your Team</span>
              </h2>
              <p className="text-gray-600">
                Everything you need to manage corporate gifting at scale
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features
                // .filter((f) => f.category === 'highlight')
                .map((feature) => (
                  <FeatureHighlightCard key={feature.id} feature={feature} />
                ))}
            </div>
          </div>
        </section>
        </Reveal>

        {/* Request Form */}
        <Reveal>
        <div id="brand-store-form">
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
