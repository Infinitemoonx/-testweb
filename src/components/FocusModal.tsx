import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { Compass, PencilLine, RotateCw, X } from 'lucide-react';
import type { CardItem } from '../types/card';
import { Card3D } from './Card3D';

interface FocusModalProps {
  card: CardItem;
  initialFlipped?: boolean;
  isEditorOpen?: boolean;
  onOpenEditor: () => void;
  onCloseEditor: () => void;
  onClose: () => void;
}

const TILT_SPRING = { stiffness: 220, damping: 24, mass: 0.6 };

/**
 * 独立查看模式（单卡聚焦）
 * - 严格遵守简洁平滑的位移与缩放过渡动画（无花哨特效）
 * - 支持鼠标按住拖拽进行 3D 倾斜旋转，并随指针位置叠加柔和的高光反光
 * - 支持按钮或双击切换正反面；点击空白处或按 ESC 退出
 */
export const FocusModal: React.FC<FocusModalProps> = ({
  card,
  initialFlipped = false,
  isEditorOpen = false,
  onOpenEditor,
  onCloseEditor,
  onClose,
}) => {
  const [isFlipped, setIsFlipped] = useState(initialFlipped);
  const [isDragging, setIsDragging] = useState(false);
  const [isRotated, setIsRotated] = useState(false);
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const cardBoxRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; baseX: number; baseY: number } | null>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, TILT_SPRING);
  const rotateY = useSpring(rawRotateY, TILT_SPRING);

  // ESC 键退出聚焦模式（当右侧编辑抽屉开启时不抢占快捷键）
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditorOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === ' ' || e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isEditorOpen]);

  const updateGlareFromEvent = (clientX: number, clientY: number, strong: boolean) => {
    const el = cardBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const py = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    setGlare({ x: px, y: py, opacity: strong ? 1 : 0.72 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      baseX: rawRotateX.get(),
      baseY: rawRotateY.get(),
    };
    updateGlareFromEvent(e.clientX, e.clientY, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateGlareFromEvent(e.clientX, e.clientY, isDragging);

    if (isDragging && dragOriginRef.current) {
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      const nextY = dragOriginRef.current.baseY + dx * 0.45;
      const nextX = Math.max(-65, Math.min(65, dragOriginRef.current.baseX - dy * 0.35));
      rawRotateY.set(nextY);
      rawRotateX.set(nextX);
      if (Math.abs(nextX) > 1 || Math.abs(nextY) > 1) {
        setIsRotated(true);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const handlePointerLeave = () => {
    if (!isDragging) {
      setGlare((prev) => ({ ...prev, opacity: 0 }));
    }
  };

  const handleResetView = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    setIsRotated(false);
  };

  const glareStyle: React.CSSProperties = {
    opacity: glare.opacity,
    background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 34%, transparent 68%)`,
    mixBlendMode: 'screen',
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`查看卡片 ${card.title}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      onClick={() => {
        if (isEditorOpen) onCloseEditor();
        else onClose();
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-5 py-10 bg-white/70 backdrop-blur-xl"
    >
      {/* 居中微弱主题柔光 */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(20,60,102,0.08) 0%, rgba(255,255,255,0) 64%)',
        }}
      />

      {/* 卡片主体：简洁平滑的位移与缩放动画 */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0, x: isEditorOpen ? -180 : 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 14 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex flex-col items-center w-full max-w-[560px]"
      >
        {/* 3D 倾斜旋转交互容器 */}
        <div className="w-full perspective-2000">
          <motion.div
            ref={cardBoxRef}
            style={{
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setIsFlipped((prev) => !prev);
            }}
            className={`w-full touch-none select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <Card3D data={card} isFlipped={isFlipped} glareStyle={glareStyle} />
          </motion.div>
        </div>

        {/* 底部控制条：翻转、重置视角、编辑与退出 */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            className="focus-ring inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium text-[#143c66] bg-white/85 hover:bg-white hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] backdrop-blur-xl border border-[#143c66]/15 shadow-[0_6px_20px_rgba(20,60,102,0.08)] transition-all duration-150 cursor-pointer"
          >
            <RotateCw
              className={`w-3.5 h-3.5 transition-transform duration-300 ${
                isFlipped ? 'rotate-180' : ''
              }`}
            />
            <span>{isFlipped ? '查看正面' : '翻转背面'}</span>
          </button>

          {isRotated && (
            <button
              type="button"
              onClick={handleResetView}
              className="focus-ring inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium text-[#143c66] bg-white/85 hover:bg-white hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] backdrop-blur-xl border border-[#143c66]/15 shadow-[0_6px_20px_rgba(20,60,102,0.08)] transition-all duration-150 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#143c66]" />
              <span>重置视角</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsFlipped(false);
              onOpenEditor();
            }}
            className="focus-ring inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium text-white bg-[#143c66] hover:bg-[#1a4d82] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] border border-[#143c66] shadow-[0_8px_24px_rgba(20,60,102,0.2)] transition-all duration-150 cursor-pointer"
          >
            <PencilLine className="w-3.5 h-3.5 text-white" />
            <span>编辑信息</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onCloseEditor();
              onClose();
            }}
            className="focus-ring inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium text-[#143c66]/75 hover:text-[#143c66] bg-white/80 hover:bg-white hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] backdrop-blur-xl border border-[#143c66]/12 shadow-[0_6px_20px_rgba(20,60,102,0.06)] transition-all duration-150 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>关闭</span>
          </button>
        </div>

        {/* 简洁交互说明 */}
        <p className="mt-3 text-[11px] text-[#143c66]/55 tracking-wide select-none text-center">
          按住拖拽可自由 3D 旋转视角 · 双击卡片翻转 · 点击空白处或按 ESC 退出
        </p>
      </motion.div>
    </motion.div>
  );
};
