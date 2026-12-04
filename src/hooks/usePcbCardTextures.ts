import { useEffect, useState } from 'react';
import type { CardItem } from '../types/card';
import {
  renderPcbBackTexture,
  renderPcbFrontTexture,
} from '../pcb/PcbCardTextureRenderer';

export function usePcbFrontTexture(card: CardItem): string | null {
  const [frontUrl, setFrontUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    renderPcbFrontTexture(card)
      .then((url) => {
        if (active) setFrontUrl(url);
      })
      .catch((err) => {
        console.error('[usePcbFrontTexture] render failed:', err);
      });
    return () => {
      active = false;
    };
  }, [card]);

  return frontUrl;
}

export function usePcbBackTexture(): string | null {
  const [backUrl, setBackUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    renderPcbBackTexture()
      .then((url) => {
        if (active) setBackUrl(url);
      })
      .catch((err) => {
        console.error('[usePcbBackTexture] render failed:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  return backUrl;
}
