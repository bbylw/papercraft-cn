import '@fontsource/noto-serif-sc/600.css';
import '@fontsource/noto-serif-sc/900.css';
import '@fontsource/noto-sans-sc/400.css';
import '@fontsource/noto-sans-sc/500.css';
import '@fontsource/noto-sans-sc/700.css';
import '@fontsource/ma-shan-zheng/400.css';
import './style.css';
import { createPaperStage, type PaperStage } from './three/stage';
import type { MoodName } from './three/types';
import { PaperAudioEngine, type PaperPresetId } from './audio/paper-audio';

/* ----------------------------------------------------------------------------------------------------------------
 * Small helpers & icons
 * -------------------------------------------------------------------------------------------------------------- */

const REPO = 'https://github.com/xikhar/papercraft';
const INSTALL_CMD = 'npx skills add xikhar/papercraft';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T | null;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];

const icons = {
  arrow: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowDown: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 4v15M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="8" y="8" width="11" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  github: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.63.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.86.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.4.2 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.93-2.35 4.8-4.58 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.25 10.25 0 0 0 22 12.23C22 6.58 17.52 2 12 2z"/></svg>',
  volume: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9.5v5h3.6l4.4 3.6V5.9L7.6 9.5H4z" fill="currentColor"/><path class="wave" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9.5v5h3.6l4.4 3.6V5.9L7.6 9.5H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
};

/* ----------------------------------------------------------------------------------------------------------------
 * 1. Gallery data — worlds, studies, motion (all copied from the upstream gallery notes)
 * -------------------------------------------------------------------------------------------------------------- */

type GalleryKind = 'world' | 'study' | 'motion';
interface GalleryItem {
  id: string;
  kind: GalleryKind;
  src: string;
  video?: string;
  title: string;
  subtitle: string;
  desc: string;
  tag: string;
  tags: string[];
  size: 'wide' | 'normal' | 'tall';
  featured?: boolean;
  duration?: string;
  moments?: string[];
}

const G = (id: string, file: string) => `/media/gallery/${file || id}.jpg`;
const M = (id: string, file: string) => `/media/motion/${file || id}.webp`;

const gallery: GalleryItem[] = [
  // --- five worlds + night + close-ups ------------------------------------------------------------------------
  {
    id: 'spring-gardens', kind: 'world', src: G('spring-gardens', 'spring-gardens'), size: 'wide', featured: true,
    title: '春日花园', subtitle: 'Spring Gardens · 可在游戏中漫步的世界', tag: '纸艺世界',
    desc: '粉白花树、紫藤拱门、郁金香花槽、玻璃温室与石灯笼。粉白花冠用十字卡立起，花瓣随风轻飘，蝴蝶与羔羊让花园有自己的节奏。',
    tags: ['十字卡花树', '盒折温室', '飘落花瓣', '十字卡'],
  },
  {
    id: 'snow-hamlet-night', kind: 'world', src: G('snow-hamlet-night', 'snow-hamlet-night'), size: 'normal', featured: true,
    title: '雪村夜灯', subtitle: 'Snow Hamlet · 夜', tag: '纸艺世界',
    desc: '同一座雪村，只换灯光，不重绘任何一张卡：靛蓝月色铺在石板与雪地上，琥珀窗光与灯池把冷夜点亮。',
    tags: ['夜间重打光', '盒折木屋', '纸雪花', '暖窗'],
  },
  {
    id: 'autumn-farmland', kind: 'world', src: G('autumn-farmland', 'autumn-farmland'), size: 'normal', featured: true,
    title: '秋日农田', subtitle: 'Autumn Farmland', tag: '纸艺世界',
    desc: '红瓦小屋带扇贝形屋瓦、奶油色墙面与被点亮的窗。橙红树冠与青绿灌木形成对比；落叶会停在纸面上，烟囱会冒烟。',
    tags: ['扇贝屋瓦', '层叠灌木', '落叶', '炊烟'],
  },
  {
    id: 'desert-oasis', kind: 'world', src: G('desert-oasis', 'desert-oasis'), size: 'normal', featured: true,
    title: '沙漠绿洲', subtitle: 'Desert Oasis', tag: '纸艺世界',
    desc: '沙丘像 V 折半圆帆片一样按明度层层退远；棕榈、条纹帐篷与骆驼围着唯一的碧蓝水池，正午的阴影短而暖。',
    tags: ['V 折沙丘', '十字卡棕榈', '条纹帐篷', '暖棕阴影'],
  },
  {
    id: 'pine-forest', kind: 'world', src: G('pine-forest', 'pine-forest'), size: 'normal',
    title: '雾中松林', subtitle: 'Pine Forest', tag: '纸艺世界',
    desc: '层叠针叶树、巨型红蘑菇、苔藓倒木与蕨类。低饱和的苔绿地面上几乎没有路，空地与围栏承担构图，夜里萤火亮起。',
    tags: ['层叠松树', '盒折倒木', '低雾', '萤火'],
  },
  {
    id: 'snow-hamlet', kind: 'world', src: G('snow-hamlet', 'snow-hamlet'), size: 'normal',
    title: '雪中小村', subtitle: 'Snow Hamlet', tag: '纸艺世界',
    desc: '木屋是盒式折叠：原木端头、厚雪屋顶、扇贝冰凌与砖砌烟囱。雪地的阴影是长春花蓝，松树每一层都顶着白雪。',
    tags: ['盒折木屋', '雪松', '冰屋', '冷蓝填充光'],
  },
  {
    id: 'spring-gardens-close', kind: 'world', src: G('spring-gardens-close', 'spring-gardens-close'), size: 'normal',
    title: '春日花园 · 近景', subtitle: 'Close-up study', tag: '纸艺世界',
    desc: '拉近看印刷：花树是密布五瓣花的十字卡，紫藤拱门由两张侧卡与一张拱顶卡拼成，郁金香成排印在花槽里。',
    tags: ['五瓣花', '拱门', '花槽', '套色印刷'],
  },
  {
    id: 'autumn-farmland-close', kind: 'world', src: G('autumn-farmland-close', 'autumn-farmland-close'), size: 'normal',
    title: '秋日农田 · 近景', subtitle: 'Close-up study', tag: '纸艺世界',
    desc: '每片树冠用三种暖墨叠印，扇贝瓦、原木、路牌与小动物都是独立零件；近看能读到每一条切边。',
    tags: ['暖墨叠印', '切边', '路牌', '石墙'],
  },
  {
    id: 'desert-oasis-close', kind: 'world', src: G('desert-oasis-close', 'desert-oasis-close'), size: 'normal',
    title: '沙漠绿洲 · 近景', subtitle: 'Close-up study', tag: '纸艺世界',
    desc: '棕榈是十字卡：折线条纹的树干、分层叠印的叶冠与成簇椰果。帐篷用红白条纹，在沙色里一眼可见。',
    tags: ['折线树干', '椰果', '帐篷条纹', '沙纹'],
  },
  {
    id: 'pine-forest-close', kind: 'world', src: G('pine-forest-close', 'pine-forest-close'), size: 'normal',
    title: '雾中松林 · 近景', subtitle: 'Close-up study', tag: '纸艺世界',
    desc: '巨大红蘑菇用带厚度的卡纸做成帽与柄，苔藓倒木是盒折；蕨叶、松果与小狐狸在同一个尺度上。',
    tags: ['红蘑菇', '苔藓', '蕨类', '微距'],
  },

  // --- studies: 14 concept images + 2 working examples --------------------------------------------------------
  {
    id: 'paper-ui', kind: 'study', src: G('paper-ui', 'paper-ui'), size: 'wide', featured: true,
    title: '纸艺界面', subtitle: 'Paper UI · 可运行实例', tag: '研究实录',
    desc: '浏览器里真正可点的纸艺图集：票根按钮、活标签、印刷分隔线、装裱图片，以及会“按下去”的按压手感。',
    tags: ['Paper UI', '可运行实例', '票根按钮', '可交互'],
  },
  {
    id: 'material-close', kind: 'study', src: G('material-close', 'material-close'), size: 'tall', featured: true,
    title: '材质微距', subtitle: 'Material close-up', tag: '研究实录',
    desc: '微距下的纸：切边的厚度、深色轮廓线与受光侧浅色高光、叠层印刷、铰链折痕，以及被世界染过色的阴影。',
    tags: ['微距', '切边', '叠层印刷', '纤维'],
  },
  {
    id: 'railway-rising', kind: 'study', src: G('railway-rising', 'railway-rising'), size: 'normal',
    title: '升起的铁路', subtitle: 'Railway Rising · 可运行 three.js 场景', tag: '研究实录',
    desc: '一张宽银幕的可运行 3D 场景：机车正驶向缺口，最后一段双拱轨道正折起接上，与动效《午夜列车到月亮》是同一折法。',
    tags: ['可运行实例', '双拱折页', '镜头下沉', 'three.js'],
  },
  {
    id: 'reef', kind: 'study', src: G('reef', 'reef'), size: 'normal', featured: true,
    title: '珊瑚礁', subtitle: 'Reef · 没有建筑的世界', tag: '研究实录',
    desc: '完全没有建筑：十字珊瑚与海带、站在细杆上的鱼卡、印刷沙纹与冷色主光，证明这套语法不依赖房屋。',
    tags: ['无建筑', '十字珊瑚', '细杆鱼卡', '冷调'],
  },
  {
    id: 'harbour-dusk', kind: 'study', src: G('harbour-dusk', 'harbour-dusk'), size: 'normal',
    title: '海港暮色', subtitle: 'Harbour at dusk', tag: '研究实录',
    desc: '黄昏的窗格与灯池落在印刷码头上，船只是插在印刷水面卡槽里的纸卡——注意把路缘石块也做成小块。',
    tags: ['黄昏', '灯池', '水面卡槽', '码头'],
  },
  {
    id: 'night-country', kind: 'study', src: G('night-country', 'night-country'), size: 'normal',
    title: '夜之原野', subtitle: 'Night country', tag: '研究实录',
    desc: '高空广角俯看整张夜色地图：一条被点亮的路穿过暗色大地，山丘是层层平卡。桥要读成折叠结构，而不是实心模型。',
    tags: ['高空俯瞰', '夜色地图', '层叠山丘', '灯线'],
  },
  {
    id: 'space-station', kind: 'study', src: G('space-station', 'space-station'), size: 'normal',
    title: '纸艺空间站', subtitle: 'Paper space station', tag: '研究实录',
    desc: '暗色印刷甲板配面板线，舱体、储罐与走道；冷光里点着暖色实用灯。舱体应是多面棱柱，管线才是模型件。',
    tags: ['多面棱柱', '步道', '冷暖对照', '甲板印刷'],
  },
  {
    id: 'city-rain-night', kind: 'study', src: G('city-rain-night', 'city-rain-night'), size: 'normal',
    title: '雨夜城市', subtitle: 'City rain night', tag: '研究实录',
    desc: '折叠盒楼与亮起的店面，平卡人物与车辆，纸雨丝斜落。所有“湿地反光”都必须印在哑光纸面上，而不是做成亮面。',
    tags: ['折叠盒楼', '纸雨丝', '哑光反光', '夜景'],
  },
  {
    id: 'fairground-dusk', kind: 'study', src: G('fairground-dusk', 'fairground-dusk'), size: 'normal',
    title: '暮色游乐场', subtitle: 'Fairground at dusk', tag: '研究实录',
    desc: '会动的零件：摩天轮是一整张平卡圆盘，旋转木马是棱柱，还有条纹帐篷、彩旗与成串的灯笼。',
    tags: ['平卡圆盘', '棱柱', '彩旗', '灯串'],
  },
  {
    id: 'castle-village', kind: 'study', src: G('castle-village', 'castle-village'), size: 'normal',
    title: '城堡村庄', subtitle: 'Castle village', tag: '研究实录',
    desc: '地标站在由层叠卡堆出的阶梯山丘上，可折起的吊桥跨过印刷护城河，小人物与房屋构成一串微缩场景。',
    tags: ['阶梯层叠', '吊桥', '护城河', '地标'],
  },
  {
    id: 'jungle-ruin', kind: 'study', src: G('jungle-ruin', 'jungle-ruin'), size: 'normal',
    title: '丛林遗迹', subtitle: 'Jungle ruin', tag: '研究实录',
    desc: '高密度的十字卡丛林、层叠阶梯金字塔与由印刷纸卡叠出的瀑布。石块与墙体有真实的厚度。',
    tags: ['高密度十字卡', '阶梯金字塔', '瀑布纸卡', '湿热绿'],
  },
  {
    id: 'volcano-island', kind: 'study', src: G('volcano-island', 'volcano-island'), size: 'normal',
    title: '火山岛', subtitle: 'Volcano island', tag: '研究实录',
    desc: '地标由四层平卡叠成，熔岩与海面全部印刷，烟是印着螺旋纹的纸圆片——不用任何建模体积。',
    tags: ['四层平卡', '印刷熔岩', '螺旋烟', '海岛'],
  },
  {
    id: 'bakery-interior', kind: 'study', src: G('bakery-interior', 'bakery-interior'), size: 'normal',
    title: '面包房内景', subtitle: 'Bakery interior', tag: '研究实录',
    desc: '没有天花板的室内：两面大印刷墙卡围合空间，家具是折叠盒，面包与吊灯是平卡与层叠件。',
    tags: ['无顶室内', '墙卡', '折叠盒家具', '暖光'],
  },
  {
    id: 'crystal-mine', kind: 'study', src: G('crystal-mine', 'crystal-mine'), size: 'normal',
    title: '水晶矿洞', subtitle: 'Crystal mine', tag: '研究实录',
    desc: '让世界自己发光：十字水晶与灯笼照亮暗色地面，岩壁像撕开的层层纸板。',
    tags: ['自发光', '十字水晶', '暗地面', '岩壁'],
  },
  {
    id: 'canal-town', kind: 'study', src: G('canal-town', 'canal-town'), size: 'normal',
    title: '运河小镇', subtitle: 'Canal town', tag: '研究实录',
    desc: '把水当街道：运河印进纸面，桥是真正可走的折叠地面，船是卡在槽里的平卡；栏杆应是折叠结构。',
    tags: ['印刷运河', '折叠桥', '槽中船', '水城'],
  },
  {
    id: 'figure-sheet', kind: 'study', src: G('figure-sheet', 'figure-sheet'), size: 'normal',
    title: '角色设定图', subtitle: 'Figure sheet', tag: '研究实录',
    desc: '把一个角色拆成正面、侧面、背面的零件设定，每一片都能直接做成卡纸人偶——这是角色的一致性方法。',
    tags: ['零件设定', '三视图', '纸偶', '角色'],
  },

  // --- motion: six filmed transitions ------------------------------------------------------------------------
  {
    id: 'atlas', kind: 'motion', src: M('atlas', 'atlas'), video: '/media/motion/atlas.mp4', size: 'wide', featured: true,
    title: '潮汐之下的图书馆', subtitle: 'Nested folds · 10.2 秒', tag: '动效短片', duration: '10.2s',
    desc: '一本合上的地图集沿书脊翻页，书页从露出的边沿层层展开；只有新舞台足够宽时，鲸鱼才从书页里升起，载着图书管理员飞过。',
    tags: ['嵌套折页', '鲸鱼十字卡', '书页延展', '镜头拉升'],
    moments: ['0.1s 封面沿书脊翻开', '2.0s 书页从边沿层层伸出', '4.6s 鲸鱼从新舞台升起', '9.8s 鲸鱼飞过管理员'],
  },
  {
    id: 'star', kind: 'motion', src: M('star', 'star'), video: '/media/motion/star.mp4', size: 'normal',
    title: '龙门', subtitle: 'Match cut · 4.8 秒', tag: '动效短片', duration: '4.8s',
    desc: '鲤鱼眼里的一颗星，与它身边的圆点始终保持位置；镜头推进穿过星孔，在瞳孔占满画面时交换两个角色，再沿同一条线拉出龙。',
    tags: ['匹配剪辑', '鲤鱼化龙', '推镜', '剪影'],
    moments: ['0.4s 鲤鱼眼里的星', '1.3s 镜头穿过星孔', '2.2s 新眼睛出现', '4.2s 拉出化作龙的轮廓'],
  },
  {
    id: 'viaduct', kind: 'motion', src: M('viaduct', 'viaduct'), video: '/media/motion/viaduct.mp4', size: 'normal',
    title: '午夜列车到月亮', subtitle: 'Ground that moves · 4.0 秒', tag: '动效短片', duration: '4.0s',
    desc: '两片平行的拱形纸板托着一段水平铁轨。先在高处看见列车前方的缺口，再把镜头降到车轮高度，确认拱架抬起、车轮接上。',
    tags: ['会动的地面', '双拱折页', '镜头降到轮高', '接轨'],
    moments: ['0.2s 列车驶近缺口', '1.3s 拱形支架开始抬起', '2.4s 铁轨对齐接上', '3.6s 车轮越过'],
  },
  {
    id: 'tiers', kind: 'motion', src: M('tiers', 'tiers'), video: '/media/motion/tiers.mp4', size: 'normal',
    title: '大蛋糕劫案', subtitle: 'Telescoping layers · 8.6 秒', tag: '动效短片', duration: '8.6s',
    desc: '四层折叠袖套依次展开，老鼠与樱桃落在顶部；跟着糖霜的下沿看是哪一层在托着下一层，最后给后方展开的扇面留足构图空间。',
    tags: ['伸缩套层', '四层折袖', '扇面', '定格构图'],
    moments: ['0.2s 老鼠与樱桃落下', '2.6s 第一层折袖升起', '4.8s 蛋糕逐层长高', '8.2s 后方扇面打开'],
  },
  {
    id: 'peak', kind: 'motion', src: M('peak', 'peak'), video: '/media/motion/peak.mp4', size: 'normal',
    title: '黎明前的山', subtitle: 'Carried scenery · 5.3 秒', tag: '动效短片', duration: '5.3s',
    desc: '整座微缩山林、雪顶与花丛都属于同一块移动平台，平台底面也有自己的剪影与印刷。哈努曼托起它飞走，固定山脊提供尺度。',
    tags: ['被携带的风景', '移动平台', '底面印刷', '哈努曼'],
    moments: ['0.4s 哈努曼探手到山下', '2.0s 托起整座山', '3.2s 分层山脉离地', '5.0s 飞过静止山脊'],
  },
  {
    id: 'watch', kind: 'motion', src: M('watch', 'watch'), video: '/media/motion/watch.mp4', size: 'normal',
    title: '穿过怀表', subtitle: 'Camera passage · 5.2 秒', tag: '动效短片', duration: '5.2s',
    desc: '怀表盖沿铰链打开，表盘绕边缘翻转；印刷齿轮环在纵深里被拉开，镜头跟着旅人穿过它们，环的相对速度让表壳显得很深。',
    tags: ['镜头穿越', '齿轮环', '铰链表盖', '纵深'],
    moments: ['0.2s 怀表盖沿铰链打开', '1.2s 表盘翻转', '3.4s 镜头穿过齿轮环', '4.8s 穿过最后一圈'],
  },
];

