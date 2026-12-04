import React from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Upload, X } from 'lucide-react';
import type { CardItem } from '../types/card';
import { makeUnifiedGoldAvatar } from '../data/mockCards';

interface EditCardDrawerProps {
  card: CardItem;
  onChange: (updated: CardItem) => void;
  onResetCard: () => void;
  onClose: () => void;
}

export const EditCardDrawer: React.FC<EditCardDrawerProps> = ({
  card,
  onChange,
  onResetCard,
  onClose,
}) => {
  const updateField = <K extends keyof CardItem>(key: K, value: CardItem[K]) => {
    onChange({ ...card, [key]: value });
  };

  const handleStatChange = (idx: 0 | 1 | 2, part: 'value' | 'label', val: string) => {
    const nextStats: CardItem['stats'] = [
      { ...card.stats[0] },
      { ...card.stats[1] },
      { ...card.stats[2] },
    ];
    nextStats[idx][part] = val;
    updateField('stats', nextStats);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('avatarUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleNameChange = (nextName: string) => {
    const prevDefault = makeUnifiedGoldAvatar(card.title);
    const shouldRefreshSvgAvatar = !card.avatarUrl || card.avatarUrl === prevDefault;
    onChange({
      ...card,
      title: nextName,
      avatarUrl: shouldRefreshSvgAvatar ? makeUnifiedGoldAvatar(nextName) : card.avatarUrl,
    });
  };

  return (
    <motion.aside
      aria-label="编辑卡片正面开发人员信息"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed top-0 right-0 bottom-0 z-[60] w-full max-w-[380px] bg-white/95 backdrop-blur-2xl border-l border-[#143c66]/12 shadow-[-16px_0_48px_rgba(20,60,102,0.12)] flex flex-col text-[#143c66]"
    >
      {/* 顶栏 */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#143c66]/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#143c66] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#143c66] truncate">
              编辑正面资料 · {card.title || '未命名'}
            </h2>
            <p className="font-mono text-[10px] text-[#143c66]/55 tracking-wider uppercase">
              NO. {card.number} · 实时同步深蓝 PCB
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetCard}
            title="恢复默认资料"
            className="p-1.5 rounded-full text-[#143c66]/60 hover:text-[#143c66] hover:bg-[#143c66]/[0.07] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="关闭编辑面板"
            className="p-1.5 rounded-full text-[#143c66]/60 hover:text-[#143c66] hover:bg-[#143c66]/[0.07] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 表单主体 */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-5 py-4 space-y-4 text-xs">
        {/* 正面版式切换：开发者版 / 支持者版 */}
        <div className="space-y-1.5">
          <span className="text-[11px] text-[#143c66]/70 font-medium block">正面卡片版式</span>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#143c66]/[0.05] border border-[#143c66]/10">
            {(
              [
                { id: 'developer', label: '开发者版' },
                { id: 'supporter', label: '支持者版' },
              ] as const
            ).map((opt) => {
              const active = card.variant === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('variant', opt.id)}
                  className={`py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#143c66] text-white'
                      : 'text-[#143c66]/65 hover:text-[#143c66]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 姓名 & 英文名 */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-[11px] text-[#143c66]/70">姓名</span>
            <input
              type="text"
              value={card.title}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="例如：dlam12138"
              className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[11px] text-[#143c66]/70">英文名</span>
            <input
              type="text"
              value={card.enName}
              onChange={(e) => updateField('enName', e.target.value)}
              placeholder="LIN QI"
              className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] font-mono placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
            />
          </label>
        </div>

        {/* Handle & 编号 */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-[11px] text-[#143c66]/70">Handle</span>
            <input
              type="text"
              value={card.handle}
              onChange={(e) => updateField('handle', e.target.value)}
              placeholder="@linqi-dev"
              className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] font-mono placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[11px] text-[#143c66]/70">PCB 序列编号</span>
            <input
              type="text"
              value={card.badgeNo}
              onChange={(e) => updateField('badgeNo', e.target.value)}
              placeholder="UPC-DEV-001"
              className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] font-mono placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
            />
          </label>
        </div>

        {/* 角色定位 */}
        <label className="block space-y-1.5">
          <span className="text-[11px] text-[#143c66]/70">角色定位</span>
          <input
            type="text"
            value={card.subtitle}
            onChange={(e) => updateField('subtitle', e.target.value)}
            placeholder="前端架构 · 3D 图形开发"
            className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
          />
        </label>

        {/* 学院年级 & 周期 */}
        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2 block space-y-1.5">
            <span className="text-[11px] text-[#143c66]/70">学院 / 年级</span>
            <input
              type="text"
              value={card.department}
              onChange={(e) => updateField('department', e.target.value)}
              placeholder="计算机科学与技术学院 · 2023 级"
              className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[11px] text-[#143c66]/70">周期</span>
            <input
              type="text"
              value={card.period}
              onChange={(e) => updateField('period', e.target.value)}
              placeholder="2025 – 2026"
              className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] font-mono placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
            />
          </label>
        </div>

        {/* 技术栈 / 身份徽章 */}
        <label className="block space-y-1.5">
          <span className="text-[11px] text-[#143c66]/70">
            {card.variant === 'supporter'
              ? '支持者徽章标签（逗号分隔，最多 4 个）'
              : '技术栈标签（逗号分隔，最多 4 个）'}
          </span>
          <input
            type="text"
            value={card.tags.join(', ')}
            onChange={(e) =>
              updateField(
                'tags',
                e.target.value
                  .split(/[,，]/)
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 4)
              )
            }
            placeholder="TypeScript, Three.js, WebGL"
            className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] font-mono placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors"
          />
        </label>

        {/* 3 项核心指标 / 典藏铭牌信息 */}
        <div className="space-y-1.5">
          <span className="text-[11px] text-[#143c66]/70 block">
            {card.variant === 'supporter' ? '典藏铭牌信息' : '核心数据指标'}
          </span>
          <div className={`grid gap-2 ${card.variant === 'supporter' ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {([0, 1, 2] as const)
              .filter((idx) =>
                card.variant === 'supporter'
                  ? card.stats[idx].label.trim().toUpperCase() !== 'SINCE'
                  : true
              )
              .map((idx) => (
              <div
                key={idx}
                className="p-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/12 space-y-1.5"
              >
                <input
                  type="text"
                  aria-label={`指标 ${idx + 1} 数值`}
                  value={card.stats[idx].value}
                  onChange={(e) => handleStatChange(idx, 'value', e.target.value)}
                  className="w-full bg-transparent text-center font-mono font-semibold text-sm text-[#143c66] focus:outline-none border-b border-[#143c66]/12 pb-1"
                />
                <input
                  type="text"
                  aria-label={`指标 ${idx + 1} 标签`}
                  value={card.stats[idx].label}
                  onChange={(e) => handleStatChange(idx, 'label', e.target.value)}
                  className="w-full bg-transparent text-center font-mono text-[10px] text-[#143c66]/70 uppercase focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 核心贡献 / 致谢寄语 */}
        <label className="block space-y-1.5">
          <span className="text-[11px] text-[#143c66]/70">
            {card.variant === 'supporter'
              ? '致谢寄语（每行 1 条，最多 3 条）'
              : '核心贡献（每行 1 条，最多 3 条）'}
          </span>
          <textarea
            rows={4}
            value={card.contributions.join('\n')}
            onChange={(e) =>
              updateField(
                'contributions',
                e.target.value.split('\n').slice(0, 3)
              )
            }
            placeholder="每行一条说明…"
            className="w-full px-3 py-2 rounded-lg bg-[#143c66]/[0.03] border border-[#143c66]/15 text-[#143c66] leading-relaxed placeholder:text-[#143c66]/35 focus:outline-none focus:border-[#143c66] transition-colors resize-none"
          />
        </label>

        {/* 头像上传与恢复默认 */}
        <div className="space-y-2 pt-1">
          <span className="text-[11px] text-[#143c66]/70 block">圆形头像</span>
          <div className="flex items-center gap-2.5">
            <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#143c66] hover:bg-[#1a4d82] border border-[#143c66] text-white font-medium cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>上传本地头像…</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={handleAvatarUpload}
              />
            </label>
            <button
              type="button"
              onClick={() => updateField('avatarUrl', makeUnifiedGoldAvatar(card.title))}
              className="px-3 py-2 rounded-lg bg-[#143c66]/[0.05] hover:bg-[#143c66]/[0.1] border border-[#143c66]/15 text-[#143c66] cursor-pointer transition-colors"
            >
              默认头像
            </button>
          </div>
        </div>
      </div>
    </motion.aside>
  );
};
