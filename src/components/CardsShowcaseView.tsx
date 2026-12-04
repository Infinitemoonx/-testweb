import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { MOCK_CARDS, UNIFIED_GOLD_COLOR } from '../data/mockCards';
import type { CardItem, ViewMode } from '../types/card';
import { BottomStatusBar } from './BottomStatusBar';
import { CardStage } from './CardStage';
import { FocusModal } from './FocusModal';
import { EditCardDrawer } from './EditCardDrawer';

const STORAGE_KEY = 'upc_dev_cards_v4';

function loadInitialCards(): CardItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return MOCK_CARDS;
    const parsed = JSON.parse(raw) as CardItem[];
    if (Array.isArray(parsed) && parsed.length === MOCK_CARDS.length) {
      return parsed.map((item, idx) => {
        const defaultCard = MOCK_CARDS[idx];
        const shouldMigrateAvatar =
          typeof item.avatarUrl === 'string' &&
          item.avatarUrl.startsWith('data:image/svg+xml') &&
          item.avatarUrl.includes('e6bb53');
        return {
          ...item,
          variant: item.variant ?? defaultCard.variant ?? 'developer',
          themeColor: UNIFIED_GOLD_COLOR,
          avatarUrl: shouldMigrateAvatar ? defaultCard.avatarUrl : item.avatarUrl,
        };
      });
    }
  } catch {
    // ignore storage errors
  }
  return MOCK_CARDS;
}

interface CardsShowcaseViewProps {
  mode: ViewMode;
  isEditorOpen: boolean;
  onOpenEditor: () => void;
  onCloseEditor: () => void;
}

