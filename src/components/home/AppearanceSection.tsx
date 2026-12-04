import React, { useRef, useState } from 'react';
import { MoveHorizontal, Palette, Layers, SunMoon, Image as ImageIcon } from 'lucide-react';

type ThemeId = 'upc' | 'glass' | 'm3' | 'settings';

interface ThemeShot {
  id: ThemeId;
  label: string;
  src: string;
  alt: string;
}

const THEME_SHOTS: ThemeShot[] = [
  {
    id: 'upc',
    label: '石油大学',
    src: './screenshots/theme-m3.jpg',
    alt: 'UPC Pocket 石油大学界面风格',
  },
  {
    id: 'glass',
    label: '轻量玻璃',
    src: './screenshots/theme-glass.jpg',
    alt: 'UPC Pocket 轻量玻璃界面风格',
  },
  {
    id: 'm3',
    label: 'Material 3',
    src: './screenshots/theme-upc.jpg',
    alt: 'UPC Pocket Material 3 界面风格',
  },
  {
    id: 'settings',
    label: '外观设置',
    src: './screenshots/theme-appearance.jpg',
    alt: 'UPC Pocket 外观设置页：界面风格、深浅色、自定义背景与配色',
  },
];

const COLOR_PRESETS = [
  { name: '跟随壁纸', colors: ['#2c556e', '#a9d3e8', '#466191'] },
  { name: '紫', colors: ['#5b5285', '#dad2f3', '#7a5266'] },
  { name: '蓝', colors: ['#3e5684', '#cfd9f2', '#645479'] },
  { name: '青', colors: ['#235b5e', '#b6e6ea', '#4c6582'] },
  { name: '绿', colors: ['#445f40', '#cde6be', '#49635f'] },
  { name: '琥珀', colors: ['#86552f', '#f4d9c3', '#5f613f'] },
  { name: '玫红', colors: ['#7d4456', '#f2cfd9', '#6e5243'] },
  { name: '石墨', colors: ['#2f566a', '#bcd8e4', '#4e5d7a'] },
  { name: '取色卡', colors: ['#3f5d96', '#cbd9f4', '#635375'] },
];

