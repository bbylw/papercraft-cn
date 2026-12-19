# papercraft

> 本文为 [xikhar/papercraft](https://github.com/xikhar/papercraft/blob/main/README.md) 官方 README 的中文翻译。

一个 Agent Skill，用于以统一的手工**立体纸艺（pop-up papercraft）风格**制作游戏、交互场景、网页、动画与视频，适用于任何题材：带纤薄切边的印刷卡纸从印刷地面沿铰链立起，柔和的分层阴影染上整个世界的色彩，移轴微距镜头俯视纸艺世界，铰链动作平稳克制，还有轻柔的纸声。

它传授整套方法，并带来从一款已发行的 three.js 立体书游戏里打磨出的宝贵数值：什么让一帧画面看起来像一张实拍的纸模型（哑光纸、每一处印刷都是一幅带对比点缀的小型分层纸拼贴、纤细的深色切边配受光侧的浅色高光、被世界色彩晕染的柔和阴影、由厚实纸片构成的密集世界、移轴微距镜头）；如何用一组可扩展的结构类型搭出任何部件（插槽十字卡、层叠平面卡、折叠盒与棱柱、穹顶、印刷水面，以及供任何可行走物体使用的搭建式甲板、桥梁和楼梯）；纸如何运动、拥有生命与发出声音；如何搭建一个卡纸之间永远不会互相穿插的角色；以及一套“测量—评判”循环。

你的提示词与参考素材决定这个世界：它的色板、地面、建筑、生物与天气。参考素材是确定方向的一种方式：一张纸模型的照片可以直接作为外观目标，而照片、草图或情绪板则提供主题与设计，由 Agent 用纸重新搭建出来。只有你明确要求时它才会使用图像生成器；一切都可以用代码制作。来自源游戏的五个世界组成的画廊展示了质量标准，每个世界都附有生成它的提示词；另外十六幅画面（珊瑚礁、空间站甲板、雨中的城市、室内、网页 UI、角色设定图……）则展示了这种风格能延伸多远——这些都不是用来照搬的内容。Agent 会为自己的题材设计并编写部件；随附代码只是基础设施（纸、卡纸、分层印刷、铰链、光照、镜头、行走与生命），再加上来自一个乡村世界的完整示例。

同一个世界可以渲染成任何画幅：16:9 影片、9:16 竖屏短视频、方形或 4:5 帖子、4K 母版、超宽静帧或手机页面。镜头以画幅短边为基准；竖屏画幅会拉近镜头，并让主体避开平台的文字说明；印刷精度与景深模糊则会随分辨率调整。`capture.py` 可以按标准尺寸渲染静帧与 MP4 短片（`--size reel`、`square`、`4k` 等）。

## 安装

```bash
npx skills add xikhar/papercraft
```

也可以把 `skills/papercraft/` 复制到你的 Agent 技能文件夹中。它适用于任何支持 [Agent Skills](https://agentskills.io) 的 Agent（Claude Code、Codex、Cursor、Gemini CLI、OpenCode 等）。然后只需提出一个关于纸的想法：

- “把我们的面包店落地页做得像一本立体故事书”
- “一个会从地面折叠立起的港口小镇 three.js 小场景”
- “火星上的穹顶纸艺立体模型，配一辆会弹出来的火星车”
- “一段 20 秒的纸艺立体模型动画，表现城市苏醒，渲染成 mp4”
- “建在泻湖上的高脚夜市，用我附上的照片里的配色”
- “根据这张情绪板做一个森林神社；先生成几张概念画面，让我挑一张”
- “一段 8 秒的竖屏短片：纸艺灯塔小镇在黎明时分醒来”

## 包含内容

```
skills/papercraft/
|-- SKILL.md           材质模型、从参考素材确定方向、纸艺规范、路由、工作流程、检查
|-- references/        按需加载：gallery、structures（结构类型）、look、palettes、
|                      mechanisms、motion、worlds、procedural art、formats（尺寸、安全区、导出）、
|                      image-gen（可选参考）、sound、paper UI、three.js、2D web、engines、process
|-- assets/
|   |-- lib/           基础设施，直接导入使用：
|   |   |-- paperkit-2d.js    纸页、裁切轮廓、ngon/roundedRect/cloud、轮廓校验、
|   |   |                     分层印刷、绘图转裁切件、2D decks（栈道、平台甲板）
|   |   |-- paperkit-3d.js    纸质材质、有厚度的卡纸、覆膜 imageCard 裁切件、
|   |   |                     extrudedLayerStack 浮雕、铰链、十字卡家族、扇形对、
|   |   |                     任意平面上的盒折与棱柱折、平台、PCSS 柔和阴影、微距镜头
|   |   |-- paper-motion.js   锁存纸弹簧、风摆、固定时钟、行走场、glideSchedule、
|   |   |                     polarCameraPos、带切镜与循环接缝的 checkContinuity
|   |   |-- paper-sound.js    程序化纸声拟音、warm/crisp/soft 预设、收集器、WAV 导出
|   |   |-- paper-music.js    程序化毛毡钢琴、木厅混响、竖琴与铃音、实时与离线
|   |   `-- paper-life.js     天气、飞行物、烟雾、爆裂粒子、云影、感知地形的生物
|   |-- examples/      供阅读的完整示例，而非需要拼装的零件：countryside.js（一个世界的部件与
|   |                  印刷）、built-ground.js（桥、带梯梁的楼梯、坡道、石砌台地、小屋）
|   |-- templates/     popup-3d（three.js：固定骨架；主角可选，影片可通过脚本编排部件的立起、
|   |                  镜头、光照变化与配乐）与 popup-2d（Canvas 2D：可行走主角的世界），
|   |                  各带一个可替换的示例场景；popup-3d/structures.html：以纯占位符展示
|   |                  铰链结构类型
|   |-- gallery/       源游戏中的五个世界（森林、沙漠、雪地、春日、秋日）：质量标准，
|   |                  每个都在 references/gallery.md 中配有对应提示词；gallery/range/：
|   |                  十六幅以同一工艺生成的其他题材与作品类型的方向画面
|   `-- lights.json    按光照条件划分的灯光预设（主光、补光、阴影颜色、雾霭）
`-- scripts/           capture.py（任意画幅尺寸的无头静帧与色彩校验 MP4，timeline=、time= 影片静帧，
                       --audio 混音、--loop、--verify-frames、行走、构建报告）、
                       extract_cutouts.py（色键抠图分割与去溢色）、measure.py（外观指标）、
                       ab_sheet.py、paper_textures.py
tests/                 node tests/unit.mjs（工具库中不依赖引擎的部分）；python tests/cutouts.py
                       （在已知答案的手绘纸页上测试挖切分割）；python tests/browser.py
                       （真实浏览器中的模板：页面错误、外观检查、主角穿插、两条捕获路径的视频
                       与色彩、影片的光照、灯具与静帧、音频电平；约三分钟）
```

模板是固定骨架，外观可替换：通过 http 提供 `skills/papercraft/assets/`（`npx serve skills/papercraft/assets` 或 `python -m http.server -d skills/papercraft/assets 8000`），然后打开 `/templates/popup-3d/` 或 `/templates/popup-2d/`（`/templates/popup-3d/structures.html` 展示各种铰链结构类型）。两个示例场景都支持用 WASD / 方向键控制主角行走（`?still` 可切到固定总览）；3D 骨架也可以在没有主角的情况下运行（立体模型、影片），2D 骨架则需要一个主角。在自己的项目中，复制 `assets/lib/` 和模板骨架（3D 用 `harness.js`，2D 用 `harness-2d.js`），编写自己的 `scene.js`，并把页面 import map 中的 `"papercraft/"` 指向存放 `lib/` 的文件夹。添加 `?size=1080x1920`（或 `?aspect=9:16`）即可查看其他画幅。若需审阅画面，运行 `python skills/papercraft/scripts/capture.py <project folder> overview "walk=x,z;x,z"` 会以无头模式渲染（需要带 Chrome 的 Playwright，视频还需要 ffmpeg），并报告构建耗时、最慢的印刷层、主角卡纸是否彼此穿插以及任何页面错误；`--size reel "clip:timeline=8,30" --audio` 会渲染一段带声音的竖屏短片并编码为 MP4。

## 许可证

MIT