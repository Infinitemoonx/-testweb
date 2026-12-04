import React from 'react';
import { ArrowRight } from 'lucide-react';
import { UpcPocketMark } from '../SiteHeader';

const SOURCES = ['统一身份认证', '教务与培养方案', '校园卡与电费', 'OpenStreetMap 路网'];
const OUTPUTS = ['4×2 / 4×4 桌面组件', '离线课表与成绩', '双校区楼宇导览', '待办与番茄钟'];

export const HowItWorksSection: React.FC = () => {
  return (
    <section id="how" aria-labelledby="how-heading" className="py-12 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="max-w-[640px]">
          <p className="text-[13px] font-medium tracking-[0.04em] text-[#71717a] mb-3">
            工作原理
          </p>
          <h2
            id="how-heading"
            className="text-[30px] sm:text-[40px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#111112]"
          >
            一次登录，本地直连校园入口
          </h2>
          <p className="mt-4 text-[17px] leading-[1.65] text-[#4a4a50]">
            UPC Pocket 直接与学校教务与校园服务通信，所有课表与成绩缓存仅保存在你的设备本地，不经第三方中转服务器。
          </p>
        </div>

        {/* 3-column architectural flow diagram inspired by usemagpie.ai/zh/#how */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-[1fr_auto_1.15fr_auto_1fr] gap-4 lg:gap-5 items-center">
          {/* Left card: Campus data sources */}
          <div className="rounded-[16px] bg-white border border-[#e4e4e7] p-6">
            <p className="text-[13px] font-medium text-[#71717a] mb-1">校园数据源</p>
            <h3 className="text-[17px] font-semibold text-[#111112] mb-4">学校既有服务</h3>
            <div className="flex flex-wrap gap-2">
              {SOURCES.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center px-3 py-1.5 rounded-[8px] bg-[#fafafa] border border-[#e4e4e7] text-[13px] font-medium text-[#111112]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="hidden lg:flex items-center justify-center text-[#71717a]" aria-hidden="true">
            <ArrowRight className="w-5 h-5" />
          </div>

          {/* Center elevated hub */}
          <div className="rounded-[18px] bg-white border border-[#d4d4d8] p-7 shadow-[var(--shadow-card)] text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-[12px] bg-[#eef3f8] border border-[#dce3eb] mb-4">
              <UpcPocketMark className="w-7 h-7" />
            </div>
            <h3 className="text-[18px] font-semibold text-[#111112]">UPC Pocket 本地引擎</h3>
            <p className="mt-1.5 font-mono text-[13px] text-[#4a4a50]">
              HTTPS 直连学校域 · Room 本地加密缓存
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {['零云端转发', '优先读缓存', 'WorkManager 同步'].map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-[#f1f1f2] text-[12px] font-medium text-[#111112]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="hidden lg:flex items-center justify-center text-[#71717a]" aria-hidden="true">
            <ArrowRight className="w-5 h-5" />
          </div>

          {/* Right card: Pocket views */}
          <div className="rounded-[16px] bg-white border border-[#e4e4e7] p-6">
            <p className="text-[13px] font-medium text-[#71717a] mb-1">口袋视图</p>
            <h3 className="text-[17px] font-semibold text-[#111112] mb-4">随时触达的界面</h3>
            <div className="flex flex-wrap gap-2">
              {OUTPUTS.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center px-3 py-1.5 rounded-[8px] bg-[#fafafa] border border-[#e4e4e7] text-[13px] font-medium text-[#111112]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