/* ----------------------------------------------------------------------------------------------------------------
 * 2. Structure lab data + SVG diagrams
 * -------------------------------------------------------------------------------------------------------------- */

const INK = '#352519';
const PAPER = '#f7ecd6';
const PAPER_D = '#e6d3ad';
const JADE = '#2f7472';
const JADE_D = '#1c474f';
const JADE_L = '#82b29f';
const CORAL = '#d25634';
const CORAL_L = '#ef9a79';
const GOLD = '#dfa945';
const GOLD_L = '#f2d385';

const svgLabel = (x: number, y: number, text: string, anchor = 'start', cls = '') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" class="lab-svg-text ${cls}">${text}</text>`;

const svgBadge = (x: number, y: number, n: string) =>
  `<g class="lab-badge"><circle cx="${x}" cy="${y}" r="13" fill="${CORAL}" stroke="${INK}" stroke-width="1.8"/><text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff6e6">${n}</text></g>`;

function crossCardSvg() {
  const tree = `
    <g>
      <rect x="268" y="214" width="18" height="96" rx="5" fill="#7a4a2a" stroke="${INK}" stroke-width="2"/>
      <rect x="272" y="214" width="6" height="96" fill="#a36c3e" opacity=".8"/>
      <ellipse cx="277" cy="204" rx="64" ry="34" fill="#234a43" stroke="${INK}" stroke-width="2.4"/>
      <ellipse cx="272" cy="212" rx="54" ry="27" fill="#3d7360"/>
      <ellipse cx="264" cy="199" rx="42" ry="20" fill="#6b9973"/>
      <ellipse cx="251" cy="203" rx="22" ry="10" fill="#9fbd8d" opacity=".85"/>
      <ellipse cx="299" cy="170" rx="46" ry="27" fill="#234a43" stroke="${INK}" stroke-width="2.4"/>
      <ellipse cx="295" cy="177" rx="38" ry="21" fill="#3d7360"/>
      <ellipse cx="287" cy="166" rx="27" ry="15" fill="#6b9973"/>
      <circle cx="252" cy="168" r="4.5" fill="${GOLD}"/><circle cx="317" cy="146" r="4.5" fill="${GOLD}"/><circle cx="305" cy="182" r="3.6" fill="${GOLD_L}"/>
      <ellipse cx="324" cy="132" rx="34" ry="22" fill="#234a43" stroke="${INK}" stroke-width="2.4"/>
      <ellipse cx="321" cy="137" rx="27" ry="17" fill="#3d7360"/>
      <ellipse cx="314" cy="129" rx="18" ry="11" fill="#6b9973"/>
      <circle cx="333" cy="120" r="4.2" fill="${GOLD}"/>
    </g>`;

  return `<svg viewBox="0 0 560 400" class="lab-svg" role="img" aria-label="十字卡结构示意">
    <defs>
      <pattern id="dotB" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.2" fill="${GOLD_L}" opacity=".7"/></pattern>
      <pattern id="stripeW" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="5" height="16" fill="${CORAL}" opacity=".75"/></pattern>
    </defs>
    <rect x="26" y="24" width="508" height="352" rx="20" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>
    <path d="M60 344 H500" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 7" opacity=".4"/>
    ${svgLabel(48, 60, 'CROSS CARD · 十字卡族')}
    <!-- ground shadow -->
    <polygon points="118,330 280,356 462,322 300,300" fill="${INK}" opacity=".1"/>
    <!-- B back-left half -->
    <g class="fold-half fold-half--back">
      <polygon points="280,324 280,118 138,98 138,298" fill="${JADE_L}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="280,308 280,132 152,114 152,288" fill="${JADE}" opacity=".55"/>
      <polygon points="280,324 280,118 138,98 138,298" fill="url(#stripeW)" opacity=".35"/>
      <path d="M138 298 L280 324 M280 118 L280 324" stroke="${INK}" stroke-width="1.4" opacity=".35" fill="none"/>
    </g>
    <!-- A main card -->
    <g class="fold-main">
      <rect x="196" y="112" width="168" height="214" rx="5" fill="${PAPER_D}" stroke="${INK}" stroke-width="2.6"/>
      <rect x="196" y="112" width="168" height="214" rx="5" fill="none" stroke="${GOLD}" stroke-width="5" opacity=".55"/>
      <rect x="206" y="122" width="148" height="194" rx="3" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/>
      <clipPath id="clipA"><rect x="208" y="124" width="144" height="190" rx="2"/></clipPath>
      <g clip-path="url(#clipA)">${tree}</g>
      <rect x="196" y="112" width="168" height="214" rx="5" fill="none" stroke="${INK}" stroke-width="2.8"/>
      <path d="M208 318 H352" stroke="${CORAL}" stroke-width="4" stroke-linecap="round" opacity=".85"/>
      <circle cx="216" cy="132" r="4" fill="${CORAL}"/><circle cx="344" cy="132" r="4" fill="${GOLD}"/>
    </g>
    <!-- B front-right half -->
    <g class="fold-half fold-half--front">
      <polygon points="280,326 280,118 398,136 398,316" fill="${CORAL_L}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="280,326 280,118 398,136 398,316" fill="url(#dotB)" opacity=".53"/>
      <polygon points="289,312 289,133 389,148 389,304" fill="none" stroke="${GOLD}" stroke-width="3" stroke-dasharray="9 6" opacity=".9"/>
      <path d="M280 118 L280 326" stroke="${INK}" stroke-width="3" stroke-dasharray="7 6" class="lab-foldline"/>
    </g>
    <!-- angle arc + slot callout -->
    <path d="M324 326 A44 44 0 0 0 320 296" fill="none" stroke="${INK}" stroke-width="2"/>
    ${svgLabel(342, 316, '90°', 'start', 'lab-svg-strong')}
    ${svgBadge(122, 90, '1')}
    <path d="M134 96 L214 124" stroke="${INK}" stroke-width="1.6" fill="none"/>
    ${svgLabel(108, 86, '主卡 A', 'end')}
    ${svgBadge(440, 122, '2')}
    <path d="M428 128 L384 150" stroke="${INK}" stroke-width="1.6" fill="none"/>
    ${svgLabel(454, 110, '半卡 B', 'middle')}
    ${svgBadge(300, 360, '3')}
    ${svgLabel(320, 365, '槽线 x = 0 · 两片半卡绕它旋出', 'start')}
    <g class="lab-svg-note">
      <rect x="352" y="40" width="164" height="56" rx="8" fill="#fffaf0" stroke="${INK}" stroke-width="1.4"/>
      ${svgLabel(364, 61, 'halves: both', 'start', 'lab-mono')}
      ${svgLabel(364, 82, 'angle: 90°', 'start', 'lab-mono lab-svg-accent')}
    </g>
  </svg>`;
}

function boxFoldSvg() {
  const F0 = [212, 322], F1 = [372, 322], up = 104, zx = 52, zy = -26;
  const F0t = [F0[0], F0[1] - up], F1t = [F1[0], F1[1] - up];
  const B0 = [F0[0] + zx, F0[1] + zy], B1 = [F1[0] + zx, F1[1] + zy];
  const B0t = [B0[0], B0[1] - up], B1t = [B1[0], B1[1] - up];
  const R0 = [(F0t[0] + B0t[0]) / 2, (F0t[1] + B0t[1]) / 2 - 64];
  const R1 = [R0[0] + (F1[0] - F0[0]), R0[1]];
  const P = (a: number[]) => a.join(',');
  const ridgeMid = [(R0[0] + R1[0]) / 2, (R0[1] + R1[1]) / 2];

  let shingles = '';
  for (let i = 0; i < 3; i++) {
    const t = (i + 1) / 4;
    const yF = F0t[1] + (R0[1] - F0t[1]) * t;
    shingles += `<path d="M${F0t[0] + 8 + i * 4} ${yF + 6} L${F1t[0] - 8 - i * 4} ${yF + 6}" stroke="#8e2f22" stroke-width="5" stroke-linecap="round" opacity=".65" stroke-dasharray="15 9"/>`;
  }
  return `<svg viewBox="0 0 560 400" class="lab-svg" role="img" aria-label="盒式折叠结构示意">
    <rect x="26" y="24" width="508" height="352" rx="20" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>
    <path d="M60 344 H500" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 7" opacity=".4"/>
    ${svgLabel(48, 60, 'BOX FOLD · 盒式折叠')}
    <polygon points="150,330 260,364 492,322 380,294" fill="${INK}" opacity=".11"/>
    <!-- right gable -->
    <polygon points="${P(F1)} ${P(B1)} ${P(B1t)} ${P(R1)} ${P(F1t)}" fill="${JADE}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="${P(F1)} ${P(B1)} ${P(B1t)} ${P(R1)} ${P(F1t)}" fill="url(#shadeG)" opacity=".5"/>
    <rect x="${F1[0] + 18}" y="${F1[1] - 78}" width="22" height="26" rx="3" fill="${GOLD_L}" stroke="${INK}" stroke-width="1.6"/>
    <!-- roof front slope -->
    <polygon points="${P(F0t)} ${P(F1t)} ${P(R1)} ${P(R0)}" fill="${CORAL}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <polygon points="${P(F0t)} ${P(F1t)} ${P(R1)} ${P(R0)}" fill="${CORAL_L}" opacity=".45"/>
    ${shingles}
    <path d="M${P([F0t[0] + 6, F0t[1] + 7])} L${P([F1t[0] - 6, F1t[1] + 7])}" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${P(F1t)} L${P(R1)}" stroke="${INK}" stroke-width="2" stroke-dasharray="7 6" class="lab-foldline"/>
    <!-- front wall -->
    <polygon points="${P(F0)} ${P(F1)} ${P(F1t)} ${P(F0t)}" fill="${PAPER}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <polygon points="${P(F0t)} ${P(F1t)} ${P([F1t[0], F1t[1] + 13])} ${P([F0t[0], F0t[1] + 13])}" fill="${JADE}" stroke="${INK}" stroke-width="1.6"/>
    <path d="M270 322 V266 a22 22 0 0 1 44 0 V322 Z" fill="${CORAL}" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="306" cy="292" r="3.5" fill="${GOLD}"/>
    <rect x="238" y="252" width="34" height="34" rx="4" fill="${JADE_D}" stroke="${INK}" stroke-width="2"/>
    <path d="M255 254 V284 M240 269 H270" stroke="${GOLD_L}" stroke-width="2.4"/>
    <rect x="330" y="252" width="28" height="32" rx="4" fill="${GOLD_L}" stroke="${INK}" stroke-width="2"/>
    <path d="M344 254 V282 M332 268 H356" stroke="${INK}" stroke-width="2" opacity=".7"/>
    <circle cx="358" cy="296" r="13" fill="${JADE_L}" stroke="${INK}" stroke-width="1.5" opacity=".8"/>
    <!-- ridge -->
    <path d="M${P(R0)} L${P(R1)}" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${P(F1t)} L${P(B1t)}" stroke="${INK}" stroke-width="2" stroke-dasharray="7 6" fill="none" opacity=".65"/>
    <path d="M${P(F0t)} L${P(F0)}" stroke="${CORAL}" stroke-width="5" stroke-linecap="round"/>
    ${svgBadge(190, 282, '1')}
    <path d="M203 286 L216 290" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(160, 270, '前墙')}
    ${svgBadge(432, 214, '2')}
    <path d="M420 216 L408 222" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(446, 204, '山墙', 'middle')}
    ${svgBadge(404, 150, '3')}
    <path d="M392 152 L352 168" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(416, 140, '屋盖')}
    ${svgLabel(ridgeMid[0], ridgeMid[1] - 16, '先立山墙 → 再合屋盖', 'middle', 'lab-svg-strong')}
    <g class="lab-svg-note">
      <rect x="352" y="64" width="166" height="54" rx="8" fill="#fffaf0" stroke="${INK}" stroke-width="1.4"/>
      ${svgLabel(364, 85, 'p 0.10–0.60 山墙', 'start', 'lab-mono')}
      ${svgLabel(364, 106, 'p 0.45–0.95 屋盖', 'start', 'lab-mono lab-svg-accent')}
    </g>
  </svg>`;
}

