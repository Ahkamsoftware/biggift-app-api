
import Navigation from "@/components/Navigation";
import { Users, Trophy, Globe, Heart, Target, CheckCircle } from "lucide-react";

const About = () => {
  const values = [
    {
      icon: Trophy,
      title: "Excellence",
      description: "We maintain the highest standards in product quality and customer service."
    },
    {
      icon: Heart,
      title: "Relationships",
      description: "Building lasting partnerships with our clients through trust and reliability."
    },
    {
      icon: Target,
      title: "Innovation",
      description: "Continuously evolving our offerings to meet changing business needs."
    },
    {
      icon: Globe,
      title: "Global Reach",
      description: "Serving businesses worldwide with our comprehensive gift solutions."
    }
  ];

  const achievements = [
    "Over 10,000 satisfied corporate clients",
    "15+ years of industry experience",
    "500+ premium product options",
    "99.5% on-time delivery rate",
    "ISO 9001:2015 certified quality management",
    "Sustainable and eco-friendly product lines"
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              About CorporateGifts Pro
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto">
              Your trusted partner in creating meaningful business relationships through exceptional corporate gifts.
            </p>
          </div>
        </div>
      </section>

      {/* Our Story Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                Our Story
              </h2>
              <p className="text-lg text-gray-600 mb-6">
                Founded in 2009, CorporateGifts Pro began with a simple mission: to help businesses 
                strengthen their professional relationships through thoughtfully curated corporate gifts.
              </p>
              <p className="text-lg text-gray-600 mb-6">
                What started as a small family business has grown into a leading corporate gifting 
                company, serving thousands of clients across various industries. Our commitment to 
                quality, innovation, and exceptional service has made us the preferred choice for 
                businesses worldwide.
              </p>
              <p className="text-lg text-gray-600">
                Today, we continue to evolve, embracing sustainable practices and cutting-edge 
                customization technologies to deliver gifts that truly represent your brand's values 
                and vision.
              </p>
            </div>
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600&h=400&fit=crop"
                alt="Our team at work"
                className="rounded-lg shadow-lg"
              />
              <div className="absolute -bottom-6 -right-6 bg-blue-600 text-white p-6 rounded-lg shadow-lg">
                <div className="text-3xl font-bold">15+</div>
                <div className="text-sm">Years of Excellence</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Our Values
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              These core principles guide everything we do and shape our commitment to your success.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <div key={index} className="bg-white p-6 rounded-lg shadow-md text-center hover:shadow-lg transition-shadow">
                <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <value.icon className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {value.title}
                </h3>
                <p className="text-gray-600">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Achievements Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <img 
                src="https://images.unsplash.com/photo-1556761175-b413da4baf72?w=600&h=400&fit=crop"
                alt="Corporate team collaboration"
                className="rounded-lg shadow-lg"
              />
            </div>
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                Our Achievements
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                We're proud of the milestones we've achieved and the trust our clients have placed in us 
                over the years. Here's what sets us apart:
              </p>
              <div className="space-y-4">
                {achievements.map((achievement, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="h-6 w-6 text-success-600 flex-shrink-0" />
                    <span className="text-gray-700">{achievement}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Meet Our Expert Team
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            Our dedicated professionals bring years of experience in corporate gifting, 
            ensuring every client receives personalized attention and exceptional service.
          </p>
          <div className="flex items-center justify-center space-x-2 text-blue-400">
            <Users className="h-6 w-6" />
            <span className="text-lg">50+ Gift Specialists Ready to Help You</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-gray-400">
              © 2024 CorporateGifts Pro. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default About;
