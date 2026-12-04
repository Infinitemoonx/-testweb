import React, { useCallback, useEffect, useState } from 'react';
import type { ViewMode } from './types/card';
import { SiteHeader, type SiteTab } from './components/SiteHeader';
import { HomePage } from './components/HomePage';
import { CardsShowcaseView } from './components/CardsShowcaseView';
import { useCardsBgm } from './hooks/useCardsBgm';

function getInitialTab(): SiteTab {
  if (typeof window !== 'undefined' && window.location.hash === '#cards') {
    return 'cards';
  }
  return 'home';
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SiteTab>(getInitialTab);
  const [cardMode, setCardMode] = useState<ViewMode>('deck');
  const [isCardEditorOpen, setIsCardEditorOpen] = useState(false);
  const { isBgmEnabled, toggleBgm } = useCardsBgm(activeTab === 'cards');

  // Sync body overflow & document title based on active top tab
  useEffect(() => {
    if (activeTab === 'cards') {
      document.body.style.overflow = 'hidden';
      document.title = 'UPC Pocket · 3D 纪念卡展台';
    } else {
      document.body.style.overflow = '';
      document.title = 'UPC Pocket · 中国石油大学（华东）校园口袋助手';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeTab]);

  // Listen for browser back/forward hash changes
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#cards') {
        setActiveTab('cards');
      } else if (activeTab === 'cards' && window.location.hash !== '#cards') {
        setActiveTab('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activeTab]);

  const handleChangeTab = useCallback((nextTab: SiteTab) => {
    setActiveTab(nextTab);
    setIsCardEditorOpen(false);
    if (nextTab === 'cards') {
      window.history.replaceState(null, '', '#cards');
    } else if (window.location.hash === '#cards') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const handleOpenCardsTab = useCallback(() => {
    handleChangeTab('cards');
  }, [handleChangeTab]);

  const handleOpenCardEditor = useCallback(() => {
    setIsCardEditorOpen(true);
  }, []);

  const handleCloseCardEditor = useCallback(() => {
    setIsCardEditorOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#111112]">
      <SiteHeader
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        cardMode={cardMode}
        onChangeCardMode={setCardMode}
        onOpenCardEditor={handleOpenCardEditor}
        isBgmEnabled={isBgmEnabled}
        onToggleBgm={toggleBgm}
      />

      {activeTab === 'home' ? (
        <HomePage onOpenCardsTab={handleOpenCardsTab} />
      ) : (
        <CardsShowcaseView
          mode={cardMode}
          isEditorOpen={isCardEditorOpen}
          onOpenEditor={handleOpenCardEditor}
          onCloseEditor={handleCloseCardEditor}
        />
      )}
    </div>
  );
};

export default App;
