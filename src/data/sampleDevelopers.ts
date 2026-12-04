import type { DeveloperProfile } from '../types/pcb';

function makeStylizedAvatar(
  bg1: string,
  bg2: string,
  accent: string,
  initials: string
): string {
  const safeInitial = Array.from((initials || 'D').trim())[0] ?? 'D';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="512" height="512" fill="url(#g)"/>
    <g stroke="${accent}" stroke-opacity="0.22" stroke-width="4" fill="none">
      <circle cx="256" cy="256" r="210"/>
      <circle cx="256" cy="256" r="168" stroke-dasharray="14 10"/>
      <path d="M56 150 H130 L165 185 M456 362 H382 L347 327"/>
    </g>
    <circle cx="256" cy="196" r="68" fill="${accent}" fill-opacity="0.92"/>
    <path d="M126 420 C134 326 186 286 256 286 C326 286 378 326 386 420 Z" fill="${accent}" fill-opacity="0.88"/>
    <text x="256" y="218" text-anchor="middle" font-family="Inter, PingFang SC, Microsoft YaHei, sans-serif" font-size="60" font-weight="800" fill="${bg1}">${safeInitial}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_DEVELOPERS: DeveloperProfile[] = [
  {
    id: 'dev-001',
    badgeNo: 'UPC-DEV-001',
    name: 'dlam12138',
    enName: '',
    handle: '@dlam12138',
    role: '项目架构 · 课表组件与版本发布',
    department: 'UPC Pocket · 开发与资料贡献者',
    period: '2025 – 2026',
    tags: ['Arch', 'Schedule', 'Release'],
    stats: [
      { value: 'LEAD', label: 'ROLE' },
      { value: 'CORE', label: 'SCOPE' },
      { value: 'DEV', label: 'TRACK' },
    ],
    contributions: [
      '负责项目整体架构设计与校内校园服务模块接入',
      '开发实时课表解析引擎与多尺寸桌面小组件',
      '统筹应用版本维护更新与各平台构建发布',
    ],
    avatarUrl: makeStylizedAvatar('#0f2e50', '#143c66', '#ffffff', 'D'),
    seed: 1042,
  },
  {
    id: 'dev-002',
    badgeNo: 'UPC-DEV-002',
    name: 'Infinitemoonx',
    enName: '',
    handle: '@Infinitemoonx',
    role: '首页外观 · 石大主题与交互修复',
    department: 'UPC Pocket · 开发与资料贡献者',
    period: '2025 – 2026',
    tags: ['Theme', 'Home UI', 'Picker'],
    stats: [
      { value: 'UI/UX', label: 'ROLE' },
      { value: 'THEME', label: 'SCOPE' },
      { value: 'DEV', label: 'TRACK' },
    ],
    contributions: [
      '实现卡片拖动排序与首页自定义背景图能力',
      '设计并打磨石大专属主题与首页整体外观',
      '开发日期时间滚轮选择器并修复多处界面问题',
    ],
    avatarUrl: makeStylizedAvatar('#0f2e50', '#143c66', '#ffffff', 'I'),
    seed: 2089,
  },
  {
    id: 'dev-003',
    badgeNo: 'UPC-DEV-003',
    name: 'Seven-ninths',
    enName: '',
    handle: '@Seven-ninths',
    role: '校园地图 · 通讯录与轻量玻璃',
    department: 'UPC Pocket · 开发与资料贡献者',
    period: '2025 – 2026',
    tags: ['Map', 'Directory', 'Glass'],
    stats: [
      { value: 'MAP', label: 'ROLE' },
      { value: 'GLASS', label: 'SCOPE' },
      { value: 'DEV', label: 'TRACK' },
    ],
    contributions: [
      '构建双校区校园地图导览与楼宇路径导航',
      '整理校内各部门机构并实现校园通讯录检索',
      '参与设计并落地轻量玻璃视觉外观模式',
    ],
    avatarUrl: makeStylizedAvatar('#0f2e50', '#143c66', '#ffffff', 'S'),
    seed: 3177,
  },
];
