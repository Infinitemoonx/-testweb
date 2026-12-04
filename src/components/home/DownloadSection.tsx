import React from 'react';
import { ArrowUpRight, Download, ShieldCheck, Smartphone, TabletSmartphone } from 'lucide-react';
import { UpcPocketMark } from '../SiteHeader';

const RELEASES = {
  latestTag: 'v2.2.0',
  latestDate: '2026-12-04',
  apkName: 'UPC-Pocket-2.2.0.apk',
  apkSize: '9.47 MB',
  githubApk: 'https://github.com/dlam12138/UPCPocket/releases/download/v2.2.0/UPC-Pocket-2.2.0.apk',
  mirrorApk:
    'https://gh-proxy.org/https://github.com/dlam12138/UPCPocket/releases/download/v2.2.0/UPC-Pocket-2.2.0.apk',
  releasePage: 'https://github.com/dlam12138/UPCPocket/releases/tag/v2.2.0',
  noticePage: 'https://github.com/dlam12138/UPCPocket/blob/main/docs/releases/2.2.0-notice.md',
  shaPage: 'https://github.com/dlam12138/UPCPocket/releases/download/v2.2.0/SHA256SUMS.txt',
  lowAndroidRepo: 'https://github.com/SPV233e6/UPCPocket-LowAndroid-Compat',
  iosRepo: 'https://github.com/UPC-Open-Dev/UPCPocket-iOS',
  legacy203Apk:
    'https://gh-proxy.org/https://github.com/dlam12138/UPCPocket/releases/download/v2.0.3/UPC-Pocket-2.0.3.apk',
};