export const AppearanceSection: React.FC = () => {
  const [leftId, setLeftId] = useState<ThemeId>('upc');
  const [rightId, setRightId] = useState<ThemeId>('glass');
  const [split, setSplit] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  const leftShot = THEME_SHOTS.find((s) => s.id === leftId) ?? THEME_SHOTS[0];
  const rightShot = THEME_SHOTS.find((s) => s.id === rightId) ?? THEME_SHOTS[1];

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(8, Math.min(92, pct)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplit((s) => Math.max(8, s - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplit((s) => Math.min(92, s + 5));
    }
  };

  return (
    <section id="appearance" aria-labelledby="appearance-heading" className="py-12 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="max-w-[660px]">
          <p className="text-[13px] font-medium tracking-[0.04em] text-[#71717a] mb-3">
            外观与主题
          </p>
          <h2
            id="appearance-heading"
            className="text-[30px] sm:text-[40px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#111112]"
          >
            三种界面风格
          </h2>
          <p className="mt-4 text-[17px] leading-[1.65] text-[#4a4a50]">
            从「石油大学」「Material 3」到「轻量玻璃」，支持深浅色切换、自定义背景与多套配色方案。在下方选择任意两组界面，左右拖动白线即可直观查看细节差异。
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Draggable white-line split comparison stage */}
          <div className="lg:col-span-6 rounded-[20px] bg-[#edf1f5] border border-[#dce3eb] p-5 sm:p-7 flex flex-col items-center gap-5">
            {/* Left / Right selector row */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-[12px] bg-white/90 border border-[#e4e4e7] p-2.5">
                <span className="block text-[11px] font-medium text-[#71717a] mb-1.5 px-1">
                  白线左侧
                </span>
                <div className="flex flex-wrap gap-1">
                  {THEME_SHOTS.map((item) => {
                    const active = item.id === leftId;
                    return (
                      <button
                        key={`left-${item.id}`}
                        type="button"
                        onClick={() => setLeftId(item.id)}
                        className={`px-2.5 py-1 rounded-[7px] text-[12px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#143c66] text-white'
                            : 'bg-[#f4f4f5] text-[#4a4a50] hover:text-[#111112]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-[12px] bg-white/90 border border-[#e4e4e7] p-2.5">
                <span className="block text-[11px] font-medium text-[#71717a] mb-1.5 px-1">
                  白线右侧
                </span>
                <div className="flex flex-wrap gap-1">
                  {THEME_SHOTS.map((item) => {
                    const active = item.id === rightId;
                    return (
                      <button
                        key={`right-${item.id}`}
                        type="button"
                        onClick={() => setRightId(item.id)}
                        className={`px-2.5 py-1 rounded-[7px] text-[12px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#143c66] text-white'
                            : 'bg-[#f4f4f5] text-[#4a4a50] hover:text-[#111112]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Draggable comparison phone frame */}
            <div
              ref={stageRef}
              role="slider"
              tabIndex={0}
              aria-label="左右拖动白线对比两组界面外观"
              aria-valuemin={8}
              aria-valuemax={92}
              aria-valuenow={Math.round(split)}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleKeyDown}
              className={`relative h-[480px] sm:h-[540px] aspect-[489/1024] rounded-[24px] bg-[#f4f6f8] border border-[#d4d4d8] shadow-[var(--shadow-card)] overflow-hidden select-none touch-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-ew-resize'
              }`}
            >
              {/* Right layer (underneath, full box) */}
              <img
                src={rightShot.src}
                alt={rightShot.alt}
                draggable={false}
                className="absolute inset-0 w-full h-full object-contain object-top bg-[#f4f6f8] pointer-events-none"
              />

              {/* Left layer (clipped to split%) */}
              <img
                src={leftShot.src}
                alt={leftShot.alt}
                draggable={false}
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
                className="absolute inset-0 w-full h-full object-contain object-top bg-[#f4f6f8] pointer-events-none"
              />

              {/* Corner labels */}
              <span className="pointer-events-none absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-[#111112]/75 text-white text-[11px] font-medium backdrop-blur-sm">
                {leftShot.label}
              </span>
              <span className="pointer-events-none absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full bg-[#111112]/75 text-white text-[11px] font-medium backdrop-blur-sm">
                {rightShot.label}
              </span>

              {/* Draggable vertical white line + handle */}
              <div
                aria-hidden="true"
                style={{ left: `${split}%` }}
                className="pointer-events-none absolute inset-y-0 -translate-x-1/2 z-20 flex flex-col items-center justify-center"
              >
                <div className="w-[2px] flex-1 bg-white shadow-[0_0_10px_rgba(17,17,18,0.35)]" />
                <div className="w-9 h-9 rounded-full bg-white border border-[#d4d4d8] shadow-[0_4px_14px_rgba(17,17,18,0.22)] flex items-center justify-center text-[#111112] shrink-0">
                  <MoveHorizontal className="w-4 h-4" />
                </div>
                <div className="w-[2px] flex-1 bg-white shadow-[0_0_10px_rgba(17,17,18,0.35)]" />
              </div>
            </div>

            <p className="text-[12px] text-[#4a4a50]">
              按住白色分隔线左右拖动（或使用方向键）对比「{leftShot.label}」与「{rightShot.label}」
            </p>
          </div>

          {/* Right: Structured Appearance Guide referencing image 4 */}
          <div className="lg:col-span-6 space-y-4">
            {/* Card 1: 界面风格 */}
            <div className="rounded-[16px] bg-white border border-[#e4e4e7] p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-8 h-8 rounded-[8px] bg-[#eef3f8] border border-[#dce3eb] flex items-center justify-center">
                  <Layers className="w-4 h-4 text-[#143c66]" />
                </span>
                <h3 className="text-[17px] font-semibold text-[#111112]">三种界面风格</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[13px]">
                <div className="rounded-[10px] bg-[#fafafa] border border-[#e4e4e7] p-3">
                  <div className="font-semibold text-[#111112]">石油大学</div>
                  <p className="mt-1 text-[#4a4a50] leading-[1.5]">
                    石大蓝主色调与低饱和浅灰卡片，沉稳清晰。
                  </p>
                </div>
                <div className="rounded-[10px] bg-[#fafafa] border border-[#e4e4e7] p-3">
                  <div className="font-semibold text-[#111112]">Material 3</div>
                  <p className="mt-1 text-[#4a4a50] leading-[1.5]">
                    标准 Material You 纯白卡片与高对比圆角胶囊。
                  </p>
                </div>
                <div className="rounded-[10px] bg-[#fafafa] border border-[#e4e4e7] p-3">
                  <div className="font-semibold text-[#111112]">轻量玻璃</div>
                  <p className="mt-1 text-[#4a4a50] leading-[1.5]">
                    通透毛玻璃层次、环形图标按钮与悬浮胶囊底栏。
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: 深浅色 + 自定义背景 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-[16px] bg-white border border-[#e4e4e7] p-5">
                <div className="flex items-center gap-2 mb-2.5">
                  <SunMoon className="w-4 h-4 text-[#143c66]" />
                  <h3 className="text-[16px] font-semibold text-[#111112]">深浅色模式</h3>
                </div>
                <p className="text-[14px] text-[#4a4a50] leading-[1.6]">
                  支持 <strong className="font-medium text-[#111112]">跟随系统</strong>、<strong className="font-medium text-[#111112]">浅色</strong> 与 <strong className="font-medium text-[#111112]">深色</strong> 三档切换，夜间看课表不刺眼。
                </p>
              </div>

              <div className="rounded-[16px] bg-white border border-[#e4e4e7] p-5">
                <div className="flex items-center gap-2 mb-2.5">
                  <ImageIcon className="w-4 h-4 text-[#143c66]" />
                  <h3 className="text-[16px] font-semibold text-[#111112]">双层自定义背景</h3>
                </div>
                <p className="text-[14px] text-[#4a4a50] leading-[1.6]">
                  支持分别上传 <strong className="font-medium text-[#111112]">全局通用背景</strong> 与 <strong className="font-medium text-[#111112]">校园卡余额卡片背景</strong>，互不干扰。
                </p>
              </div>
            </div>

            {/* Card 3: 配色方案 (from image 4) */}
            <div className="rounded-[16px] bg-white border border-[#e4e4e7] p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-[8px] bg-[#eef3f8] border border-[#dce3eb] flex items-center justify-center">
                    <Palette className="w-4 h-4 text-[#143c66]" />
                  </span>
                  <h3 className="text-[17px] font-semibold text-[#111112]">九套主题配色</h3>
                </div>
                <span className="text-[12px] text-[#71717a]">支持动态取色卡</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {COLOR_PRESETS.map((preset) => (
                  <div
                    key={preset.name}
                    className="flex items-center gap-2.5 rounded-[10px] bg-[#fafafa] border border-[#e4e4e7] px-3 py-2"
                  >
                    <span className="inline-flex items-center -space-x-1.5 shrink-0" aria-hidden="true">
                      {preset.colors.map((c, idx) => (
                        <span
                          key={idx}
                          className="w-4 h-4 rounded-full border border-white"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </span>
                    <span className="text-[13px] font-medium text-[#111112] truncate">
                      {preset.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