function prismFoldSvg() {
  const cx = 262;
  const oct = (cx0: number, cy: number, rx: number, ry: number) => {
    const pts: number[][] = [];
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2 + Math.PI / 8;
      pts.push([cx0 + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  };
  const lerp = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const poly = (pts: number[][]) => pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
  const wallTones = ['#2c6c6c', '#3f847c', '#255c63', '#4a9185', '#255c63', '#3f847c', '#2c6c6c', '#1d4d56'];

  let tier1 = '';
  const b1 = oct(cx, 322, 122, 42);
  const t1 = oct(cx, 230, 106, 34);
  const w1: Array<{ mid: number; svg: string }> = [];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const tone = wallTones[(i + 2) % 8];
    const mid = (b1[i][1] + b1[j][1]) / 2;
    const c = lerp(lerp(b1[i], b1[j], 0.5), lerp(t1[i], t1[j], 0.5), 0.5);
    const tx = (t1[j][0] - t1[i][0]) * 0.2;
    const win = [
      [c[0] - Math.abs(tx) - 2, c[1] + 20],
      [c[0] + Math.abs(tx) + 2, c[1] + 20],
      [c[0] + Math.abs(tx) - tx * 0.2, c[1] - 18],
      [c[0] - Math.abs(tx) + tx * 0.2, c[1] - 18],
    ];
    w1.push({
      mid,
      svg: `<g><polygon points="${poly([b1[i], b1[j], t1[j], t1[i]])}" fill="${tone}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<polygon points="${poly([b1[i], lerp(b1[i], t1[i], 0.1), lerp(b1[j], t1[j], 0.1), b1[j]])}" fill="${GOLD}" opacity=".75"/>` +
        `<polygon points="${poly(win)}" fill="#ffe09b" stroke="${INK}" stroke-width="1.4"/>` +
        `<path d="M${c[0]} ${c[1] - 16} V${c[1] + 18} M${c[0] - 10} ${c[1] + 2} H${c[0] + 10}" stroke="${JADE_D}" stroke-width="1.8"/></g>`,
    });
  }
  w1.sort((a, b) => a.mid - b.mid).forEach((w) => (tier1 += w.svg));

  let roof = '';
  const t2 = oct(cx, 176, 56, 18);
  const apex = [cx, 84];
  const rw: Array<{ mid: number; svg: string }> = [];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const mid = (t2[i][1] + t2[j][1]) / 2;
    const tone = i % 2 ? '#245a60' : '#3a7f78';
    const m = lerp(t2[i], t2[j], 0.5);
    rw.push({
      mid,
      svg: `<g><polygon points="${poly([t2[i], t2[j], apex])}" fill="${tone}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M${apex[0]} ${apex[1] + 8} L${m[0].toFixed(1)} ${m[1].toFixed(1)}" stroke="${GOLD}" stroke-width="2" opacity=".8"/>` +
        `<circle cx="${m[0].toFixed(1)}" cy="${(m[1] + 3).toFixed(1)}" r="4" fill="${GOLD_L}" stroke="${INK}" stroke-width="1.2"/></g>`,
    });
  }
  rw.sort((a, b) => a.mid - b.mid).forEach((w) => (roof += w.svg));

  let tier2Walls = '';
  const b2 = oct(cx, 232, 66, 22);
  const top2 = oct(cx, 176, 56, 18);
  const w2: Array<{ mid: number; svg: string }> = [];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const mid = (b2[i][1] + b2[j][1]) / 2;
    const tone = i % 2 ? '#3f847c' : '#2a6668';
    const c = lerp(lerp(b2[i], b2[j], 0.5), lerp(top2[i], top2[j], 0.5), 0.5);
    w2.push({
      mid,
      svg: `<g><polygon points="${poly([b2[i], b2[j], top2[j], top2[i]])}" fill="${tone}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
        `<polygon points="${c[0] - 13},${c[1] + 12} ${c[0] + 13},${c[1] + 12} ${c[0] + 11},${c[1] - 11} ${c[0] - 11},${c[1] - 11}" fill="#ffe09b" stroke="${INK}" stroke-width="1.3"/>` +
        `<path d="M${c[0]} ${c[1] - 10} V${c[1] + 10}" stroke="${JADE_D}" stroke-width="1.6"/></g>`,
    });
  }
  w2.sort((a, b) => a.mid - b.mid).forEach((w) => (tier2Walls += w.svg));

  return `<svg viewBox="0 0 560 400" class="lab-svg" role="img" aria-label="棱柱折叠结构示意">
    <defs>
      <linearGradient id="prismShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
    </defs>
    <rect x="26" y="24" width="508" height="352" rx="20" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>
    <path d="M60 344 H500" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 7" opacity=".4"/>
    ${svgLabel(48, 60, 'PRISM FOLD · 平面棱柱')}
    <ellipse cx="${cx}" cy="330" rx="150" ry="40" fill="${INK}" opacity=".12"/>
    <polygon points="${poly(oct(cx, 324, 132, 46))}" fill="${JADE_D}" stroke="${INK}" stroke-width="2.4"/>
    ${tier1}
    <!-- flat lid and the build frame -->
    <polygon points="${poly(oct(cx, 230, 110, 35))}" fill="${GOLD}" stroke="${INK}" stroke-width="2.2"/>
    <polygon points="${poly(oct(cx, 229, 96, 30))}" fill="#245a60" stroke="${INK}" stroke-width="1.8"/>
    <ellipse cx="${cx}" cy="229" rx="72" ry="22" fill="none" stroke="${GOLD_L}" stroke-width="2.4" stroke-dasharray="6 5" class="lab-foldline"/>
    ${tier2Walls}
    ${roof}
    <circle cx="${apex[0]}" cy="${apex[1] - 2}" r="8" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
    <circle cx="${apex[0]}" cy="${apex[1] - 16}" r="4.5" fill="${CORAL}" stroke="${INK}" stroke-width="1.6"/>
    <!-- callouts -->
    <path d="M366 246 L398 246 L414 232" fill="none" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(418, 228, 'userData.top', 'start', 'lab-mono lab-svg-accent')}
    ${svgLabel(418, 246, '继续叠建下一层', 'start')}
    <path d="M326 128 L392 118" fill="none" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(396, 112, 'roofH', 'start', 'lab-mono')}
    ${svgLabel(396, 130, '锥顶高度', 'start')}
    <path d="M140 270 L104 270" fill="none" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(100, 266, 'h', 'end', 'lab-mono')}
    ${svgLabel(100, 284, '墙高', 'end')}
    <g class="lab-svg-note">
      <rect x="356" y="314" width="164" height="54" rx="8" fill="#fffaf0" stroke="${INK}" stroke-width="1.4"/>
      ${svgLabel(368, 335, 'ngon(8, r) → 8 面墙', 'start', 'lab-mono')}
      ${svgLabel(368, 356, 'roof: flat | pyramid', 'start', 'lab-mono lab-svg-accent')}
    </g>
    ${svgBadge(128, 196, '4')}${svgLabel(112, 180, '任意凸多边形', 'end')}
  </svg>`;
}

function platformSvg() {
  const fx0 = 176, fx1 = 404, fy0 = 252, fy1 = 322;
  const zx = 66, zy = -28;
  const holes = [224, 274, 324, 374];
  return `<svg viewBox="0 0 560 400" class="lab-svg" role="img" aria-label="平台结构示意">
    <rect x="26" y="24" width="508" height="352" rx="20" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>
    <path d="M60 344 H500" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 7" opacity=".4"/>
    ${svgLabel(48, 60, 'PLATFORM · 平台 / 栈桥')}
    <!-- printed water under the platform -->
    <path d="M120 338 C200 326 320 352 450 332 L448 354 C320 370 200 348 122 360 Z" fill="${JADE_L}" opacity=".55"/>
    <path d="M160 344 q18 -8 36 0 t36 0 M300 348 q18 -8 36 0 t36 0" fill="none" stroke="#fff6e0" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="300" cy="338" rx="206" ry="34" fill="${INK}" opacity=".1"/>
    <!-- face railing -->
    <g class="fold-face">
      <rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${fy1 - fy0}" rx="6" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/>
      <rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="17" rx="6" fill="${CORAL}" stroke="${INK}" stroke-width="2"/>
      <rect x="${fx0}" y="${fy1 - 15}" width="${fx1 - fx0}" height="15" rx="5" fill="${JADE}" stroke="${INK}" stroke-width="2"/>
      ${holes.map((cx) => `<rect x="${cx - 26}" y="${fy0 + 24}" width="52" height="44" rx="10" fill="#bfd4c8" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5"/><path d="M${cx - 15} ${fy0 + 31} L${cx + 15} ${fy0 + 31}" stroke="#fff9ec" stroke-width="3" stroke-linecap="round" opacity=".85"/>`).join('')}
      <g fill="${GOLD}" stroke="${INK}" stroke-width="1.4">
        <circle cx="${fx0 + 12}" cy="${fy0 + 9}" r="4"/><circle cx="${fx1 - 12}" cy="${fy0 + 9}" r="4"/>
        <circle cx="${fx0 + 12}" cy="${fy1 - 7}" r="4"/><circle cx="${fx1 - 12}" cy="${fy1 - 7}" r="4"/>
      </g>
    </g>
    <!-- deck -->
    <g class="fold-deck">
      <polygon points="${fx0},${fy0} ${fx1},${fy0} ${fx1 + zx},${fy0 + zy} ${fx0 + zx},${fy0 + zy}" fill="${GOLD_L}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="${fx0 + 12},${fy0 - 4} ${fx1 - 12},${fy0 - 4} ${fx1 + zx - 12},${fy0 + zy + 4} ${fx0 + zx + 12},${fy0 + zy + 4}" fill="#f8e8c4" stroke="${INK}" stroke-width="1.4"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${fx0 + 34 + i * 30} ${fy0 - 3} l20 ${zy - 2}" stroke="${CORAL}" stroke-width="2" opacity=".6"/>`).join('')}
      <polygon points="${fx1},${fy0} ${fx1},${fy1} ${fx1 + zx},${fy1 + zy} ${fx1 + zx},${fy0 + zy}" fill="${PAPER_D}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="${fx0},${fy0} ${fx1},${fy0} ${fx1 + zx},${fy0 + zy} ${fx0 + zx},${fy0 + zy}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    </g>
    <!-- hidden support dashed -->
    <g opacity=".6">
      <polygon points="${fx0 + zx},${fy0 + zy} ${fx1 + zx},${fy0 + zy} ${fx1 + zx},${fy1 + zy} ${fx0 + zx},${fy1 + zy}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-dasharray="7 6"/>
      <path d="M${fx0 + zx} ${fy1 + zy} V${fy1} H${fx0}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-dasharray="7 6"/>
    </g>
    <!-- fold line -->
    <path d="M${fx0} ${fy0} H${fx1}" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/>
    ${svgBadge(148, 270, '1')}
    <path d="M161 272 L180 272" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(140, 298, 'facePts')}${svgLabel(140, 316, '真实挖孔', '', 'lab-svg-muted')}
    ${svgBadge(472, 200, '2')}
    <path d="M461 204 L446 216" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(528, 176, 'deckPts', 'end')}${svgLabel(528, 194, '永远水平', 'end', 'lab-svg-muted')}
    ${svgLabel(300, 88, '折起时：栏板、台面、支撑压平为一叠', 'middle', 'lab-svg-strong')}
    <g class="lab-svg-note">
      <rect x="352" y="70" width="164" height="54" rx="8" fill="#fffaf0" stroke="${INK}" stroke-width="1.4"/>
      ${svgLabel(364, 91, 'face + deck', 'start', 'lab-mono')}
      ${svgLabel(364, 112, 'holes: { face: [...] }', 'start', 'lab-mono lab-svg-accent')}
    </g>
    <circle cx="300" cy="170" r="22" fill="#fff6e2" stroke="${INK}" stroke-width="1.6" opacity=".85"/>
    ${svgLabel(300, 176, '平', 'middle', 'lab-svg-strong')}
  </svg>`;
}

function layeredSvg() {
  const m = (pts: string, fill: string, ext: string, dy = 12) => `
    <g class="fold-layer">
      <polygon points="${pts}" fill="${ext}" transform="translate(0 ${dy})" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="${pts}" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    </g>`;
  return `<svg viewBox="0 0 560 400" class="lab-svg" role="img" aria-label="层叠浮雕与图切卡结构示意">
    <rect x="26" y="24" width="508" height="352" rx="20" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>
    <path d="M60 344 H500" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 7" opacity=".4"/>
    ${svgLabel(48, 60, 'LAYERED RELIEF + IMAGE CARD')}
    <path d="M292 66 V334" stroke="${INK}" stroke-width="1.6" stroke-dasharray="2 7" opacity=".45"/>
    <!-- extruded layer stack (mountains) -->
    <g class="lab-stack">
      <ellipse cx="170" cy="318" rx="112" ry="18" fill="${INK}" opacity=".12"/>
      ${m('62,300 96,246 126,270 168,196 202,252 232,222 284,300', '#b9d7c2', '#7ba796', 15)}
      ${m('72,300 104,258 134,280 170,222 198,268 222,244 272,300', '#8ebba6', '#5c8f85', 13)}
      ${m('84,300 112,270 140,286 172,246 196,280 218,262 258,300', '#609a8c', '#3d756f', 12)}
      ${m('98,300 124,282 152,292 178,268 202,286 224,276 246,300', '#3f7d76', '#285b5f', 11)}
      <path d="M62 300 96 246 126 270 168 196 202 252 232 222 284 300" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
      <g fill="#fbf1dc" stroke="${INK}" stroke-width="1.4">
        <ellipse cx="118" cy="236" rx="24" ry="10"/><ellipse cx="136" cy="230" rx="20" ry="11"/><ellipse cx="228" cy="262" rx="22" ry="9"/>
      </g>
      <path d="M104 234 a9 9 0 1 0 11 5 M226 258 a8 8 0 1 0 10 5" fill="none" stroke="${GOLD}" stroke-width="2.2" stroke-linecap="round"/>
      ${svgLabel(174, 342, 'extrudedLayerStack', 'middle', 'lab-mono lab-svg-accent')}
      ${svgLabel(174, 360, '每一层都有厚度与切边', 'middle', 'lab-svg-muted')}
    </g>
    <!-- imageCard -->
    <g class="fold-card">
      <polygon points="384,128 486,108 486,274 384,294" fill="${PAPER_D}" stroke="${INK}" stroke-width="2.4" transform="translate(9 9)"/>
      <polygon points="380,118 482,98 482,264 380,284" fill="${JADE_L}" stroke="${INK}" stroke-width="2.6"/>
      <polygon points="392,132 470,117 470,252 392,268" fill="#e6f0e4" stroke="${INK}" stroke-width="1.6"/>
      <!-- cut-out crane style bird silhouette inside the image card -->
      <path d="M402 226 C420 214 430 214 440 222 C444 198 452 176 460 160 C462 182 458 204 450 224 C460 228 466 234 462 242 C448 244 436 240 426 244 C414 250 404 244 402 226 Z" fill="#fffaf0" stroke="${INK}" stroke-width="2.2"/>
      <path d="M444 222 C448 202 452 184 458 166" fill="none" stroke="${CORAL}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="447" cy="244" r="5" fill="${CORAL}"/>
      <path d="M392 156 l18 -3 M392 166 l12 -2 M442 240 l26 4" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
      <path d="M414 214 C424 202 430 190 434 178" fill="none" stroke="${JADE}" stroke-width="2" stroke-dasharray="4 4"/>
      ${svgLabel(432, 308, 'imageCard', 'middle', 'lab-mono lab-svg-accent')}
      ${svgLabel(432, 326, '透明图 → 带白边与厚度的纸卡', 'middle', 'lab-svg-muted')}
    </g>
    ${svgBadge(70, 204, '5')}${svgLabel(46, 188, '挤出厚度')}
    ${svgBadge(520, 96, '6')}
    <path d="M510 103 L488 120" stroke="${INK}" stroke-width="1.6"/>
    ${svgLabel(522, 74, '切边贴纸感', 'end')}
  </svg>`;
}

interface LabItem {
  id: string;
  name: string;
  en: string;
  kicker: string;
  desc: string;
  points: string[];
  fits: string[];
  sig: string;
  svg: string;
}

const labItems: LabItem[] = [
  {
    id: 'cross', name: '十字卡族', en: 'crossCard', kicker: '二维平面，交叉成体量',
    desc: '一张主卡负责正面，另一张卡被切成两片半卡，沿主卡中缝的槽线向前后旋出 90°。两片半卡永远跟随主铰链的进度，不会自己弹开。同一族还有半十字（T 形）、V 折与四分之一十字（L 形）。',
    points: ['折平后每个半卡都贴回主卡表面，不穿模', '半卡默认复用主卡印刷并压暗一档，省掉一次打印', 'quarterCross / V 折可做山脊、沙丘与角墙'],
    fits: ['树与棕榈', '宫灯与路灯', '珊瑚', '帐篷', '风车'],
    sig: 'crossCard(pts, { halves: \'both\', main: \'full\', angle: 90, second })',
    svg: crossCardSvg(),
  },
  {
    id: 'box', name: '盒式折叠', en: 'boxFold', kicker: '会站起来的房间',
    desc: '前墙立在书页铰链上，左右山墙挂在前墙两侧，屋面再铰接在墙顶。打开时山墙先围合（p 0.10–0.60），屋盖随后合拢（p 0.45–0.95），于是形成真正有内部空间的小屋。',
    points: ['开槽 front / right / left 可作门、窗与拱门', '有墙体厚度与内表面，不是平面立牌', '常与平台、烟囱、招牌等零件组合成街区'],
    fits: ['小屋与店铺', '温室与棚屋', '塔楼', '盒子家具'],
    sig: 'boxFold({ w, d, wallH, roofH, paints: { front, gable, roof } })',
    svg: boxFoldSvg(),
  },
  {
    id: 'prism', name: '平面棱柱', en: 'prismFold', kicker: '任意凸多边形，都能站成塔',
    desc: '把任意凸多边形平面当作底面，墙片沿边缘依次铰接围成棱柱；顶部可选 Flat 平盖或 Pyramid 锥顶（多边形足够多时就是一顶圆帽）。平盖上的 userData.top 是现成的坐标系，可以继续叠建下一层。',
    points: ['footprint 用 ngon(n, r) 或任意凸轮廓', 'center: true 让质心落在局部原点，方便叠层', 'holes 可在任意墙面上开窗或挖门洞'],
    fits: ['宝塔与亭子', '旋转木马', '多面舱体', '烟囱与蛋糕层'],
    sig: 'prismFold(footprint, { h, roof: \'flat\' | \'pyramid\', roofH, center: true })',
    svg: prismFoldSvg(),
  },
  {
    id: 'platform', name: '平台', en: 'platform', kicker: '会折起的栈桥与舞台',
    desc: '一张正面栏板立在书页折痕上，台面铰接在栏板顶边，并借助几何关系在整段开合过程中保持水平。折起时栏板、台面与可选的支撑面压平成一叠，是“可行走结构”的标准解法。',
    points: ['facePts / deckPts 自定义轮廓，holes 挖出真实栏杆空隙', '不要用平台伪造自然地形——地形应保持平纸面', '甲板上的零件挂到 group.userData.deck 跟随起落'],
    fits: ['栈桥与码头', '舞台', '车站月台', '栈道与观景台'],
    sig: 'platform({ w, d, h, facePts, deckPts, holes: { face }, paints: { face, deck } })',
    svg: platformSvg(),
  },
  {
    id: 'layered', name: '层叠浮雕 & 图切卡', en: 'extrudedLayerStack · imageCard', kicker: '用厚度堆出远近',
    desc: '把同一条轮廓按景深切成多层并挤出厚度，就得到层叠浮雕：山帆、云带、徽章与纪念碑都靠它。imageCard 则把一张带透明通道的图片切成纸片，沿轮廓留出白边与纸板厚度，像真正的贴纸浮雕。',
    points: ['层与层之间错开明度，制造纸雕的进退节奏', '外墙挤出厚度可见，侧面也要上色', '图切卡把外部生成素材安全地带进纸艺世界'],
    fits: ['山帆与云', '徽章与招牌', '纪念碑', '人物立牌'],
    sig: 'extrudedLayerStack(layers, opts) · imageCard(pts, { image, ... })',
    svg: layeredSvg(),
  },
];

function renderLabPanel(item: LabItem, index: number) {
  return `
    <div class="lab-panel__canvas">
      <div class="lab-panel__tag"><span>结构示意</span><b>${String(index + 1).padStart(2, '0')} / ${String(labItems.length).padStart(2, '0')}</b></div>
      ${item.svg}
      <div class="lab-panel__legend"><span><i class="legend-dot legend-dot--gold"></i>折痕 / 铰链</span><span><i class="legend-dot legend-dot--ink"></i>切边</span><span><i class="legend-dot legend-dot--coral"></i>标注编号</span></div>
    </div>
    <div class="lab-panel__info">
      <span class="eyebrow eyebrow--gold">${item.kicker}</span>
      <h3>${item.name}</h3>
      <p>${item.desc}</p>
      <ul class="lab-points">${item.points.map((p) => `<li>${p}</li>`).join('')}</ul>
      <div class="lab-fits"><span>适合</span>${item.fits.map((f) => `<em>${f}</em>`).join('')}</div>
      <div class="lab-sig"><span class="lab-sig__label">API</span><code>${item.sig.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></div>
    </div>`;
}

/* ----------------------------------------------------------------------------------------------------------------
 * 3. Formats data
 * -------------------------------------------------------------------------------------------------------------- */

interface FormatItem {
  id: string;
  label: string;
  ratio: string;
  width: string;
  dim: string;
  name: string;
  desc: string;
  rules: string[];
  platforms: string[];
  guide: string;
}

const formats: FormatItem[] = [
  {
    id: '16x9', label: '16:9', ratio: '16 / 9', width: 'min(100%, 690px)', dim: '1920 × 1080',
    name: '横屏 · 标定视角',
    desc: '所有镜头与材质参数都在 16:9 上标定：长焦俯视、景深焦带、印刷精度都从这里出发。先写好这一版，其他画框都从同一个世界推导出来。',
    rules: ['主体可以放在三分线或偏一侧，让引导线穿过画面', '画框底边允许放大虚化的近景纸卡，撑出微缩模型的尺度', '4K 母版为 3840×2160，印刷像素翻倍、构图不变'],
    platforms: ['YouTube 1920×1080', '2560×1440', '4K 3840×2160', '网页首屏'],
    guide: 'thirds',
  },
  {
    id: '9x16', label: '9:16', ratio: '9 / 16', width: '264px', dim: '1080 × 1920',
    name: '竖屏 · 把相机竖过来',
    desc: '等价于把 16:9 相机旋转 90° 并再拉近 1.33×：短边保持同一支镜头，画面向上多看到远山、向下多看到近处虚化纸卡。主体被抬到距顶部约 42% 的高度。',
    rules: ['通用安全区 768×960：x 120–888，y 288–1248，主体与烧录文字都放在框内', '平台边距：顶部 288 px、底部 672 px、左 120 px、右 192 px', '若还要裁成方图，主体请保持在 y 420–1248 之间；下方三分之一留给字幕与按钮'],
    platforms: ['TikTok 1080×1920', 'Reels / Stories', 'YouTube Shorts', 'Snapchat'],
    guide: 'safe',
  },
  {
    id: '1x1', label: '1:1', ratio: '1 / 1', width: '430px', dim: '1080 × 1080',
    name: '方图 · 居中堆叠',
    desc: '画框变窄，镜头自然向中间摆动。把地标放在上方，主角和动作落在焦带里，引导线从底角进入；信息流不叠平台 UI，但个人网格可能再裁成 3:4。',
    rules: ['居中堆叠：地标 → 主角与动作 → 引导线', '主体四周留出呼吸位，避免被 3:4 网格裁切伤到', '同一世界不需要重画，只换取景与主体位置'],
    platforms: ['Instagram 方图', 'X 1080×1080', 'LinkedIn', '头像与商品卡'],
    guide: 'center',
  },
  {
    id: '4x5', label: '4:5', ratio: '4 / 5', width: '376px', dim: '1080 × 1350',
    name: '竖版信息流 · 略高一点',
    desc: '比 1:1 高一点、镜头略近、主体略抬。竖版画框里短边依然握着同一支镜头，所以景深焦带在画面上占的比例更小，微缩感反而更强。',
    rules: ['主体居中并略微上移，下方留给标题或标签', '注意 4:5 → 3:4 网格裁切：y 285–1635 与 y 240–1680 的区别', '若从 9:16 竖屏改版，保持同一安全框思路即可'],
    platforms: ['Instagram feed 1080×1350', 'Facebook 1440×1800', 'Pinterest', '竖版海报 1080×1440 (3:4)'],
    guide: 'grid34',
  },
];

/* ----------------------------------------------------------------------------------------------------------------
 * 4. Page markup
 * -------------------------------------------------------------------------------------------------------------- */

const principles = [
  {
    n: '01', title: '有厚度的平面', en: 'FLAT SHEET, REAL THICKNESS', tag: '卡纸',
    text: '万物从一张有克重的纸开始，而不是没有厚度的面片。卡纸厚度约为角色高度的 1.5%–3%：太薄像贴纸，太厚像泡沫板。立体感只来自切割、折叠、层叠与卡槽。',
    art: `<svg viewBox="0 0 120 96" aria-hidden="true"><g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><rect x="18" y="30" width="64" height="44" rx="4" fill="#d9c7a2"/><rect x="26" y="22" width="64" height="44" rx="4" fill="${JADE_L}"/><rect x="34" y="14" width="64" height="44" rx="4" fill="${PAPER}" stroke-width="2.6"/><path d="M48 28 h20 M48 38 h34 M48 48 h26" stroke="${CORAL}" stroke-width="4" stroke-linecap="round"/></g><path d="M98 58 L112 48" stroke="${INK}" stroke-width="1.6" stroke-dasharray="3 4"/><text x="110" y="76" text-anchor="end" font-size="9.5" font-weight="700" fill="${INK}">2–3% h</text></svg>`,
  },
  {
    n: '02', title: '死哑光，才有纸味', en: 'DEAD MATTE, QUIET FIBRE', tag: '材质',
    text: '纸张不吃镜面高光：只有柔和的漫反射、一条很轻的纤维与压纹。任何掠射角的油亮都会让它立刻变成塑料或湿面；高光被压到 1% 以下，只留给点亮的小窗。',
    art: `<svg viewBox="0 0 120 96" aria-hidden="true"><defs><pattern id="fib" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 3 q2 -2 4 0 t4 0" fill="none" stroke="${INK}" stroke-width=".8" opacity=".35"/></pattern></defs><circle cx="60" cy="48" r="33" fill="${PAPER_D}" stroke="${INK}" stroke-width="2.4"/><circle cx="60" cy="48" r="33" fill="url(#fib)"/><path d="M38 62 C46 36 72 30 84 44" fill="none" stroke="#fffaf0" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="55" cy="45" r="10" fill="#fbf2dc" opacity=".55"/><text x="60" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">no gloss · no specular</text></svg>`,
  },
  {
    n: '03', title: '一盏侧光，彩色的影子', en: 'ONE SIDE KEY, COLOURED SHADOWS', tag: '光影',
    text: '只有一盏低角度侧主光，从镜头轴外 45°–65°、抬高 45°–55° 打来；阴影朝侧后方落下，正好被镜头看见。影子的颜色取自世界本身：暖地是琥珀，雪地是长春花蓝，夜里是海军蓝——永远不是灰色。',
    art: `<svg viewBox="0 0 120 96" aria-hidden="true"><rect x="8" y="20" width="104" height="62" rx="10" fill="#e8dcc2" stroke="${INK}" stroke-width="2"/><circle cx="24" cy="34" r="9" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/><g stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round"><path d="M38 27 L52 34 M37 42 L48 44"/></g><rect x="54" y="34" width="22" height="34" rx="2" fill="${PAPER}" stroke="${INK}" stroke-width="2.2"/><polygon points="76,68 98,54 106,58 84,72" fill="${JADE_L}" opacity=".85"/><polygon points="54,68 70,76 52,78" fill="${CORAL_L}" opacity=".5"/><text x="60" y="93" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">shadow = world colour</text></svg>`,
  },
  {
    n: '04', title: '每一张印刷，都是叠层剪纸', en: 'EVERY PRINT IS A LAYERED COLLAGE', tag: '印刷',
    text: '每张印刷都是 3–5 个专色、3 个以上明度台阶与一个装饰母题：先结构（枝干、瓦行、窗框），再叠上高对比的粗壮图案。每一层都向下一层投下短而暖的软影，受光边露出一条浅色纸唇——这才像层叠剪纸，而不是矢量填色。',
    art: `<svg viewBox="0 0 120 96" aria-hidden="true"><g stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M60 84 C34 74 26 52 38 36 C46 46 54 50 60 50 C66 50 74 46 82 36 C94 52 86 74 60 84 Z" fill="#255148"/><path d="M60 80 C40 71 34 54 43 42 C50 50 55 53 60 53 C65 53 70 50 77 42 C86 54 80 71 60 80 Z" fill="${JADE}"/><path d="M60 75 C46 68 42 56 48 48 C52 54 56 56 60 56 C64 56 68 54 72 48 C78 56 74 68 60 75 Z" fill="${JADE_L}"/><circle cx="60" cy="64" r="8" fill="${GOLD}" /><circle cx="60" cy="64" r="3.4" fill="${CORAL}"/></g><g font-size="10" font-weight="700" fill="${INK}"><text x="8" y="20">3–5 inks</text><text x="112" y="88" text-anchor="end">4 value steps</text></g></svg>`,
  },
  {
    n: '05', title: '切边与折痕，会说话', en: 'CUT EDGE & PALE LIP', tag: '细节',
    text: '轮廓上有一条很细的深棕切边线（约 1.5–2.5 px），受光的一侧再往内贴一条浅色高光。它不是一圈均匀的白边“贴纸光环”；而折痕不是切线——折痕处干干净净，不加任何边缘高光。',
    art: `<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M16 68 L44 28 H82 L62 68 Z" fill="${PAPER}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M24 62 L46 32 H74" fill="none" stroke="#fffaf0" stroke-width="3" stroke-linecap="round"/><path d="M62 68 L82 28" fill="none" stroke="${INK}" stroke-width="1.8" stroke-dasharray="4 5"/><text x="8" y="14" font-size="8.8" font-weight="700" fill="${INK}">light-side lip only</text><text x="60" y="92" text-anchor="middle" font-size="9.2" font-weight="700" fill="${CORAL}">no halo on creases</text></svg>`,
  },
  {
    n: '06', title: '长焦俯视，微距的纸世界', en: 'LONG MACRO LENS, TILT-SHIFT BAND', tag: '镜头',
    text: '用 24°–32° 的长焦从 40°–55° 俯瞰，像把微缩模型放在镜头下：约 36%–45% 的画面保持清晰，上下随景深化开到 12–18 px 的虚化；底边再压上几片放大的虚焦纸卡，纸模型的比例就成立了。',
    art: `<svg viewBox="0 0 120 96" aria-hidden="true"><rect x="8" y="12" width="104" height="72" rx="8" fill="#c9d7c3" stroke="${INK}" stroke-width="2"/><g fill="${JADE}" opacity=".75"><path d="M16 36 L30 20 L42 36 Z"/><path d="M70 34 L86 16 L102 34 Z"/></g><g fill="${GOLD}" opacity=".8"><circle cx="58" cy="44" r="6"/></g><g stroke="${INK}" stroke-width="1.4" opacity=".5"><path d="M48 46 l8 -5 l8 5 l-8 5 Z" fill="${CORAL}"/><path d="M30 58 l12 -8 l12 8 l-12 8 Z" fill="${CORAL}"/></g><rect x="8" y="40" width="104" height="22" fill="none" stroke="#fffaf0" stroke-width="2.4" stroke-dasharray="6 4"/><rect x="8" y="12" width="104" height="24" fill="#e8dfcb" opacity=".55"/><rect x="8" y="66" width="104" height="18" fill="#e8dfcb" opacity=".7"/><text x="60" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">sharp band ≈ 36–45%</text></svg>`,
  },
];

