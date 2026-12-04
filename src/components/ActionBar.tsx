import React from 'react';
import { motion } from 'framer-motion';
import { RotateCw, Maximize2, CornerDownLeft } from 'lucide-react';

interface ActionBarProps {
  isFlipped: boolean;
  onFlip: () => void;
  onInspect: () => void;
  onRetract: () => void;
}

export const ActionBar: React.FC<ActionBarProps> = ({
  isFlipped,
  onFlip,
  onInspect,
  onRetract,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className="flex items-center justify-center gap-2.5 sm:gap-3"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onFlip}
        className="focus-ring group inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium text-[#143c66] bg-white/85 hover:bg-white hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] backdrop-blur-xl border border-[#143c66]/15 shadow-[0_6px_20px_rgba(20,60,102,0.08)] transition-all duration-150 cursor-pointer"
      >
        <RotateCw
          className={`w-3.5 h-3.5 text-[#143c66]/75 transition-transform duration-300 ${
            isFlipped ? 'rotate-180' : ''
          }`}
        />
        <span>翻转</span>
      </button>

      <button
        type="button"
        onClick={onInspect}
        className="focus-ring inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium text-white bg-[#143c66] hover:bg-[#1a4d82] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] border border-[#143c66] shadow-[0_8px_24px_rgba(20,60,102,0.2)] transition-all duration-150 cursor-pointer"
      >
        <Maximize2 className="w-3.5 h-3.5 text-white" />
        <span>查看详情</span>
      </button>

      <button
        type="button"
        onClick={onRetract}
        className="focus-ring inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium text-[#143c66]/75 hover:text-[#143c66] bg-white/80 hover:bg-white hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] backdrop-blur-xl border border-[#143c66]/12 shadow-[0_6px_20px_rgba(20,60,102,0.06)] transition-all duration-150 cursor-pointer"
      >
        <CornerDownLeft className="w-3.5 h-3.5 text-[#143c66]/65" />
        <span>收回</span>
      </button>
    </motion.div>
  );
};
