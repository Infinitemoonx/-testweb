# UPC PCB 纪念卡片独立样式库 (`cards-library/`)

本目录将网站中的**两种卡片样式**与**共享双面 PCB 渲染管线**独立归档保存，方便后续项目维护、复刻或单独迁移。

## 目录结构

```text
cards-library/
├── README.md                          # 本维护说明文档
├── shared/                            # 双样式共享的 PCB 合成与 3D 翻转外壳
│   ├── card-types.ts                  # 卡片数据结构（CardItem / CardVariant）
│   ├── pcb-types.ts                   # EasyEDA Pro 场景与 DeveloperProfile 类型
│   ├── geometryUtils.ts               # PCB 矢量路径解析与 Canvas 绘制工具
│   ├── PcbCardTextureRenderer.ts      # 哑光黑 + 沉金双面贴图合成管线
│   ├── Card3D.tsx                     # 双面 3D 翻转容器（preserve-3d / backface-hidden）
│   ├── CardFront.tsx                  # 正面展示组件插槽
│   └── CardBack.tsx                   # 背面展示组件插槽（统一 v1.1 黑金校徽/校训背面）
├── developer-card/                    # 样式一：开发者卡片（正面）
│   ├── DevCardRenderer.ts             # 开发者版正面绘制逻辑（指标 + 贡献 + 16W 热力图 + QR）
│   └── sample-developer.json          # 开发者卡片示例数据结构（No. 0001）
└── supporter-card/                    # 样式二：非开发者支持者卡片（正面）
    ├── SupporterCardRenderer.ts       # 支持者版正面绘制逻辑（致谢证书 + 感恩波形 + 八芒星印章）
    └── sample-supporter.json          # 支持者卡片示例数据结构（No. 0011）
```

## 两种样式差异说明

1. **统一工艺与共享背面**
   - 两种样式均采用 **85 × 54 mm** 标准板框比例与统一的**深蓝阻焊（`#143c66`）+ 白色（`#ffffff` / `#e8f0f8`）**视觉规范。
   - 正面均保留 `v1.1` 右上角 UPC 校名校徽与右下角雕塑线稿；背面共享同一套 `v1.1` 背面设计（`CUID` 框、圆形校徽、`中国石油大学(华东)`、`惟真惟實`、底部 `U` 标识及 `MARK3` 定位点）。
2. **开发者版 (`variant: "developer"`)**
   - 顶栏标识：`DEVELOPER CARD // CORE TEAM`
   - 核心区：`CONTRIBUTION & METRICS`（3 项代码指标 + 3 条核心贡献 + `ACTIVITY MATRIX · 16W` 28×4 热力图矩阵）
   - 右上区：`VERIFIED DEV` U 型应用标识 + `3V3 / TX / RX / GND` 边指
3. **支持者版 (`variant: "supporter"`)**
   - 顶栏标识：`SUPPORTER CARD // COMMUNITY BACKER`
   - 核心区：`CERTIFICATE OF APPRECIATION`（3 项典藏铭牌信息 + 3 条致谢寄语 + `SUPPORTER EDITION · GRATITUDE CIRCUIT` 对称感恩波形）
   - 右上区：`OFFICIAL BACKER` U 型应用标识 + `SUP / UPC / V1.1 / 2025` 边指

## 后续维护提示

- 修改**开发者版**正面排版：编辑 `src/pcb/DevCardRenderer.ts` 后同步更新 `cards-library/developer-card/DevCardRenderer.ts`。
- 修改**支持者版**正面排版：编辑 `src/pcb/SupporterCardRenderer.ts` 后同步更新 `cards-library/supporter-card/SupporterCardRenderer.ts`。
- 迁移到新项目时，只需复制 `cards-library/` 内的渲染器与 `public/data/pcb-scene.json` 底板文件即可独立运行。