const bentoCards = `
  <article class="bento-card bento-card--world" data-reveal>
    <div class="bento-card__media"><img src="/media/gallery/spring-gardens.jpg" alt="春日花园纸艺世界" loading="lazy" decoding="async" /></div>
    <div class="bento-card__overlay">
      <span class="bento-kicker">01 · 3D 纸艺世界</span>
      <h3>能走进去的<br>立体书</h3>
      <p>十字卡、盒折、棱柱与平台搭起真正有厚度的世界；长焦俯视 + 移轴景深，加上会呼吸的天气、飞鸟与纸声。</p>
      <div class="chip-row"><span>十字卡族</span><span>boxFold</span><span>prismFold</span><span>platform</span><span>移轴景深</span></div>
    </div>
  </article>
  <article class="bento-card bento-card--ui" data-reveal>
    <div class="bento-card__media"><img src="/media/gallery/paper-ui.jpg" alt="纸艺风格界面：图集播放器" loading="lazy" decoding="async" /></div>
    <div class="bento-card__overlay">
      <span class="bento-kicker">02 · Paper UI</span>
      <h3>像纸一样<br>按下去</h3>
      <p>票根按钮、装订线、活标签、装裱图片与可按压状态——界面本身也是纸做的道具，并和场景共用同一套纸声。</p>
      <div class="chip-row"><span>票根按钮</span><span>图集播放器</span><span>按压状态</span><span>纸声反馈</span></div>
    </div>
  </article>
  <article class="bento-card bento-card--print bento-tone-jade" data-reveal>
    <span class="bento-kicker">03 · 程序化印刷</span>
    <h3>叠层套色，<br>纸上生花</h3>
    <p>从一个轮廓函数出发：先裁外形，再一层层叠印专色、纹样、阴影与纸唇。每棵树、每座山都由代码“印”出来。</p>
    <div class="print-swatch" aria-hidden="true">
      <span class="sw sw--1"></span><span class="sw sw--2"></span><span class="sw sw--3"></span><span class="sw sw--4"></span><span class="sw sw--5"></span>
      <svg viewBox="0 0 220 84"><g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M110 78 C70 66 58 42 74 22 C86 34 98 40 110 40 C122 40 134 34 146 22 C162 42 150 66 110 78 Z" fill="#235850"/><path d="M110 72 C80 62 72 44 84 30 C92 40 100 44 110 44 C120 44 128 40 136 30 C148 44 140 62 110 72 Z" fill="#4a8f82"/><path d="M110 64 C90 56 84 46 92 36 C98 44 102 48 110 48 C118 48 122 44 128 36 C136 46 130 56 110 64 Z" fill="#8bbca4"/><circle cx="110" cy="52" r="8" fill="${GOLD}"/><circle cx="110" cy="52" r="3.4" fill="${CORAL}"/></g></svg>
    </div>
    <div class="chip-row"><span>drawnPiece</span><span>P.layer</span><span>P.parts</span><span>P.marks</span><span>P.glow</span></div>
  </article>
  <article class="bento-card bento-card--motion bento-tone-cream" data-reveal>
    <span class="bento-kicker">04 · 动效、镜头与声音</span>
    <h3>每一片纸，<br>只绕折痕转</h3>
    <p>铰链带弹簧过冲，风一吹会轻轻摆动；镜头会推近、下降、穿过拱门。纸声、配乐与画面共用一个时钟。</p>
    <div class="filmstrip" aria-hidden="true">
      <img src="/media/motion/atlas.webp" alt="" loading="lazy" /><img src="/media/motion/peak.webp" alt="" loading="lazy" /><img src="/media/motion/watch.webp" alt="" loading="lazy" />
      <span class="filmstrip__play">${icons.play}</span>
    </div>
    <div class="chip-row"><span>paper-motion</span><span>paper-sound</span><span>paper-music</span><span>弹簧过冲</span><span>镜头编排</span></div>
  </article>
  <article class="bento-card bento-card--structure bento-tone-paper" data-reveal>
    <span class="bento-kicker">05 · 结构积木</span>
    <h3>先有折法，<br>再有样子</h3>
    <p>八类可组合的基本结构覆盖从一片树到整座塔的所有体量；每种都有明确的折叠顺序与开合参数。</p>
    <div class="structure-glyphs" aria-hidden="true">
      <span>单卡</span><span>层叠卡</span><span>十字卡</span><span>半十字</span><span>V 折</span><span>盒折</span><span>棱柱</span><span>平台</span><span>穹顶</span><span>层叠浮雕</span><span>图切卡</span><span>印刷地面</span>
    </div>
  </article>
  <article class="bento-card bento-card--formats bento-tone-ink" data-reveal>
    <span class="bento-kicker">06 · 多格式输出</span>
    <h3>一个世界，<br>装进任何画框</h3>
    <p>按 16:9 写一次，自动适配竖屏、方图与 4:5；主体位置、镜头距离与焦带都会随画框重排。</p>
    <div class="format-glyphs" aria-hidden="true"><i>16:9</i><i>9:16</i><i>1:1</i><i>4:5</i><i>4K</i></div>
  </article>
  <article class="bento-card bento-card--stock bento-tone-coral" data-reveal>
    <span class="bento-kicker">07 · 自带素材与生成器</span>
    <h3>一整套<br>纸艺家底</h3>
    <p>6 个运行库、5 个游戏世界、16 项研究、6 段动效短片，并支持接入外部图片、视频、3D 与音频生成。</p>
    <dl class="stock-stats">
      <div><dt>6</dt><dd>运行库</dd></div>
      <div><dt>5</dt><dd>纸艺世界</dd></div>
      <div><dt>16</dt><dd>研究实录</dd></div>
      <div><dt>6</dt><dd>动效短片</dd></div>
    </dl>
  </article>
  <article class="bento-card bento-card--flow bento-tone-paper" data-reveal>
    <span class="bento-kicker">08 · Agent 工作流</span>
    <h3>从一句话，<br>到一张试卡</h3>
    <p>技能把方法写成可执行的节奏：先读题与参考，写下纸艺规格，做一张试卡，再搭世界、对焦、测量复盘。</p>
    <ol class="mini-flow" aria-hidden="true"><li><b>1</b>读题</li><li><b>2</b>规格</li><li><b>3</b>试卡</li><li><b>4</b>世界</li><li><b>5</b>复盘</li></ol>
  </article>
`;

