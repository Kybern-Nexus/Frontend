import type { CSSProperties, ReactNode } from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export type Asset = { file: string; width: number; height: number };
export const brand = { ink: '#171A16', cream: '#F5F2E9', orange: '#DE7505', lime: '#E2E28D' };

export function rise(frame: number, fps: number, delay = 0) {
  return spring({ frame: Math.max(0, frame - delay), fps,
    config: { damping: 24, stiffness: 105, mass: 1 }, durationInFrames: 28 });
}

export function MaskedTitle({ children, delay = 0, color = brand.ink, size = 94, style }: {
  children: ReactNode; delay?: number; color?: string; size?: number; style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = rise(frame, fps, delay);
  return <div style={{ overflow: 'hidden', ...style }}>
    <div style={{ fontSize: size, fontWeight: 800, letterSpacing: '-.055em', lineHeight: 1.04,
      color, transform: 'translateY(' + (1 - progress) * 105 + '%)' }}>{children}</div>
  </div>;
}

export function Halftone({ color = brand.ink, style }: { color?: string; style?: CSSProperties }) {
  return <div style={{ position: 'absolute', pointerEvents: 'none',
    backgroundImage: 'radial-gradient(circle, ' + color + ' 1.8px, transparent 2.2px)',
    backgroundSize: '14px 14px', opacity: .14, ...style }}/>;
}

export function AssetLayer({ asset, width, x, y, delay = 0, angle = 0, radius = 0, zoom = 0,
  shadow = true }: {
  asset: Asset; width: number; x: number; y: number; delay?: number; angle?: number;
  radius?: number; zoom?: number; shadow?: boolean;
}) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const progress = rise(frame, fps, delay);
  const drift = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, zoom],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const height = width * asset.height / asset.width;
  return <div style={{ position: 'absolute', left: x, top: y, width, height,
    borderRadius: radius, overflow: 'hidden', opacity: progress,
    transform: 'translateY(' + (1-progress)*64 + 'px) rotate(' + angle*(1-progress*.15) + 'deg) scale(' + (.96 + .04*progress + drift) + ')',
    transformOrigin: 'center center',
    boxShadow: shadow ? '0 24px 60px rgba(23,26,22,.22)' : 'none' }}>
    <Img src={staticFile(asset.file)} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}/>
  </div>;
}

export function Kicker({ text, color = brand.ink, style }: { text: string; color?: string; style?: CSSProperties }) {
  return <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: '.15em',
    textTransform: 'uppercase', color, ...style }}>{text}</div>;
}

export function SceneWipe({ color }: { color: string }) {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: color,
    transform: 'translateX(' + (-100 * progress) + '%)' }}/>;
}
