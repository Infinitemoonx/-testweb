import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CardItem, ViewMode } from '../types/card';
import { Card3D } from './Card3D';
import { ActionBar } from './ActionBar';

interface CardStageProps {
  cards: CardItem[];
  mode: ViewMode;
  activeIndex: number;
  isPulledOut: boolean;
  isFlipped: boolean;
  onSelectIndex: (index: number) => void;
  onPullOut: () => void;
  onFlip: () => void;
  onInspect: (index: number) => void;
  onRetract: () => void;
  onCardHoverChange?: (hovered: boolean) => void;
}

const PAGE_SPRING = {
  type: 'spring' as const,
  stiffness: 255,
  damping: 27,
  mass: 0.9,
};

const PULLOUT_SPRING = {
  type: 'spring' as const,
  stiffness: 290,
  damping: 26,
  mass: 0.85,
};

const ORBIT_SPRING = {
  stiffness: 240,
  damping: 26,
  mass: 0.7,
};

export const CardStage: React.FC<CardStageProps> = ({
  cards,
  mode,
  activeIndex,
  isPulledOut,
  isFlipped,
  onSelectIndex,
  onPullOut,
  onFlip,
  onInspect,
  onRetract,
  onCardHoverChange,
}) => {
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [gridFilter, setGridFilter] = useState<'all' | 'developer' | 'supporter'>('all');
  const dragStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const didDragRef = useRef(false);

  // 选中抽离卡片后的自由 3D 拖动旋转状态
  const rawOrbitX = useMotionValue(0);
  const rawOrbitY = useMotionValue(0);
  const orbitX = useSpring(rawOrbitX, ORBIT_SPRING);
  const orbitY = useSpring(rawOrbitY, ORBIT_SPRING);
  const [isOrbitDragging, setIsOrbitDragging] = useState(false);
  const [orbitGlare, setOrbitGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const orbitStartRef = useRef<{
    x: number;
    y: number;
    baseX: number;
    baseY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isPulledOut) {
      rawOrbitX.set(0);
      rawOrbitY.set(0);
      setIsOrbitDragging(false);
      setOrbitGlare({ x: 50, y: 50, opacity: 0 });
      orbitStartRef.current = null;
    }
  }, [isPulledOut, activeIndex, mode, rawOrbitX, rawOrbitY]);

  const updateOrbitGlare = (el: HTMLElement, clientX: number, clientY: number, strong: boolean) => {
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const py = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    setOrbitGlare({ x: px, y: py, opacity: strong ? 1 : 0.65 });
  };

  const handleOrbitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsOrbitDragging(true);
    orbitStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      baseX: rawOrbitX.get(),
      baseY: rawOrbitY.get(),
      moved: false,
    };
    updateOrbitGlare(e.currentTarget, e.clientX, e.clientY, true);
  };

  const handleOrbitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateOrbitGlare(e.currentTarget, e.clientX, e.clientY, isOrbitDragging);
    if (!orbitStartRef.current) return;
    const dx = e.clientX - orbitStartRef.current.x;
    const dy = e.clientY - orbitStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      orbitStartRef.current.moved = true;
      didDragRef.current = true;
    }
    rawOrbitY.set(orbitStartRef.current.baseY + dx * 0.45);
    rawOrbitX.set(Math.max(-65, Math.min(65, orbitStartRef.current.baseX - dy * 0.35)));
  };

  const handleOrbitPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsOrbitDragging(false);
    orbitStartRef.current = null;
    requestAnimationFrame(() => {
      didDragRef.current = false;
    });
  };

  const handleOrbitPointerLeave = () => {
    if (!isOrbitDragging) {
      setOrbitGlare((prev) => ({ ...prev, opacity: 0 }));
    }
  };

  const orbitGlareStyle: React.CSSProperties = {
    opacity: orbitGlare.opacity,
    background: `radial-gradient(circle at ${orbitGlare.x}% ${orbitGlare.y}%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 36%, transparent 68%)`,
    mixBlendMode: 'screen',
  };

  const count = cards.length;

  const stepNext = () => {
    if (isPulledOut) return;
    if (activeIndex < count - 1) {
      onSelectIndex(activeIndex + 1);
    }
  };

  const stepPrev = () => {
    if (isPulledOut) return;
    if (activeIndex > 0) {
      onSelectIndex(activeIndex - 1);
    }
  };

  // Pointer / Touch 拖拽翻页（支持桌面鼠标拖拽与移动端触摸滑动）
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode === 'grid' || isPulledOut) return;
    // 忽略点击按钮引发的拖拽
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    didDragRef.current = false;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || mode === 'grid' || isPulledOut) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      didDragRef.current = true;
    }
    setDragOffset({ x: dx, y: dy });
  };

  const handleStagePointerUp = () => {
    if (!dragStartRef.current || mode === 'grid' || isPulledOut) {
      setDragOffset({ x: 0, y: 0 });
      dragStartRef.current = null;
      return;
    }

    const elapsed = Date.now() - dragStartRef.current.time;
    const { x: dx, y: dy } = dragOffset;

    // 卡夹模式（3D 底部铰链滚轮式）：向下/向左滑翻下一张，向上/向右滑翻上一张
    const primary = Math.abs(dy) >= Math.abs(dx) ? dy : -dx;
    const triggered = Math.abs(primary) > 42 || (Math.abs(primary) > 20 && elapsed < 240);
    if (triggered) {
      if (primary > 0) stepNext();
      else stepPrev();
    }

    setDragOffset({ x: 0, y: 0 });
    dragStartRef.current = null;
    // 在下一帧重置 didDrag，避免紧接着触发 onClick
    requestAnimationFrame(() => {
      didDragRef.current = false;
    });
  };

  // =========================================================================
  // 模式三：「铺开」网格平铺视图（等边距容器 + 版式筛选栏，卡片本身保持原样）
  // =========================================================================
  if (mode === 'grid') {
    const filteredCards = cards.filter((c) =>
      gridFilter === 'all' ? true : c.variant === gridFilter
    );

    return (
      <motion.div
        key="grid-stage"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="w-full h-full overflow-y-auto custom-scrollbar pt-24 pb-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          {/* 顶部对齐标头与版式筛选 */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#143c66]/10">
            <div className="flex items-baseline gap-3">
              <h1 className="text-sm sm:text-base font-semibold tracking-wide text-[#143c66]">
                藏品总览
              </h1>
              <span className="font-mono text-xs text-[#143c66]/55 tabular-nums">
                {String(filteredCards.length).padStart(2, '0')} CARDS
              </span>
            </div>

            <div
              role="group"
              aria-label="按卡片版式筛选"
              className="inline-flex items-center gap-1 p-1 rounded-full bg-[#143c66]/[0.05] border border-[#143c66]/10"
            >
              {(
                [
                  { id: 'all', label: '全部' },
                  { id: 'developer', label: '开发者版' },
                  { id: 'supporter', label: '支持者版' },
                ] as const
              ).map((tab) => {
                const active = gridFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGridFilter(tab.id)}
                    className={`focus-ring px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-150 cursor-pointer active:scale-[0.97] ${
                      active
                        ? 'bg-[#143c66] text-white'
                        : 'text-[#143c66]/65 hover:text-[#143c66]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {filteredCards.map((card, idx) => {
              const realIdx = cards.findIndex((c) => c.id === card.id);
              const isSelected = realIdx === activeIndex;
              return (
                <motion.div
                  key={card.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: Math.min(idx * 0.025, 0.2),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.985 }}
                  onMouseEnter={() => {
                    onSelectIndex(realIdx);
                    onCardHoverChange?.(true);
                  }}
                  onMouseLeave={() => onCardHoverChange?.(false)}
                  onClick={() => {
                    onCardHoverChange?.(false);
                    onInspect(realIdx);
                  }}
                  className={`focus-ring group relative cursor-pointer rounded-[15px] p-[1px] transition-all duration-200 ${
                    isSelected
                      ? 'ring-2 ring-[#143c66] shadow-[0_18px_40px_rgba(20,60,102,0.18)]'
                      : 'hover:ring-1 hover:ring-[#143c66]/40'
                  }`}
                >
                  <Card3D data={card} isFlipped={false} />
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.div>
    );
  }

  // =========================================================================
  // 模式一：「翻阅」3D 书页堆叠视图 & 模式二：「卡夹」紧凑垂直堆叠视图
  // =========================================================================
  return (
    <div
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onClick={() => {
        if (isPulledOut) onRetract();
      }}
      className="relative w-full h-full flex flex-col items-center justify-center touch-none select-none overflow-hidden"
    >
      {/* 桌面端左右切换微弱辅助按钮（未抽离时显示） */}
      {!isPulledOut && (
        <>
          <button
            type="button"
            aria-label="上一张卡片"
            onClick={(e) => {
              e.stopPropagation();
              stepPrev();
            }}
            disabled={activeIndex === 0}
            className="focus-ring hidden md:flex fixed left-[max(24px,calc(50%-440px))] top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full items-center justify-center bg-white/80 hover:bg-white hover:-translate-x-0.5 active:scale-95 border border-[#143c66]/15 text-[#143c66]/70 hover:text-[#143c66] shadow-[0_4px_16px_rgba(20,60,102,0.08)] disabled:opacity-25 disabled:pointer-events-none backdrop-blur-md transition-all duration-150 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            aria-label="下一张卡片"
            onClick={(e) => {
              e.stopPropagation();
              stepNext();
            }}
            disabled={activeIndex === count - 1}
            className="focus-ring hidden md:flex fixed right-[max(24px,calc(50%-440px))] top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full items-center justify-center bg-white/80 hover:bg-white hover:translate-x-0.5 active:scale-95 border border-[#143c66]/15 text-[#143c66]/70 hover:text-[#143c66] shadow-[0_4px_16px_rgba(20,60,102,0.08)] disabled:opacity-25 disabled:pointer-events-none backdrop-blur-md transition-all duration-150 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* 3D 卡夹容器 */}
      {/* =================================================================
       * 「卡夹」3D 底部铰链翻页卡夹（Rolodex 立体扇形卡夹）
       * - 整体 3/4 立体斜视角，清晰呈现右侧扇形叠层厚度与底部铰链开合
       * - 已翻过卡片 (offset < 0)：沿底边向前放倒层叠
       * - 当前选中卡片 (offset === 0)：居中挺立，点击后平滑向上抽离并正对镜头
       * - 未翻阅卡片 (offset > 0)：在后方以微小仰角紧密扇形排布
       * ================================================================= */}
        <div className="relative w-[min(90vw,640px)] aspect-[85/54] perspective-1600 preserve-3d">
          {/* 整个卡夹的 3/4 立体视角支架 */}
          <motion.div
            animate={{
              rotateY: isPulledOut ? 0 : -19,
              rotateX: isPulledOut ? 0 : 7,
              y: isPulledOut ? 0 : -6,
            }}
            transition={{ type: 'spring', stiffness: 210, damping: 26, mass: 0.9 }}
            onMouseEnter={() => onCardHoverChange?.(true)}
            onMouseLeave={() => onCardHoverChange?.(false)}
            className="relative w-full h-full preserve-3d"
          >
            {cards.map((card, idx) => {
              const isActive = idx === activeIndex;
              const offset = idx - activeIndex;
              const isFrontPulled = isActive && isPulledOut;

              let x = 0;
              let y = 0;
              let z = 0;
              let rotateX = 0;
              let rotateY = 0;
              let scale = 1;
              let opacity = 1;
              let zIndex = 60;

              if (isFrontPulled) {
                // 抽离态：平滑向上悬浮居中，正对镜头，确保在 3D Z 轴上完全位于最前方
                x = 0;
                y = -32;
                z = 260;
                rotateX = 0;
                rotateY = 0;
                scale = 1.06;
                opacity = 1;
                zIndex = 120;
              } else if (offset === 0) {
                // 当前立起的主卡
                const liveTilt = Math.max(-22, Math.min(18, -dragOffset.y * 0.14));
                x = 0;
                y = 0;
                z = 4;
                rotateX = liveTilt;
                scale = 1;
                opacity = 1;
                zIndex = 60;
              } else if (offset > 0) {
                // 后方未翻阅卡片：实心不透明，沿底边微微向后扇形展开，露出右侧金属厚度感
                const step = Math.min(offset, 9);
                x = step * 3.5;
                y = isPulledOut ? 38 - step * 1.5 : -step * 2.2;
                z = (isPulledOut ? -90 : 0) - step * 17;
                rotateX = 3 + step * 2.6;
                scale = 1 - step * 0.014;
                opacity = isPulledOut ? Math.max(0.16, 0.35 - step * 0.03) : 1;
                zIndex = 60 - step;
              } else {
                // 前方已翻过卡片：实心不透明，沿底边向前放倒形成 V 形开合卡夹
                const k = Math.abs(offset);
                const step = Math.min(k, 8);
                x = -step * 1.5;
                y = (isPulledOut ? 72 : 6) + step * 5.5;
                z = (isPulledOut ? -90 : 12) + step * 7;
                rotateX = -(66 + step * 2.3);
                scale = 0.99 - step * 0.01;
                opacity = isPulledOut ? Math.max(0.12, 0.28 - step * 0.025) : 1;
                zIndex = 55 - step;
              }

              return (
                <motion.div
                  key={card.id}
                  style={{
                    transformOrigin: isFrontPulled ? '50% 50%' : '50% 96%',
                    zIndex,
                  }}
                  initial={false}
                  animate={{
                    x,
                    y,
                    z,
                    rotateX,
                    rotateY,
                    scale,
                    opacity,
                  }}
                  transition={isFrontPulled ? PULLOUT_SPRING : PAGE_SPRING}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (didDragRef.current) return;
                    if (isActive) {
                      if (!isPulledOut) onPullOut();
                    } else if (!isPulledOut) {
                      onSelectIndex(idx);
                    } else {
                      onRetract();
                    }
                  }}
                  className="absolute inset-0 preserve-3d cursor-pointer"
                >
                  {isFrontPulled ? (
                    <motion.div
                      style={{
                        rotateX: orbitX,
                        rotateY: orbitY,
                        transformStyle: 'preserve-3d',
                      }}
                      onPointerDown={handleOrbitPointerDown}
                      onPointerMove={handleOrbitPointerMove}
                      onPointerUp={handleOrbitPointerUp}
                      onPointerCancel={handleOrbitPointerUp}
                      onPointerLeave={handleOrbitPointerLeave}
                      className={`w-full h-full preserve-3d touch-none select-none ${
                        isOrbitDragging ? 'cursor-grabbing' : 'cursor-grab'
                      }`}
                    >
                      <Card3D data={card} isFlipped={isFlipped} glareStyle={orbitGlareStyle} />
                    </motion.div>
                  ) : (
                    <Card3D
                      data={card}
                      isFlipped={false}
                      className={
                        !isActive && !isPulledOut
                          ? 'brightness-[0.86] hover:brightness-100 transition-[filter] duration-200'
                          : ''
                      }
                    />
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </div>

      {/* 单卡抽离后的半透明毛玻璃操作条：翻转 / 查看详情 / 收回 */}
      <div className="relative z-40 h-14 mt-7 flex items-center justify-center">
        <AnimatePresence>
          {isPulledOut && (
            <ActionBar
              isFlipped={isFlipped}
              onFlip={onFlip}
              onInspect={() => onInspect(activeIndex)}
              onRetract={onRetract}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
