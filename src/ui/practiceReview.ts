import { getFighterById, sounds } from '../content/fighters';
import { stepMatch } from '../engine/combat';
import { demonstrate, DemonstrationError } from '../engine/demonstration';
import { awakenedPose, fighterForm, lightChain } from '../engine/forms';
import { controlKeys } from '../engine/input';
import { frameFighters, type PixelRenderer } from '../engine/renderer';
import type { PracticeTape } from '../engine/replay';
import type {
  CombatEvent, ControlLayoutId, FighterConfig, FighterRuntime, FighterStateKind, InputSnapshot, MatchState,
} from '../engine/types';
import { moveCommands, signatureCommand } from './moveCommands';

type Source = 'demo' | 'recent';
interface Clip {
  tape: PracticeTape;
  cue: number;
  frame: number;
  state: MatchState;
  marks: number[];
}

const states: Record<FighterStateKind, string> = {
  idle: '待机', run: '移动', jump: '跳跃', fall: '下落', block: '格挡', dash: '瞬步',
  attack: '出招', hurt: '受击', knockdown: '击倒', wakeup: '起身', victory: '胜利', defeat: '落败',
};

function actorLabel(f: FighterRuntime): string {
  const form = f.currentMove?.id === 'burst' ? '爆气' : awakenedPose(f) ? '觉醒' : '常态';
  const action = f.anim === 'plant' ? '落脚' : f.currentMove?.displayName ?? states[f.state];
  return `${f.config.name} · ${form} · ${action} F${f.stateFrame}`;
}

const inputOrder = ['up', 'down', 'left', 'right', 'attack', 'jump', 'dash', 'special', 'superBtn', 'assist'] as const;

function inputLabel(input: InputSnapshot, layout: ControlLayoutId): string {
  const keys = controlKeys(layout, 0);
  return inputOrder.filter((key) => input[key]).map((key) => keys[key]).join('+') || '—';
}

function groupLabels(labels: string[]): string {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return Array.from(counts, ([label, n]) => n > 1 ? `${label} ×${n}` : label).join('、');
}

function frameLabel(state: MatchState, events: CombatEvent[]): string {
  const hits = events.filter((e) => e.type === 'contact');
  const shots = events.filter((e) => e.type === 'release').length;
  const cues = events.flatMap((e) => e.type === 'sfx' && e.sfx ? [sounds[e.sfx]!.label] : []);
  const parts: string[] = [];
  if (state.superCutIn.active) parts.push(`特写剩 ${state.superCutIn.framesLeft} 帧`);
  if (shots) parts.push(`发射 ×${shots}`);
  if (hits.length) {
    const outcomes = { block: '格挡', break: '破防', hit: '命中' };
    const result = groupLabels(hits.map((e) => outcomes[e.outcome]));
    parts.push(`${result} · 伤害 ${hits.reduce((sum, e) => sum + e.damage, 0)}`);
  }
  if (state.hitstopFrames) parts.push(`击停 ${state.hitstopFrames} 帧`);
  if (cues.length) parts.push(`音效：${groupLabels(cues)}`);
  if (events.some((e) => e.type === 'cancelCharge')) parts.push('蓄力音中断');
  return parts.join('　') || `站距 ${Math.round(Math.abs(state.fighters[0].x - state.fighters[1].x))}`;
}

function recentCue(history: PracticeTape): number | undefined {
  let activity: number | undefined;
  for (let i = history.last; i >= history.first; i--) {
    const entry = history.at(i);
    if (entry.attackStarted) return i;
    if (entry.events.length || inputOrder.some((key) => entry.inputs[0][key])) activity = i;
  }
  return activity;
}

