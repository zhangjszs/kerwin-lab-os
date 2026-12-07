import type { PerceptionFrame } from './fsac-model';
import type { TrackPose } from './fsac-track';

export interface ScanFrame {
 // The same world-space XYZ buffer used by the WebGL view. Ground returns are first.
 positions: Float32Array;
 count: number;
 groundCount: number;
 pose: TrackPose;
 observation: PerceptionFrame;
}

export function createPointCloudView(canvas: HTMLCanvasElement) {
 const context = canvas.getContext('2d');
 let frame: ScanFrame | undefined;
 let sequence = 0;

 const redraw = () => {
  if (!frame || !context || !canvas.clientWidth || !canvas.clientHeight) return;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  const backingWidth = Math.round(width * pixelRatio), backingHeight = Math.round(height * pixelRatio);
  if (canvas.width !== backingWidth) canvas.width = backingWidth;
  if (canvas.height !== backingHeight) canvas.height = backingHeight;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.fillStyle = '#10191c';
  context.fillRect(0, 0, width, height);
  const {positions, count, groundCount, pose, observation} = frame;
  const {range, halfFov, visible} = observation;
  const cx = width / 2, cy = height - 26;
  const scale = Math.max(0, Math.min((cy - 23) / range, (cx - 18) / (range * Math.sin(halfFov))));
  if (!scale) return;

  context.strokeStyle = '#30484c';
  context.lineWidth = 1;
  context.font = '11px monospace';
  context.fillStyle = '#abc3c3';
  for (let step = 1; step <= 4; step++) {
   const metres = range * step / 4;
   context.beginPath();
   context.arc(cx, cy, metres * scale, -Math.PI / 2 - halfFov, -Math.PI / 2 + halfFov);
   context.stroke();
   context.fillText(`${metres} m`, cx + 5, cy - metres * scale - 3);
  }
  context.beginPath();
  context.moveTo(cx - Math.sin(halfFov) * range * scale, cy - Math.cos(halfFov) * range * scale);
  context.lineTo(cx, cy);
  context.lineTo(cx + Math.sin(halfFov) * range * scale, cy - Math.cos(halfFov) * range * scale);
  context.moveTo(cx, cy);
  context.lineTo(cx, cy - range * scale);
  context.stroke();

  const axisX = (x: number, z: number) => cx + ((x - pose.x) * pose.tz - (z - pose.z) * pose.tx) * scale;
  const axisY = (x: number, z: number) => cy - ((x - pose.x) * pose.tx + (z - pose.z) * pose.tz) * scale;
  for (let i = 0; i < count; i++) {
   if (i === 0) context.fillStyle = '#507176';
   if (i === groundCount) context.fillStyle = '#d9ffaf';
   const offset = i * 3;
   const size = i < groundCount ? 1.25 : 2;
   context.fillRect(axisX(positions[offset], positions[offset + 2]) - size / 2, axisY(positions[offset], positions[offset + 2]) - size / 2, size, size);
  }
  for (const cone of visible) {
   context.strokeStyle = cone.side === 'left' ? '#ff867b' : cone.side === 'right' ? '#7ccaff' : '#ffd166';
   context.beginPath();
   context.arc(axisX(cone.x, cone.z), axisY(cone.x, cone.z), 3.8, 0, Math.PI * 2);
   context.stroke();
  }
  context.fillStyle = '#ddff9d';
  context.beginPath();
  context.moveTo(cx, cy - 7);
  context.lineTo(cx - 5, cy + 5);
  context.lineTo(cx + 5, cy + 5);
  context.fill();

  canvas.dataset.scanSamples = String(count);
  canvas.dataset.scanFrame = String(sequence);
 };

 return {
  update(scan: ScanFrame) {
   frame = scan;
   sequence++;
   redraw();
  },
  redraw
 };
}
