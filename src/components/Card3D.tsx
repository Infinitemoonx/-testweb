import React from 'react';
import { motion } from 'framer-motion';
import type { CardItem } from '../types/card';
import { CardFront } from './CardFront';
import { CardBack } from './CardBack';

export interface Card3DProps {
  data: CardItem;
  isFlipped: boolean;
  className?: string;
  /** 可选的高光反光叠加层（用于独立聚焦模式） */
  glareStyle?: React.CSSProperties;
}

const FLIP_SPRING = {
  type: 'spring' as const,
  stiffness: 240,
  damping: 26,
  mass: 0.9,
};

/**
 * 3D 双面卡片翻转容器
 * - 使用 transform-style: preserve-3d 维持正反两面空间关系
 * - 正反面均开启 backface-visibility: hidden
 * - 内置 <CardFront data={item} /> 与 <CardBack data={item} /> 插槽
 */
export const Card3D: React.FC<Card3DProps> = ({
  data,
  isFlipped,
  className = '',
  glareStyle,
}) => {
  return (
    <motion.div
      className={`relative w-full aspect-[85/54] preserve-3d ${className}`}
      animate={{ rotateY: isFlipped ? 180 : 0 }}
      transition={FLIP_SPRING}
    >
      {/* 正面 */}
      <div className="absolute inset-0 backface-hidden rounded-[14px]">
        <CardFront data={data} />
        {glareStyle && (
          <div
            className="pointer-events-none absolute inset-0 rounded-[14px] transition-opacity duration-200"
            style={glareStyle}
          />
        )}
      </div>

      {/* 背面 */}
      <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-[14px]">
        <CardBack data={data} />
        {glareStyle && (
          <div
            className="pointer-events-none absolute inset-0 rounded-[14px] transition-opacity duration-200"
            style={glareStyle}
          />
        )}
      </div>
    </motion.div>
  );
};