function createDock() {
  const root = document.createElement('section');
  root.className = 'review-dock';
  root.setAttribute('aria-label', '逐帧查看');
  root.innerHTML = `
    <div class="review-bar">
      <div class="review-pair" role="group" aria-label="查看来源">
        <button type="button" data-demo>招式点播</button>
        <button type="button" data-recent>实战回看</button>
      </div>
      <div class="review-selection">
        <select aria-label="点播主战" data-fighter></select>
        <select aria-label="点播形态" data-form><option value="normal">常态</option><option value="awake">觉醒</option></select>
        <select aria-label="点播招式" data-move></select>
      </div>
      <span data-window></span>
      <button type="button" data-boxes>判定框 <kbd>F1</kbd></button>
    </div>
    <p role="status" hidden></p>
    <div class="review-body">
      <div class="review-readout">
        <span><b class="p1-dot">1P</b> <span data-p1></span></span>
        <span>1P 输入 <kbd data-input></kbd></span>
        <span><b class="p2-dot">2P</b> <span data-p2></span></span>
      </div>
      <div class="review-seek">
        <div class="review-rail">
          <div class="review-marks" aria-hidden="true"></div>
          <input aria-label="回放帧" type="range" step="1">
        </div>
        <span data-counter></span>
      </div>
      <div class="review-transport">
        <button type="button" data-cue>回到起手</button>
        <div class="review-pair">
          <button type="button" data-prev title="上一帧（←）">上一帧</button>
          <button type="button" data-play>播放</button>
          <button type="button" data-next title="下一帧（→）">下一帧</button>
        </div>
        <div class="review-pair">
          <button type="button" data-earlier>上一事件</button>
          <button type="button" data-later>下一事件</button>
        </div>
        <span class="review-legend"><i class="start"></i>起手<i class="release"></i>发射<i class="contact"></i>接触<i class="sound"></i>音效</span>
      </div>
      <div class="review-events"></div>
    </div>`;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const button = (name: string) => find<HTMLButtonElement>(`[data-${name}]`);
  return {
    root, demo: button('demo'), recent: button('recent'), selection: find('.review-selection'), window: find('[data-window]'),
    fighter: find<HTMLSelectElement>('[data-fighter]'), form: find<HTMLSelectElement>('[data-form]'),
    move: find<HTMLSelectElement>('[data-move]'), boxes: button('boxes'), status: find('p'), body: find('.review-body'),
    p1: find('[data-p1]'), p2: find('[data-p2]'), input: find('[data-input]'), events: find('.review-events'),
    range: find<HTMLInputElement>('input'), counter: find('[data-counter]'), marks: find('.review-marks'),
    play: button('play'), cue: button('cue'), prev: button('prev'), next: button('next'),
    earlier: button('earlier'), later: button('later'),
  };
}

export class PracticeReview {
  private readonly ui = createDock();
  private readonly recent: number | undefined;
  private clip?: Clip;
  private boxes: boolean;
  private dirty = true;
  private startAudio = false;
  playing = false;

  constructor(
    private live: MatchState, private history: PracticeTape, private layout: ControlLayoutId,
    private stopSound: () => void, private roster: readonly FighterConfig[], playSignature = false,
  ) {
    const ui = this.ui;
    this.boxes = live.showHitboxes;
    this.recent = recentCue(history);
    for (const config of this.roster) ui.fighter.add(new Option(config.name, config.id));
    ui.fighter.value = live.fighters[0].config.id;
    ui.form.value = live.fighters[0].burstFrames ? 'awake' : 'normal';
    this.fillMoves();
    ui.demo.onclick = () => this.load('demo');
    ui.recent.onclick = () => this.load('recent');
    ui.fighter.onchange = ui.form.onchange = () => { this.fillMoves(); this.load('demo'); };
    ui.move.onchange = () => this.load('demo');
    ui.range.oninput = () => this.seek(ui.range.valueAsNumber);
    ui.prev.onclick = () => this.step(-1);
    ui.next.onclick = () => this.step(1);
    ui.cue.onclick = () => { if (this.clip) this.seek(this.clip.cue); };
    ui.earlier.onclick = () => this.jumpEvent(-1);
    ui.later.onclick = () => this.jumpEvent(1);
    ui.boxes.onclick = () => this.toggleBoxes();
    ui.play.onclick = () => this.togglePlay();
    if (playSignature) {
      ui.move.value = 'signature';
      this.load('demo');
      this.togglePlay();
    } else this.load(this.recent ? 'recent' : 'demo');
  }

