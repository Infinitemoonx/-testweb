import React from 'react';
import type { CardItem } from '../types/card';
import { usePcbBackTexture } from '../hooks/usePcbCardTextures';
import { UNIFIED_PCB_PALETTE } from '../pcb/PcbCardTextureRenderer';

export interface CardBackProps {
  data: CardItem;
}

/**
 * 卡片背面插槽组件 (<CardBack data={item} />)
 * 统一采用深蓝 + 白色配色（#143c66 / #ffffff），展示 v1.1 背面校徽、校名、校训与 CUID 框。
 */
export const CardBack: React.FC<CardBackProps> = ({ data }) => {
  const backUrl = usePcbBackTexture();

  return (
    <div
      className="relative w-full h-full rounded-[14px] overflow-hidden select-none border border-white/[0.14] shadow-[0_24px_60px_rgba(0,0,0,0.68)]"
      style={{ backgroundColor: UNIFIED_PCB_PALETTE.maskColor }}
    >
      {backUrl ? (
        <img
          src={backUrl}
          alt={`UPC 开发者卡片背面 No. ${data.number}`}
          draggable={false}
          className="w-full h-full object-cover block pointer-events-none"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-zinc-500">
            LOADING BACKSIDE…
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/[0.12]" />
    </div>
  );
};