export const DownloadSection: React.FC = () => {
  return (
    <section id="download" aria-labelledby="download-heading" className="py-12 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Centered emblem + headline */}
        <div className="text-center max-w-[640px] mx-auto">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-[18px] bg-white border border-[#e4e4e7] shadow-[var(--shadow-card)] mb-6">
            <UpcPocketMark className="w-9 h-9" />
          </div>

          <h2
            id="download-heading"
            className="text-[32px] sm:text-[42px] font-semibold leading-[1.1] tracking-[-0.025em] text-[#111112]"
          >
            下载 UPC Pocket
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-[#4a4a50]">
            最新正式版 <span className="font-mono font-medium text-[#111112]">{RELEASES.latestTag}</span>（{RELEASES.latestDate} 发布），支持 2.0.4–2.1.1 直接覆盖升级。
          </p>
        </div>

        {/* 3-column verified platform cards */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Android 12+ Primary Release */}
          <div className="upc-card-lift rounded-[16px] bg-white border border-[#143c66]/25 p-6 flex flex-col justify-between gap-6 shadow-[var(--shadow-card)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-[9px] bg-[#eef3f8] border border-[#dce3eb] flex items-center justify-center shrink-0">
                    <TabletSmartphone className="w-5 h-5 text-[#143c66]" />
                  </span>
                  <h3 className="text-[17px] font-semibold text-[#111112] whitespace-nowrap">
                    Android 12+
                  </h3>
                </div>
                <span className="font-mono text-[12px] font-medium text-white bg-[#143c66] px-2.5 py-0.5 rounded-[6px] tabular-nums shrink-0">
                  {RELEASES.latestTag}
                </span>
              </div>

              <p className="mt-4 text-[14px] leading-[1.6] text-[#4a4a50]">
                官方主版本，基于 Kotlin 与 Jetpack Compose 构建。含八类只读教务查询与离线培养方案。
              </p>
              <p className="mt-2 font-mono text-[12px] text-[#71717a] tabular-nums">
                {RELEASES.apkName} · {RELEASES.apkSize}
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={RELEASES.mirrorApk}
                target="_blank"
                rel="noreferrer"
                className="upc-btn upc-btn--primary w-full"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>国内加速下载 APK</span>
              </a>
              <div className="flex items-center justify-center gap-4 text-[12px] text-[#4a4a50]">
                <a
                  href={RELEASES.githubApk}
                  target="_blank"
                  rel="noreferrer"
                  className="nav-link-underline"
                >
                  GitHub 直链
                </a>
                <span className="text-[#d4d4d8]">·</span>
                <a
                  href={RELEASES.shaPage}
                  target="_blank"
                  rel="noreferrer"
                  className="nav-link-underline inline-flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>SHA-256 校验</span>
                </a>
              </div>
            </div>
          </div>

          {/* Card 2: Android 9 Low-version Compat */}
          <div className="upc-card-lift rounded-[16px] bg-white border border-[#e4e4e7] p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-[9px] bg-[#eef3f8] border border-[#dce3eb] flex items-center justify-center shrink-0">
                    <TabletSmartphone className="w-5 h-5 text-[#143c66]" />
                  </span>
                  <h3 className="text-[17px] font-semibold text-[#111112] whitespace-nowrap">
                    Android 9 兼容版
                  </h3>
                </div>
                <span className="font-mono text-[12px] font-medium text-[#4a4a50] bg-[#f4f4f5] px-2 py-0.5 rounded-[6px] shrink-0">
                  社区维护
                </span>
              </div>

              <p className="mt-4 text-[14px] leading-[1.6] text-[#4a4a50]">
                面向 Android 12 以下低版本安卓机型的社区兼容分支（SPV233e6 维护），已适配 Android 9。
              </p>
              <p className="mt-2 font-mono text-[12px] text-[#71717a]">
                UPCPocket-LowAndroid-Compat
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={RELEASES.lowAndroidRepo}
                target="_blank"
                rel="noreferrer"
                className="upc-btn upc-btn--secondary w-full"
              >
                <span>前往兼容版仓库</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </a>
              <div className="text-center font-mono text-[12px] text-[#71717a]">
                Android 9 – 11 设备适用
              </div>
            </div>
          </div>

          {/* Card 3: iOS Independent Project */}
          <div className="upc-card-lift rounded-[16px] bg-white border border-[#e4e4e7] p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-[9px] bg-[#eef3f8] border border-[#dce3eb] flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5 text-[#143c66]" />
                  </span>
                  <h3 className="text-[17px] font-semibold text-[#111112] whitespace-nowrap">
                    iOS 版
                  </h3>
                </div>
                <span className="font-mono text-[12px] font-medium text-[#4a4a50] bg-[#f4f4f5] px-2 py-0.5 rounded-[6px] shrink-0">
                  独立项目
                </span>
              </div>

              <p className="mt-4 text-[14px] leading-[1.6] text-[#4a4a50]">
                iOS 端由独立开源仓库维护，主仓库不再保留旧静态网页版，安装与更新请前往 iOS 仓库查看说明。
              </p>
              <p className="mt-2 font-mono text-[12px] text-[#71717a]">
                UPC-Open-Dev/UPCPocket-iOS
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={RELEASES.iosRepo}
                target="_blank"
                rel="noreferrer"
                className="upc-btn upc-btn--secondary w-full"
              >
                <span>前往 iOS 项目仓库</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </a>
              <div className="text-center font-mono text-[12px] text-[#71717a]">
                iPhone / iPad 独立维护
              </div>
            </div>
          </div>
        </div>

        {/* Release notes & legacy coexistence bar */}
        <div className="mt-6 rounded-[12px] bg-[#f4f4f5] border border-[#e4e4e7] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-[#4a4a50]">
          <div>
            已安装 <code className="font-mono text-[#111112]">2.0.4–2.1.1</code> 可覆盖升级或应用内检查更新；<code className="font-mono text-[#111112]">2.0.3</code> 旧版可与新版并存。
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0 font-medium">
            <a
              href={RELEASES.noticePage}
              target="_blank"
              rel="noreferrer"
              className="nav-link-underline text-[#111112]"
            >
              2.2.0 更新公告
            </a>
            <a
              href={RELEASES.releasePage}
              target="_blank"
              rel="noreferrer"
              className="nav-link-underline text-[#111112]"
            >
              全部版本文件
            </a>
            <a
              href={RELEASES.legacy203Apk}
              target="_blank"
              rel="noreferrer"
              className="nav-link-underline text-[#111112]"
            >
              2.0.3 旧版下载
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
