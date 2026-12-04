import type { DeveloperStat } from './pcb';

export type ViewMode = 'flip' | 'deck' | 'grid';
export type CardVariant = 'developer' | 'supporter';

export interface CardDetailItem {
  label: string;
  value: string;
}

export interface CardItem {
  /** 唯一标识 */
  id: string;
  /** 卡片正面版式：开发者版 / 支持者版（背面统一保持 v1.1 黑金样式） */
  variant: CardVariant;
  /** 卡片编号，例如 "0001" */
  number: string;
  /** PCB 正面二维码下方序列号，例如 "UPC-DEV-001" */
  badgeNo: string;
  /** 卡片主标题（开发者姓名） */
  title: string;
  /** 英文名 */
  enName: string;
  /** 开发者 Handle，例如 "@linqi-dev" */
  handle: string;
  /** 简短说明文字（角色定位） */
  subtitle: string;
  /** 学院 / 年级 */
  department: string;
  /** 贡献年份区间 */
  period: string;
  /** 统一主题强调色（哑光黑 + 沉金 #E6BB53） */
  themeColor: string;
  /** 技术栈标签 */
  tags: string[];
  /** 3 项核心统计指标 */
  stats: [DeveloperStat, DeveloperStat, DeveloperStat];
  /** 核心贡献列表（最多 3 条） */
  contributions: string[];
  /** 圆形头像 URL 或 DataURL */
  avatarUrl?: string;
  /** 热力图与二维码确定性随机种子 */
  seed: number;
  /** 背面 / 详情字段列表 */
  details: CardDetailItem[];
}
