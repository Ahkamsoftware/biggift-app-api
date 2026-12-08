import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '@/lib/store';
import ContactUsFloating from '@/components/Floating/ContactUsFloating';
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
import { Briefcase  } from "lucide-react";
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
const sisterBrands = [
  {
    id: 4,
    name: "Soul Greenie",
    imageUrl:
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    description:
      "A pioneering brand focused on purely eco-friendly gifting products, serving both B2B and B2C markets. Soul Greenie is committed to sustainability without compromising on quality or style, offering environmentally conscious alternatives for every gifting need.",
    tags: ["Custom branding", "Custom branding", "Custom branding"],
    button: "Explore Soulgreenie",
    extra: [],
  },
  {
    id: 4,
    name: "LITTLE BIG",
    imageUrl:
      "https://images.unsplash.com/photo-1519125323398-675f0ddb6308?auto=format&fit=crop&w=800&q=80",
    description:
      "A pioneering brand focused on purely eco-friendly gifting products, serving both B2B and B2C markets. Soul Greenie is committed to sustainability without compromising on quality or style, offering environmentally conscious alternatives for every gifting need.",
    tags: [],
    button: null,
    extra: [
      "Make new joiners feel valued Blend utility with luxury",
      "Blend utility with luxury",
      "Turn Day 1 into celebration",
    ],
  },
];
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
     
        {/* <ContactUsFloating /> */}
      
      <div className="fixed bottom-6 right-6 z-50">
        <ChatFloating />
      </div>
      
      <main>
        <HeroAbout />
        
        

        <StorySection story={story} />
        <VisionMission  />
        <CoreValues  />
        <div className="bg-gray-50 py-10 px-2">
      {/* Header */}
      <div className="max-w-3xl mx-auto text-center mb-10">
        <h2 className="font-bold text-2xl md:text-3xl mb-2 leading-tight">
          Part Of The MULTI MARKETING Family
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
    
   <div className="bg-gray-50 w-screen h-screen px-3 py-12 overflow-auto">
      <div className="max-w-3xl mx-auto text-center mb-6">
        <h2 className="font-bold text-lg mb-1">Our Sister Brands</h2>
        <p className="text-gray-600 text-sm">
          Discover our other innovative brands that serve different market segments with excellence.
        </p>
      </div>
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        {sisterBrands.map((brand, idx) => (
          <div key={idx} className="bg-white rounded-xl shadow p-7 flex flex-col items-center min-h-[520px]">
            {/* Network Image */}
            <img
              src={brand.imageUrl}
              alt={brand.name}
              className="w-full h-[210px] object-cover rounded-xl mb-[-32px]"
              loading="lazy"
            />
            <div className="flex flex-col items-center w-full mt-6">
              <div className="w-12 h-12 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-lg mb-3">
                {brand.id}
              </div>
              <div className="font-bold text-base mb-2 text-center">{brand.name}</div>
              <div className="text-gray-600 text-sm text-center mb-4">{brand.description}</div>
              <div className="flex flex-wrap justify-center gap-2 mb-3">
                {brand.tags.map((tag, i) => (
                  <span key={i} className="bg-gray-100 text-xs px-3 py-1 rounded-full font-semibold text-gray-700">{tag}</span>
                ))}
              </div>
              {brand.extra.length > 0 && (
                <div className="flex flex-col items-center text-gray-700 text-sm mb-4">
                  {brand.extra.map((line, j) => (
                    <div key={j}>{line}</div>
                  ))}
                </div>
              )}
              {brand.button && (
                <button className="px-6 py-2 rounded bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition">
                  {brand.button}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
 
        <JourneyTimeline journey={journey} />
        <LeadershipTeam leadership={leadership} />
        <PartnerSection />
      </main>

      <Footer />
      
      {/* Floating buttons */}
      
    </div>
  );
};

export default AboutPage;