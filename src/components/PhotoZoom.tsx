// TASK-013 · PhotoZoom (REQ-035): pinch on touch, +/− buttons and scroll on laptop.

import { useRef, useState } from 'react';
import { t } from '../i18n';

type Props = { src: string; alt: string };

export function PhotoZoom({ src, alt }: Props) {
  const [scale, setScale] = useState(1);
  const pinchStart = useRef<{ dist: number; scale: number } | null>(null);

  function onTouchMove(e: React.TouchEvent) {
    if (e.touches.length !== 2) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    if (pinchStart.current === null) {
      pinchStart.current = { dist, scale };
      return;
    }
    const factor = dist / pinchStart.current.dist;
    setScale(clamp(pinchStart.current.scale * factor));
  }

  function onTouchEnd() {
    pinchStart.current = null;
  }

  return (
    <div
      className="photo-zoom"
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onWheel={(e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        setScale((s) => clamp(s * (e.deltaY < 0 ? 1.1 : 0.9)));
      }}
    >
      <img
        src={src}
        alt={alt}
        style={{ transform: `scale(${scale})`, touchAction: 'pinch-zoom' }}
        draggable={false}
      />
      <div className="photo-controls">
        <button onClick={() => setScale((s) => clamp(s / 1.25))} aria-label="zoom out">
          −
        </button>
        <button onClick={() => setScale(1)} aria-label="reset">
          {Math.round(scale * 100)}%
        </button>
        <button onClick={() => setScale((s) => clamp(s * 1.25))} aria-label="zoom in">
          +
        </button>
      </div>
    </div>
  );
}

function clamp(s: number) {
  return Math.min(5, Math.max(1, s));
}

export function photoZoomCss(h: number) {
  return { maxHeight: h };
}

export const zoomHint = () => t('msg.canYouRead');
