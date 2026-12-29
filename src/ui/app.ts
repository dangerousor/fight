import { ASSIST_ROSTER, getAssistById } from '../content/assists';
import { createDuelRosters, FIGHTER_ROSTER, fighterArt, getFighterById, sounds } from '../content/fighters';
import { drawFighterSprite, SPRITE_CENTER_X, SPRITE_FOOT_Y, SPRITE_H, SPRITE_W } from '../content/pixelPainter';
import { AiController } from '../engine/ai';
import { createMatchState, stepMatch } from '../engine/combat';
import { fighterForm, lightChain } from '../engine/forms';
import { CONTROL_LAYOUTS, controlKeys, InputManager } from '../engine/input';
import { PixelRenderer } from '../engine/renderer';
import { PracticeTape } from '../engine/replay';
import { SoundEngine } from '../engine/sound';
import { SpriteBank } from '../engine/spriteSheet';
import { FrameMeter } from './frameMeter';
import { moveCommands, signatureCommand } from './moveCommands';
import { PracticeReview } from './practiceReview';
import {
  BURST_FRAMES,
  ENERGY_PER_BAR,
  FIXED_DT,
  LOGIC_HEIGHT,
  LOGIC_WIDTH,
  RENDER_SCALE,
  type AiDifficulty,
  type CombatEvent,
  type ControlLayoutId,
  type GameMode,
  type InputSnapshot,
  type MatchState,
  type PlayerSlot,
} from '../engine/types';

type ScreenKind = 'title' | 'select' | 'battle';

export class FightGameApp {
  private root: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;

  private titleOverlay!: HTMLElement;
  private selectOverlay!: HTMLElement;
  private modalOverlay!: HTMLElement;
  private resultOverlay!: HTMLElement;
  private keyGuideBar!: HTMLElement;
  private layoutToggleBtn!: HTMLButtonElement;
  private soundToggleBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;
  private reviewBtn!: HTMLButtonElement;
  private duelBar?: HTMLElement;
  private movelistBtn!: HTMLButtonElement;
  private homeBtn!: HTMLButtonElement;

  private sprites = new SpriteBank();
  private renderer: PixelRenderer;
  private input = new InputManager('classic');
  private sound = new SoundEngine(sounds);
  private ai = new AiController();

  private screen: ScreenKind = 'title';
  private selectedMode: GameMode = 'ai';
  private aiDifficulty: AiDifficulty = 'normal';
  private readonly duel = import.meta.env.DEV && new URLSearchParams(location.search).get('duel') === '1'
    ? createDuelRosters() : undefined;
  private roster = this.duel && new URLSearchParams(location.search).get('trial') !== '1' ? this.duel.legacy : FIGHTER_ROSTER;
  private practiceStart?: 'normal' | 'awakened' = this.roster === this.duel?.current ? 'normal' : undefined;
  private p1FighterId = this.duel ? 'zhefeng' : this.roster[0].id;
  private p2FighterId = this.duel ? 'zhiyuan' : this.roster[1].id;
  private p1AssistId = ASSIST_ROSTER[0].id;
  private p2AssistId = ASSIST_ROSTER[1].id;

  private match: MatchState | null = null;
  private history?: PracticeTape;
  private review?: PracticeReview;
  private paused = false;
  private showMoveList = false;
  private resultShown = false;

  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private menuFrame = 0;
  private meter?: FrameMeter;

  constructor(root: HTMLElement) {
    this.root = root;
    this.renderer = new PixelRenderer(this.sprites);

    this.mountDom();
    this.input.attach();
    window.addEventListener('keydown', this.handleShortcut);
    if (this.duel) {
      this.mountDuelBar();
      this.selectedMode = 'training';
      this.startBattle();
    } else {
      this.renderTitleOverlay();
      this.updateToolbarAndKeybar();
    }
    this.startLoop();
  }

