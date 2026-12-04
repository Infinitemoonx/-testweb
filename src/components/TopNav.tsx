import React from 'react';
import { motion } from 'framer-motion';
import { PencilLine } from 'lucide-react';
import type { ViewMode } from '../types/card';

interface TopNavProps {
  mode: ViewMode;
  onChangeMode: (mode: ViewMode) => void;
  onOpenEditor: () => void;
}

const MODES: { id: ViewMode; label: string }[] = [
  { id: 'deck', label: '卡夹' },
  { id: 'grid', label: '铺开' },
];

export const TopNav: React.FC<TopNavProps> = ({ mode, onChangeMode, onOpenEditor }) => {
  return (
    <header className="fixed top-0 inset-x-0 z-30 pointer-events-none">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 pt-4 sm:pt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {/* 左侧产品 Icon 与品牌名称 */}
        <div className="pointer-events-auto justify-self-start inline-flex items-center gap-2.5 select-none">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="w-6 h-6 shrink-0"
            fill="none"
          >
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
          <span className="hidden sm:inline font-mono text-[11px] font-semibold tracking-[0.22em] text-[#143c66] uppercase">
            UPC POCKET
          </span>
        </div>

        {/* 居中视图切换胶囊 */}
        <nav
          aria-label="视图切换"
          className="pointer-events-auto justify-self-center inline-flex items-center gap-1 p-1 rounded-full bg-white/80 backdrop-blur-xl border border-[#143c66]/12 shadow-[0_4px_20px_rgba(20,60,102,0.06)]"
        >
          {MODES.map((item) => {
            const isActive = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChangeMode(item.id)}
                className={`focus-ring relative min-h-[34px] sm:min-h-[36px] px-4 sm:px-5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium tracking-wider transition-all duration-150 cursor-pointer select-none active:scale-[0.97] ${
                  isActive ? 'text-white' : 'text-[#143c66]/65 hover:text-[#143c66]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="active-mode-pill"
                    className="absolute inset-0 rounded-full bg-[#143c66]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* 右侧编辑入口 */}
        <button
          type="button"
          onClick={onOpenEditor}
          aria-label="编辑当前卡片正面信息"
          className="focus-ring pointer-events-auto justify-self-end inline-flex items-center gap-1.5 min-h-[38px] px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium text-[#143c66] bg-white/80 hover:bg-[#143c66] hover:text-white hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] backdrop-blur-xl border border-[#143c66]/15 shadow-[0_4px_16px_rgba(20,60,102,0.06)] transition-all duration-150 cursor-pointer"
        >
          <PencilLine className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">编辑信息</span>
        </button>
      </div>
    </header>
  );
};