  get element(): HTMLElement { return this.ui.root; }

  private fillMoves(): void {
    const { fighter, form, move } = this.ui;
    const config = getFighterById(fighter.value, this.roster);
    const awake = form.value === 'awake';
    const moves = fighterForm(config, awake).moves;
    const chain = lightChain(config);
    const previous = move.value || (config.trial ? 'signature' : 'light5');
    const k = controlKeys(this.layout, 0);
    move.replaceChildren();
    const group = (label: string) => {
      const options = document.createElement('optgroup');
      options.label = label;
      move.append(options);
      return options;
    };
    let section = group('普攻与连段');
    if (config.trial) section.append(new Option(`招牌连段　${signatureCommand(k, config.trial)}`, 'signature'));
    for (const [id, command] of moveCommands(k, chain.length)) {
      if (id === 'light1') {
        chain.forEach((key, i) => section.append(new Option(`${k.attack} × ${i + 1}　${moves[key].displayName}`, key)));
        continue;
      }
      if (id === 'specialNeutral') section = group('技能与派生');
      if (id === 'super1') section = group(awake ? '必杀' : '必杀与爆气');
      if (id === 'burst' && awake) continue;
      const action = id === 'burst' ? config.moves.burst : moves[id];
      section.append(new Option(`${command}　${action.displayName}`, id));
    }
    if (previous === 'burst' && awake) move.value = 'specialNeutral';
    else if (previous.startsWith('light') && !chain.some(id => id === previous)) move.value = 'light5';
    else move.value = previous;
  }

  setLayout(layout: ControlLayoutId): void {
    this.layout = layout;
    this.fillMoves();
    this.update();
  }

  private load(source: Source): void {
    const ui = this.ui;
    this.pause();
    this.dirty = true;
    const demo = source === 'demo';
    ui.demo.setAttribute('aria-pressed', String(demo));
    ui.recent.setAttribute('aria-pressed', String(!demo));
    ui.selection.hidden = !demo;
    ui.window.hidden = demo;
    ui.window.textContent = this.recent ? `本局第 ${this.history.first}–${this.history.last} 帧 · 重开后清空` : '';
    ui.boxes.setAttribute('aria-pressed', String(this.boxes));
    ui.body.hidden = true;
    ui.status.hidden = false;
    this.clip = undefined;
    if (!demo && !this.recent) {
      ui.status.textContent = '还没有操作记录。返回练习，试一招再来回看。';
      return;
    }
    let tape = this.history, cue = this.recent ?? tape.first;
    if (demo) {
      const config = getFighterById(ui.fighter.value, this.roster);
      const awake = ui.form.value === 'awake';
      const id = ui.move.value === 'signature' ? 'signature'
        : Object.values(fighterForm(config, awake).moves).find((m) => m.id === ui.move.value)?.id;
      if (!id) throw new Error(`${config.name}：未找到招式 ${ui.move.value}`);
      try {
        ({ tape, cue } = demonstrate(this.live, config, awake, id));
      } catch (error) {
        if (!(error instanceof DemonstrationError)) throw error;
        ui.status.textContent = error.message;
        return;
      }
    }
    ui.status.hidden = true;
    ui.body.hidden = false;
    ui.range.min = String(tape.first);
    ui.range.max = String(tape.last);
    ui.cue.textContent = tape.at(cue).attackStarted ? '回到起手' : '回到开头';
    const marks: number[] = [];
    ui.marks.replaceChildren();
    for (let i = tape.first; i <= tape.last; i++) {
      const { attackStarted, events } = tape.at(i);
      if (!attackStarted && !events.length) continue;
      marks.push(i);
      const mark = document.createElement('i');
      mark.className = events.some((e) => e.type === 'contact') ? 'contact'
        : events.some((e) => e.type === 'release') ? 'release' : attackStarted ? 'start' : 'sound';
      mark.style.left = `${100 * (i - tape.first) / Math.max(1, tape.last - tape.first)}%`;
      ui.marks.append(mark);
    }
    this.clip = { tape, cue, frame: cue, state: tape.restore(cue), marks };
    this.startAudio = true;
    this.update();
  }

