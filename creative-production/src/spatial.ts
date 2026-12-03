// Deterministic 2.5D camera: screen-space projection with depth-dependent parallax.
export type Point = { x: number; y: number };
export type Camera = Point & { zoom: number };
export type CameraKey = Camera & { frame: number };
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 24;
export const FRAMES = 480;

export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const smooth = (t: number) => { const x = clamp01(t); return x*x*x*(x*(x*6-15)+10); };
export const mix = (a: number, b: number, t: number) => a + (b-a)*t;

export const journeyTrack: readonly CameraKey[] = [
  { frame: 0, x: -110, y: 960, zoom: .94 },
  { frame: 26, x: 0, y: 960, zoom: 1 },
  { frame: 78, x: 0, y: 960, zoom: 1.025 },
  { frame: 111, x: 0, y: 1260, zoom: 1.26 },
  { frame: 148, x: 1380, y: 960, zoom: 1 },
  { frame: 196, x: 1380, y: 960, zoom: 1.025 },
  { frame: 225, x: 1380, y: 1090, zoom: 1.16 },
  { frame: 262, x: 2760, y: 960, zoom: 1 },
  { frame: 320, x: 2760, y: 960, zoom: 1.025 },
  { frame: 348, x: 2760, y: 790, zoom: 1.18 },
  { frame: 385, x: 4140, y: 960, zoom: 1 },
  { frame: FRAMES-1, x: 4140, y: 960, zoom: 1.02 },
];

export function cameraAt(frame: number, track: readonly CameraKey[] = journeyTrack): Camera {
  if (!track.length || !Number.isFinite(frame)) throw new Error('Invalid camera track or frame');
  if (frame <= track[0].frame) return { x: track[0].x, y: track[0].y, zoom: track[0].zoom };
  for (let i=1; i<track.length; i++) {
    const a = track[i-1], b = track[i];
    if (b.frame <= a.frame) throw new Error('Camera keyframes must be increasing');
    if (frame <= b.frame) {
      const t = smooth((frame-a.frame)/(b.frame-a.frame));
      return { x: mix(a.x,b.x,t), y: mix(a.y,b.y,t), zoom: mix(a.zoom,b.zoom,t) };
    }
  }
  const last = track[track.length-1];
  return { x: last.x, y: last.y, zoom: last.zoom };
}

export function project(point: Point, depth: number, camera: Camera, lens = 1400) {
  if (![point.x, point.y, depth, camera.x, camera.y, camera.zoom, lens].every(Number.isFinite) ||
      lens <= 0 || camera.zoom <= 0 || depth <= -lens*.8) throw new Error('Invalid projection');
  const scale = camera.zoom * lens/(lens+depth);
  return { x: WIDTH/2 + (point.x-camera.x)*scale, y: HEIGHT/2 + (point.y-camera.y)*scale, scale };
}

export function fitAsset(width: number, height: number, maxWidth: number, maxHeight: number) {
  if (![width,height,maxWidth,maxHeight].every(v => Number.isFinite(v) && v > 0)) throw new Error('Invalid asset dimensions');
  const scale = Math.min(maxWidth/width,maxHeight/height);
  return { width: width*scale, height: height*scale };
}

export function envelope(frame: number, start: number, end: number, fade = 12) {
  if (end <= start || fade <= 0) throw new Error('Invalid timing envelope');
  return smooth((frame-start)/fade)*smooth((end-frame)/fade);
}
