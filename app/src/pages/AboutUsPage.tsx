import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '@/lib/store';
import ChatFloating from '@/components/Floating/ChatFloating';
import HeroAbout from '@/components/About/HeroAbout';
import StorySection from '@/components/About/StorySection';
import JourneyTimeline from '@/components/About/JourneyTimeline';
import LeadershipTeam from '@/components/About/LeadershipTeam';
import PartnerSection from '@/components/About/PartnerSection';
import { fetchAbout } from '@/lib/features/aboutSlice';
import Footer from '@/components/screens/Home/Footer';
import Breadcrumb from '@/components/Blog/Breadcrub';
import VisionMission from '@/components/screens/Home/VissionMission';
import CoreValues from '@/components/screens/Home/CoreValue';
import { ArrowRight, Briefcase } from "lucide-react";
import { Link } from "react-router-dom";
import { sisterBrands } from "@/components/journey/data";
import { hoverLiftProps } from "@/motion/tokens";
import { m } from "motion/react";
import { Reveal } from "@/components/ui/Reveal";
const AboutPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { story, vision, mission, values, journey, leadership, loading, error } = useSelector(
    (state: RootState) => state.about
  );

  useEffect(() => {
    dispatch(fetchAbout());
  }, [dispatch]);

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'About Us' }
  ];
const companyIcon = (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path d="M12 3v2m6.364 1.636l-1.415 1.415M21 12h-2M18.364 18.364l-1.415-1.415M12 21v-2M5.636 18.364l1.415-1.415M3 12h2M5.636 5.636l1.415 1.415" />
  </svg>
);
  if (loading) {
    return (
      <div className="min-h-screen">
        
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
       
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <p className="text-destructive mb-4">Error: {error}</p>
            <button 
              onClick={() => dispatch(fetchAbout())}
              className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-hover"
            >
              Try Again
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
     
      
      <div className="fixed bottom-6 right-6 z-50">
        <ChatFloating />
      </div>
      
      <main>
        <Reveal hero>
        <HeroAbout />
        </Reveal>



        <Reveal>
        <StorySection story={story} />
        </Reveal>
        <Reveal>
        <VisionMission  />
        </Reveal>
        <Reveal>
        <CoreValues  />
        </Reveal>
        <Reveal>
        <div className="bg-gray-50 py-10 px-2">
      {/* Header */}
      <div className="max-w-3xl mx-auto text-center mb-10">
        <h2 className="font-bold text-2xl md:text-3xl mb-2 leading-tight">
          Part Of The <span className="text-primary">MULTI MARKETING Family</span>
        </h2>
        <p className="text-gray-600 text-sm md:text-base leading-relaxed">
          BIGGIFT is a proud brand of MULTI MARKETING Company, a dynamic organization that specializes in creating innovative solutions across multiple verticals to serve diverse business needs.
        </p>
      </div>

      {/* Company Card */}
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-xl shadow px-7 py-6 flex items-start gap-4 border border-white">
          <span className="inline-block pt-1">
             <Briefcase  size={32} />
          </span>
          <div>
            <div>
              <span className="font-bold text-lg md:text-xl mr-1">
                MULTI MARKETING Comapany
              </span>
            </div>
            <p className="text-gray-600 text-sm leading-relaxed mt-2">
              MULTI MARKETING is a diversified company that operates across multiple business verticals, creating synergies between different market segments. Our portfolio includes corporate gifting, eco-friendly products, and employee onboarding solutions.
              <br />
              With a focus on innovation, sustainability, and customer-centricity, we continue to expand our reach and impact across various industries.
            </p>
          </div>
        </div>
      </div>
    </div>
    </Reveal>

    <Reveal>
    <section aria-labelledby="sister-brands-title" className="w-full bg-muted/40 px-4 py-14 md:py-20">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <h2 id="sister-brands-title" className="mb-2 text-2xl font-bold md:text-3xl">Our <span className="text-primary">Sister Brands</span></h2>
        <p className="text-muted-foreground">
          The joy of giving, in two more forms: sustainable gifts and premium employee kits.
        </p>
      </div>
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
        {sisterBrands.map((brand) => {
          const dark = brand.name === "Little Big";
          return (
            <m.article
              key={brand.name}
              {...hoverLiftProps}
              className={
                dark
                  ? "flex flex-col items-center rounded-2xl border border-[#C9A227]/50 bg-[#1c1c20] p-8 text-center text-white shadow-sm"
                  : "flex flex-col items-center rounded-2xl border border-green-200 bg-green-50 p-8 text-center shadow-sm dark:border-green-900/60 dark:bg-green-950/30"
              }
            >
              <h3 className="sr-only">{brand.name}</h3>
              <div className="flex h-36 items-center justify-center">
                {dark ? (
                  <img src={brand.logo.onDark} alt={`${brand.name}: ${brand.tagline}`} width={91} height={60} loading="lazy" className="h-32 w-auto" />
                ) : (
                  <>
                    <img src={brand.logo.onLight} alt={`${brand.name}: ${brand.tagline}`} width={323} height={214} loading="lazy" className="h-32 w-auto dark:hidden" />
                    <img src={brand.logo.onDark} alt={`${brand.name}: ${brand.tagline}`} width={323} height={214} loading="lazy" className="hidden h-32 w-auto dark:block" />
                  </>
                )}
              </div>
              <p className={dark ? "mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[#E3C463]" : "mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-green-700 dark:text-green-400"}>
                {brand.positioning}
              </p>
              <p className={dark ? "mt-3 max-w-md leading-relaxed text-white/80" : "mt-3 max-w-md leading-relaxed text-green-950/80 dark:text-green-100/80"}>
                {brand.body}
              </p>
            </m.article>
          );
        })}
      </div>
      <p className="mt-8 text-center">
        <Link to="/our-journey#beyond" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline">
          How the sister brands began <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </p>
    </section>
    </Reveal>

        <Reveal>
        <JourneyTimeline journey={journey} />
        </Reveal>
        <Reveal>
        <LeadershipTeam leadership={leadership} />
        </Reveal>
        <Reveal>
        <PartnerSection />
        </Reveal>
      </main>

      <Footer />
      
      {/* Floating buttons */}
      
    </div>
  );
};

export default AboutPage;