export const CardsShowcaseView: React.FC<CardsShowcaseViewProps> = ({
  mode,
  isEditorOpen,
  onOpenEditor,
  onCloseEditor,
}) => {
  const [cards, setCards] = useState<CardItem[]>(loadInitialCards);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPulledOut, setIsPulledOut] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [isCardHovered, setIsCardHovered] = useState(false);

  const isBgBlurred = isCardHovered || isPulledOut || focusedIndex !== null;

  const wheelLockRef = useRef(0);
  const wheelAccumRef = useRef(0);

  const activeCard = cards[activeIndex];
  const focusedCard = focusedIndex !== null ? cards[focusedIndex] : null;
  const editingIndex = focusedIndex !== null ? focusedIndex : activeIndex;
  const editingCard = cards[editingIndex];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
    } catch {
      // ignore quota errors
    }
  }, [cards]);

  // 切换视图模式时，自动收回抽离状态并重置翻转
  useEffect(() => {
    setIsPulledOut(false);
    setIsFlipped(false);
    setIsCardHovered(false);
  }, [mode]);

  const handleSelectIndex = useCallback((nextIdx: number) => {
    setActiveIndex(nextIdx);
    setIsFlipped(false);
  }, []);

  const handlePullOut = useCallback(() => {
    setIsPulledOut(true);
  }, []);

  const handleRetract = useCallback(() => {
    setIsPulledOut(false);
    setIsFlipped(false);
  }, []);

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleInspect = useCallback((idx: number) => {
    setActiveIndex(idx);
    setFocusedIndex(idx);
  }, []);

  const handleCloseFocus = useCallback(() => {
    setFocusedIndex(null);
  }, []);

  const handleOpenEditorInternal = useCallback(() => {
    setIsFlipped(false);
    onOpenEditor();
  }, [onOpenEditor]);

  const handleUpdateEditingCard = useCallback(
    (updated: CardItem) => {
      setCards((prev) =>
        prev.map((item, idx) =>
          idx === editingIndex ? { ...updated, themeColor: UNIFIED_GOLD_COLOR } : item
        )
      );
    },
    [editingIndex]
  );

  const handleResetEditingCard = useCallback(() => {
    const defaultItem = MOCK_CARDS[editingIndex];
    if (!defaultItem) return;
    setCards((prev) =>
      prev.map((item, idx) => (idx === editingIndex ? defaultItem : item))
    );
  }, [editingIndex]);

  // 鼠标滚轮翻页（仅在 3D 纪念卡页挂载时生效）
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (mode === 'grid' || focusedIndex !== null || isPulledOut || isEditorOpen) return;

      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 4) return;

      const now = Date.now();
      if (now - wheelLockRef.current < 260) return;

      wheelAccumRef.current += delta;
      if (Math.abs(wheelAccumRef.current) < 34) return;

      const dir = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      wheelLockRef.current = now;

      setActiveIndex((prev) => Math.max(0, Math.min(cards.length - 1, prev + dir)));
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [mode, focusedIndex, isPulledOut, isEditorOpen, cards.length]);

  // 键盘方向键导航与快捷键支持
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditorOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          onCloseEditor();
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (focusedIndex !== null) return;

      if (e.key === 'Escape' && isPulledOut) {
        e.preventDefault();
        handleRetract();
        return;
      }

      if (mode === 'grid') return;

      if (!isPulledOut) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveIndex((prev) => Math.min(cards.length - 1, prev + 1));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveIndex((prev) => Math.max(0, prev - 1));
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setIsPulledOut(true);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, isPulledOut, focusedIndex, isEditorOpen, cards.length, handleRetract, onCloseEditor]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-white text-[#143c66]">
      {/* 白色背景层 + 中心学校 Logo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 bg-white transition-[filter,transform] duration-500 ease-out will-change-[filter,transform] ${
          isBgBlurred ? 'blur-[14px] scale-[1.03]' : 'blur-0 scale-100'
        }`}
      >
        <div className="absolute inset-0 stage-grid-bg" />
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <img
            src="./upc-logo.jpg"
            alt=""
            draggable={false}
            className="w-[min(86vw,780px)] max-h-[82vh] object-contain opacity-[0.14] mix-blend-multiply select-none"
          />
        </div>
      </div>

      {/* 顶部致谢标语 */}
      <div className="pointer-events-none fixed top-[78px] inset-x-0 z-20 flex justify-center px-5">
        <p className="italic text-[15px] sm:text-[17px] font-normal tracking-wide text-[#143c66]/80">
          感谢每位同学的贡献
        </p>
      </div>

      {/* 3D 卡片主舞台 */}
      <main id="main-content" className="relative z-10 w-full h-full pt-12">
        <CardStage
          cards={cards}
          mode={mode}
          activeIndex={activeIndex}
          isPulledOut={isPulledOut}
          isFlipped={isFlipped}
          onSelectIndex={handleSelectIndex}
          onPullOut={handlePullOut}
          onFlip={handleFlip}
          onInspect={handleInspect}
          onRetract={handleRetract}
          onCardHoverChange={setIsCardHovered}
        />
      </main>

      {/* 底部居中状态栏 */}
      <BottomStatusBar
        cards={cards}
        card={activeCard}
        index={activeIndex}
        total={cards.length}
        mode={mode}
        isPulledOut={isPulledOut}
        onSelectIndex={handleSelectIndex}
      />

      {/* 独立查看模式（单卡聚焦） */}
      <AnimatePresence>
        {focusedCard && (
          <FocusModal
            key={focusedCard.id}
            card={focusedCard}
            initialFlipped={isPulledOut && isFlipped}
            isEditorOpen={isEditorOpen}
            onOpenEditor={handleOpenEditorInternal}
            onCloseEditor={onCloseEditor}
            onClose={handleCloseFocus}
          />
        )}
      </AnimatePresence>

      {/* 右侧开发人员信息实时编辑抽屉 */}
      <AnimatePresence>
        {isEditorOpen && editingCard && (
          <EditCardDrawer
            card={editingCard}
            onChange={handleUpdateEditingCard}
            onResetCard={handleResetEditingCard}
            onClose={onCloseEditor}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