const pipelineSteps = [
  { n: '01', en: 'READ', title: '读题与参考', text: '从题材里提炼地点、季节、时代、情绪，以及“必须出现 / 绝不能出现”的清单；把参考图量成色板、图案、轮廓与光线方向。', out: '参考要点卡' },
  { n: '02', en: 'SPEC', title: '写纸艺规格', text: '动手前先写 PAPER SPEC：地面是什么、引导线从哪里进、15–25 种零件与结构、色板、主光与生命。规格让整个世界先在心里立起来。', out: '可执行场景蓝图' },
  { n: '03', en: 'TEST CARD', title: '先做一张试卡', text: '只做一个零件，验证印刷、切边、折痕与弹簧：它立起来好不好看？折回去是否服帖？试卡对了，整座世界才不会返工。', out: '一张能开合的样卡' },
  { n: '04', en: 'BUILD', title: '搭世界，放生命', text: '用十字卡、盒折、棱柱与平台立起场景，再加入自身的天气：落叶、飞鸟、炊烟、萤火、雾气与纸声。纸片永远只绕折痕运动。', out: '会呼吸的纸世界' },
  { n: '05', en: 'REVIEW', title: '对焦、量色、多格式', text: '调好长焦焦带与景深，用测量工具检查色板、对比度与清晰带占比，再从同一个世界导出横屏、竖屏、方图与 4K。', out: '成片 / 网页 / 海报' },
];

const promptCards = [
  '做一个雨夜灯塔的立体书世界：可拖动视角，入夜后窗光亮起，纸船在印刷海面上轻轻起伏，远处有雾。',
  '把这段新品文案折成 9:16 动效短片：三秒翻页开场，主标题从纸上弹起，产品在焦带中落定。',
  '为一个茶品牌做交互式首页：暖米纸底、青绿茶山层叠、茶烟与纸声，按钮像装订在票根上。',
];

