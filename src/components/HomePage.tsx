import React from 'react';
import { HeroSection } from './home/HeroSection';
import { HowItWorksSection } from './home/HowItWorksSection';
import { FeaturesShowcaseSection } from './home/FeaturesShowcaseSection';
import { AppearanceSection } from './home/AppearanceSection';
import { DetailsBentoSection } from './home/DetailsBentoSection';
import { DownloadSection } from './home/DownloadSection';
import { FaqAndFooter } from './home/FaqAndFooter';

interface HomePageProps {
  onOpenCardsTab: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenCardsTab }) => {
  return (
    <div className="pt-16 bg-[#fafafa] text-[#111112] min-h-screen">
      <main id="main-content">
        <HeroSection onOpenCardsTab={onOpenCardsTab} />
        <HowItWorksSection />
        <FeaturesShowcaseSection />
        <AppearanceSection />
        <DetailsBentoSection />
        <DownloadSection />
      </main>
      <FaqAndFooter onOpenCardsTab={onOpenCardsTab} />
    </div>
  );
};
