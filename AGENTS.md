# 星炎乱斗 · 接手指南

先看 [README](README.md) 启动游戏，用自由练习场和 `F1` 查看实际判定。本仓库用原生 TypeScript、DOM 和 Canvas 2D，不需要框架或第二套游戏循环。

**新对话从这里接手**：调整角色先查 [七名主战的原型、代码 ID 和招式](docs/fighters.md#角色原型与招式对照)，再读 [实战对照与试打流程](docs/fighter-rework.md)。七人都已有常态、觉醒两套逐招动作，保留原 ID 和选人顺序。改共用规则先读 [对战设计](PRODUCT.md#对战设计)，不要把某一人的特例推广给全员。

初次运行 `npm ci`，开发用 `npm run dev`。交付前运行 `npm test` 和 `npm run build`（包含严格类型检查）。菜单和出招表用中文，按键从当前布局生成。

## 从哪里读

| 要改什么 | 入口与约束 |
|---|---|
| 启动、选人、暂停、出招表 | `src/main.ts` → `src/ui/app.ts` 的 `FightGameApp`。出招表与点播共用 `src/ui/moveCommands.ts`。`src/styles/main.css` 只负责页面层。 |
| 逐帧查看和性能 | `src/ui/practiceReview.ts` 控制正式版练习场的时间轴。`engine/demonstration.ts` 用输入演示，`engine/replay.ts` 从快照和输入复现。`src/ui/frameMeter.ts` 是开发版 F2 监测。 |
| 操作和电脑 | `src/engine/input.ts` 维护两套布局、按下瞬间方向和输入缓冲。显示按键用 `controlKeys`。`ai.ts` 生成同一种 `InputSnapshot`，不能绕过出招判定。 |
| 实际对战 | `src/engine/types.ts` 定义单位和数据。`combat.ts` 的 `stepMatch` 每秒 60 个逻辑帧，处理输入、状态、碰撞、援护、飞行物和胜负。不要在绘制里改对战状态。 |
| 觉醒与气量 | `src/engine/forms.ts` 的 `fighterForm`、`nextMove` 决定接下来能用的招式，`requiredEnergy` 决定门槛。不要按方向键或 `ultimate` 一律要求三格。 |
| 主战与援护 | `src/content/fighters/index.ts` 的有序模块列表派生 `FIGHTER_ROSTER`，前两项决定默认 1P、2P。援护仍在 `src/content/assists/index.ts`。运行时状态属于 `FighterRuntime`，不能改共享配置。 |
| 动作和画面 | `fighters/<id>/index.ts` 组装招式，`art.ts` 负责本人的造型、动作、选人构图、特写和特效。`spriteSheet.ts` 按需缓存，`renderer.ts` 合成。特殊轨迹、F1 和碰撞共用 `engine/finishers.ts`、`poses.ts` 与 `combat.ts` 的坐标。 |
| 音效 | `combat.ts` 在动作或碰撞时发事件，`ui/app.ts` 交给 `engine/sound.ts` 调度。公共音色在 `src/content/sounds.ts`，专属音色在角色目录的 `sounds.ts`。蓄力事件标 `charge: true` 才会随打断停声。不要在绘制、击停或拖帧时补播。 |

## 修改共用对战规则

- **输入到结算**：`FightGameApp.startLoop` 按固定步长调用 [stepMatch](src/engine/combat.ts)。正常战斗帧内先处理双方输入，再更新状态、位移与身体分离，随后结算近战、援护、飞行物，最后更新特效和胜负。`frameCount` 在特写和击停期间也会递增，出招用 `stateFrame`，不要按显示帧或毫秒计伤害。
- **按键与连段**：[InputManager.pollSlot](src/engine/input.ts) 记录按下时的方向，动作键缓冲为 6 帧，击停时不衰减。`handleFighterControl` 处理接招窗口、命中才能接的分支和援护接力。`moveConnected` 是本次出招是否打中；屏幕仍显示连击数不代表可以继续接招。
- **三种资源分开算**：必杀和爆气花气，普通瞬步花 26 点耐力，受击或格挡时的替身花 55 点耐力。主动援护花两格援护槽，受击或格挡硬直中解围花三格，消耗后停回 120 个战斗帧。援护门槛由 `assistCost` 统一提供给战斗、电脑和界面。
- **伤害与反制**：`applyHitToDefender` 区分格挡、破防与命中。未破防的正面格挡只扣防御伤害，至少留 1 点生命。连击从第 4 击起每击少 8 个百分点，最低 45%；重复同一个近战起手会触发击倒保护，同一招的多个判定不算重复起手。改动后要试墙角、替身与援护解围。
- **跨角色检查**：改了 `MoveDef`、指令、气量或命中规则，同时核对 [电脑选招](src/engine/ai.ts)、[出招表](src/ui/moveCommands.ts)、[点播](src/engine/demonstration.ts)、[镜头与 F1](src/engine/renderer.ts) 以及 [名册驱动的对战测试](src/engine/__tests__/combat.test.ts)。不要只用练习场木桩判断平衡。
- **可回放性**：只在练习场记录双方送入 `stepMatch` 的输入。每 30 帧保存一次运行时快照，最近 600 帧可见。新增可变状态要同步 [快照复制](src/engine/replay.ts) 和[回放对照测试](src/engine/__tests__/replay.test.ts)，不要深拷贝共享动作表。真实接触从 `contact` 事件取，不用掉血次数推测。

## 新增主战：以折锋为例

1. 读[折锋入口](src/content/fighters/zhefeng/index.ts)、[模块约定](src/content/fighters/module.ts)和 [kit.ts](src/content/fighters/kit.ts)。用 `fighter` 装配属性、三套配色、`form('normal', …)`、`form('awakened', …)` 与爆气说明。用唯一 `id` 将 `{ config, createLegacy, art, sounds? }` 加入[主战名册](src/content/fighters/index.ts)。未知 ID 会报错。所有素材内置，替换后重新构建。
2. 每种形态都要有完整的 `FighterForm`。`form(形态, 动作表, 普攻参数, 专属技)` 装配五个普攻动作、[links.ts](src/content/fighters/links.ts) 的连段分支和十项专属技，`fighter` 的最后一个参数 `staging` 负责放手与爆气。`burst` 只在常态表中，是启动动作，不是觉醒后可以重复按的招式。
3. 命中框的 `id` 在同一招内不能重复；`hit` 默认按起始帧命名。单按技能后的方向派生用 `forms.ts` 的 `followFrame`，玩家和电脑共用。弹组默认等全部发完；没有弹体时显式给出派生帧，四个方向可用 `routes` 各自定义。`sourceMove` 区分不同次出招，`null` 表示援护，别让旧弹命中替新招解锁连段。
4. 有新主题时扩展 `FighterTheme` 和 `src/content/stages/martialArena.ts` 的舞台用色。专属弹体和命中特效分别注册在 `art.shots` 和 `art.impacts`。`impact` 决定接触画面，`sfx`、`impactSfx` 只管声音。复杂必杀检查 `track` 或 `model.superFrames`、特写和实际命中帧。给有距离限制的必杀设置 `aiRange`。
5. 在 [combat.test.ts](src/engine/__tests__/combat.test.ts) 用输入推进实际对局；名册驱动的测试自动覆盖新人。浏览器里检查双方换边、同角色异色、援护、暂停重选和出招表。同步手册与形态对照图。

## 调整逐招动作

- 七人都用 `model.kind: 'poses'`。在自己的目录接好 `pose.ts`、`frames.ts`、`staging` 和 `art` 的绘制入口。两套形态都要有 `stances`，所有招式包括爆气都要有 `track`。不要通过 `pose.edge` 猜身份，也不要借用别人的特写图块。
- [炎武](src/content/fighters/yanwu/frames.ts)、[星铠](src/content/fighters/xingkai/frames.ts)等用 `body` 编排关节，`handLaunch` 从出手姿势取手掌，五条悟用 `launchAt` 从指尖发射。自由弹在放手帧已前进一次，持续光束则贴住手臂。残像事件只填 `kind: 'dashAfterimage'`、帧号和持续帧数，沿用出手时的招式、配色与形态。
- 近战按身体或武器端点计算。只有独立攻击范围显式写 `hit.anchor`：`fighter` 随本体（彗星拳），`target` 用起手时的落点（无量空处、天锁斩月），`skyCore` 随元气弹。`requiresHit` 表示前段命中且对手仍在受击，F1 与碰撞共用 `activeStrike`。炭治郎的 `approachGap` 只限制向标记的位移，命中仍看刀路；无弹派生见[鸣律](src/content/fighters/minglv/index.ts)。
- [折锋动作表](src/content/fighters/zhefeng/frames.ts)和[纸鸢动作表](src/content/fighters/zhiyuan/frames.ts)按形态、招式 ID 写 `[起始帧, 姿势, 可选的发力部位]`，从第 1 帧开始，保持到下一张。坐标以脚下为原点，向右为正，向上为负。`FighterInk` 在三倍像素网格绘制，不改战场单位。画面、残影和特写都要带上当次 `MoveDef`，不能只传通用动画名。
- [choreography.ts](src/content/fighters/choreography.ts) 在装配时校验接触帧。刀刃、手掌、脚、苦无和黑棒的端点生成实际命中框；有效期不会超过该姿势。调整落点要改姿势，不要只改 `hit` 的初始距离。起手音属于动作，命中、格挡、破防声由碰撞结果决定。
- 普攻每段只标一个发力部位，`kit.ts` 据此取判定起始帧。`beats` 按段配置追步、击退和衔接，末段另给 `lift`；`comboStops` 按五个动作 ID 配置击停，实际顺序读 `lightChain(config)`，三连和四连也以 `light5` 收尾。
- **正式名册** `FIGHTER_ROSTER` 用各模块的 `config`。沿用的 `trial.combo` 是正式地面普攻，`trial.signature` 供提示、点播和电脑选键；玩家手动接分支。近战按手脚或刃线判定，击倒姿势依次为上升、下落和着地。仅开发版对照和测试用 `createLegacy` 另行装配旧五连；`/?duel=1` 从旧版开始，`/?duel=1&trial=1` 从新版开始。核对[招牌实打](docs/fighter-rework.md#七人招牌连段的试打对照)。
- 折锋和鸣律的 `pose.sweep` 标记连续挥动的刀刃。只有带发力部位的姿势启动判定，紧随的同刃姿势沿用同一命中 ID；碰撞和 F1 取当帧握点到刀尖，拖尾和交剪的副刃不补伤害。
- `footwork.runTicks` 是移动每张姿势的逻辑帧数。`dash` 给 `dashFrames - 1` 个正权重，装配时按平均值归一，最后一帧仍按原规则刹停。瞬步采用起步时的形态；`plant` 是可立即操作的落脚姿势。
- `trialMoonFrames`（旧版为 `blackMoonFrames`）、`shurikenRelease` 是发射帧，不是命中帧。核对实战间隔要算上飞行和击停：击停时角色、弹体、冷却与横幅冻结，只有带 `impact` 的接触特效继续消散。用 `stepMatch` 的接触与音效事件对照回放，别按绘制次数计时。
- 月牙十字冲由短刀先横划，长刀纵斩时才发 `getsugaCross`。鸣人的 `pose.chakra` 记录掌心球种类、中心与半径：[chakraArt.ts](src/content/fighters/zhiyuan/chakraArt.ts) 在手中绘制，螺旋丸走近战，手里剑在放手帧改由弹体绘制。不要让蓄势、残影或结印时的辅助分身造成额外命中。
- 持丸跑动换脚时复用同一个 `chakra` 对象，保留同一段有效判定。全力十字和手里剑用 `shot` 的 `hold` 配置非末击，弹体本身配置末击；`hitsRemaining` 包含首尾，`hitIntervalFrames` 不含击停。只有命中并造成受击硬直才会原地停驻，后续仍要检查重叠。格挡、替身、解围和跨回合都不能留下追踪伤害。
- [duelPortraits.png](src/content/duelPortraits.png) 是两列八行的特写图集，每格 352×190。前三行是一护单刀／双刀、鸣人常态／九喇嘛过渡、六道两种特写；后五行依次为悟空、星矢、奥特曼、炭治郎、五条悟，每行常态在左、觉醒在右。特写与逐帧像素精灵分开，图片不参与碰撞。
- 分身是招式内的独立动作，不进飞行物或援护列表。`echoRange` 限制起手锁定的最远位置；[poses.ts](src/engine/poses.ts) 的 `echoActor` 从该位置和当前招式帧计算分身的步法与朝向。取消招式即取消后续补击。试一次挥空、一次受击打断、一次贴墙换边，确认没有追踪或残留判定。
- 常态三格技的临时造型只标记 `pose.finisher`，不能改 `burstFrames` 或 `moveAwakened`。`targetRange` 固定起手时的地面落点。天锁斩月的斩击框以落点为原点，超大玉分身的 `drop` 使手掌和命中框一起俯冲；八个分身和本体投出的手里剑则各自保留发射时的 `VolleyArc`。改动 [finishers.ts](src/engine/finishers.ts) 的时序和轨迹时，同步检查[折锋](src/content/fighters/zhefeng/effects.ts)与[纸鸢](src/content/fighters/zhiyuan/effects.ts)的必杀绘制、F1、镜像站位和投掷中途被打断的情况。

## 容易漏掉的边界

- `burstFrames` 控制新输入；已经启动的招式看 `currentMove` 和 `moveAwakened`，发出去的弹体保留 `burstActive`。计时结束不能把正在打的招切成另一招。回合重置要清掉形态、弹体与临时状态。
- 练习场自动回气会掩盖扣费错误。用本地双人验证：常态方向必杀 299 点不足、300 点可用；觉醒后 99 点不足、100 点可用、200 点可连放两次。击停和特写期间计时暂停，出招本身不改剩余时间。