function galleryCardHTML(item: GalleryItem) {
  const ar = item.size === 'wide' ? '16 / 10' : item.size === 'tall' ? '3 / 4' : '4 / 3';
  const media = item.kind === 'motion'
    ? `<img src="${item.src}" alt="${item.title} 封面" loading="lazy" decoding="async" /><span class="g-play">${icons.play}</span><span class="g-duration">${item.duration}</span><span class="g-motion-tag">▶ 可播放</span>`
    : `<img src="${item.src}" alt="${item.title}" loading="lazy" decoding="async" /><span class="g-zoom">查看大图 ↗</span>`;
  return `<button class="g-card" type="button" data-id="${item.id}" style="--ar:${ar}">
    <span class="g-card__media">${media}</span>
    <span class="g-card__meta"><span class="g-tag">${item.tag}</span><strong>${item.title}</strong><small>${item.subtitle}</small></span>
  </button>`;
}

function renderApp() {
  const filters: Array<{ id: string; label: string; count: number }> = [
    { id: 'featured', label: '精选', count: gallery.filter((g) => g.featured).length },
    { id: 'world', label: '纸艺世界', count: gallery.filter((g) => g.kind === 'world').length },
    { id: 'study', label: '研究实录', count: gallery.filter((g) => g.kind === 'study').length },
    { id: 'motion', label: '动效短片', count: gallery.filter((g) => g.kind === 'motion').length },
  ];

  $<HTMLDivElement>('#app')!.innerHTML = `
  <a class="skip-link" href="#main">跳到正文</a>
  <header class="nav" id="nav">
    <div class="nav__inner container">
      <a class="brand" href="#top" aria-label="纸间 Papercraft 首页">
        <span class="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 40 40"><rect x="3" y="9" width="24" height="24" rx="3" fill="#cf4b2e" transform="rotate(-8 15 21)"/><rect x="11" y="6" width="24" height="24" rx="3" fill="#f6ecd6" stroke="#352519" stroke-width="2"/><path d="M16 15 l7 -4 l7 4 l-7 4 Z" fill="#2f7472" stroke="#352519" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 15 v8 l7 4 v-8 Z" fill="#7aa998" stroke="#352519" stroke-width="1.6" stroke-linejoin="round"/><path d="M30 15 v8 l-7 4 v-8 Z" fill="#e4af4b" stroke="#352519" stroke-width="1.6" stroke-linejoin="round"/></svg>
        </span>
        <span class="brand__text"><b>纸间</b><small>Papercraft 纸艺引擎</small></span>
      </a>
      <nav class="nav__links" id="nav-links" aria-label="主导航">
        <a href="#about">认识</a>
        <a href="#abilities">能力</a>
        <a href="#lab">结构</a>
        <a href="#gallery">画廊</a>
        <a href="#formats">画框</a>
        <a href="#sound">纸声</a>
        <a href="#start">开始</a>
      </nav>
      <div class="nav__actions">
        <button class="sound-toggle" type="button" data-sound-toggle aria-pressed="false">
          <span class="sound-toggle__icon" data-sound-icon>${icons.volume}</span><span class="sound-toggle__text" data-sound-label>纸声 · 关</span>
        </button>
        <a class="nav__github" href="${REPO}" target="_blank" rel="noopener">${icons.github}<span>GitHub</span></a>
        <button class="nav__burger" type="button" id="nav-burger" aria-label="打开导航菜单" aria-expanded="false"><i></i><i></i><i></i></button>
      </div>
    </div>
  </header>

  <main id="main">
    <!-- ============================== HERO ============================== -->
    <section class="hero" id="top">
      <div class="hero__backdrop" aria-hidden="true"><span class="hero__sun"></span><span class="hero__grid"></span></div>
      <div class="container">
        <div class="hero__top">
          <div class="hero__heading">
            <p class="eyebrow hero__eyebrow"><span class="seal seal--sm">开卷</span> Agent Skill · 手工立体书视觉引擎 · v0.8.0</p>
            <h1 class="hero__title">
              <span class="hero__line">把世界，</span>
              <span class="hero__line">折进<em class="paper-word">一张纸<i>里</i></em><span class="title-dot">。</span></span>
            </h1>
            <p class="hero__brush" aria-hidden="true">纸上山海 · 折叠剧场</p>
          </div>
          <div class="hero__aside">
            <p class="hero__lead"><strong>Papercraft</strong> 是一位“纸上导演”：它把统一的折纸与立体书语法交给 AI，把任意题材折成可游玩的 3D 世界、交互网页、动效短片与海报——像真纸一样有厚度、有侧光、会呼吸。</p>
            <div class="hero__actions">
              <a class="btn btn--ink" href="#stage">翻开纸上山海 ${icons.arrowDown}</a>
              <button class="btn btn--paper copy-btn" type="button" data-copy="${INSTALL_CMD}"><span class="mono">$ ${INSTALL_CMD}</span><span class="copy-btn__icon" data-copy-icon>${icons.copy}</span></button>
            </div>
            <dl class="hero__facts">
              <div><dt>版本</dt><dd>v0.8.0</dd></div>
              <div><dt>协议</dt><dd>MIT</dd></div>
              <div><dt>材质法则</dt><dd>12 条</dd></div>
              <div><dt>运行库</dt><dd>6 个</dd></div>
              <div><dt>Author</dt><dd>xikhar</dd></div>
            </dl>
          </div>
        </div>

        <div class="hero__stage-area" id="stage">
          <div class="stage-shell" data-reveal>
            <span class="tape tape--tl" aria-hidden="true"></span>
            <span class="tape tape--br" aria-hidden="true"></span>
            <div class="stage-frame">
              <div class="stage-frame__bar">
                <div class="stage-frame__title"><b>图版 壹</b><span>纸上山海 · 折叠剧场</span><small>蓝绿山水 × 朱砂鎏金 × 纸艺折叠</small></div>
                <div class="stage-frame__meta"><span class="live-dot"></span>原创实时 3D · three.js r187</div>
              </div>
              <div class="stage-host" id="stage-host">
                <div class="stage__loader" id="stage-loader">
                  <div class="loader-origami" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
                  <p class="loader-title">铺纸 · 调色 · 折叠中</p>
                  <p class="loader-sub">正在打印纸面、折起青绿山帆、点亮宝塔与灯笼……</p>
                  <div class="loader-bar"><span></span></div>
                </div>
                <div class="stage__fallback" id="stage-fallback" hidden>
                  <div class="fallback-art" aria-hidden="true"><span></span><span></span><span></span></div>
                  <p><b>这座纸剧场暂时没能打开。</b></p>
                  <p>当前浏览器未能启用 WebGL，或图形环境不可用。你仍然可以继续向下浏览画廊与结构实验室。</p>
                  <a class="btn btn--ink" href="#gallery">去看纸上画廊 ${icons.arrow}</a>
                </div>
                <div class="stage__note"><span class="dot"></span>原创建模 · 实时渲染 · 非视频</div>
                <div class="stage__hint">拖动旋转视角 · 双击复位</div>
                <div class="stage__dock" role="group" aria-label="立体书舞台控制">
                  <div class="dock-moods" role="group" aria-label="光线氛围">
                    <button class="dock-btn is-active" type="button" data-mood="day" aria-pressed="true">白昼</button>
                    <button class="dock-btn" type="button" data-mood="dusk" aria-pressed="false">暮色</button>
                    <button class="dock-btn" type="button" data-mood="night" aria-pressed="false">夜游</button>
                  </div>
                  <span class="dock-sep" aria-hidden="true"></span>
                  <button class="dock-btn dock-btn--solid" type="button" id="btn-fold">合拢</button>
                  <button class="dock-btn" type="button" id="btn-orbit" aria-pressed="false">自动巡游</button>
                  <button class="dock-btn" type="button" data-sound-toggle aria-pressed="false"><span data-sound-label>纸声 · 关</span></button>
                  <button class="dock-btn dock-btn--icon" type="button" id="btn-reset" aria-label="复位视角" title="复位视角">
                    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M5 9a8 8 0 1 1 1.5 8.5M5 4v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </button>
                </div>
              </div>
            </div>
            <div class="stage-caption">
              <span class="stage-caption__hint">${icons.play}<span>点按「白昼 / 暮色 / 夜游」重打光；拖动画面，像端起一只纸剧场。</span></span>
              <span class="stage-caption__seal" aria-hidden="true">纸上<br>山海</span>
            </div>
          </div>
          <p class="hero__stage-note"><span>不只是看图：</span>整座「纸上山海」由 Papercraft 运行库在本页实时搭起——6 层山帆、双层八角宝塔、开孔栏板桥、丹顶鹤、乌篷船与 100+ 个折叠件，全部是可开合的卡纸。</p>
        </div>
      </div>
      <div class="marquee" aria-hidden="true">
        <div class="marquee__track">
          ${Array.from({ length: 2 }).map(() => `
            <span>3D 纸艺世界</span><i>✦</i><span>2D 交互场景</span><i>✦</i><span>Paper UI</span><i>✦</i><span>程序化印刷</span><i>✦</i><span>镜头与移轴</span><i>✦</i><span>纸张音效</span><i>✦</i><span>多格式输出</span><i>✦</i><span>十字卡 · 盒折 · 棱柱 · 平台</span><i>✦</i>`).join('')}
        </div>
      </div>
    </section>

    <!-- ============================== ABOUT ============================== -->
    <section class="section section--about" id="about">
      <div class="container">
        <header class="section-head" data-reveal>
          <div class="section-head__title">
            <span class="eyebrow">壹 · 一眼认识 Papercraft</span>
            <h2>不是滤镜，<br>是<span class="brush">会折叠</span>的世界模型。</h2>
          </div>
          <div class="section-head__lead">
            <p>Papercraft 把“手工立体书”拆成可执行的物理与审美规则：卡纸有厚度、光只有一盏低角度侧光、每一张印刷都像 3–5 层套色剪纸。AI 不再只是“画一张纸艺风图片”，而是真正把一个纸世界立起来。</p>
            <div class="section-facts">
              <span><b>12</b> 条材质法则</span><span><b>6</b> 个运行库</span><span><b>5</b> 个纸艺世界</span><span><b>16</b> 项研究实录</span><span><b>6</b> 段动效短片</span>
            </div>
          </div>
        </header>

        <div class="principles">
          ${principles.map((p, i) => `
            <article class="principle" data-reveal style="--d:${i * 60}ms">
              <div class="principle__art">${p.art}</div>
              <div class="principle__body">
                <div class="principle__meta"><span class="principle__num">${p.n}</span><span class="principle__tag">${p.tag}</span></div>
                <h3>${p.title}</h3>
                <p class="principle__en">${p.en}</p>
                <p>${p.text}</p>
              </div>
            </article>`).join('')}
        </div>

        <div class="about-quote" data-reveal>
          <p class="about-quote__mark" aria-hidden="true">“</p>
          <blockquote>同一个风格能做出五个<strong>没有共同配色、地面、建筑与天气</strong>的世界。变化的是一切题材，不变的是它被怎么切、怎么折、怎么印、怎么打光、怎么被拍下来。</blockquote>
          <p class="about-quote__source">—— 纸艺方法的核心：<span>一门语法，无限题材</span></p>
        </div>
      </div>
    </section>

    <!-- ============================== ABILITIES ============================== -->
    <section class="section section--tinted section--abilities" id="abilities">
      <div class="container">
        <header class="section-head section-head--center" data-reveal>
          <span class="eyebrow">贰 · 能力图谱</span>
          <h2>从一张试卡，<br>到一整个<span class="brush">纸世界</span>。</h2>
          <p class="section-head__sub">它不只会“做一张好看的图”。从场景、界面、声音到成片，Papercraft 覆盖了一条完整的纸艺创作链。</p>
        </header>
        <div class="bento">${bentoCards}</div>
      </div>
    </section>

    <!-- ============================== STRUCTURE LAB ============================== -->
    <section class="section section--lab" id="lab">
      <div class="container">
        <header class="section-head section-head--light" data-reveal>
          <div class="section-head__title">
            <span class="eyebrow eyebrow--gold">叁 · 结构实验室</span>
            <h2>折得起来，<br>才叫<span class="brush">纸艺</span>。</h2>
          </div>
          <div class="section-head__lead">
            <p>立体感不能靠贴图伪装。每一种空间关系都对应真实的折叠机构：先切、再折、再用卡槽咬合；收起时能压平，打开时靠弹簧立起。点选左边任意结构，看看它怎么站住。</p>
            <p class="lab-tip"><span class="live-dot"></span>5 类核心机构 · 都由纸艺运行库原生提供</p>
          </div>
        </header>
        <div class="lab" data-reveal>
          <div class="lab__tabs" role="tablist" aria-label="纸艺结构类型">
            ${labItems.map((it, i) => `
              <button class="lab-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" id="lab-tab-${it.id}" aria-selected="${i === 0}" aria-controls="lab-panel" data-index="${i}">
                <span class="lab-tab__num">${String(i + 1).padStart(2, '0')}</span>
                <span class="lab-tab__text"><b>${it.name}</b><code>${it.en}</code></span>
                <span class="lab-tab__arrow" aria-hidden="true">→</span>
              </button>`).join('')}
          </div>
          <div class="lab__panel" id="lab-panel" role="tabpanel" aria-live="polite" aria-labelledby="lab-tab-cross">
            ${renderLabPanel(labItems[0], 0)}
          </div>
        </div>
      </div>
    </section>

    <!-- ============================== GALLERY ============================== -->
    <section class="section section--gallery" id="gallery">
      <div class="container">
        <header class="section-head" data-reveal>
          <div class="section-head__title">
            <span class="eyebrow">肆 · 纸上画廊</span>
            <h2>五种世界，<br>同一套<span class="brush">折法</span>。</h2>
          </div>
          <div class="section-head__lead">
            <p>从雾中松林到雪村夜灯，从珊瑚礁到纸艺空间站：只换配色、地面、建筑与天气，就能长出完全不同的世界。点开任意画面细看；动效短片可以在灯箱里直接播放。</p>
            <div class="gallery-tabs" role="tablist" aria-label="画廊筛选">
              ${filters.map((f, i) => `<button class="g-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" aria-selected="${i === 0}" data-filter="${f.id}">${f.label}<span>${f.count}</span></button>`).join('')}
            </div>
          </div>
        </header>
        <div class="gallery-grid" id="gallery-grid"></div>
        <div class="gallery-foot">
          <p id="gallery-count"></p>
          <p class="gallery-foot__note">全部画面来自上游 Papercraft 图库（游戏世界 / 研究实录 / 动效短片），版权归原作者所有。</p>
        </div>
      </div>
    </section>

    <!-- ============================== FORMATS ============================== -->
    <section class="section section--formats" id="formats">
      <div class="container">
        <header class="section-head" data-reveal>
          <div class="section-head__title">
            <span class="eyebrow">伍 · 一稿多形</span>
            <h2>同一座纸世界，<br>装进任何<span class="brush">画框</span>。</h2>
          </div>
          <div class="section-head__lead">
            <p>按 16:9 写一次世界，就能让同一个场景适配竖屏、方图与信息流画框。改变的不是画，而是取景：镜头距离、主体位置与景深焦带会随画框重新安排。</p>
          </div>
        </header>

        <div class="formats" data-reveal>
          <div class="format-viewer">
            <div class="format-mat">
              <span class="mat-ruler mat-ruler--x" aria-hidden="true">0 &nbsp; 10 &nbsp; 20 &nbsp; 30 &nbsp; 40 &nbsp; 50</span>
              <span class="mat-ruler mat-ruler--y" aria-hidden="true">0 &nbsp; 10 &nbsp; 20 &nbsp; 30</span>
              <div class="format-frame" id="format-frame" data-format="16x9" style="aspect-ratio:16/9;width:min(100%,690px)">
                <img src="/media/gallery/spring-gardens.jpg" alt="春日花园纸艺世界，用于演示不同画框的取景" loading="lazy" decoding="async" />
                <span class="format-dim" id="format-dim">1920 × 1080</span>
                <div class="guide guide--thirds" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
                <div class="guide guide--safe" aria-hidden="true"><span>通用安全区 768 × 960</span></div>
                <div class="guide guide--caption" aria-hidden="true"><span>底部 35% · 留给字幕与按钮</span></div>
                <div class="guide guide--buttons" aria-hidden="true"><i></i><i></i><i></i></div>
                <div class="guide guide--center" aria-hidden="true"><span></span></div>
                <div class="guide guide--grid34" aria-hidden="true"><span>3:4 网格裁切线</span></div>
              </div>
              <span class="mat-label">CUTTING MAT · 取景台</span>
            </div>
            <div class="format-tabs" role="tablist" aria-label="输出画框">
              ${formats.map((f, i) => `<button class="format-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" aria-selected="${i === 0}" data-format="${f.id}"><i class="format-tab__shape format-tab__shape--${f.id}"></i><b>${f.label}</b><span>${f.dim.replace(' × ', '×')}</span></button>`).join('')}
            </div>
          </div>
          <aside class="format-info" id="format-info" aria-live="polite"></aside>
        </div>
      </div>
    </section>

    <!-- ============================== SOUND ============================== -->
    <section class="section section--sound" id="sound">
      <div class="container">
        <header class="section-head section-head--light" data-reveal>
          <div class="section-head__title">
            <span class="eyebrow eyebrow--gold">陆 · 会响的纸</span>
            <h2>好纸，<br>连声音都是<span class="brush">哑的</span>。</h2>
          </div>
          <div class="section-head__lead">
            <p>纸声引擎用 Web Audio 实时合成：运动包络扫出气流，纤维颗粒、回弹轻碰与落纸声层层叠上，完全不依赖音频文件。选一种纸，再按下一个动作——记得先打开声音。</p>
          </div>
        </header>

        <div class="soundboard" data-reveal>
          <div class="sound-presets" role="radiogroup" aria-label="纸声预设">
            <button class="preset-card is-active" type="button" role="radio" aria-checked="true" data-preset="warm">
              <span class="preset-card__ribbon">WARM</span>
              <span class="preset-card__title">暖纸</span>
              <span class="preset-card__en">厚卡纸 · 柔和回弹</span>
              <span class="preset-card__desc">中频饱满、回弹偏慢，像一本翻旧了的硬壳立体书。</span>
              <span class="preset-card__bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </button>
            <button class="preset-card" type="button" role="radio" aria-checked="false" data-preset="crisp">
              <span class="preset-card__ribbon">CRISP</span>
              <span class="preset-card__title">脆纸</span>
              <span class="preset-card__en">薄卡纸 · 清晰弹起</span>
              <span class="preset-card__desc">高频更亮、起音更快，像刚裁好的铜版纸卡片“啪”地立起。</span>
              <span class="preset-card__bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </button>
            <button class="preset-card" type="button" role="radio" aria-checked="false" data-preset="soft">
              <span class="preset-card__ribbon">SOFT</span>
              <span class="preset-card__title">软纸</span>
              <span class="preset-card__en">薄页 · 轻声落下</span>
              <span class="preset-card__desc">音量更轻、音高更低，像一张薄纸慢慢合拢。</span>
              <span class="preset-card__bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </button>
          </div>

          <div class="sound-console">
            <div class="console__head"><span class="console__rec"><i></i> PAPER SOUND CONSOLE</span><span id="sound-now">暖纸 · 就绪</span></div>
            <div class="console__eq" id="sound-eq" aria-hidden="true">${Array.from({ length: 28 }).map(() => '<i></i>').join('')}</div>
            <div class="console__actions">
              <button class="pad-btn" type="button" data-sound-action="big"><b>翻开大卡</b><small>size 0.95 · 立起</small></button>
              <button class="pad-btn" type="button" data-sound-action="small"><b>翻起小片</b><small>size 0.32 · 立起</small></button>
              <button class="pad-btn" type="button" data-sound-action="close"><b>合上一张</b><small>size 0.72 · 落下</small></button>
              <button class="pad-btn pad-btn--accent" type="button" data-sound-action="run"><b>连翻五页</b><small>5 连击 · 同向翻页</small></button>
            </div>
            <p class="console__foot">无需音频文件 · 单一音频总线 + 桌面短混响 · 3 套纸材预设 · 同向五连翻与间距抖动</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ============================== PIPELINE ============================== -->
    <section class="section section--pipeline" id="pipeline">
      <div class="container">
        <header class="section-head section-head--center" data-reveal>
          <span class="eyebrow">柒 · 它怎么工作</span>
          <h2>像一位纸艺导演，<br>按<span class="brush">五步</span>开拍。</h2>
          <p class="section-head__sub">Papercraft 不是一段提示词，而是一套可以照着做的工作流：先定材质，再立结构，最后才上色、打光与复盘。</p>
        </header>
        <ol class="pipeline">
          ${pipelineSteps.map((s, i) => `
            <li class="step" data-reveal style="--d:${i * 70}ms">
              <div class="step__head"><span class="step__num">${s.n}</span><span class="step__en">${s.en}</span></div>
              <h3>${s.title}</h3>
              <p>${s.text}</p>
              <span class="step__out"><i>产出</i>${s.out}</span>
            </li>`).join('')}
        </ol>
      </div>
    </section>

    <!-- ============================== START ============================== -->
    <section class="section section--start" id="start">
      <div class="container">
        <div class="start-panel" data-reveal>
          <span class="start-panel__corner start-panel__corner--tl" aria-hidden="true">✦</span>
          <span class="start-panel__corner start-panel__corner--tr" aria-hidden="true">✦</span>
          <span class="start-panel__corner start-panel__corner--bl" aria-hidden="true">✦</span>
          <span class="start-panel__corner start-panel__corner--br" aria-hidden="true">✦</span>
          <div class="start-panel__main">
            <span class="eyebrow eyebrow--gold">捌 · 现在开始</span>
            <h2>给你的 Agent，<br>装上<span class="brush">纸艺的手</span>。</h2>
            <p class="start-panel__lead">一条命令装好 Papercraft 技能。之后只要把题材、画框与情绪告诉你的 Agent，它就会照着纸艺方法工作：写规格、做试卡、搭世界、对焦、给你成片。</p>
            <div class="install-box">
              <span class="install-box__label">安装 Papercraft 技能</span>
              <div class="install-box__row">
                <code><span class="prompt">$</span> ${INSTALL_CMD}</code>
                <button class="install-copy copy-btn" type="button" data-copy="${INSTALL_CMD}" aria-label="复制安装命令"><span data-copy-icon>${icons.copy}</span><span class="copy-label">复制</span></button>
              </div>
              <p class="install-box__hint">需要支持 Agent Skills 的 Agent：Claude Code、Codex、Cursor、Gemini CLI、OpenCode 等。</p>
            </div>
            <div class="start-panel__actions">
              <a class="btn btn--gold" href="${REPO}" target="_blank" rel="noopener">${icons.github} 在 GitHub 查看项目 ${icons.arrow}</a>
              <a class="btn btn--ghost" href="#top">回到纸剧场 ↑</a>
            </div>
            <div class="start-panel__libs">
              <span>运行库</span><code>paperkit-2d</code><code>paperkit-3d</code><code>paper-motion</code><code>paper-sound</code><code>paper-music</code><code>paper-life</code>
            </div>
          </div>
          <div class="start-panel__prompts">
            <p class="prompts-title">试着这样对它说 <span>PROMPT TICKETS</span></p>
            ${promptCards.map((p, i) => `<div class="prompt-ticket"><span class="prompt-ticket__no">No. 0${i + 1}</span><p>“${p}”</p><i class="prompt-ticket__hole" aria-hidden="true"></i></div>`).join('')}
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer__inner">
      <div class="footer__brand">
        <span class="brand__mark" aria-hidden="true"><svg viewBox="0 0 40 40"><rect x="3" y="9" width="24" height="24" rx="3" fill="#cf4b2e" transform="rotate(-8 15 21)"/><rect x="11" y="6" width="24" height="24" rx="3" fill="#f6ecd6" stroke="#352519" stroke-width="2"/><path d="M16 15 l7 -4 l7 4 l-7 4 Z" fill="#2f7472" stroke="#352519" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 15 v8 l7 4 v-8 Z" fill="#7aa998" stroke="#352519" stroke-width="1.6" stroke-linejoin="round"/><path d="M30 15 v8 l-7 4 v-8 Z" fill="#e4af4b" stroke="#352519" stroke-width="1.6" stroke-linejoin="round"/></svg></span>
        <div><b>纸间 · Papercraft</b><p>把世界，折进一张纸里。</p></div>
      </div>
      <div class="footer__meta">
        <p>本站是 <a href="${REPO}" target="_blank" rel="noopener">xikhar/papercraft</a> 的非官方展示页。Papercraft 技能、运行库、图库与动效素材版权归原作者及贡献者所有，以 MIT 协议开源；「纸上山海」为本站运行时原创搭建的 3D 纸艺场景。</p>
        <p class="footer__tech"><span>Built with Vite+ 1.11.1</span><span>pnpm 12.30.1</span><span>three.js r187</span><span>Papercraft v0.8.0</span><span>© 2026 纸间</span></p>
      </div>
    </div>
  </footer>

  <!-- ============================== LIGHTBOX ============================== -->
  <div class="lightbox" id="lightbox" hidden>
    <div class="lightbox__backdrop" data-close></div>
    <div class="lightbox__panel" role="dialog" aria-modal="true" aria-labelledby="lb-title">
      <button class="lb-close" type="button" data-close aria-label="关闭灯箱">✕</button>
      <div class="lb-media" id="lb-media"></div>
      <aside class="lb-info">
        <span class="lb-cat" id="lb-cat"></span>
        <h3 id="lb-title"></h3>
        <p class="lb-sub" id="lb-sub"></p>
        <p class="lb-desc" id="lb-desc"></p>
        <div id="lb-extra"></div>
        <div class="lb-nav">
          <button type="button" id="lb-prev" aria-label="上一张">← 上一张</button>
          <span id="lb-count"></span>
          <button type="button" id="lb-next" aria-label="下一张">下一张 →</button>
        </div>
      </aside>
    </div>
  </div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  `;
}

