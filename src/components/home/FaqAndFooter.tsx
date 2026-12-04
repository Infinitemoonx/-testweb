import React from 'react';
import { UpcPocketMark } from '../SiteHeader';

interface FaqAndFooterProps {
  onOpenCardsTab: () => void;
}

const FAQS = [
  {
    q: '教务账号和密码会上传到第三方服务器吗？',
    a: '不会。所有账密均加密保存在本机，课表、成绩与校园卡等校园查询均由设备直接连接学校官方服务，不经过第三方服务器。',
  },
  {
    q: '唐岛湾校区与古镇口校区都支持吗？',
    a: '两个校区均已完整适配。支持唐岛湾与古镇口地点搜索、步行/骑行路线预览、古镇口宿舍电量网页查询及卓越教学楼 A/B 区离线平面图。',
  },
  {
    q: '旧版可以覆盖升级到 v2.2.0 吗？',
    a: '已安装 2.0.4–2.1.1 可直接覆盖升级，或在「首页 → 设置 → 关于 UPC Pocket → 更新」内检测升级；2.0.3 旧版可与新版并存使用。',
  },
  {
    q: 'iPhone 和 Android 12 以下的手机能用吗？',
    a: '可以。Android 12 以下机型可使用社区维护的「低版本安卓兼容版」（已适配 Android 9）；iPhone 用户可前往独立项目 UPCPocket-iOS 获取。',
  },
];

export const FaqAndFooter: React.FC<FaqAndFooterProps> = ({ onOpenCardsTab }) => {
  return (
    <>
      {/* Open FAQ section (all answers open in full, no accordion) */}
      <section id="faq" aria-labelledby="faq-heading" className="py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="max-w-[600px]">
            <p className="text-[13px] font-medium tracking-[0.04em] text-[#71717a] mb-3">
              常见问题
            </p>
            <h2
              id="faq-heading"
              className="text-[30px] sm:text-[38px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#111112]"
            >
              使用前你可能关心的事
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 border-t border-[#e4e4e7] pt-8">
            {FAQS.map((item) => (
              <div key={item.q}>
                <h3 className="text-[17px] font-semibold text-[#111112] leading-[1.4]">
                  {item.q}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.68] text-[#4a4a50]">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Minimal hairline footer */}
      <footer className="border-t border-[#e4e4e7] bg-[#fafafa] py-10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2.5">
              <UpcPocketMark className="w-5 h-5" />
              <span className="text-[15px] font-semibold text-[#111112]">UPC Pocket</span>
            </div>

            <nav aria-label="页脚导航" className="flex flex-wrap items-center gap-6 text-[14px]">
              <a
                href="https://github.com/dlam12138/UPCPocket"
                target="_blank"
                rel="noreferrer"
                className="nav-link-underline"
              >
                GitHub 仓库
              </a>
              <a
                href="https://github.com/dlam12138/UPCPocket/blob/main/docs/USER-GUIDE.md"
                target="_blank"
                rel="noreferrer"
                className="nav-link-underline"
              >
                用户手册
              </a>
              <a
                href="https://github.com/dlam12138/UPCPocket/blob/main/docs/PRIVACY.md"
                target="_blank"
                rel="noreferrer"
                className="nav-link-underline"
              >
                隐私说明
              </a>
              <a
                href="https://github.com/dlam12138/UPCPocket/blob/main/docs/CONTRIBUTORS.md"
                target="_blank"
                rel="noreferrer"
                className="nav-link-underline"
              >
                贡献者名单
              </a>
              <button
                type="button"
                onClick={onOpenCardsTab}
                className="nav-link-underline cursor-pointer bg-transparent border-0 p-0 text-[14px]"
              >
                3D 纪念卡
              </button>
            </nav>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] text-[#71717a] pt-4 border-t border-[#e4e4e7]">
            <p>© 2026 UPC Pocket · 基于 ZZUPocket 演进 · MIT License</p>
            <p>非学校官方发布客户端 · 地图数据 © OpenStreetMap contributors (ODbL 1.0)</p>
          </div>
        </div>
      </footer>
    </>
  );
};
