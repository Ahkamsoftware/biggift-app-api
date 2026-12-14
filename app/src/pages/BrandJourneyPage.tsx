import React, { useEffect, useState } from "react";
import ChatFloating from "@/components/Floating/ChatFloating";
import Footer from "@/components/screens/Home/Footer";
import { chapters } from "@/components/journey/data";
import { JourneyScene } from "@/components/journey/JourneyScene";
import { JourneyProgress } from "@/components/journey/JourneyProgress";
import {
  FullStoryTranscript,
  JourneyClosing,
  JourneyIntro,
  ProcessSteps,
  SisterBrands,
} from "@/components/journey/JourneyBookends";

const DESKTOP = "(min-width: 1024px)";

/** Desktop pins each illustration beside its copy; smaller screens stack them. */
function useIsDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    const on = () => setDesktop(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

const EXTRA: Record<string, React.ReactNode> = {
  process: <ProcessSteps />,
  beyond: <SisterBrands />,
};

/** /our-journey: "A Journey of Giving", the BIGGIFT founder story. */
const BrandJourneyPage: React.FC = () => {
  const desktop = useIsDesktop();

  // deep links (/our-journey#garage): jump once the scenes have rendered
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 100);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <JourneyProgress chapters={chapters} />
      <ChatFloating />
      <main id="journey">
        <JourneyIntro />
        {chapters.map((c, i) => (
          <JourneyScene key={c.id} chapter={c} index={i} desktop={desktop} extra={EXTRA[c.id]} />
        ))}
        <JourneyClosing />
        <FullStoryTranscript />
      </main>
      <Footer />
    </div>
  );
};

export default BrandJourneyPage;