  private mountDom(): void {
    this.root.innerHTML = `
      <header class="top-bar">
        <div class="brand-title">
          <span>星炎乱斗</span>
          <span class="brand-badge">6-BTN PIXEL BVN</span>
        </div>
        <div class="toolbar-group">
          <button class="pixel-btn" id="btn-layout" type="button"></button>
          <button class="pixel-btn" id="btn-sound" type="button"></button>
          <button class="pixel-btn" id="btn-movelist" type="button">出招表</button>
          <button class="pixel-btn" id="btn-review" type="button" hidden>逐帧查看</button>
          <button class="pixel-btn" id="btn-pause" type="button">暂停</button>
          <button class="pixel-btn" id="btn-home" type="button">主菜单</button>
        </div>
      </header>

      <main class="stage-shell">
        <canvas id="game-canvas" width="${LOGIC_WIDTH * RENDER_SCALE}" height="${LOGIC_HEIGHT * RENDER_SCALE}"></canvas>
        <div class="overlay-layer" id="overlay-title"></div>
        <div class="overlay-layer hidden" id="overlay-select"></div>
        <div class="overlay-layer hidden" id="overlay-modal"></div>
        <div class="overlay-layer hidden" id="overlay-result"></div>
      </main>

      <footer class="key-guide-bar" id="key-guide-bar"></footer>
    `;

    this.canvas = this.root.querySelector<HTMLCanvasElement>('#game-canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.scale(RENDER_SCALE, RENDER_SCALE);
    this.ctx.imageSmoothingEnabled = false;

    this.titleOverlay = this.root.querySelector('#overlay-title')!;
    this.selectOverlay = this.root.querySelector('#overlay-select')!;
    this.modalOverlay = this.root.querySelector('#overlay-modal')!;
    this.resultOverlay = this.root.querySelector('#overlay-result')!;
    this.keyGuideBar = this.root.querySelector('#key-guide-bar')!;

    this.layoutToggleBtn = this.root.querySelector('#btn-layout')!;
    this.soundToggleBtn = this.root.querySelector('#btn-sound')!;
    this.movelistBtn = this.root.querySelector('#btn-movelist')!;
    this.pauseBtn = this.root.querySelector('#btn-pause')!;
    this.reviewBtn = this.root.querySelector('#btn-review')!;
    this.homeBtn = this.root.querySelector('#btn-home')!;

    this.layoutToggleBtn.addEventListener('click', () => {
      this.sound.unlock();
      const next: ControlLayoutId = this.input.getLayout() === 'classic' ? 'compact' : 'classic';
      this.input.setLayout(next);
      this.review?.setLayout(next);
      this.updateToolbarAndKeybar();
      if (this.screen === 'title') this.renderTitleOverlay();
      if (this.screen === 'select') this.renderSelectOverlay();
      if (this.showMoveList && !this.review) this.renderMoveListModal();
    });

    this.soundToggleBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.sound.setMuted(!this.sound.isMuted());
      this.updateToolbarAndKeybar();
    });

