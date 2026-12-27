import { FIXED_DT, type MatchState } from '../engine/types';

interface Sample {
  interval: number;
  update: number;
  draw: number;
  steps: number;
  shots: number;
  effects: number;
}

const CAPACITY = 300;
const SLOW_MS = FIXED_DT * 1000 * 1.5;

export function frameReport(samples: Sample[]): string {
  const p95 = (key: 'interval' | 'update' | 'draw') =>
    samples.map((s) => s[key]).sort((a, b) => a - b)[Math.ceil(samples.length * 0.95) - 1].toFixed(2);
  const peak = (key: 'steps' | 'shots' | 'effects') => Math.max(...samples.map((s) => s[key]));
  const fps = samples.length * 1000 / samples.reduce((sum, s) => sum + s.interval, 0);
  const slow = samples.filter((s) => s.interval > SLOW_MS).length;
  return `绘制 ${fps.toFixed(1)} FPS · ${samples.length} 帧 · 慢帧 >${SLOW_MS}ms ${(100 * slow / samples.length).toFixed(1)}%\n` +
    `P95 (ms)  间隔 ${p95('interval')}  更新 ${p95('update')}  绘制提交 ${p95('draw')}\n` +
    `峰值  逻辑步 ${peak('steps')}  弹体 ${peak('shots')}  特效 ${peak('effects')}`;
}

export class FrameMeter {
  private readonly panel = document.createElement('pre');
  private readonly samples: Sample[] = [];
  private index = 0;
  private previous?: number;
  private started = 0;
  private drawStart = 0;
  private lastReport = 0;
  private frame = 0;

  constructor() {
    this.panel.style.cssText = 'position:fixed;bottom:0;right:0;z-index:20;margin:0;padding:6px;background:#080a12ef;color:white;font:12px/1.5 monospace;pointer-events:none';
    document.body.append(this.panel);
    document.addEventListener('visibilitychange', this.pause);
    this.reset();
  }

  reset(): void {
    this.samples.length = this.index = 0;
    this.panel.textContent = '帧监测 · 等待实战 · F2 关闭';
    this.pause();
  }

  pause = (): void => { this.previous = undefined; };

  begin(state: MatchState): void {
    this.started = performance.now();
    this.frame = state.frameCount;
  }

  drawing(): void {
    this.drawStart = performance.now();
  }

  end(now: number, state: MatchState): void {
    if (document.hidden) return;
    if (this.previous !== undefined && now > this.previous) {
      this.samples[this.index] = {
        interval: now - this.previous, update: this.drawStart - this.started, draw: performance.now() - this.drawStart,
        steps: state.frameCount - this.frame, shots: state.projectiles.length, effects: state.vfx.length,
      };
      this.index = (this.index + 1) % CAPACITY;
      if (now - this.lastReport >= 500) {
        this.panel.textContent = frameReport(this.samples);
        this.lastReport = now;
      }
    }
    this.previous = now;
  }

  destroy(): void {
    document.removeEventListener('visibilitychange', this.pause);
    this.panel.remove();
  }
}