  toggleBoxes(): void {
    this.boxes = !this.boxes;
    this.dirty = true;
    this.ui.boxes.setAttribute('aria-pressed', String(this.boxes));
  }

  private pause(): void {
    this.playing = false;
    this.stopSound();
  }

  private togglePlay(): void {
    const clip = this.clip;
    if (!clip) return;
    if (this.playing) this.pause();
    else {
      if (clip.frame === clip.tape.last) this.seek(clip.cue);
      this.playing = true;
    }
    this.update();
  }

  private seek(frame: number): void {
    const clip = this.clip;
    if (!clip || frame < clip.tape.first || frame > clip.tape.last) return;
    this.pause();
    clip.frame = frame;
    clip.state = clip.tape.restore(frame);
    this.startAudio = true;
    this.update();
  }

  step(direction: -1 | 1): void {
    if (this.clip) this.seek(this.clip.frame + direction);
  }

  private jumpEvent(direction: -1 | 1): void {
    const clip = this.clip;
    if (!clip) return;
    const frame = direction < 0 ? clip.marks.filter((n) => n < clip.frame).at(-1) : clip.marks.find((n) => n > clip.frame);
    if (frame !== undefined) this.seek(frame);
  }

  advance(): CombatEvent[] {
    const clip = this.clip;
    if (!clip || !this.playing) return [];
    if (this.startAudio) this.startAudio = false;
    else {
      const { inputs } = clip.tape.at(++clip.frame);
      stepMatch(clip.state, inputs);
    }
    if (clip.frame === clip.tape.last) this.playing = false;
    this.update();
    return clip.tape.at(clip.frame).events;
  }

  private update(): void {
    const clip = this.clip;
    if (!clip) return;
    const { state, frame, tape, marks } = clip;
    this.dirty = true;
    const { inputs, events } = tape.at(frame);
    const ui = this.ui;
    ui.range.value = String(frame);
    ui.counter.textContent = `${frame} / ${tape.last} 帧`;
    ui.range.setAttribute('aria-valuetext', `第 ${frame} 帧，${actorLabel(state.fighters[0])}`);
    ui.p1.textContent = actorLabel(state.fighters[0]);
    ui.p2.textContent = actorLabel(state.fighters[1]);
    ui.input.textContent = inputLabel(inputs[0], this.layout);
    ui.events.textContent = frameLabel(state, events);
    ui.events.classList.toggle('on-contact', events.some((e) => e.type === 'contact'));
    ui.prev.disabled = frame === tape.first;
    ui.next.disabled = frame === tape.last;
    ui.earlier.disabled = !marks.length || frame <= marks[0];
    ui.later.disabled = !marks.length || frame >= marks[marks.length - 1];
    ui.play.textContent = this.playing ? '暂停' : frame === tape.last ? '重播' : '播放';
  }

  render(renderer: PixelRenderer, ctx: CanvasRenderingContext2D): void {
    if (!this.dirty) return;
    this.dirty = false;
    const clip = this.clip;
    const state = clip?.state ?? this.live;
    const camera = clip?.tape.at(clip.frame).camera ?? frameFighters(state.fighters);
    renderer.renderMatch(ctx, { ...state, showHitboxes: this.boxes }, this.layout, camera);
  }
}
