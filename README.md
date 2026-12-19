# 纸间 · Papercraft

[Papercraft](https://github.com/xikhar/papercraft)（作者 xikhar，MIT）的非官方展示页：一个把任何题材折成可游玩的 3D 纸艺世界的 Agent Skill。本站用中文完整拆解它的材质法则、结构积木、图库、多格式输出、纸声合成与创作流水线，并在首页实时搭起一座可折叠的原创纸艺剧场「纸上山海」。

![桌面端首屏](preview/desktop.png)

## 运行

环境：Node 26.15.1（见 `.node-version`）、pnpm 12.30.1。

```bash
pnpm install
pnpm dev        # 本地开发（vp dev）
pnpm build      # 类型检查 + 生产构建（tsc && vp build）
pnpm preview    # 预览构建产物（vp preview）
```

## 技术栈

- **Vite+ 1.11.1 + pnpm 12.30.1 + Node 26.15.1**（`vp dev / vp build / vp preview`，Rolldown 内核、TypeScript 7.1）
- **three.js r187**：首页 3D 舞台由 Papercraft 运行库 `paperkit-3d` 与自写场景 `src/three/world.ts` 在本页实时搭建，不使用视频或贴图替代
- **Papercraft v0.8.0 运行库**（`src/vendor/papercraft/`）：`paperkit-2d`、`paperkit-3d`、`paper-motion`、`paper-sound`（仅取翻页收集器）、`paper-life`
- **自研 Web Audio 纸声引擎**（`src/audio/paper-audio.ts`）：运动包络驱动的多段气流滤波、纤维颗粒、回弹轻碰与落纸声，全站共用单一 AudioContext 与桌面短混响总线
- **@fontsource** 自托管字体：思源宋体 / 思源黑体 / 马善政毛笔楷书

## 页面

| 区块 | 内容 |
| --- | --- |
| 开卷 · 首屏 | 主标题、安装命令、版本信息，以及可拖拽、三套光照（白昼 / 暮色 / 夜游）、一键开合、自动巡游、实时纸声的「纸上山海」3D 舞台 |
| 壹 · 一眼认识 | Papercraft 的定位与 6 条材质法则（厚度、死哑光、彩色影子、叠层印刷、切边高光、移轴焦带），每条配手绘结构示意 |
| 贰 · 能力图谱 | 8 张 Bento 卡：3D 纸艺世界、Paper UI、程序化印刷、动效/镜头/声音、结构积木、多格式输出、素材家底、Agent 工作流 |
| 叁 · 结构实验室 | 5 个可切换面板：十字卡族、盒式折叠、双檐塔、栈桥平台、层叠浮雕与图切卡，配 SVG 结构图、要点与 API 签名 |
| 肆 · 纸上画廊 | 41 条图库条目，可按精选（8）/ 纸艺世界（10）/ 研究实录（16）/ 动效短片（6）筛选；点开灯箱可播放 6 段动效短片 |
| 伍 · 一稿多形 | 切割垫上的 16:9 / 9:16 / 1:1 / 4:5 画框切换，展示安全区、字幕带与按钮列如何随画框重排 |
| 陆 · 会响的纸 | 暖纸 / 脆纸 / 软纸三套纸材预设，同一 AudioContext 实时合成；点击预设、大卡、小片、合上或同向连翻五页即可试听 |
| 柒 · 流水线 | 读题 → 规格 → 试卡 → 世界 → 复盘五步，以及 Agent 如何把方法写成可执行节奏 |
| 捌 · 开始创作 | 安装命令、GitHub 链接、6 个运行库标签与 3 张可直接对 Agent 说的提示词票卡 |
| 页脚 | 声明非官方展示页、MIT 许可与构建版本 |

桌面与移动端截图：

![移动端首屏](preview/mobile.png)

## 目录

```
src/
  main.ts            页面模板、数据与全部交互
  style.css          设计系统与响应式样式（纸色 / 墨色 / 青绿 / 朱砂 / 金）
  audio/
    paper-audio.ts   纸声合成与播放引擎（三套纸材预设、单 AudioContext、短混响总线）
  three/
    types.ts         舞台与场景类型
    world.ts         原创 3D 场景「纸上山海」（山帆、宝塔、栏板桥、丹顶鹤、乌篷船等）
    stage.ts         渲染、相机、三种光照 mood、开合折叠、拖拽与自动巡游
  vendor/papercraft/ Papercraft 运行库（含 LICENSE 与类型声明）
public/
  media/gallery/     画廊图片
  media/motion/      动效短片 mp4 与封面 webp
  favicon.svg        自绘纸艺立方体图标
```

## 部署

推送到 `main` 会自动触发 `.github/workflows/deploy.yml`：安装依赖、类型检查并构建，再通过 GitHub Pages 官方 Actions 发布 `dist`。线上地址为 <https://papercraft.ndjp.net/>，自定义域名由 `public/CNAME` 声明。

## 说明

- 这是一个非官方展示页，与 Papercraft 原作者无隶属关系；图库与动效素材来自上游仓库，版权归原作者所有。
- 纸声由 Web Audio 实时合成，默认静音；首次点击任意纸声控件后开启。3D 舞台与纸声台各持独立音量与间距门限，但共用同一个 AudioContext、压缩器与桌面短混响。
- 舞台支持 `prefers-reduced-motion`，WebGL 不可用时会显示静态降级提示。