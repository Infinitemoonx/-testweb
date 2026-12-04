import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { CardItem, ViewMode } from '../types/card';

interface BottomStatusBarProps {
  cards: CardItem[];
  card: CardItem;
  index: number;
  total: number;
  mode: ViewMode;
  isPulledOut: boolean;
  onSelectIndex: (index: number) => void;
}

export const BottomStatusBar: React.FC<BottomStatusBarProps> = ({
  cards,
  card,
  index,
  total,
  mode,
  isPulledOut,
  onSelectIndex,
}) => {
  const hintText =
    mode === 'grid'
      ? '点击任意卡片进入独立查看'
      : isPulledOut
        ? '按住卡片可自由拖动旋转 3D 视角 · 点击空白处收回'
        : '滚轮 / 拖拽 / 方向键翻动卡夹 · 点击主卡抽离';

  const isSupporter = card.variant === 'supporter';

  return (
    <footer className="fixed bottom-0 inset-x-0 z-30 pointer-events-none">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 pb-4 sm:pb-6 flex flex-col items-center gap-2.5">
        {/* 进度圆点指示器（卡夹未抽离时可直达切换） */}
        {mode !== 'grid' && !isPulledOut && (
          <div
            role="tablist"
            aria-label="卡片进度导航"
            className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/75 border border-[#143c66]/10 backdrop-blur-md"
          >
            {cards.map((item, idx) => {
              const active = idx === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`切换到 No. ${item.number} ${item.title}`}
                  onClick={() => onSelectIndex(idx)}
                  className="focus-ring py-1 px-0.5 flex items-center justify-center cursor-pointer group"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-200 ${
                      active
                        ? 'w-5 bg-[#143c66]'
                        : 'w-1.5 bg-[#143c66]/20 group-hover:bg-[#143c66]/45'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* 核心状态胶囊：类型标签 | No. 0001 | 名称 | 描述 | 计数 */}
        <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 px-4 sm:px-5 py-2 rounded-full bg-white/80 backdrop-blur-xl border border-[#143c66]/12 shadow-[0_8px_28px_rgba(20,60,102,0.08)] max-w-[92vw]">
          <span
            className={`px-2 py-0.5 rounded-full font-mono text-[9.5px] tracking-[0.14em] uppercase shrink-0 border ${
              isSupporter
                ? 'border-[#143c66] bg-[#143c66] text-white'
                : 'border-[#143c66]/20 bg-[#143c66]/[0.07] text-[#143c66]'
            }`}
          >
            {isSupporter ? 'SUP' : 'DEV'}
          </span>

          <AnimatePresence mode="wait">
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="flex items-center gap-2 sm:gap-2.5 text-xs sm:text-[13px] truncate"
            >
              <span className="font-mono tracking-wider shrink-0 font-semibold text-[#143c66] tabular-nums">
                No. {card.number}
              </span>
              <span className="text-[#143c66]/20 select-none">|</span>
              <span className="text-[#0c2642] font-semibold shrink-0">
                {card.title}
              </span>
              <span className="text-[#143c66]/20 select-none hidden sm:inline">|</span>
              <span className="text-[#143c66]/65 truncate hidden sm:inline">
                {card.subtitle}
              </span>
            </motion.div>
          </AnimatePresence>

          <span className="ml-1 pl-2.5 border-l border-[#143c66]/12 font-mono text-[11px] text-[#143c66]/55 shrink-0 tabular-nums">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>

        {/* 极简交互提示 */}
        <p className="text-[11px] text-[#143c66]/50 tracking-wide text-center select-none">
          {hintText}
        </p>
      </div>
    </footer>
  );
};
