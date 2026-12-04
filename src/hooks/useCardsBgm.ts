import { useCallback, useEffect, useRef, useState } from 'react';

const BGM_SRC = `${import.meta.env.BASE_URL}audio/cards-bgm.mp3`;
const DEFAULT_BGM_VOLUME = 0.45;

/**
 * 管理 3D 纪念卡页面的背景音乐播放与开关状态：
 * - 默认保持开启（isBgmEnabled = true）
 * - 仅在 active === true（位于 3D 纪念卡页）且开关开启时循环播放
 * - 若因浏览器自动播放策略被拦截，则在用户首次交互时自动恢复播放
 */
export function useCardsBgm(active: boolean) {
  const [isBgmEnabled, setIsBgmEnabled] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const getOrCreateAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio(BGM_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = DEFAULT_BGM_VOLUME;
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  useEffect(() => {
    const audio = getOrCreateAudio();
    let cleanupUnlock: (() => void) | null = null;

    if (active && isBgmEnabled) {
      const tryPlay = () => {
        audio.play().catch(() => {
          if (cleanupUnlock) return;
          const onFirstInteraction = () => {
            cleanupUnlock?.();
            cleanupUnlock = null;
            if (active && isBgmEnabled) {
              audio.play().catch(() => {});
            }
          };
          window.addEventListener('pointerdown', onFirstInteraction, { once: true, passive: true });
          window.addEventListener('keydown', onFirstInteraction, { once: true, passive: true });
          cleanupUnlock = () => {
            window.removeEventListener('pointerdown', onFirstInteraction);
            window.removeEventListener('keydown', onFirstInteraction);
          };
        });
      };
      tryPlay();
    } else {
      audio.pause();
    }

    return () => {
      cleanupUnlock?.();
      cleanupUnlock = null;
    };
  }, [active, isBgmEnabled, getOrCreateAudio]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  const toggleBgm = useCallback(() => {
    setIsBgmEnabled((prev) => {
      const next = !prev;
      const audio = getOrCreateAudio();
      if (next && active) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
      return next;
    });
  }, [active, getOrCreateAudio]);

  return {
    isBgmEnabled,
    toggleBgm,
  };
}
