import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Compass, GraduationCap } from 'lucide-react';

type FeatureKey = 'schedule' | 'rooms' | 'grades';

interface FeatureTab {
  id: FeatureKey;
  label: string;
  icon: React.ReactNode;
  title: string;
  summary: string;
  bullets: string[];
}

const FEATURE_TABS: FeatureTab[] = [
  {
    id: 'schedule',
    label: '课表与培养方案',
    icon: <CalendarDays className="w-4 h-4" />,
    title: '离线课表与桌面组件，内置 247 个公开培养方案',
    summary:
      '打开课表与翻周优先读取本机缓存；服务页提供免登录「公开培养方案」，收录 2024–2026 级 247 个专业条目与官方 PDF 原文。',
    bullets: [
      '提供今日课表、4×2「今明课表」与 4×4「本周课表」桌面小组件',
      '支持在培养方案中设置目标并对比本机已同步成绩的学分进度',
      '支持个人日程、本机待办截止提醒与番茄钟专注统计',
    ],
  },
  {
    id: 'rooms',
    label: '校园生活与地图',
    icon: <Compass className="w-4 h-4" />,
    title: '校园卡、电费、空教室、图书馆座位与双校区导览',
    summary:
      '日常高频查询集中在一处，并内置唐岛湾、古镇口双校区步行/骑行路线预览与卓越教学楼 A/B 区离线平面图。',
    bullets: [
      '查校园卡余额与消费流水、跳转微信充值，及两校区宿舍电量',
      '快速筛选空闲教室与图书馆座位，接入石光与 e 站通办事指南',
      '支持古镇口卓越楼房号离线检索、部门通讯录与公开师资名录',
    ],
  },
  {
    id: 'grades',
    label: '只读教务与成绩',
    icon: <GraduationCap className="w-4 h-4" />,
    title: 'v2.2.0 新增八类只读教务查询，成绩学分清晰汇总',
    summary:
      '直连学校教务服务，集中查看成绩与学分总览、考试安排与八类只读教务信息，所有账号凭据均加密保存在本地设备。',
    bullets: [
      '分类统计必修、选修与公选学分完成进度（以学校教务结论为准）',
      '同步考场时间、教学楼与座位号，离线亦可随时核对',
      '首页「校园账户」集中展示余额、电量、本月支出与待办，支持隐藏数值',
    ],
  },
];

export const FeaturesShowcaseSection: React.FC = () => {
  const [active, setActive] = useState<FeatureKey>('schedule');
  const current = FEATURE_TABS.find((t) => t.id === active) ?? FEATURE_TABS[0];

  return (
    <section id="features" aria-labelledby="features-heading" className="py-12 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[580px]">
            <p className="text-[13px] font-medium tracking-[0.04em] text-[#71717a] mb-3">
              核心功能
            </p>
            <h2
              id="features-heading"
              className="text-[30px] sm:text-[38px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#111112]"
            >
              覆盖校园日常，打开即用
            </h2>
          </div>

          {/* Click-only segmented tab control */}
          <div
            role="tablist"
            aria-label="核心功能切换"
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-[12px] bg-[#f1f1f2] border border-[#e4e4e7] shrink-0"
          >
            {FEATURE_TABS.map((tab) => {
              const isSelected = tab.id === active;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setActive(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] text-[14px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer select-none ${
                    isSelected ? 'text-[#111112]' : 'text-[#4a4a50] hover:text-[#111112]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="features-active-tab"
                      className="absolute inset-0 rounded-[8px] bg-white border border-[#e4e4e7] shadow-[0_1px_2px_rgba(17,17,18,0.06)]"
                      transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {tab.icon}
                    <span>{tab.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Stage Card */}
        <div className="mt-8 rounded-[18px] bg-white border border-[#e4e4e7] shadow-[var(--shadow-card)] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left narrative panel */}
            <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#e4e4e7]">
              <div>
                <h3 className="text-[22px] font-semibold leading-[1.3] text-[#111112]">
                  {current.title}
                </h3>
                <p className="mt-3 text-[16px] leading-[1.65] text-[#4a4a50]">{current.summary}</p>

                <ul className="mt-6 divide-y divide-[#e4e4e7] border-t border-[#e4e4e7]">
                  {current.bullets.map((line) => (
                    <li
                      key={line}
                      className="py-3.5 text-[15px] leading-[1.5] text-[#111112] flex items-start gap-2.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#143c66] mt-2 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right live preview panel */}
            <div className="lg:col-span-7 bg-[#fafafa] p-6 sm:p-8 min-h-[460px] flex items-center justify-center">
              {active === 'schedule' && (
                <div className="h-[430px] sm:h-[460px] aspect-[556/1024] rounded-[20px] bg-white border border-[#d4d4d8] shadow-[var(--shadow-card)] overflow-hidden">
                  <img
                    src="./screenshots/feature-schedule.jpg"
                    alt="UPC Pocket 周课表界面截图：显示高等数学、数据结构、大学物理与工程伦理课程"
                    draggable={false}
                    className="w-full h-full object-cover object-top block select-none"
                  />
                </div>
              )}
              {active === 'rooms' && (
                <div className="h-[430px] sm:h-[460px] aspect-[475/1024] rounded-[20px] bg-white border border-[#d4d4d8] shadow-[var(--shadow-card)] overflow-hidden">
                  <img
                    src="./screenshots/feature-map.jpg"
                    alt="UPC Pocket 校园地图界面截图：唐岛湾与古镇口校区楼宇导航"
                    draggable={false}
                    className="w-full h-full object-cover object-top block select-none"
                  />
                </div>
              )}
              {active === 'grades' && <GradesPreview />}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const GradesPreview: React.FC = () => {
  const exams = [
    { course: '数据结构与算法', credit: '4.0', score: '94', gpa: '4.0', seat: '南教 308 · 14 号' },
    { course: '计算机网络原理', credit: '3.5', score: '91', gpa: '4.0', seat: '讲堂群 102 · 27 号' },
    { course: '操作系统', credit: '3.5', score: '88', gpa: '3.7', seat: '逸夫楼 206 · 09 号' },
  ];

  return (
    <div className="w-full rounded-[12px] bg-white border border-[#e4e4e7] overflow-hidden">
      <div className="px-4 py-3.5 border-b border-[#e4e4e7] flex items-center justify-between bg-[#fafafa]">
        <div>
          <div className="text-[12px] text-[#71717a]">本学期加权平均绩点</div>
          <div className="font-mono text-[24px] font-semibold text-[#111112] tabular-nums leading-tight mt-0.5">
            3.92
          </div>
        </div>
        <div className="text-right">
          <div className="text-[12px] text-[#71717a]">已修学分</div>
          <div className="font-mono text-[16px] font-semibold text-[#143c66] tabular-nums mt-0.5">
            24.5 / 26.0
          </div>
        </div>
      </div>
      <div className="divide-y divide-[#f1f1f2]">
        {exams.map((e) => (
          <div key={e.course} className="px-4 py-3 flex items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-semibold text-[#111112]">{e.course}</div>
              <div className="text-[12px] text-[#71717a] mt-0.5">{e.seat}</div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <span className="text-[14px] font-semibold text-[#111112]">{e.score}</span>
              <span className="ml-2 text-[12px] text-[#4a4a50]">GPA {e.gpa}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
