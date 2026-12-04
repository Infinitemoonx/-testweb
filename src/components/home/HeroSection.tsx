import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Pause,
  Play,
} from 'lucide-react';

interface HeroSectionProps {
  onOpenCardsTab: () => void;
}

const APP_SCREENS = [
  {
    id: 'home',
    label: '首页',
    src: './screenshots/screen-home.jpg',
    alt: 'UPC Pocket 首页：今日课程、校园卡余额与宿舍电量概览',
  },
  {
    id: 'schedule',
    label: '课表',
    src: './screenshots/screen-schedule.jpg',
    alt: 'UPC Pocket 课表页：日程待办、个人日程与本周课表',
  },
  {
    id: 'services',
    label: '服务',
    src: './screenshots/screen-services.jpg',
    alt: 'UPC Pocket 校园服务页：学习平台、空闲教室、图书馆与公开培养方案',
  },
  {
    id: 'focus',
    label: '专注',
    src: './screenshots/screen-focus.jpg',
    alt: 'UPC Pocket 专注页：番茄钟计时器与学习标签统计',
  },
  {
    id: 'settings',
    label: '设置',
    src: './screenshots/screen-settings.jpg',
    alt: 'UPC Pocket 设置页：学校账号、常用校区与桌面组件管理',
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onOpenCardsTab }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (isPaused || isHovered) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % APP_SCREENS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovered]);

  const currentScreen = APP_SCREENS[activeSlide];

  const handlePrev = () => {
    setActiveSlide((prev) => (prev - 1 + APP_SCREENS.length) % APP_SCREENS.length);
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev + 1) % APP_SCREENS.length);
  };

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="min-h-[min(calc(100svh-64px),740px)] flex items-center py-8 lg:py-12"
    >
      <div className="max-w-[1280px] w-full mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left column: plain category-first Chinese headline, facts, chips, CTAs */}
          <div className="lg:col-span-6 space-y-5">
            <div className="hero-enter-1 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#e4e4e7] text-[13px] font-medium text-[#4a4a50]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#143c66]" />
              <span>v2.2.0 · 中国石油大学（华东）开源校园工具</span>
            </div>

            <h1
              id="hero-heading"
              className="hero-enter-1 text-[40px] sm:text-[52px] lg:text-[60px] font-semibold leading-[1.06] tracking-[-0.025em] text-[#111112]"
            >
              石大校园日常，
              <span className="block text-[#71717a]">一屏直达。</span>
            </h1>

            <p className="hero-enter-2 text-[17px] sm:text-[18px] leading-[1.65] text-[#4a4a50] max-w-[46ch]">
              覆盖唐岛湾与古镇口校区。同步课表与桌面小组件、校园卡余额与宿舍电量、空教室与图书馆座位、公开培养方案及双校区离线地图，MIT 协议开源，无广告。
            </p>

            {/* Quick mapping pills */}
            <div className="hero-enter-2 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e4e4e7] text-[13px] font-medium text-[#111112]">
                <CalendarDays className="w-3.5 h-3.5 text-[#143c66]" />
                <span>课表与培养方案</span>
                <span className="text-[#71717a]">→</span>
                <span className="text-[#4a4a50]">2×2 / 4×2 / 4×4 小组件</span>
              </span>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e4e4e7] text-[13px] font-medium text-[#111112]">
                <CreditCard className="w-3.5 h-3.5 text-[#143c66]" />
                <span>校园卡与电费</span>
                <span className="text-[#71717a]">→</span>
                <span className="text-[#4a4a50]">余额流水 · 微信充值</span>
              </span>
            </div>

            {/* Dual CTA row */}
            <div className="hero-enter-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <a href="#download" className="upc-btn upc-btn--primary">
                <Download className="w-4 h-4 shrink-0" />
                <span>下载 UPC Pocket</span>
                <ArrowRight className="w-4 h-4 m-arrow shrink-0" />
              </a>

              <button
                type="button"
                onClick={onOpenCardsTab}
                className="upc-btn upc-btn--secondary"
              >
                <span>查看 3D 纪念卡</span>
              </button>
            </div>

            <p className="hero-enter-3 text-[13px] text-[#71717a] tabular-nums">
              免费开源 · Android 12+（9.47 MB APK）· 另有 Android 9 兼容版与独立 iOS 版
            </p>
          </div>

          {/* Right column: Rotating 5-screen real app showcase */}
          <div className="lg:col-span-6 hero-enter-media">
            <div
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              className="relative rounded-[20px] bg-[#edf1f5] border border-[#dce3eb] px-5 pt-6 pb-5 sm:px-8 sm:pt-7 sm:pb-6 flex flex-col items-center justify-between gap-4 overflow-hidden"
            >
              {/* Soft lit radial wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 80% 15%, rgba(255,255,255,0.88) 0%, rgba(237,241,245,0) 60%)',
                }}
              />

              {/* Phone stage + prev/next controls */}
              <div className="relative z-10 w-full flex items-center justify-center gap-3 sm:gap-5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="上一张界面截图"
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#e4e4e7] text-[#111112] shadow-[0_2px_8px_rgba(17,17,18,0.06)] transition-transform duration-150 hover:-translate-x-0.5 active:scale-95 cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Crisp phone frame */}
                <div className="relative h-[460px] sm:h-[520px] aspect-[476/1024] rounded-[24px] bg-white border border-[#d4d4d8] shadow-[var(--shadow-card)] overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={currentScreen.id}
                      src={currentScreen.src}
                      alt={currentScreen.alt}
                      draggable={false}
                      initial={{ opacity: 0, scale: 0.985 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.985 }}
                      transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                      className="w-full h-full object-cover object-top select-none block"
                    />
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="下一张界面截图"
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#e4e4e7] text-[#111112] shadow-[0_2px_8px_rgba(17,17,18,0.06)] transition-transform duration-150 hover:translate-x-0.5 active:scale-95 cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Bottom screen switcher pills + pause/play toggle */}
              <div className="relative z-10 w-full flex items-center justify-center gap-2">
                <div
                  role="tablist"
                  aria-label="界面截图切换"
                  className="inline-flex items-center gap-1 p-1 rounded-full bg-white/90 border border-[#e4e4e7] shadow-[0_2px_8px_rgba(17,17,18,0.05)]"
                >
                  {APP_SCREENS.map((screen, idx) => {
                    const isSelected = idx === activeSlide;
                    return (
                      <button
                        key={screen.id}
                        role="tab"
                        type="button"
                        aria-selected={isSelected}
                        onClick={() => setActiveSlide(idx)}
                        className={`relative h-7 px-3 rounded-full text-[12px] font-medium transition-colors duration-150 cursor-pointer select-none ${
                          isSelected ? 'text-white' : 'text-[#4a4a50] hover:text-[#111112]'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="hero-screen-pill"
                            className="absolute inset-0 rounded-full bg-[#143c66]"
                            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                          />
                        )}
                        <span className="relative z-10">{screen.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? '恢复界面轮播' : '暂停界面轮播'}
                  title={isPaused ? '恢复轮播' : '暂停轮播'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#e4e4e7] text-[#111112] shadow-[0_2px_8px_rgba(17,17,18,0.05)] cursor-pointer shrink-0"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
