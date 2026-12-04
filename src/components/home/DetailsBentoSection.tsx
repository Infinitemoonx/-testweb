import React from 'react';

const DETAILS = [
  {
    title: '离线课表与公开培养方案',
    body: '课表打开与翻周优先读取本机缓存；免登录「公开培养方案」收录 2024–2026 级 247 个专业条目与官方 PDF。',
    tag: 'Room 本地缓存',
  },
  {
    title: '六类桌面小组件矩阵',
    body: '提供今日课表、4×2「今明课表」、4×4「本周课表」、校园卡、电量和待办小组件，桌面长按即可添加。',
    tag: '2×2 / 4×2 / 4×4',
  },
  {
    title: '账密加密仅留在本机',
    body: '学校账号与密码加密保存在本机，校园查询直连对应学校服务；「校园账户」卡片支持一键隐藏概览数值。',
    tag: 'HTTPS 直连',
  },
  {
    title: '唐岛湾与古镇口双校区',
    body: '基于 OpenStreetMap 数据预览步行与骑行路线，内置古镇口卓越教学楼 A/B 区平面图离线房号搜索。',
    tag: 'ODbL 1.0 路网',
  },
  {
    title: '覆盖低版本安卓与 iOS',
    body: '主版面向 Android 12+（Kotlin / Jetpack Compose）；社区另提供 Android 9 兼容版与独立 UPCPocket-iOS 项目。',
    tag: 'Android 9+ / iOS',
  },
  {
    title: '完整开源与校验可查',
    body: '基于 ZZUPocket 演进并保留 MIT 许可证，每次发布均附带 SHA256SUMS.txt 校验文件与签名更新清单。',
    tag: 'MIT · SHA-256',
  },
];

export const DetailsBentoSection: React.FC = () => {
  return (
    <section id="details" aria-labelledby="details-heading" className="py-12 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="max-w-[620px]">
          <p className="text-[13px] font-medium tracking-[0.04em] text-[#71717a] mb-3">
            设计细节
          </p>
          <h2
            id="details-heading"
            className="text-[30px] sm:text-[40px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#111112]"
          >
            安静、轻量，只在需要时出现
          </h2>
          <p className="mt-4 text-[17px] leading-[1.65] text-[#4a4a50]">
            去掉校园应用常见的冗杂模块，把注意力留给每天真正会点开的功能。
          </p>
        </div>

        {/* 3×2 hairline-divided Bento grid */}
        <div className="mt-10 rounded-[16px] border border-[#e4e4e7] bg-[#e4e4e7] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[1px] overflow-hidden">
          {DETAILS.map((item) => (
            <div key={item.title} className="bg-white p-7 flex flex-col justify-between gap-5">
              <div>
                <h3 className="text-[17px] font-semibold text-[#111112] leading-[1.35]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#4a4a50]">{item.body}</p>
              </div>
              <div>
                <code className="inline-block px-2.5 py-1 rounded-[6px] bg-[#f4f4f5] border border-[#e4e4e7] text-[12px] font-medium text-[#111112]">
                  {item.tag}
                </code>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