/* ----------------------------------------------------------------------------------------------------------------
 * 5. Behaviour
 * -------------------------------------------------------------------------------------------------------------- */

function initGlobal() {
  // reveal on scroll
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  // nav scroll state + active link
  const nav = $('#nav')!;
  const links = $$<HTMLAnchorElement>('.nav__links a');
  const sections = links.map((a) => $(a.getAttribute('href')!)).filter(Boolean) as HTMLElement[];
  const onScroll = () => {
    nav.classList.toggle('is-scrolled', window.scrollY > 24);
    let current = '';
    const probe = window.scrollY + window.innerHeight * 0.34;
    sections.forEach((sec) => { if (sec.offsetTop <= probe) current = `#${sec.id}`; });
    links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === current));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // mobile menu
  const burger = $('#nav-burger')!;
  const navLinks = $('#nav-links')!;
  const closeMenu = () => {
    navLinks.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
  };
  burger.addEventListener('click', () => {
    const open = !navLinks.classList.contains('is-open');
    navLinks.classList.toggle('is-open', open);
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  });
  links.forEach((a) => a.addEventListener('click', closeMenu));

  // toast + copy
  const toast = $('#toast')!;
  let toastTimer = 0;
  const showToast = (msg: string) => {
    toast.textContent = msg;
    toast.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-show'), 2000);
  };
  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  };
  $$<HTMLButtonElement>('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy || '';
      const ok = await copyText(text);
      showToast(ok ? '已复制安装命令，去交给你的 Agent 吧' : '复制失败，请手动选择命令文本');
      const icon = $('[data-copy-icon]', btn);
      if (icon && ok) {
        const old = icon.innerHTML;
        icon.innerHTML = icons.check;
        btn.classList.add('is-copied');
        window.setTimeout(() => { icon.innerHTML = old; btn.classList.remove('is-copied'); }, 1800);
      }
    });
  });

  // smooth anchors with sticky header offset
  $$<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      history.replaceState(null, '', id);
    });
  });
}

/* ---- sound state shared by nav, stage dock and soundboard ------------------------------------------------ */
let soundOn = false;
let boothPreset: PaperPresetId = 'warm';
let stageApi: PaperStage | null = null;
// One engine for the soundboard; the stage owns its own voice gate but joins the same AudioContext + room bus.
const paperBoard = new PaperAudioEngine({ volume: 0.95, spacing: 0.065, spacingJitter: 0.018, maxVoices: 14, preset: 'warm' });

function renderSoundUI() {
  $$<HTMLButtonElement>('[data-sound-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(soundOn));
    btn.classList.toggle('is-on', soundOn);
    const label = $('[data-sound-label]', btn);
    if (label) label.textContent = soundOn ? '纸声 · 开' : '纸声 · 关';
    const icon = $('[data-sound-icon]', btn);
    if (icon) icon.innerHTML = soundOn ? icons.volume : icons.mute;
  });
}

function setSound(on: boolean, ping = false) {
  soundOn = on;
  renderSoundUI();
  if (stageApi) {
    stageApi.setSoundEnabled(on);
    if (on && ping) window.setTimeout(() => stageApi?.playPaperSound(boothPreset, 0.55, true), 40);
  }
}

