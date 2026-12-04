import React from 'react';
import type { CardItem } from '../types/card';
import { usePcbFrontTexture } from '../hooks/usePcbCardTextures';
import { UNIFIED_PCB_PALETTE } from '../pcb/PcbCardTextureRenderer';

export interface CardFrontProps {
  data: CardItem;
}

/**
 * 卡片正面插槽组件 (<CardFront data={item} />)
 * 统一采用深蓝 + 白色配色（#143c66 / #ffffff），结合 v1.1 校徽/雕塑丝印与
 * 可实时编辑的开发者卡片正面排版。
 */
export const CardFront: React.FC<CardFrontProps> = ({ data }) => {
  const frontUrl = usePcbFrontTexture(data);

  return (
    <div
      className="relative w-full h-full rounded-[14px] overflow-hidden select-none border border-[#143c66]/20 shadow-[0_20px_48px_rgba(20,60,102,0.22)]"
      style={{ backgroundColor: UNIFIED_PCB_PALETTE.maskColor }}
    >
      {frontUrl ? (
        <img
          src={frontUrl}
          alt={`UPC 开发者卡片正面 ${data.title}`}
          draggable={false}
          className="w-full h-full object-cover block pointer-events-none"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 text-zinc-400">
            <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            <span className="font-mono text-[10px] tracking-[0.18em] uppercase opacity-70">
              RENDERING DEV CARD…
            </span>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/[0.12]" />
    </div>
  );
};
