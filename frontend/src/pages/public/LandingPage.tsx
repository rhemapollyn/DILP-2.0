import { useNavigate } from "react-router-dom";

import { CommunitySection } from "../../components/landing/CommunitySection";
import { Hero } from "../../components/landing/Hero";
import { PipelineBand } from "../../components/landing/PipelineBand";
import { TracksSection } from "../../components/landing/TracksSection";
import { LegalModal } from "../../components/forms/LegalModal";
import { SiteFooter } from "../../components/navigation/SiteFooter";
import { SiteHeader } from "../../components/navigation/SiteHeader";
import { useAuth } from "../../state/auth";
import type { TrackId } from "../../types/landing";
import { useState } from "react";

export default function LandingPage() {
  const navigate = useNavigate();
  const { account } = useAuth();
  const [legalOpen, setLegalOpen] = useState(false);

  const openApply = (track: TrackId | "" = "") => {
    navigate(track ? `/signup?track=${track}` : "/signup");
  };

  const openSignIn = () => {
    navigate(account ? "/dashboard" : "/login");
  };

  const scrollToTracks = () => {
    document.getElementById("tracks")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="landing" id="top">
      <SiteHeader onGetStarted={() => openApply()} onSignIn={openSignIn} />

      <main>
        <Hero onGetStarted={() => openApply()} onExploreTracks={scrollToTracks} />
        <PipelineBand />
        <TracksSection onSelectTrack={(track) => openApply(track)} />
        <CommunitySection />
      </main>

      <SiteFooter onSelectTrack={(track) => openApply(track)} onLegal={() => setLegalOpen(true)} />

      <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} />
    </div>
  );
}