/* ---- hero 3D stage --------------------------------------------------------------------------------------- */
function initStage() {
  const host = $('#stage-host')!;
  const loader = $('#stage-loader')!;
  const fallback = $('#stage-fallback')!;
  const foldBtn = $<HTMLButtonElement>('#btn-fold')!;
  const orbitBtn = $<HTMLButtonElement>('#btn-orbit')!;
  const resetBtn = $<HTMLButtonElement>('#btn-reset')!;
  const moodBtns = $$<HTMLButtonElement>('.dock-moods [data-mood]');
  let ready = false;
  let fallbackShown = false;

  const showFallback = (err?: unknown) => {
    if (ready || fallbackShown) return;
    fallbackShown = true;
    host.classList.add('is-fallback');
    loader.classList.add('is-done');
    fallback.hidden = false;
    console.warn('[纸间] 3D 舞台未能启动：', err);
  };

  const syncMood = (m: MoodName) => {
    moodBtns.forEach((b) => {
      const on = b.dataset.mood === m;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };
  const syncOpen = (open: boolean) => {
    foldBtn.textContent = open ? '合拢' : '展开';
    foldBtn.dataset.state = open ? 'open' : 'closed';
  };

  moodBtns.forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.mood as MoodName;
    syncMood(m);
    if (stageApi) { (stageApi as any).unlockAudio?.(); stageApi.setMood(m); }
  }));
  foldBtn.addEventListener('click', () => {
    if (!stageApi) return;
    (stageApi as any).unlockAudio?.();
    stageApi.toggle();
  });
  orbitBtn.addEventListener('click', () => {
    if (!stageApi) return;
    const on = !stageApi.isOrbiting();
    stageApi.setOrbit(on);
    orbitBtn.setAttribute('aria-pressed', String(on));
    orbitBtn.classList.toggle('is-active', on);
  });
  resetBtn.addEventListener('click', () => {
    stageApi?.resetView();
    if (orbitBtn.getAttribute('aria-pressed') === 'true') {
      stageApi?.setOrbit(false);
      orbitBtn.setAttribute('aria-pressed', 'false');
      orbitBtn.classList.remove('is-active');
    }
  });

  foldBtn.disabled = true;
  // let the loader paint before the heavy synchronous world build
  const boot = () => {
    try {
      stageApi = createPaperStage(host, {
        onReady(info: { cards: number; buildMs: number; nodes: number }) {
          if (fallbackShown) return;
          ready = true;
          host.classList.add('is-ready');
          loader.classList.add('is-done');
          host.dataset.buildMs = String(info.buildMs);
          foldBtn.disabled = false;
          syncOpen(stageApi?.isOpen() ?? true);
          if (soundOn) stageApi?.setSoundEnabled(true);
        },
        onError(err: Error) {
          showFallback(err);
        },
        onOpenChange(open: boolean) {
          syncOpen(open);
        },
        onMoodChange(m: MoodName) {
          syncMood(m);
        },
      });
      if (!soundOn) stageApi.setMuted(true);
    } catch (err) {
      showFallback(err);
    }
  };
  requestAnimationFrame(() => window.setTimeout(boot, 80));
  window.setTimeout(() => { if (!ready) showFallback(new Error('timeout')); }, 18000);
}

/* ---- structure lab --------------------------------------------------------------------------------------- */
function initLab() {
  const tabs = $$<HTMLButtonElement>('.lab-tab');
  const panel = $('#lab-panel')!;
  let active = 0;
  const select = (i: number) => {
    if (i === active) return;
    active = i;
    tabs.forEach((t, k) => {
      const on = k === i;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panel.classList.add('is-switching');
    const item = labItems[i];
    panel.setAttribute('aria-labelledby', `lab-tab-${item.id}`);
    window.setTimeout(() => {
      panel.innerHTML = renderLabPanel(item, i);
      panel.classList.remove('is-switching');
      panel.classList.add('is-entering');
      window.setTimeout(() => panel.classList.remove('is-entering'), 60);
    }, 150);
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
  tabs.forEach((t, i) => {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus();
      select(next);
    });
  });
}

/* ---- gallery + lightbox ---------------------------------------------------------------------------------- */
function initGallery() {
  const grid = $('#gallery-grid')!;
  const countEl = $('#gallery-count')!;
  const tabs = $$<HTMLButtonElement>('.g-tab');
  const lightbox = $('#lightbox')!;
  const lbMedia = $('#lb-media')!;
  const lbCat = $('#lb-cat')!;
  const lbTitle = $('#lb-title')!;
  const lbSub = $('#lb-sub')!;
  const lbDesc = $('#lb-desc')!;
  const lbExtra = $('#lb-extra')!;
  const lbCount = $('#lb-count')!;
  const lbPrev = $<HTMLButtonElement>('#lb-prev')!;
  const lbNext = $<HTMLButtonElement>('#lb-next')!;

  let currentFilter = 'featured';
  let list: GalleryItem[] = [];
  let index = 0;
  let lastFocus: HTMLElement | null = null;

  const itemsFor = (filter: string) => filter === 'featured' ? gallery.filter((g) => g.featured) : gallery.filter((g) => g.kind === filter);

  const renderGrid = (filter: string) => {
    currentFilter = filter;
    list = itemsFor(filter);
    grid.innerHTML = list.map(galleryCardHTML).join('');
    grid.classList.remove('is-refiltering');
    void grid.offsetWidth;
    grid.classList.add('is-refiltering');
    countEl.textContent = `正在展示 ${list.length} 件作品 · 点击任意卡片打开灯箱`;
    $$<HTMLButtonElement>('.g-card', grid).forEach((card) => {
      card.addEventListener('click', () => {
        const idx = list.findIndex((g) => g.id === card.dataset.id);
        if (idx >= 0) open(idx);
      });
    });
  };

  const renderLightbox = () => {
    const item = list[index];
    if (!item) return;
    lbMedia.className = `lb-media lb-media--${item.kind}`;
    if (item.kind === 'motion' && item.video) {
      lbMedia.innerHTML = `<video controls playsinline preload="metadata" poster="${item.src}"><source src="${item.video}" type="video/mp4" />你的浏览器不支持视频播放。</video>`;
      const v = $<HTMLVideoElement>('video', lbMedia);
      v?.play().catch(() => { /* autoplay may be blocked; controls remain */ });
    } else {
      lbMedia.innerHTML = `<img src="${item.src}" alt="${item.title}" />`;
    }
    lbCat.textContent = `${item.tag} · ${item.subtitle}`;
    lbTitle.textContent = item.title;
    lbSub.textContent = item.kind === 'motion' ? `实时 3D 纸艺短片 · ${item.duration}` : item.subtitle;
    lbDesc.textContent = item.desc;
    let extra = `<div class="lb-tags">${item.tags.map((t) => `<span>${t}</span>`).join('')}</div>`;
    if (item.moments?.length) {
      extra += `<div class="lb-moments"><p>关键时刻</p><ol>${item.moments.map((m) => `<li>${m}</li>`).join('')}</ol></div>`;
    }
    if (item.kind === 'motion') {
      extra += `<p class="lb-note">短片来自上游 Papercraft 动效合集；下方画面即视频，可直接拖动进度条查看折叠过程。</p>`;
    }
    lbExtra.innerHTML = extra;
    lbCount.textContent = `${index + 1} / ${list.length}`;
  };

  const open = (i: number) => {
    lastFocus = document.activeElement as HTMLElement | null;
    index = (i + list.length) % list.length;
    renderLightbox();
    lightbox.hidden = false;
    lightbox.classList.add('is-open');
    document.body.classList.add('is-locked');
    window.setTimeout(() => $<HTMLButtonElement>('.lb-close', lightbox)?.focus(), 20);
  };
  const close = () => {
    lightbox.classList.remove('is-open');
    lightbox.hidden = true;
    document.body.classList.remove('is-locked');
    lbMedia.innerHTML = '';
    lastFocus?.focus?.();
  };
  const step = (dir: number) => {
    if (!list.length) return;
    index = (index + dir + list.length) % list.length;
    renderLightbox();
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    const f = tab.dataset.filter || 'featured';
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    renderGrid(f);
  }));
  $$('[data-close]', lightbox).forEach((el) => el.addEventListener('click', close));
  lbPrev.addEventListener('click', () => step(-1));
  lbNext.addEventListener('click', () => step(1));
  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  renderGrid('featured');
  // keep reference so TS knows currentFilter is used
  void currentFilter;
}

/* ---- formats viewer -------------------------------------------------------------------------------------- */
function initFormats() {
  const frame = $('#format-frame')!;
  const info = $('#format-info')!;
  const dim = $('#format-dim')!;
  const tabs = $$<HTMLButtonElement>('.format-tab');
  let active = '16x9';

  const renderInfo = (f: FormatItem, i: number) => {
    info.innerHTML = `
      <span class="eyebrow eyebrow--jade">FORMAT ${String(i + 1).padStart(2, '0')} / 04</span>
      <h3>${f.name}</h3>
      <p class="format-info__res"><span>${f.label}</span><b>${f.dim}</b></p>
      <p class="format-info__desc">${f.desc}</p>
      <ul class="format-rules">${f.rules.map((r) => `<li>${r}</li>`).join('')}</ul>
      <div class="format-platforms">${f.platforms.map((p) => `<span>${p}</span>`).join('')}</div>
      <p class="format-same"><span>同一世界</span>只换取景，不重画。</p>`;
  };
  const apply = (id: string, animate = true) => {
    const f = formats.find((x) => x.id === id);
    if (!f) return;
    active = id;
    const i = formats.indexOf(f);
    tabs.forEach((t) => {
      const on = t.dataset.format === id;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    if (animate) frame.classList.add('is-moving');
    frame.dataset.format = id;
    frame.style.aspectRatio = f.ratio;
    frame.style.width = f.width;
    dim.textContent = f.dim;
    renderInfo(f, i);
    window.setTimeout(() => frame.classList.remove('is-moving'), 620);
  };
  tabs.forEach((t) => t.addEventListener('click', () => apply(t.dataset.format || '16x9')));
  apply(active, false);
}

/* ---- soundboard ------------------------------------------------------------------------------------------ */
function initSoundboard() {
  const presets = $$<HTMLButtonElement>('.preset-card');
  const pads = $$<HTMLButtonElement>('.pad-btn');
  const nowEl = $('#sound-now')!;
  const eq = $('#sound-eq')!;
  const bars = $$<HTMLElement>('i', eq);
  const names: Record<string, string> = { warm: '暖纸', crisp: '脆纸', soft: '软纸' };
  let preset: PaperPresetId = 'warm';
  let raf = 0;

  const pulseEq = (dur = 700) => {
    eq.classList.remove('is-playing');
    void eq.offsetWidth;
    eq.classList.add('is-playing');
    window.cancelAnimationFrame(raf);
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = (now - t0) / dur;
      if (k >= 1) {
        bars.forEach((b) => { b.style.transform = 'scaleY(.28)'; b.style.opacity = '0.45'; });
        eq.classList.remove('is-playing');
        return;
      }
      bars.forEach((b, i) => {
        const env = Math.sin(k * Math.PI);
        const v = 0.25 + env * Math.abs(Math.sin(i * 1.7 + k * 18 + preset.length * 3.1)) * 0.95;
        b.style.transform = `scaleY(${Math.min(1, v).toFixed(3)})`;
        b.style.opacity = String(0.45 + env * 0.5);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  const playAction = (action: string) => {
    if (!soundOn) setSound(true);
    try { paperBoard.unlock(); } catch { /* audio unavailable */ }
    const label = names[preset] || '暖纸';
    const fire = (opts: { size: number; up: boolean; pan?: number }, delay: number) => window.setTimeout(() => {
      try { paperBoard.flap({ ...opts, preset, seed: Math.floor(Math.random() * 65535) }); } catch { /* audio unavailable */ }
    }, delay);
    if (action === 'big') {
      fire({ size: 0.95, up: true }, 0);
      nowEl.textContent = `${label} · 翻开大卡`;
      pulseEq(900);
    } else if (action === 'small') {
      fire({ size: 0.32, up: true }, 0);
      nowEl.textContent = `${label} · 翻起小片`;
      pulseEq(520);
    } else if (action === 'close') {
      fire({ size: 0.72, up: false }, 0);
      nowEl.textContent = `${label} · 合上一张`;
      pulseEq(700);
    } else if (action === 'run') {
      // Five page turns in the same direction, scheduled against one audio-clock anchor (no timer jitter):
      // staggered left → right so the riffle reads as one gesture.
      const sizes = [0.7, 0.5, 0.8, 0.58, 0.88];
      const pans = [-0.32, -0.16, 0, 0.16, 0.32];
      const delays = [0, 0.125, 0.25, 0.375, 0.5];
      try {
        paperBoard.flapSequence(sizes.map((size, i) => ({
          preset, size, up: true, pan: pans[i], delay: delays[i],
          seed: Math.floor(Math.random() * 65535),
        })));
      } catch { /* audio unavailable */ }
      nowEl.textContent = `${label} · 连翻五页`;
      pulseEq(1500);
    }
  };

  presets.forEach((btn) => btn.addEventListener('click', () => {
    preset = (btn.dataset.preset as PaperPresetId) || 'warm';
    boothPreset = preset;
    presets.forEach((p) => {
      const on = p === btn;
      p.classList.toggle('is-active', on);
      p.setAttribute('aria-checked', String(on));
    });
    if (!soundOn) setSound(true);
    try { paperBoard.unlock(); } catch { /* audio unavailable */ }
    try { paperBoard.flap({ preset, size: 0.62, up: true, seed: Math.floor(Math.random() * 65535) }); } catch { /* noop */ }
    nowEl.textContent = `${names[preset]} · 试听`;
    pulseEq(820);
  }));
  pads.forEach((pad) => pad.addEventListener('click', () => playAction(pad.dataset.soundAction || 'big')));

  // init bar resting state
  bars.forEach((b, i) => { b.style.transform = `scaleY(${0.24 + (i % 4) * 0.05})`; b.style.opacity = '0.4'; });
}

function initSoundToggles() {
  $$<HTMLButtonElement>('[data-sound-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => setSound(!soundOn, true));
  });
  renderSoundUI();
}

/* ----------------------------------------------------------------------------------------------------------------
 * 6. Boot
 * -------------------------------------------------------------------------------------------------------------- */

renderApp();
initGlobal();
initSoundToggles();
initStage();
initLab();
initGallery();
initFormats();
initSoundboard();