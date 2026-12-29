import { HeroSection } from '../components/landing/HeroSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { LiveHighlightsSection } from '../components/landing/LiveHighlightsSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { PlatformPreviewSection } from '../components/landing/PlatformPreviewSection';
import { AboutSection } from '../components/landing/AboutSection';
import { CTASection } from '../components/common/CTASection';
import { SystemStatusCard } from '../components/common/SystemStatusCard';

export function LandingPage() {
  return (
    <>
      <HeroSection />
      <LiveHighlightsSection />
      <FeaturesSection />
      <HowItWorksSection />
      <PlatformPreviewSection />
      <AboutSection statusSlot={<SystemStatusCard />} />
      <CTASection />
    </>
  );
}