    this.movelistBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.showMoveList = !this.showMoveList;
      if (this.showMoveList) {
        this.paused = true;
        this.renderMoveListModal();
      } else {
        this.paused = false;
        this.modalOverlay.classList.add('hidden');
      }
      this.updateToolbarAndKeybar();
    });

    this.pauseBtn.addEventListener('click', () => {
      if (this.screen !== 'battle') return;
      this.paused = !this.paused;
      if (this.paused) {
        this.renderPauseModal();
      } else {
        this.showMoveList = false;
        this.modalOverlay.classList.add('hidden');
      }
      this.updateToolbarAndKeybar();
    });

    this.homeBtn.addEventListener('click', () => {
      this.goToTitle();
    });
    this.reviewBtn.addEventListener('click', () => this.toggleReview());
  }

  private mountDuelBar(): void {
    const duel = this.duel;
    if (!duel) return;
    const bar = document.createElement('section');
    bar.className = 'duel-bar';
    bar.setAttribute('aria-label', '七人手感对照');
    bar.innerHTML = `
      <div><strong data-match></strong><span data-hint></span></div>
      <button class="pixel-btn primary" data-signature type="button">招牌示范</button>
      <button class="pixel-btn" data-normal type="button" title="贴身重开，1P 常态">贴身常态</button>
      <button class="pixel-btn" data-awake type="button" title="贴身重开，1P 觉醒">贴身觉醒</button>
      <button class="pixel-btn" data-select type="button">选人</button>
      <button class="pixel-btn" data-swap type="button">交换角色</button>
      <button class="pixel-btn" data-fx type="button" aria-pressed="false">去特效</button>
      <button class="pixel-btn" data-mode type="button" title="切换模式并重开"></button>
      <button class="pixel-btn active" data-switch type="button"></button>`;
    this.root.querySelector('.brand-badge')!.setAttribute('aria-live', 'polite');
    bar.addEventListener('click', () => this.sound.unlock());
    bar.querySelector<HTMLButtonElement>('[data-select]')!.onclick = () => {
      this.sound.stopAll();
      this.openCharacterSelect();
    };
    bar.querySelector<HTMLButtonElement>('[data-normal]')!.onclick = () => {
      this.practiceStart = 'normal';
      this.startBattle();
    };
    bar.querySelector<HTMLButtonElement>('[data-awake]')!.onclick = () => {
      this.practiceStart = 'awakened';
      this.startBattle();
    };
    bar.querySelector<HTMLButtonElement>('[data-signature]')!.onclick = () => this.toggleReview(true);
    const fx = bar.querySelector<HTMLButtonElement>('[data-fx]')!;
    fx.onclick = () => {
      this.renderer.hideEffects = !this.renderer.hideEffects;
      fx.setAttribute('aria-pressed', String(this.renderer.hideEffects));
      fx.textContent = this.renderer.hideEffects ? '恢复特效' : '去特效';
    };
    bar.querySelector<HTMLButtonElement>('[data-swap]')!.onclick = () => {
      [this.p1FighterId, this.p2FighterId] = [this.p2FighterId, this.p1FighterId];
      this.startBattle();
    };
    bar.querySelector<HTMLButtonElement>('[data-mode]')!.onclick = () => {
      this.selectedMode = this.selectedMode === 'training' ? 'pvp' : 'training';
      this.startBattle();
    };
    bar.querySelector<HTMLButtonElement>('[data-switch]')!.onclick = () => {
      this.roster = this.roster === duel.current ? duel.legacy : duel.current;
      this.startBattle();
    };
    this.canvas.parentElement!.before(bar);
    this.duelBar = bar;
  }

  private toggleReview(playSignature = false): void {
    if (!this.history || !this.match) return;
    this.sound.unlock();
    this.sound.stopAll();
    this.input.clearAll();
    this.accumulator = 0;
    this.lastTime = performance.now();
    if (this.review) {
      this.review.element.remove();
      this.review = undefined;
      this.input.attach();
      if (this.showMoveList) this.renderMoveListModal();
      else if (this.paused) this.renderPauseModal();
      this.reviewBtn.focus({ preventScroll: true });
    } else {
      this.input.detach();
      this.modalOverlay.classList.add('hidden');
      this.review = new PracticeReview(this.match, this.history, this.input.getLayout(), () => this.sound.stopAll(), this.roster, playSignature);
      this.keyGuideBar.before(this.review.element);
    }
    this.updateToolbarAndKeybar();
  }

  private handleShortcut = (e: KeyboardEvent): void => {
    this.sound.unlock();
    if (import.meta.env.DEV && e.code === 'F2' && !e.repeat) {
      e.preventDefault();
      this.meter?.destroy();
      this.meter = this.meter ? undefined : new FrameMeter();
    } else if (e.code === 'F1' && this.match) {
      e.preventDefault();
      if (this.review) this.review.toggleBoxes();
      else this.match.showHitboxes = !this.match.showHitboxes;
    } else if (this.review) {
      if (e.code === 'Escape' && !e.repeat) this.toggleReview();
      else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') &&
        !(e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        this.review.step(e.code === 'ArrowLeft' ? -1 : 1);
      }
    } else if (e.code === 'Escape' && !e.repeat) {
      if (this.showMoveList) {
        this.showMoveList = false;
        this.paused = false;
        this.modalOverlay.classList.add('hidden');
        this.updateToolbarAndKeybar();
      } else if (this.screen === 'battle' && this.match && this.match.phase !== 'match_over') {
        this.paused = !this.paused;
        if (this.paused) this.renderPauseModal();
        else this.modalOverlay.classList.add('hidden');
        this.updateToolbarAndKeybar();
      }
    }
  };

  private updateToolbarAndKeybar(): void {
    if (this.paused && !this.review) {
      this.input.clearAll();
      this.sound.stopAll();
    }
    const layoutMeta = CONTROL_LAYOUTS[this.input.getLayout()];
    this.layoutToggleBtn.textContent =
      layoutMeta.id === 'classic' ? '键位: 经典小键盘 6 键' : '键位: 笔记本双人 6 键';
    this.layoutToggleBtn.classList.toggle('active', layoutMeta.id === 'compact');

    this.soundToggleBtn.textContent = this.sound.isMuted() ? '音效: 已静音' : '音效: 开启';
    this.soundToggleBtn.classList.toggle('active', !this.sound.isMuted());

    this.pauseBtn.disabled = this.screen !== 'battle';
    this.pauseBtn.textContent = this.paused ? '继续战斗' : '暂停';
    this.reviewBtn.hidden = !this.history;
    this.reviewBtn.textContent = this.review ? '返回练习' : '逐帧查看';
    this.reviewBtn.setAttribute('aria-expanded', String(!!this.review));
    this.pauseBtn.hidden = this.movelistBtn.hidden = this.keyGuideBar.hidden = !!this.review;

    const bar = this.duelBar;
    if (bar && this.duel) {
      bar.hidden = !!this.review || this.screen !== 'battle';
      const current = this.roster === this.duel.current;
      const practice = this.selectedMode === 'training';
      const fighter = getFighterById(this.p1FighterId, this.roster);
      const awake = !!this.match?.fighters[0].burstFrames;
      const k = controlKeys(layoutMeta.id, 0);
      const hint = fighter.trial
        ? `按住 ${k.attack} 打 ${lightChain(fighter).length} 段　招牌 ${signatureCommand(k, fighter.trial)}`
        : `连按 ${k.attack} 打 5 段　${awake ? '觉醒中，必杀一格' : `满气 ${k.attack}+${k.jump} 爆气`}`;
      this.root.querySelector('.brand-badge')!.textContent = current ? '新版' : '旧版';
      bar.querySelector('[data-match]')!.textContent = `${practice ? '练习' : '双人'}　1P ${fighter.name} · ${awake ? '觉醒' : '常态'}`;
      bar.querySelector('[data-hint]')!.textContent = hint;
      bar.querySelector<HTMLButtonElement>('[data-signature]')!.hidden = !practice || !current;
      bar.querySelector<HTMLButtonElement>('[data-normal]')!.hidden = !practice;
      bar.querySelector<HTMLButtonElement>('[data-awake]')!.hidden = !practice;
      bar.querySelector('[data-mode]')!.textContent = practice ? '本地双人' : '自由练习';
      bar.querySelector('[data-switch]')!.textContent = `切到${current ? '旧版' : '新版'}并重开`;
    }

    this.keyGuideBar.innerHTML = `
      <div class="key-guide-side">
        <span class="p1-dot">1P</span>
        <span>移动/防 <span class="kbd">${layoutMeta.p1Labels.move}</span></span>
        <span><span class="kbd">${layoutMeta.p1Labels.actionsBottom}</span></span>
        <span><span class="kbd">${layoutMeta.p1Labels.actionsTop}</span></span>
      </div>
      <div class="key-guide-side">
        <span class="p2-dot">2P</span>
        <span>移动/防 <span class="kbd">${layoutMeta.p2Labels.move}</span></span>
        <span><span class="kbd">${layoutMeta.p2Labels.actionsBottom}</span></span>
        <span><span class="kbd">${layoutMeta.p2Labels.actionsTop}</span></span>
      </div>
    `;
  }

  private goToTitle(): void {
    if (this.duel) {
      location.assign(location.pathname);
      return;
    }
    if (this.review) this.toggleReview();
    this.sound.stopAll();
    this.history = undefined;
    this.screen = 'title';
    this.match = null;
    this.paused = false;
    this.showMoveList = false;
    this.resultShown = false;
    this.selectOverlay.classList.add('hidden');
    this.modalOverlay.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
    this.titleOverlay.classList.remove('hidden');
    this.renderTitleOverlay();
    this.updateToolbarAndKeybar();
  }

  private renderTitleOverlay(): void {
    const layoutMeta = CONTROL_LAYOUTS[this.input.getLayout()];
    this.titleOverlay.innerHTML = `
      <div class="title-hero">
        <div class="title-sub">16-BIT PIXEL ANIME FIGHTER ENGINE</div>
        <h1 class="title-logo">星炎乱斗</h1>
        <p class="title-tagline">按住连打 · 招牌连段 · 换边追击 · 双超必杀</p>
      </div>

      <div class="mode-grid">
        <button class="mode-card flame" data-mode="ai" type="button">
          <span class="mode-card-tag">1P VS CPU</span>
          <span class="mode-card-title">人机对战</span>
          <span class="mode-card-desc">三局两胜挑战智能 AI（支持简单 / 普通 / 困难），单人随时爽打。</span>
        </button>
        <button class="mode-card" data-mode="pvp" type="button">
          <span class="mode-card-tag">1P VS 2P</span>
          <span class="mode-card-title">本地双人同屏</span>
          <span class="mode-card-desc">支持传统小键盘，也可一键切换笔记本左右手无冲突 6 键双打。</span>
        </button>
        <button class="mode-card" data-mode="training" type="button">
          <span class="mode-card-tag">FREE PRACTICE</span>
          <span class="mode-card-title">自由练习场</span>
          <span class="mode-card-desc">满气开局，自动回气回血。点「逐帧查看」可点播七人的招牌连段。</span>
        </button>
      </div>

      <div class="layout-preview-strip">
        <div>
          <strong>当前键位：${layoutMeta.label}</strong><br />
          <span>${layoutMeta.shortDesc}（可随时点击右上角切换；战斗中按 <span class="kbd">F1</span> 看判定框）</span>
        </div>
        <button class="pixel-btn" id="title-switch-layout" type="button">切换键位方案</button>
      </div>
    `;

    this.titleOverlay.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.play('assistCall');
        this.selectedMode = btn.dataset.mode as GameMode;
        if (this.selectedMode === 'pvp' && this.input.getLayout() === 'classic') {
          // Keep current layout but user can toggle effortlessly in select/top bar
        }
        this.openCharacterSelect();
      });
    });

    this.titleOverlay.querySelector('#title-switch-layout')?.addEventListener('click', () => {
      this.sound.unlock();
      const next: ControlLayoutId = this.input.getLayout() === 'classic' ? 'compact' : 'classic';
      this.input.setLayout(next);
      this.updateToolbarAndKeybar();
      this.renderTitleOverlay();
    });
  }

  private openCharacterSelect(): void {
    this.history = undefined;
    this.screen = 'select';
    this.titleOverlay.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
    this.modalOverlay.classList.add('hidden');
    this.selectOverlay.classList.remove('hidden');
    this.renderSelectOverlay();
    this.updateToolbarAndKeybar();
  }

  private renderSelectOverlay(): void {
    const layout = this.input.getLayout();
    const scrollTop = this.selectOverlay.querySelector('.select-columns')?.scrollTop ?? 0;
    const focusIndex = Array.from(this.selectOverlay.querySelectorAll('button')).findIndex((btn) => btn === document.activeElement);
    const modeLabel =
      this.selectedMode === 'ai'
        ? '人机对战（1P vs AI）'
        : this.selectedMode === 'pvp'
          ? '本地双人（1P vs 2P）'
          : '自由练习场（自动回气）';

    const portrait = (id: string, slot: PlayerSlot, awakened = false) => `
      <canvas aria-hidden="true" width="${SPRITE_W * RENDER_SCALE}" height="${SPRITE_H * RENDER_SCALE}"
        data-portrait-fighter="${id}:${slot}" data-awakened="${awakened}"></canvas>`;

    const renderFighterCards = (slot: PlayerSlot) =>
      this.roster.map((f) => {
        const selected = slot === 0 ? this.p1FighterId === f.id : this.p2FighterId === f.id;
        return `
          <button class="fighter-choice" data-pick-fighter="${slot}:${f.id}" type="button" aria-pressed="${selected}"
            aria-label="${slot + 1}P ${f.name} · ${f.title}" title="${f.name} · ${f.archetype}">
            ${portrait(f.id, slot)}
            <span>${f.name}</span>
          </button>
        `;
      }).join('');

    const renderAssistCards = (slot: 0 | 1) =>
      ASSIST_ROSTER.map((a) => {
        const selected = slot === 0 ? this.p1AssistId === a.id : this.p2AssistId === a.id;
        return `
          <button class="choice-card" data-pick-assist="${slot}:${a.id}" type="button" aria-pressed="${selected}" title="${a.description}">
            <canvas aria-hidden="true" width="64" height="64" data-portrait-assist="${a.id}"></canvas>
            <span class="choice-meta">
              <strong class="choice-name">${a.name}</strong>
              <span class="choice-sub">${a.skillLabel}</span>
            </span>
          </button>
        `;
      }).join('');

    const p2Label = this.selectedMode === 'ai' ? '2P（AI 对手）' : this.selectedMode === 'training' ? '2P（木桩对手）' : '2P 玩家';
    const renderSide = (slot: PlayerSlot) => {
      const fighter = getFighterById(slot === 0 ? this.p1FighterId : this.p2FighterId, this.roster);
      const label = slot === 0 ? '1P 玩家' : p2Label;
      return `
        <section class="player-select-box p${slot + 1}" aria-label="${label}">
          <div class="player-box-title">
            <span class="p${slot + 1}-dot">${label}</span>
            <span>${fighter.name} · ${fighter.title}</span>
          </div>
          <div class="fighter-choices" role="group" aria-label="${slot + 1}P 主战">${renderFighterCards(slot)}</div>
          <div class="form-preview">
            <div>${portrait(fighter.id, slot)}常态</div>
            <div class="form-description" aria-live="polite">
              <strong>${fighter.archetype}</strong>
              <span>${fighter.description}</span>
              <b>觉醒 · ${fighter.moves.burst.displayName}</b>
            </div>
            <div>${portrait(fighter.id, slot, true)}觉醒</div>
          </div>
          <div class="assist-section-label">选择援护 · ${controlKeys(layout, slot).assist} 召唤</div>
          <div class="assist-choices" role="group" aria-label="${slot + 1}P 援护">${renderAssistCards(slot)}</div>
        </section>`;
    };

    this.selectOverlay.innerHTML = `
      <div class="select-panel">
        <div class="select-header">
          <h2>选择角色 <span>${modeLabel}</span></h2>
          <button class="pixel-btn" id="btn-back-title" type="button">返回标题</button>
        </div>

        <div class="select-columns">
          ${renderSide(0)}
          ${renderSide(1)}
        </div>

        <div class="select-footer">
          <div class="ai-diff-row">
            ${
              this.selectedMode === 'ai'
                ? `
                  <span>AI 强度：</span>
                  <button class="pixel-btn ${this.aiDifficulty === 'easy' ? 'active' : ''}" data-diff="easy" type="button">简单</button>
                  <button class="pixel-btn ${this.aiDifficulty === 'normal' ? 'active' : ''}" data-diff="normal" type="button">普通</button>
                  <button class="pixel-btn ${this.aiDifficulty === 'hard' ? 'active' : ''}" data-diff="hard" type="button">困难</button>
                `
                : `<span>云巅武道台 · 镜像自动换色</span>`
            }
          </div>
          <button class="pixel-btn primary" id="btn-start-battle" type="button">
            开始战斗 <span>FIGHT!</span>
          </button>
        </div>
      </div>
    `;

    // Paint crisp pixel portraits onto preview canvases
    this.selectOverlay.querySelectorAll<HTMLCanvasElement>('[data-portrait-fighter]').forEach((c) => {
      const [id, slotStr] = c.dataset.portraitFighter!.split(':');
      const fighter = getFighterById(id, this.roster);
      const useAlt = slotStr === '1' && this.p1FighterId === id;
      const frame = this.sprites.getFighterFrame(fighter, 'idle', 0, useAlt, c.dataset.awakened === 'true');
      const pctx = c.getContext('2d')!;
      pctx.imageSmoothingEnabled = false;
      pctx.clearRect(0, 0, c.width, c.height);
      pctx.scale(RENDER_SCALE, RENDER_SCALE);
      pctx.translate(SPRITE_CENTER_X, SPRITE_FOOT_Y);
      if (slotStr === '1') pctx.scale(-1, 1);
      const preview = fighterArt(fighter).awakenedPreview;
      if (preview && c.dataset.awakened === 'true') {
        pctx.translate(preview.x, 0);
        pctx.scale(preview.scale, preview.scale);
      }
      drawFighterSprite(pctx, frame);
    });

    this.selectOverlay.querySelectorAll<HTMLCanvasElement>('[data-portrait-assist]').forEach((c) => {
      const assist = getAssistById(c.dataset.portraitAssist!);
      const frame = this.sprites.getAssistFrame(assist, true);
      const pctx = c.getContext('2d')!;
      pctx.imageSmoothingEnabled = false;
      pctx.clearRect(0, 0, c.width, c.height);
      pctx.drawImage(frame, 0, 0);
    });

    this.selectOverlay.querySelectorAll<HTMLButtonElement>('[data-pick-fighter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.play('jump');
        const [slotStr, id] = btn.dataset.pickFighter!.split(':');
        if (slotStr === '0') this.p1FighterId = id;
        else this.p2FighterId = id;
        this.renderSelectOverlay();
      });
    });

    this.selectOverlay.querySelectorAll<HTMLButtonElement>('[data-pick-assist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.play('assistCall');
        const [slotStr, id] = btn.dataset.pickAssist!.split(':');
        if (slotStr === '0') this.p1AssistId = id;
        else this.p2AssistId = id;
        this.renderSelectOverlay();
      });
    });

    this.selectOverlay.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.aiDifficulty = btn.dataset.diff as AiDifficulty;
        this.renderSelectOverlay();
      });
    });

    this.selectOverlay.querySelector('#btn-back-title')?.addEventListener('click', () => {
      this.goToTitle();
    });

    this.selectOverlay.querySelector('#btn-start-battle')?.addEventListener('click', () => {
      this.sound.unlock();
      this.startBattle();
    });
    this.selectOverlay.querySelector('.select-columns')!.scrollTop = scrollTop;
    const focused = this.selectOverlay.querySelectorAll('button')[focusIndex];
    focused?.focus({ preventScroll: true });
    focused?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  private startBattle(): void {
    if (import.meta.env.DEV) this.meter?.reset();
    if (this.duel) {
      this.accumulator = 0;
      this.lastTime = performance.now();
    }
    this.history = this.selectedMode === 'training' ? new PracticeTape() : undefined;
    this.sound.stopAll();
    this.screen = 'battle';
    this.paused = false;
    this.showMoveList = false;
    this.resultShown = false;
    this.input.clearAll();
    this.renderer.resetCamera();

    this.match = createMatchState({
      mode: this.selectedMode,
      aiDifficulty: this.aiDifficulty,
      p1Config: getFighterById(this.p1FighterId, this.roster),
      p2Config: getFighterById(this.p2FighterId, this.roster),
      p1Assist: getAssistById(this.p1AssistId),
      p2Assist: getAssistById(this.p2AssistId),
    });
    if (this.duel && this.selectedMode === 'training' && this.practiceStart) {
      const [actor, target] = this.match.fighters;
      const center = (actor.x + target.x) / 2;
      actor.x = center - 17;
      target.x = center + 17;
      if (this.practiceStart === 'awakened') {
        actor.burstFrames = BURST_FRAMES;
        actor.energy = 0;
      }
    }

    this.titleOverlay.classList.add('hidden');
    this.selectOverlay.classList.add('hidden');
    this.modalOverlay.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
    this.updateToolbarAndKeybar();
  }

  private renderPauseModal(): void {
    this.modalOverlay.classList.remove('hidden');
    this.modalOverlay.innerHTML = `
      <div class="modal-card" style="max-width:420px;text-align:center;">
        <div class="modal-header">
          <h3>战斗已暂停</h3>
          <button class="pixel-btn" id="pause-resume" type="button">继续</button>
        </div>
        <div class="result-actions">
          <button class="pixel-btn primary" id="pause-resume-main" type="button">返回战斗</button>
          <button class="pixel-btn" id="pause-movelist" type="button">查看 6 键出招表</button>
          <button class="pixel-btn" id="pause-restart" type="button">重新开局</button>
          <button class="pixel-btn" id="pause-reselect" type="button">重新选人</button>
          <button class="pixel-btn" id="pause-home" type="button">返回主菜单</button>
        </div>
      </div>
    `;

    const resume = () => {
      this.paused = false;
      this.modalOverlay.classList.add('hidden');
      this.updateToolbarAndKeybar();
    };
    this.modalOverlay.querySelector('#pause-resume')?.addEventListener('click', resume);
    this.modalOverlay.querySelector('#pause-resume-main')?.addEventListener('click', resume);
    this.modalOverlay.querySelector('#pause-movelist')?.addEventListener('click', () => {
      this.showMoveList = true;
      this.renderMoveListModal();
    });
    this.modalOverlay.querySelector('#pause-restart')?.addEventListener('click', () => this.startBattle());
    this.modalOverlay.querySelector('#pause-reselect')?.addEventListener('click', () => this.openCharacterSelect());
    this.modalOverlay.querySelector('#pause-home')?.addEventListener('click', () => this.goToTitle());
  }

  private renderMoveListModal(): void {
    const layout = this.input.getLayout();
    const renderCol = (slot: PlayerSlot) => {
      const f = getFighterById(slot === 0 ? this.p1FighterId : this.p2FighterId, this.roster);
      const awakened = this.screen === 'battle' && !!this.match?.fighters[slot].burstFrames;
      const form = fighterForm(f, awakened);
      const k = controlKeys(layout, slot);
      const isLeft = this.screen === 'battle' && this.match
        ? this.match.fighters[slot].x <= this.match.fighters[slot === 0 ? 1 : 0].x
        : slot === 0;
      const count = lightChain(f).length;
      const combo = count === 3 ? '三连' : count === 4 ? '四连' : '五连';
      const commands = moveCommands(k, count);
      const chain = `${k.attack} › ${k.attack}`;
      const remaining = count === 3 ? k.attack : `${k.attack} × ${count - 2}`;
      return `
        <div class="movelist-col ${f.theme}">
          <h4>${slot + 1}P · ${f.name} · ${awakened ? '觉醒' : '常态'} <span>前 ${isLeft ? k.right : k.left}　后 ${isLeft ? k.left : k.right}</span></h4>
          <div class="move-basics">${k.down} 格挡 · ${k.jump} 跳跃／二段跳 · ${k.dash} 瞬步／替身 · ${k.assist} 援护</div>
          <div class="combo-routes">
            ${f.trial ? `<strong>招牌</strong><span>${signatureCommand(k, f.trial)}</span>` : ''}
            <strong>换边</strong><span>${chain} › 前+${k.attack} › 后+${k.attack} › ${remaining}</span>
            <strong>空连</strong><span>${chain} › ${k.up}+${k.attack} › ${k.jump} 追击 › ${k.attack} × 2 › ${k.down}+${k.attack}</span>
            <strong>追击</strong><span>${k.special} › 前+${k.special}${form.moves.waveRush.launcherCancelFrame ? ` › ${k.up}+${k.attack} › ${k.jump} 追击` : ''}</span>
            <strong>一格</strong><span>${chain} › 前+${k.special} › ${k.superBtn}</span>
            <strong>接力</strong><span>${chain}+${k.assist} › 援护命中 › 前+${k.special}</span>
          </div>
          ${commands.map(([id, input]) => {
            if (id === 'burst' && awakened) return '';
            const move = id === 'burst' ? f.moves.burst : form.moves[id];
            const tip = id === 'burst' ? f.moveListSummary.burst : form.moveListSummary[id];
            const cost = move.energyCost ? `<small>${move.energyCost / ENERGY_PER_BAR}格</small>` : '';
            return `
              <div class="move-row">
                <span class="move-input">${input}</span>
                <strong>${move.displayName}${id === 'light1' ? combo : ''}${cost}</strong>
                <span class="move-desc">${move.groundOnly && move.ultimate ? '地面：' : ''}${tip}</span>
              </div>`;
          }).join('')}
        </div>
      `;
    };

    this.modalOverlay.classList.remove('hidden');
    this.modalOverlay.innerHTML = `
      <div class="modal-card move-guide">
        <div class="modal-header">
          <h3>出招表与连段</h3>
          <button class="pixel-btn primary" id="close-movelist" type="button">关闭</button>
        </div>

        <div class="move-basics">
          <strong>＋ 同时按，› 依次按。</strong>前是朝向对手，换边后反过来。${layout === 'classic' ? 'N1 至 N6 指小键盘。' : ''}<br>
          ${this.roster === FIGHTER_ROSTER ? '按住攻击只打一套，招牌连段需手动接招。收尾前' : '普攻前四段'}命中后可插入前攻、后攻各一次，松开方向继续普攻。先单按技能，松开后马上按方向＋技能补招。下接前不必搓斜向。<br>
          上方援护独立三格：主动叫人扣两格，受击或格挡硬直中解围扣三格；使用后停回两秒。耐力 ≥ 55 可瞬步替身。F1 显示判定框。<br>
          <strong>地面满三格时，攻击＋跳跃爆气。</strong>觉醒后整套换招，所有必杀每次一格，可重复使用，不改变觉醒剩余时间。
        </div>

        <div class="movelist-grid">
          ${renderCol(0)}
          ${renderCol(1)}
        </div>
      </div>
    `;

    this.modalOverlay.querySelector('#close-movelist')?.addEventListener('click', () => {
      this.showMoveList = false;
      this.paused = false;
      this.modalOverlay.classList.add('hidden');
      this.updateToolbarAndKeybar();
    });
  }

  private showResultOverlay(state: MatchState): void {
    const winner = state.winnerSlot !== null ? state.fighters[state.winnerSlot] : null;
    const winnerLabel =
      winner === null
        ? '平局 DRAW'
        : `${winner.slot === 0 ? '1P' : this.selectedMode === 'ai' ? 'AI (2P)' : '2P'} ${winner.config.name} 获胜！`;

    this.resultOverlay.classList.remove('hidden');
    this.resultOverlay.innerHTML = `
      <div class="result-banner">
        <div class="title-sub">MATCH COMPLETE</div>
        <div class="result-winner">${winnerLabel}</div>
        <div class="result-sub">最终比分 ${state.wins[0]} : ${state.wins[1]} · 云巅武道台</div>
        <div class="result-actions">
          <button class="pixel-btn primary" id="res-rematch" type="button">再来一局</button>
          <button class="pixel-btn" id="res-select" type="button">重新选人</button>
          <button class="pixel-btn" id="res-home" type="button">返回主菜单</button>
        </div>
      </div>
    `;

    this.resultOverlay.querySelector('#res-rematch')?.addEventListener('click', () => this.startBattle());
    this.resultOverlay.querySelector('#res-select')?.addEventListener('click', () => this.openCharacterSelect());
    this.resultOverlay.querySelector('#res-home')?.addEventListener('click', () => this.goToTitle());
  }

  private handleCombatEvents(events: CombatEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'sfx' && ev.sfx) {
        this.sound.play(ev.sfx, ev.pan, ev.slot, ev.charge);
      } else if (ev.type === 'cancelCharge' && ev.slot !== undefined) {
        this.sound.cancelCharge(ev.slot);
      }
    }
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.review) {
        if (import.meta.env.DEV) this.meter?.pause();
        this.accumulator = this.review.playing ? this.accumulator + dt : 0;
        while (this.accumulator >= FIXED_DT && this.review.playing) {
          this.accumulator -= FIXED_DT;
          this.handleCombatEvents(this.review.advance());
        }
        this.review.render(this.renderer, this.ctx);
      } else if (this.screen === 'battle' && this.match) {
        if (import.meta.env.DEV) {
          if (this.paused) this.meter?.pause();
          else this.meter?.begin(this.match);
        }
        if (!this.paused) {
          const awake = !!this.match.fighters[0].burstFrames;
          this.accumulator += dt;
          while (this.accumulator >= FIXED_DT) {
            this.accumulator -= FIXED_DT;
            const hitstop = this.match.hitstopFrames > 0;
            const p1Input = this.input.pollSlot(0, hitstop);
            let p2Input: InputSnapshot;
            if (this.match.mode === 'pvp') {
              p2Input = this.input.pollSlot(1, hitstop);
            } else {
              p2Input = this.ai.computeInput(this.match, 1);
            }

            const inputs: [InputSnapshot, InputSnapshot] = [p1Input, p2Input];
            const events = stepMatch(this.match, inputs, (slot, key) => {
              if (slot === 0 || this.match?.mode === 'pvp') {
                this.input.consumeBuffer(slot, key);
              }
            });
            this.history?.record(this.match, inputs, events);
            this.handleCombatEvents(events);

            if (this.match.phase === 'match_over' && !this.resultShown) {
              this.resultShown = true;
              this.showResultOverlay(this.match);
            }
          }
          if (this.duel && awake !== !!this.match.fighters[0].burstFrames) this.updateToolbarAndKeybar();
        }
        if (import.meta.env.DEV && !this.paused) this.meter?.drawing();
        const camera = this.renderer.renderMatch(this.ctx, this.match, this.input.getLayout());
        if (!this.paused) this.history?.setCamera(camera);
        if (import.meta.env.DEV && !this.paused) this.meter?.end(now, this.match);
      } else {
        this.menuFrame += 1;
        this.renderer.renderMenuBackdrop(this.ctx, this.menuFrame);
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    if (import.meta.env.DEV) this.meter?.destroy();
    window.removeEventListener('keydown', this.handleShortcut);
    this.sound.stopAll();
    cancelAnimationFrame(this.rafId);
    this.input.detach();
  }
}
