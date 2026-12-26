import React from "react";

interface Leader {
  name: string;
  role: string;
  bio: string;
  image: string;
}

interface LeadershipTeamProps {
  leadership: Leader[];
}

const LeadershipTeam: React.FC<LeadershipTeamProps> = ({ leadership }) => {
  return (
    <section className="py-16 px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Heading */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            BIGGIFT <span className="text-primary">Leadership Team</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Meet the passionate leaders driving BIGGIFT mission to transform
            corporate gifting.
          </p>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {leadership.map((leader, index) => (
            <div
              key={index}
              className="relative bg-rose-50 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 p-6 pt-16 text-center"
            >
              {/* Profile Image */}
              <div className="absolute -top-12 left-1/2 transform -translate-x-1/2">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md">
                  <img
                    src={leader.image}
                    alt={leader.name}
                    className="object-cover w-full h-full"
                  />
                </div>
              </div>

              {/* Name */}
              <h3 className="text-lg font-bold text-foreground mb-1 mt-4">
                {leader.name}
              </h3>

              {/* Role */}
              <p className="text-brand-600 font-semibold mb-3">{leader.role}</p>

              {/* Bio */}
              <p className="text-gray-600 text-sm leading-relaxed">
                {leader.bio}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default LeadershipTeam;
