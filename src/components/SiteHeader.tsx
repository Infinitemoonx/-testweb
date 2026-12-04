import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Menu, PencilLine, Volume2, VolumeX, X } from 'lucide-react';
import type { ViewMode } from '../types/card';

export type SiteTab = 'home' | 'cards';

interface SiteHeaderProps {
  activeTab: SiteTab;
  onChangeTab: (tab: SiteTab) => void;
  cardMode: ViewMode;
  onChangeCardMode: (mode: ViewMode) => void;
  onOpenCardEditor: () => void;
  isBgmEnabled: boolean;
  onToggleBgm: () => void;
}

const HOME_ANCHORS = [
  { href: '#how', label: '工作原理' },
  { href: '#features', label: '核心功能' },
  { href: '#appearance', label: '外观对比' },
  { href: '#details', label: '设计细节' },
  { href: '#download', label: '下载' },
  { href: '#faq', label: '常见问题' },
];

const CARD_MODES: { id: ViewMode; label: string }[] = [
  { id: 'deck', label: '卡夹' },
  { id: 'grid', label: '铺开' },
];

export const UpcPocketMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none">
    <rect x="1" y="1" width="22" height="22" rx="6" fill="#143c66" />
    <path
      d="M 7.71 7.05 V 13.54 A 4.29 4.29 0 0 0 16.29 13.54 V 7.05"
      stroke="#ffffff"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="9.58" y="9.64" width="4.84" height="1.76" fill="#ffffff" />
  </svg>
);

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  activeTab,
  onChangeTab,
  cardMode,
  onChangeCardMode,
  onOpenCardEditor,
  isBgmEnabled,
  onToggleBgm,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelectTab = (tab: SiteTab) => {
    onChangeTab(tab);
    setMobileOpen(false);
    if (tab === 'home') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 h-16 bg-[#fafafa] border-b border-[#e4e4e7]">
      <a className="skip-link" href="#main-content">
        跳至正文内容
      </a>

      <div className="max-w-[1280px] h-full mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Left: Brand mark + Primary top-level tabs */}
        <div className="flex items-center gap-6 sm:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="inline-flex items-center gap-2.5 text-left cursor-pointer select-none shrink-0"
            aria-label="UPC Pocket 返回首页"
          >
            <UpcPocketMark className="w-6 h-6" />
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#111112]">
              UPC Pocket
            </span>
          </button>

          {/* Top-level view tabs: 主页 / 3D 纪念卡 */}
          <nav
            aria-label="站点主导航"
            className="hidden sm:inline-flex items-center p-1 rounded-[10px] bg-[#f1f1f2] border border-[#e4e4e7]"
          >
            {(
              [
                { id: 'home', label: '主页' },
                { id: 'cards', label: '3D 纪念卡' },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`relative h-8 px-3.5 rounded-[7px] text-[14px] font-medium transition-colors duration-150 cursor-pointer select-none ${
                    isActive ? 'text-[#111112]' : 'text-[#4a4a50] hover:text-[#111112]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="site-top-tab-bg"
                      className="absolute inset-0 rounded-[7px] bg-white border border-[#e4e4e7] shadow-[0_1px_2px_rgba(17,17,18,0.06)]"
                      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Center / Right contextual navigation + Top-right BGM switch */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {activeTab === 'home' ? (
            <div className="hidden lg:flex items-center gap-6">
              <nav aria-label="页面章节" className="flex items-center gap-6">
                {HOME_ANCHORS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="nav-link-underline text-[14px] font-medium whitespace-nowrap"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <a href="#download" className="upc-btn upc-btn--primary upc-btn--sm">
                下载应用
              </a>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-3">
              {/* Existing 3D card stage mode toggle */}
              <div
                role="group"
                aria-label="纪念卡视图模式"
                className="inline-flex items-center p-1 rounded-[10px] bg-[#f1f1f2] border border-[#e4e4e7]"
              >
                {CARD_MODES.map((item) => {
                  const isActive = cardMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onChangeCardMode(item.id)}
                      className={`relative h-7 px-3 rounded-[7px] text-[13px] font-medium transition-colors duration-150 cursor-pointer select-none ${
                        isActive ? 'text-white' : 'text-[#4a4a50] hover:text-[#111112]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="cards-view-mode-bg"
                          className="absolute inset-0 rounded-[7px] bg-[#143c66]"
                          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onOpenCardEditor}
                aria-label="编辑当前卡片正面信息"
                className="upc-btn upc-btn--secondary upc-btn--sm"
              >
                <PencilLine className="w-3.5 h-3.5 shrink-0" />
                <span>编辑信息</span>
              </button>
            </div>
          )}

          {/* Tablet / Mobile right controls */}
          <div className="flex lg:hidden items-center gap-2">
            {activeTab === 'home' && (
              <a href="#download" className="hidden sm:inline-flex upc-btn upc-btn--primary upc-btn--sm">
                下载应用
              </a>
            )}
            <button
              type="button"
              aria-label={mobileOpen ? '关闭菜单' : '打开菜单'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="sm:hidden lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-[#e4e4e7] bg-white text-[#111112] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Small top-right BGM switch (default ON) */}
          <button
            type="button"
            onClick={onToggleBgm}
            aria-pressed={isBgmEnabled}
            aria-label={isBgmEnabled ? '关闭背景音乐' : '开启背景音乐'}
            title={isBgmEnabled ? 'BGM：开启（点击关闭）' : 'BGM：关闭（点击开启）'}
            className={`inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 rounded-[9px] border text-[12px] font-medium transition-colors duration-150 cursor-pointer select-none shrink-0 ${
              isBgmEnabled
                ? 'bg-[#143c66]/8 border-[#143c66]/22 text-[#143c66] hover:bg-[#143c66]/14'
                : 'bg-white border-[#e4e4e7] text-[#71717a] hover:text-[#111112] hover:border-[#d4d4d8]'
            }`}
          >
            {isBgmEnabled ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="font-mono text-[11px] tracking-wider">BGM</span>
          </button>
        </div>
      </div>

      {/* Mobile full-width menu drawer */}
      {mobileOpen && (
        <div className="sm:hidden bg-[#fafafa] border-b border-[#e4e4e7] px-5 py-4 space-y-4 shadow-[0_12px_32px_rgba(17,17,18,0.1)]">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-current={activeTab === 'home' ? 'page' : undefined}
              onClick={() => handleSelectTab('home')}
              className={`h-11 rounded-[10px] text-[15px] font-medium border cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-[#143c66] text-white border-[#143c66]'
                  : 'bg-white text-[#111112] border-[#e4e4e7]'
              }`}
            >
              主页
            </button>
            <button
              type="button"
              aria-current={activeTab === 'cards' ? 'page' : undefined}
              onClick={() => handleSelectTab('cards')}
              className={`h-11 rounded-[10px] text-[15px] font-medium border cursor-pointer ${
                activeTab === 'cards'
                  ? 'bg-[#143c66] text-white border-[#143c66]'
                  : 'bg-white text-[#111112] border-[#e4e4e7]'
              }`}
            >
              3D 纪念卡
            </button>
          </div>

          {activeTab === 'home' ? (
            <div className="flex flex-col divide-y divide-[#e4e4e7] border-t border-[#e4e4e7]">
              {HOME_ANCHORS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-3 text-[15px] font-medium text-[#111112] no-underline"
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-3">
                <a
                  href="#download"
                  onClick={() => setMobileOpen(false)}
                  className="upc-btn upc-btn--primary w-full"
                >
                  下载应用
                </a>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e4e4e7]">
              <div className="inline-flex items-center p-1 rounded-[10px] bg-[#f1f1f2] border border-[#e4e4e7]">
                {CARD_MODES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={cardMode === item.id}
                    onClick={() => {
                      onChangeCardMode(item.id);
                      setMobileOpen(false);
                    }}
                    className={`h-9 px-4 rounded-[7px] text-[14px] font-medium cursor-pointer ${
                      cardMode === item.id ? 'bg-[#143c66] text-white' : 'text-[#4a4a50]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenCardEditor();
                  setMobileOpen(false);
                }}
                className="upc-btn upc-btn--secondary h-11 px-4 text-[14px]"
              >
                <PencilLine className="w-4 h-4" />
                <span>编辑信息</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
