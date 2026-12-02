// 《入墓》故事内容。所有玩家能读到的文字都在这里，改文字不用碰游戏逻辑。
// 依据 docs/谜题设计草案.md v3.4。器物 id 见 artifacts.js 的 CATALOGUE。
// 英文版：文件末尾按 lang.js 的语言，把这里所有给玩家看的句子换成 en.js 里的英文（数据结构不变）。
import { isEN, tr, deepTr } from './lang.js';
//
// 三种文字：
//   我的想法（THOUGHTS / CLUES / COMPARE 里的 t）：玩家自己的念头，现代口吻，第三人称说“墓主人”。屏幕下方，白色，几秒后淡去。
//   不属于我的记忆（MEMORIES）：古人的第一人称，只在六个时刻出现，先头痛，再一幅模糊的画面，毛笔楷书，琥珀色。
//   推断（DEDUCTIONS）：写在笔记本“推断”页上的一句话结论。

/* ---------------- 开场 ---------------- */
export const OPENING = [
  { t: '（黑暗）', ms: 1800 },
  { t: '（慌乱的爬动声，碎砖滚落）', ms: 2400, sfx: 'scrabble' },
  { t: '（一声闷响。砖和土塌了下来）', ms: 2600, sfx: 'collapse' },
  { t: '（然后，一片安静）', ms: 2400 },
];
export const WAKE_LINES = ['……这是哪里？', '咦，地上好像有个手电筒。'];
export const TORCH_LINES = ['一支手电，还亮着。'];
export const NOTEBOOK_LINES = [
  '我是……下来看情况的那个人？小肖？',
  '最后几行，歪得不成样子。棺边上……站着一个人？',
  '出口塌了，只能等天亮，队里会来人。在那之前，先把能看的看一看——登记表还空着一半。',   // 11-28：两句并成一句，少点一次继续
];
export const RUBBLE_LINES = ['砖和土把来时的路堵死了，推不动，也挖不开。', '等天亮吧。'];
// 第一次推塌方：边上一小块土滑开，露出埋在下面的漆勺
export const RUBBLE_LOOSE = ['一小块土松动了，滑了下来。', '土里露出一截黑漆的勺柄。'];

/* ---------------- 小肖的笔记 ---------------- */
// where: 'book' = 笔记本里本来就有；'loose' = 散页，撒在墓里，要捡。diary: 小肖的日记（圆珠笔）。
// 顺序就是笔记本里的顺序：日记按日期穿插在规矩页之间。
// blocks: 一页上的内容，一块一块排（翻页时按块分页，不出滚动条）。
//   { p: html } 一段；{ item: id, name, html } 可以单独拿去对照的一条；{ figure: 'typology' } F 页的器形图。
// 只写方法和资料，不替玩家下结论，也不预告误导（设计第六节）。
export const PAGES = [
  { id: 'd1', title: '2004 年 7 月 12 日', where: 'book', diary: true, blocks: [
    { p: '<p class="pen">今天去所里报到。考进来的，笔试第一。宿舍在三楼，窗外一棵樟树。</p>' },
    { p: '<p class="pen">老师说，考古是替死人说话。</p>' },
    { p: '<p class="pen">我想，先得让活人听见我说话。</p>' }] },
  { id: 'pA', title: '器物上的字', where: 'loose', blocks: [
    { p: '<p>老师说：器物上的字，常见两种。</p>' },
    { p: '<p>一种是做东西的人留的：全名，后面跟一个“制”或者“上”。“上”是进贡的意思。为什么要写名字？东西出了毛病，好按名字找到人，这叫“物勒工名”。漆器、瓷器上都有。</p>' },
    { p: '<p>另一种只有一个字，多半是主人的姓。</p>' }] },

  { id: 'pB', title: '名刺抄录', where: 'book', blocks: [
    { p: '<p>名刺：木片，竖着写，相当于名片。南昌这边东吴、两晋的墓里常出。</p>' },
    { item: 'pB.format', name: '名刺格式', html: '<p><b>【名刺格式】</b>开头写郡名、身份、姓名，写“再拜”；稍空一点，写“问起居”；最后在下部偏左，用小字写乡里和字。</p>' },
    { item: 'pB.gao', name: '高荣墓的名刺', html: '<p><b>【高荣墓的名刺】</b>东吴，1979 年发掘。墓主人就叫高荣。墓里出了 21 枚名刺，一模一样：</p><p class="slip">弟子高荣再拜　问起居　沛国相字万绶</p>' },
    { item: 'pB.wu1', name: '吴应的名刺（一）', html: '<p><b>【吴应的名刺（一）】</b>晋，1974 年发掘：</p><p class="slip">弟子吴应再拜　问起居　南昌字子远</p>' },
    { item: 'pB.wu2', name: '吴应的名刺（二）', html: '<p><b>【吴应的名刺（二）】</b>同一座墓：</p><p class="slip">中郎豫章南昌都乡吉阳里吴应年七十三字子远</p>' },
    { item: 'pB.lei', name: '雷陔的名刺', html: '<p><b>【雷陔的名刺】</b>东晋，1997 年发掘：</p><p class="slip">弟子雷陔再拜　问起居　鄱阳字仲之</p>' },
    { p: '<p class="note">老师说，名刺开头的“弟子”，是写名刺的人自己谦称。</p>' }] },

  { id: 'd2', title: '2004 年 11 月 3 日', where: 'book', diary: true, blocks: [
    { p: '<p class="pen">工地的线图画完了，三十七张，熬了四个通宵。简报的作者名单出来，我排第七，后面只剩司机师傅。</p>' },
    { p: '<p class="pen">没关系。会好起来的。</p>' }] },
  { id: 'pD', title: '怎么给墓断代', where: 'book', blocks: [
    { p: '<p>老师说：一座墓的年代，要看墓里最晚的那件东西。</p>' }] },

  { id: 'pE', title: '钱币表', where: 'book', blocks: [
    { item: 'pE.daquan', name: '大泉當千', html: '<p><b>大泉當千</b>　东吴孙权赤乌元年（238 年）铸的大钱，一枚当一千。</p>' },
    { item: 'pE.stop', name: '赤乌九年停用大钱', html: '<p><b>赤乌九年（246 年）</b>　孙权下诏停用大钱：“其省息之，铸为器物，官勿复出也。”</p>' },
    { item: 'pE.wuzhu', name: '延环五铢', html: '<p><b>延环五铢</b>　五铢钱中心凿去以后剩下的外圈，东汉晚期以后才有的减重钱。</p>' }] },

  { id: 'd3', title: '2005 年 4 月 20 日', where: 'book', diary: true, blocks: [
    { p: '<p class="pen">妈打电话来，说表哥考上了县里的公务员，又问我一个月多少钱。我说够花。</p>' },
    { p: '<p class="pen">她说：你一个人在外头挖坟，我跟人家都不好意思讲。</p>' },
    { p: '<p class="pen">挂了电话，去食堂打了两个菜，一个也没吃完。</p>' }] },
  // F 页：整页就是一张器形线图（照老师的分期图描的），不写任何文字说明。东晋那件罐被水洇开了。
  { id: 'pF', title: '器形图', where: 'loose', wet: true, blocks: [{ figure: 'typology' }] },

  { id: 'pG', title: '墓的规模', where: 'loose', blocks: [
    { p: '<p>老师说：看一座墓是什么人家的，先看墓本身。</p>' },
    { p: '<p>土坑还是砖室？多长？有没有耳室？用的什么棺？</p>' },
    { p: '<p>大的砖室墓，带耳室，用漆棺的，一般是有身份的人家。</p>' }] },
  { id: 'pH', title: '虎子', where: 'book', blocks: [
    { p: '<p>虎子：夜壶。春秋战国时就有了，多做成老虎的样子。</p>' },
    { p: '<p>老师说：魏晋的夫妻合葬墓里，虎子常放在男人那一侧。</p>' },
    { p: '<p>也有一种说法，夜壶男女有别：口开在侧面、朝前的，是男人用的；口朝上的，是女人用的。</p>' },
    { p: '<p>到了唐朝，避“李虎”的讳，虎子改叫“马子”。</p>' }] },

  { id: 'd4', title: '2005 年 6 月 9 日', where: 'book', diary: true, blocks: [
    { p: '<p class="pen">所长的女儿放暑假，来所里帮着整理资料。她问我桌上那几块瓷片是哪朝的。我讲了半个钟头，忘了吃午饭。</p>' },
    { p: '<p class="pen">她说，你讲这个的时候，像换了一个人。</p>' },
    { p: '<p class="pen">她爸是所长。我知道。</p>' }] },
  { id: 'd5', title: '2005 年 9 月 28 日', where: 'book', diary: true, blocks: [
    { p: '<p class="pen">领队的名额定了，是 W。他比我晚来一年。听说他导师和所里谁是同学。</p>' },
    { p: '<p class="pen">我把这两年的工地日记翻了一遍。写得比谁都细。</p>' },
    { p: '<p class="pen">有什么用。</p>' }] },
  { id: 'pI', title: '看是给谁用的', where: 'loose', blocks: [
    { p: '<p>老师说：墓里的东西，可以先问两件事。</p>' },
    { p: '<p>一，是给几个人用的？</p>' },
    { p: '<p>二，放在哪里？摆在前面，还是贴着身子？</p>' }] },

  { id: 'd6', title: '2006 年 1 月 15 日', where: 'book', diary: true, blocks: [
    { p: '<p class="pen">火车站工地值夜班。一个人，挖掘机停在雪里。</p>' },
    { p: '<p class="pen">想起小时候在老家，田里到处是碎瓷片，青的，黄的，一下雨就从泥里冒出来。我捡了一铁盒，藏在床底下。那时候不知道它值不值钱，只觉得好看。</p>' },
    { p: '<p class="pen">那个铁盒，还在不在？</p>' }] },
  { id: 'pLast', title: '3 月 5 日', where: 'book', last: true, diary: true, blocks: [
    { p: '<p class="scrawl">工地来电话，挖掘机碰到一座砖室墓，前面挖破了。我先下去看一眼，天亮队里再来人。</p>' },
    { p: '<p class="scrawl">要是座大墓，报告上第一个名字，总该是我了吧。</p>' },
    { p: '<p class="scrawl small">登记表先带上，能填的先填。</p>' },
    // 11-29：下到墓里以后，就着手电写的。前面是平常的记录，最后几行越写越乱，“我”字只写了一半，一笔拖出了纸边。
    { p: '<p class="scrawl">从甬道口的破口钻进来了。甬道里有漆器，红漆还很鲜，像刚上的。</p>' },
    { p: '<p class="scrawl">前室几件青瓷，罐子、壶，都是完整的。后室有一具漆棺，盖子合着，我没进去。</p>' },
    { p: '<p class="scrawl shake1 jit">手电照过去，棺边上，</p>' },
    { p: '<p class="scrawl shake2 jit">好像站着一个人，</p>' },
    { p: '<p class="scrawl shake3 jit">他在看<span class="halfwo"><span class="g">我</span></span></p>' }] },
];
export const PAGE_BY_ID = Object.fromEntries(PAGES.map(p => [p.id, p]));

// 散页在墓里的位置（three.js 坐标：x 沿墓轴，y 向上，z 横向；+z 是北）。原则：不放在它要解的那件器物旁边。
export const LOOSE_PAGES = [
  { id: 'pG', pos: [0.98, -0.298, 0.30], rot: 0.5, room: '甬道' },
  // F: half sunk in the drain, one corner propped on the edge and sticking out of the water
  { id: 'pF', pos: [1.6, -0.088, 0.75], rot: 0, room: '前室排水沟', wet: true, tilt: [0.16, 0.42] },
  { id: 'pA', inJar: 'sixi1', room: '前室' },   // 11-22：塞在前室那只四系罐里，往罐口里看才看得到，在放大镜里点它拿出来
  { id: 'pI', pos: [2.2, -0.058, 0.47], rot: 0.8, room: '前室北侧' },
];

/* ---------------- 器物的分类 ---------------- */
// 对照时，几件一样的器物算同一种（前室和后室的盘口壶、四系罐；三枚大泉當千）。
export const KIND = { pankou1: 'pankou', pankou2: 'pankou', sixi1: 'sixi', sixi2: 'sixi', qian_erhi: 'daquan', qian_g1: 'daquan', qian_g2: 'daquan', qian_g3: 'wuzhu', qian_g4: 'wuzhu', zhuL: 'zhu', zhuR: 'zhu' };
export const kindOf = id => KIND[id] || id;
// 认出来以后，器物格、放大镜、登记表上都用真名（v3.4 试玩：一直叫“铜钱”太不好找）。when 写法同 COMPARE 的 need，都成立就换名字。
export const KNOWN_NAME = {
  mingciA: [{ when: ['d:card'], name: '木名刺（一）' }], mingciB: [{ when: ['d:card'], name: '木名刺（二）' }],
  qian_erhi: [{ when: ['clear:daquan.text'], name: '大泉當千' }],
  qian_g1: [{ when: ['clear:daquan.text'], name: '大泉當千' }], qian_g2: [{ when: ['clear:daquan.text'], name: '大泉當千' }],
  qian_g3: [{ when: ['read:pE'], name: '延环五铢' }], qian_g4: [{ when: ['read:pE'], name: '延环五铢' }],
  huzi: [{ when: ['read:pH', 'clear:huzi.mouth'], name: '青瓷虎子' }],
};
// 推断旁边的小图标：用一两个字代表一样东西
export const SHORT = { erbei: '耳杯', ge1: '漆槅', bo_ear: '钵', mingciA: '木片一', mingciB: '木片二', huzi: '虎子', zan: '簪', guan: '棺', pankou: '壶', sixi: '罐', daquan: '大钱',
  lian: '漆奁', yantai: '漆砚', zhan: '盏', mo: '墨', tuopan1: '托盘', jing: '镜',
  pA: 'A页', 'pB.format': '名刺格式', 'pB.gao': '高荣', 'pB.wu1': '吴应一', 'pB.wu2': '吴应二', 'pB.lei': '雷陔', pD: 'D页', 'pE.daquan': '钱币表', 'pE.stop': '钱币表', 'pE.wuzhu': '钱币表',
  pF: '器形图', pG: 'G页', pH: 'H页', pI: 'I页', diary: '日记', reg: '登记表', ded: '推断页' };

/* ---------------- 我的想法：第一次看清一件器物 ---------------- */
// 第一次看清时说一次；之后再看，只显示器物名字。
export const THOUGHTS = {
  xi: '大口的洗，平底。洗手用的。',
  sanzupen: '铜盆，三只兽足。里面好像有东西。',
  tuopan1: '漆托盘，红的黑的，画得很细。不是一般人家用得起的。',
  erbei: '漆耳杯，画着一条鱼、一只鸟。耳沿上好像有字，太小了，看不清。',
  ge1: '漆槅，隔成好几格，盛菜的。底下会不会有什么？',
  shao: '一只黑漆勺，残了。',
  qian_erhi: '一枚铜钱，糊着泥，锈得厉害。上面好像有字……抹一抹看？',
  bo_ear: '青瓷钵，口沿下一圈细花纹，太小了，看不清。底下会不会有什么？',
  pankou1: '盘口壶。盘口，细颈，鼓腹，肩上两个系。',
  sixi1: '四系罐。直口，圆肩，肩上四个系。罐口黑黢黢的，里面好像有东西。',
  guohe: '几颗果核，已经发黑了。',
  jiaodou: '一只带长柄的铜斗，掉在排水沟里。底下会不会有什么？',
  mingciA: '一块薄木片，上面好像有墨迹，正着看不出什么端倪。',
  mingciB: '又一块木片，墨迹更淡，正着看不出什么端倪。',
  pingji: '一件弯弯的木几。坐着的时候搁胳膊用的。',
  muhe: '一只木盒，空的。',
  gouJian: '说不出是做什么用的。报告上大概只能写“用途不明”。',
  huzi: '一只青瓷……像只蹲着的老虎。正着看不出什么端倪。',
  bo_hs: '又一只钵，素面，什么花纹也没有。',
  sixi2: '和前室那几件一样。', pankou2: '和前室那几件一样。',
  guan: '一口漆棺，整段木头的，很沉。',
  dianban: '棺底铺着一块板，钻了七个孔。',
  jing: '铜镜。背面是规矩纹，还有龙和凤。底下会不会有什么？',
  zan: '十支发簪。簪头上好像缠着什么，太小了，看不清。',
  shu: '木梳，齿疏。', bi: '篦子，齿密。',
  lian: '漆奁，红里黑外，做工比外面的托盘还细。',
  zanhe: '漆攒盒，分了几格。',
  yantai: '漆砚，砚面是干的。',
  mo: '一块墨，扁扁的长条，刻着花纹。花纹太小了，看不清。',
  zhan: '一只小盏。',
  zhu: '两只滑石猪，刻得圆滚滚的。',
  coffinCoins: '又是大钱。还有两枚五铢，中间凿空了，只剩一个圈。',
};
// 几件器物共用一句、只说一次
export const THOUGHT_SHARE = { zhuL: 'zhu', zhuR: 'zhu', qian_g1: 'coffinCoins', qian_g2: 'coffinCoins', qian_g3: 'coffinCoins', qian_g4: 'coffinCoins' };
// 棺里梳妆的东西：第一次看到其中任何一件（还没推出男女时），先冒出这一句（2.1）
export const TOILETRY = ['zan', 'shu', 'bi', 'jing', 'lian'];
export let FEMALE_GUESS = '十支簪，梳子，篦子，铜镜，还有一只漆奁……墓主人是个女的？';

/* ---------------- 我的想法：靠操作发现的线索 ---------------- */
// 放大镜里拖动旋转、滚轮缩放、翻过来、斜着看、往里看。每条线索一个“看清”标记。
// 线索的位置和判定（放大多少、哪一面朝着你）在 artifacts.js 的 clues 里；这里是文字。
// t: 看清时的想法；note: 看清以后，放大镜卡片上记下的一行；then: 结果（见下面 COMPARE 的说明）。
export const CLUES = {
  'erbei.ear': { t: '耳沿上有字：“黄得章上”。……墓主人叫黄得章？', note: '耳沿上有几个朱漆小字：“黄得章上”。', then: [['guess', 'huang']] },
  'ge1.base': { t: '底下也有字：“口……上”。头一个字看不清了。', note: '槅底有字：“口……上”，头一个字看不清。' },
  'bo_ear.base': { t: '底下正中，一个墨写的字：“雷”。做钵的人姓雷？', note: '钵底正中墨书一字：“雷”。', then: [['guess', 'leiMaker']] },
  'bo_ear.rim': { t: '斜着交叉的细线，一圈网格纹。', note: '口沿下一圈斜网格纹。' },
  'mingciA.ink': { t: '斜着照，字出来了：“鄱阳雷鋽再拜　问起居”。……“再拜”，是递给别人的名片。是来吊丧的客人留下的？左下角还有几个小字，太小了，看不清。', note: '斜着看，墨迹显出来：“鄱阳雷鋽再拜　问起居”。', then: [['guess', 'guestCard']] },
  'mingciA.zi': { t: '“字仲處”。', note: '左下角的小字：“字仲處”。', then: [['memory', 'm1']] },
  'mingciB.ink': { t: '只认得出几个字：“……再拜……弟……”。弟？谁的弟弟？', note: '斜着看，只认得出“……再拜……弟……”。' },
  'daquan.text': { t: '泥和锈抹掉了，字露了出来：“大泉當千”。', note: '钱文：“大泉當千”。' },
  'zan.hair': { t: '簪上还缠着头发。是墓主人自己的头发。', note: '簪上缠着头发。' },
  'mo.zoom': { t: '墨上刻的花纹，磨平了一半。是手指常年捏着磨的。', note: '墨上的花纹磨平了一半。' },
  'jiaodou.base': { t: '底下熏得漆黑。是架在火上用的。', note: '底下熏得漆黑。' },
  'sixi.inside': { t: '罐底还有几颗果核。', note: '罐底有几颗果核。' },
  'sixi.page': { t: '果核旁边，塞着一张叠起来的纸……横线格子，圆珠笔字。是笔记本上掉的？', note: '罐里塞着一张叠起来的纸。' },
  'sanzupen.inside': { t: '盆底有炭渣。是个火盆。', note: '盆底有炭渣。' },
  'huzi.mouth': { t: '像只蹲着的老虎，背上有提梁，口朝前斜开着。', note: '背上有提梁，口朝前斜开着。',
    after: { read: 'pH', yes: '诶，蹲着的老虎……这东西，笔记上是不是写过？', no: '蹲着的老虎……这是什么东西？小肖的笔记里，会不会写过？' } },
  // 镜面：手电亮着时照见手电，照不见人（⑥ 一路上的不对劲）
  'jing.face': { t: '镜子里……只有手电的光。我呢？', dark: '镜面黑沉沉的，什么也映不出来。', note: '镜子里只有手电的光。', then: [['ded', 'mirror']] },
};
// 捡到散页时的想法（v3.2 试玩反馈）
export const PAGE_PICK = { pF: '画的全是壶和罐，一排一排，高矮胖瘦不一样……墓里也有瓷壶、瓷罐。拿来比一比？' };
export const WATER_LOOK = { title: '积水', lit: '水面上只有手电。……我呢？', dark: '黑沉沉的，什么也映不出来。' };
export let NOT_CLEAR = '还没看清。';
export const PICK_IN_JAR = '罐子里有一张纸：点一下它，拿出来';
// 耳室那枚大钱：先用手（光标）抹去泥和锈，才看得清字（v3.4 试玩以后加的小操作）
export const RUB = { hint: '钱面上糊着泥和锈，看不清字：按住鼠标，在钱面上来回抹一抹', touch: '钱面上糊着泥和锈，看不清字：手指按住钱面，来回抹一抹', done: '泥和锈抹掉了，字露了出来：“大泉當千”。', notClear: '还没看清。钱面上糊着泥和锈，先抹一抹。' };
// 还没看清时，按那条线索要怎么看，补半句（不要让人以为一律是放大）
export const NOT_CLEAR_HOW = { zoom: '还没看清。凑近些，放大看看？', side: '还没看清。翻过来、转一转看看？', graze: '还没看清。木片上的字，正着看不出来，斜着看看？', inside: '还没看清。往里看看？' };
export const NOT_CLEAR_CLUE = { 'huzi.mouth': '还没看清。把它转一转，看看它的口朝哪儿。' };

/* ---------------- 推断页 ---------------- */
// kind: 'ded' 推断；'guess' 猜测（后面带问号，被推翻时划掉）；'q' 疑问（答案写在旁边）。
// fill: 得出时自动用毛笔字填进登记表的栏（见 REGISTER）。揭晓后，“墓主人”三个字淡去，换成“我”。
export const DEDUCTIONS = {
  huang: { kind: 'guess', t: '墓主人叫黄得章？' },
  gong: { kind: 'ded', t: '黄得章是做漆器的工匠；“上”是进贡' },
  leiMaker: { kind: 'guess', t: '做钵的人姓雷？' },
  xingLei: { kind: 'ded', t: '墓主人姓雷' },
  mine: { kind: 'ded', hidden: true, t: '我想起的，是墓主人的事' },   // 11-21：不写在推断页上，只作为条件
  guestCard: { kind: 'guess', t: '这块木片，是来吊丧的客人留下的？' },   // 11-21：这时还不知道它叫名刺        // v3.3 1.6
  card: { kind: 'ded', t: '名刺上写的是：鄱阳人雷鋽，字仲處' },
  noRankQ: { kind: 'q', t: '名刺上没写身份，是没有可写的吗？' },   // v3.3：标格式时“身份”那张标签没处放
  ownCard: { kind: 'ded', t: '墓里的名刺，是墓主人自己的' },
  name: { kind: 'ded', t: '墓主人：雷鋽，字仲處，鄱阳人', fill: ['name'] },
  female: { kind: 'guess', t: '墓主人是女的？' },
  huzi: { kind: 'ded', t: '墓里有男人用的虎子' },
  manZan: { kind: 'ded', t: '男人也插簪' },
  male: { kind: 'ded', t: '墓主人是男的', fill: ['sex'] },
  whence: { kind: 'q', t: '这么好的漆奁、漆砚，是哪来的？' },
  rank: { kind: 'ded', t: '是有身份的人家' },
  noOffice: { kind: 'guess', t: '他没做过官？' },        // 记忆二以后，问号划掉（3.3a）
  noble: { kind: 'ded', t: '墓主人是一般贵族', fill: ['rank'] },
  wu: { kind: 'guess', t: '东吴的墓？' },
  hu: { kind: 'ded', t: '壶：在西晋和东晋之间' },
  jar: { kind: 'ded', t: '罐：比西晋的晚' },
  deco: { kind: 'ded', t: '花纹是孙吴、西晋的样子' },
  era: { kind: 'ded', t: '西晋末到东晋初', fill: ['era'] },
  coinDead: { kind: 'ded', t: '下葬时，大钱早已作废', fill: ['coin'] },
  fine: { kind: 'ded', t: '漆奁、漆砚，和贡品耳杯是一样的好漆' },
  gift: { kind: 'ded', t: '这些漆器是别人送的', fill: ['lacquer'] },
  oneCup: { kind: 'ded', t: '请客的在外面，棺里只有一只杯' },
  writes: { kind: 'ded', t: '他天天写字' },
  apart: { kind: 'ded', t: '热闹在外面，贴身的是笔墨' },
  mirror: { kind: 'ded', t: '镜子照不出我' },
  whoseHand: { kind: 'q', t: '登记表上的毛笔字，是谁的？' },
  leiHand: { kind: 'ded', t: '这是雷鋽的字' },
  clan: { kind: 'ded', t: '这一带是鄱阳雷氏的家族墓地' },
};
export let DED_HEAD = '推断';
export let FILLED_STAMP = '已填';

/* ---------------- 登记表 ---------------- */
// 小肖已经填好的栏目（圆珠笔）。'@finds' 一栏自动增长。
// 第三项 mud：笔记本摊开在地上，开头几栏糊了淤泥，只露出 keep 这几个字（真实文字不进页面，免得一搜就搜到这座墓）。
export const REGISTER_FILLED = [
  ['工地名称', '', { mud: 8, keep: '广场' }],
  ['墓号', '', { mud: 4, keep: 'M1' }],
  ['发现日期', '', { mud: 5, keep: '凌晨', after: true }],
  ['记录人', '肖'],
  // 11-30：这三栏能点，拿去对照（键 g:place / g:shape / g:coffin，见 REG_ROWS）。删了墓砖、填土/积水、葬式/人骨；位置+方向、形制+尺寸各并成一栏
  ['位置方向', '97年东晋墓群南侧，约15米？墓向约65°（指北针，未复核）', { key: 'place' }],
  ['形制尺寸', '长方形券顶砖室墓，甬道、前室、后室。带耳室（甬道两侧各一，后室后壁一）。全长约7米，宽约2米（步量，待实测）。前部被挖掘机挖破。', { key: 'shape' }],
  ['葬具', '木棺一具，漆棺，未开。楠木？', { key: 'coffin' }],
  ['@finds', '随葬器物'],
];
// 要填的栏。printed: 印好的栏目；其余是小肖在“备注”下面手写加的。空着的是一条横线；得出结论时自动用毛笔字写上。
// parts: 一栏里的几段：字符串是小肖写的字，{ f } 是一个空。
export const REGISTER_FIELDS = [
  { k: '年代', printed: true, parts: [{ f: 'era' }] },
  { k: '墓主性别', printed: true, parts: [{ f: 'sex' }] },
  { k: '墓主身份', printed: true, parts: [{ f: 'rank' }] },
  { k: '姓名籍贯', printed: true, parts: [{ f: 'name' }] },   // 11-30：姓名、字、籍贯是一道题，并成表上印好的一行，填“鄱阳人，雷鋽，字仲處”
  { k: '大钱', parts: ['墓里的大泉當千还能用吗？', { f: 'coin' }] },   // 11-30：写成问句，玩家才知道这一栏要干嘛
  { k: '漆器', parts: ['漆器很精，像贡品？来历待查。', { f: 'lacquer' }] },
];
// 12-01：登记表上这几栏是雷的毛笔字 —— 中文版写繁体、用隶书（他是晋朝人）。英文版照旧用 FILL
export const FILL_HAND = { era: '西晉末到東晉初', sex: '男', rank: '一般貴族', name: '鄱陽人，雷鋽，字仲處', coin: '早已作廢', lacquer: '是別人送的' };
export const FILL = { era: '西晋末到东晋初', sex: '男', rank: '一般贵族', name: '鄱阳人，雷鋽，字仲處', coin: '早已作废', lacquer: '是别人送的' };
export let REG_NOTE = '下面几行是我自己加的';
// 登记表上小肖记的、能拿去对照的三栏。键 g:x；名字用在对照列表和并排的纸上
export const REG_ROWS = { place: '位置方向', shape: '形制尺寸', coffin: '葬具' };

/* ---------------- 对照 ---------------- */
// 两样东西放在一起看。一样东西用一个键表示：
//   a:器物（kindOf 以后的 id）  n:笔记条目（页 id，或 B、E 页里的一条；n:diary = 任意一篇日记）
//   d:推断  m:记忆  r:reg 登记表  r:ded 推断页
// 一行一条：a、b 两边（顺序不分）；need 条件（都要成立）；clear 要先看清的线索；t 想法；then 结果；
//   near: true 是“差一点”，只给提示；op 是要玩家再动一下手的对照（见 OPS）。
// 条件只能是玩家看得见的东西：'d:x' 推断页上有 x（没划掉）；'!d:x' 没有；'m:x' 想起过记忆 x；'read:pE' 读过那一页；
//   'fill:x' 登记表那一栏填了；'full' 登记表填满了；'any:fill' 登记表上至少有一栏毛笔字。
// 结果：['ded', id] 写进推断页；['guess', id] 写一条猜测；['q', id] 写一条疑问；['strike', id] 划掉一条猜测；
//   ['qmark', id] 只划掉那条猜测的问号；['answer', 疑问 id, 答案]；['memory', id] 立刻想起一段记忆；['reveal'] 揭晓。
export const COMPARE = [
  // ① 他叫什么
  { a: 'a:erbei', b: 'n:pA', clear: ['erbei.ear'], t: '全名，后面跟一个“上”……是做漆器的人留的名字。“上”是进贡的意思。黄得章是工匠，不是墓主人。', then: [['ded', 'gong'], ['strike', 'huang']] },
  { a: 'a:ge1', b: 'n:pA', clear: ['ge1.base'], t: '全名，后面跟一个“上”……是做漆器的人留的名字。“上”是进贡的意思。黄得章是工匠，不是墓主人。', then: [['ded', 'gong'], ['strike', 'huang']] },
  { a: 'a:bo_ear', b: 'n:pA', clear: ['bo_ear.base'], t: '只有一个字，没有“上”。不是工匠留的，是主人的姓。', then: [['ded', 'xingLei'], ['strike', 'leiMaker']] },
  { a: 'a:mingciA', b: 'n:pB.format', clear: ['mingciA.ink', 'mingciA.zi'], op: 'format', t: '开头是郡名：鄱阳。接着是名字：雷鋽。左下角小字是字：仲處。', t2: '格式里，郡名后面该写身份。他的名刺上，郡名后面直接就是名字……身份那一格，是空的。', then: [['ded', 'card'], ['q', 'noRankQ']] },
  // 记忆一里叫的“仲處”，就是名刺上的字（1.7a 已经自动想过，再比只说“刚才想过了”）
  { a: 'a:mingciA', b: 'n:pB.gao', clear: ['mingciA.ink'], t: '高荣墓里出了二十一枚，写的全是高荣自己。不是客人留的。墓里的名刺，是墓主人自己的。', then: [['ded', 'ownCard'], ['strike', 'guestCard']] },
  { a: 'd:ownCard', b: 'd:card', t: '名刺是他自己的，上面写着：鄱阳人雷鋽，字仲處。这座墓的主人，叫雷鋽。', then: [['ded', 'name']] },
  { a: 'd:ownCard', b: 'a:mingciA', need: ['d:card'], t: '名刺是他自己的，上面写着：鄱阳人雷鋽，字仲處。这座墓的主人，叫雷鋽。', then: [['ded', 'name']] },
  { a: 'd:ownCard', b: 'a:mingciA', near: true, t: '名刺是他自己的……可名刺上那几个字，哪个是地名，哪个是名字？B 页抄过名刺的格式。' },
  // v3.3：“客人留下的？”这条猜测，拿去比别人墓里的名刺
  { a: 'd:guestCard', b: 'n:pB.wu1', near: true, t: '吴应、雷陔……他们的墓主人是谁，这儿没抄，比不出来。B 页上，哪一条写明了墓主人是谁？' },
  { a: 'd:guestCard', b: 'n:pB.wu2', near: true, t: '吴应、雷陔……他们的墓主人是谁，这儿没抄，比不出来。B 页上，哪一条写明了墓主人是谁？' },
  { a: 'd:guestCard', b: 'n:pB.lei', near: true, t: '吴应、雷陔……他们的墓主人是谁，这儿没抄，比不出来。B 页上，哪一条写明了墓主人是谁？' },
  { a: 'a:erbei', b: 'a:ge1', clear: ['erbei.ear', 'ge1.base'], near: true, t: '两件都写着“某某上”……“上”是什么意思？笔记里会不会有？' },
  { a: 'a:bo_ear', b: 'd:gong', clear: ['bo_ear.base'], near: true, t: '工匠是全名加“上”。这里只有一个字……那这一个字是什么？' },
  { a: 'a:mingciA', b: 'n:pB.wu1', need: ['!d:ownCard'], clear: ['mingciA.ink'], near: true, t: '吴应、雷陔……他们的墓主人是谁，这儿没抄，比不出来。B 页上，哪一条写明了墓主人是谁？' },
  { a: 'a:mingciA', b: 'n:pB.lei', need: ['!d:ownCard'], clear: ['mingciA.ink'], near: true, t: '吴应、雷陔……他们的墓主人是谁，这儿没抄，比不出来。B 页上，哪一条写明了墓主人是谁？' },

  // ② 男还是女
  { a: 'a:huzi', b: 'n:pH', need: ['d:female'], clear: ['huzi.mouth'], t: '口开在侧面，朝前……是男人用的虎子。墓主人是男的。', then: [['ded', 'male'], ['strike', 'female']] },
  { a: 'a:huzi', b: 'n:pH', clear: ['huzi.mouth'], t: '口开在侧面，朝前……是男人用的虎子。墓主人是男的。', then: [['ded', 'male']] },
  { a: 'a:zan', b: 'n:pH', near: true, t: 'H 页讲的是虎子。前室那只像老虎的东西……' },

  // ③ 什么身份
  { a: 'a:guan', b: 'n:pG', t: '七米长的砖室墓，带三个耳室，楠木漆棺。不是平民人家。', then: [['ded', 'rank']] },
  // 11-30：登记表上的形制尺寸、葬具，也能和“墓的规模”比（试玩里只认漆棺这一条路，太窄）
  { a: 'g:shape', b: 'n:pG', t: '砖室墓，七米长，带三个耳室。不是平民人家的墓。', then: [['ded', 'rank']] },
  { a: 'g:coffin', b: 'n:pG', t: '一口漆棺，说不定还是楠木的。用得起漆棺的，不是平民人家。', then: [['ded', 'rank']] },
  { a: 'd:noRankQ', b: 'n:pB.wu2', t: '吴应这枚，官职写在最前头：“中郎”。雷鋽的名刺上什么也没有……可吴应另一枚也没写。光凭这一枚，说不准。墓里还有别的名刺吗？', then: [['guess', 'noOffice'], ['answer', 'noRankQ', '大概是没做过官。']] },
  { a: 'd:noRankQ', b: 'n:pB.wu1', near: true, t: '吴应这枚也没写……他另一枚呢？' },
  { a: 'a:mingciA', b: 'n:pB.wu2', clear: ['mingciA.ink'], t: '吴应这枚，官职写在最前头：“中郎”。雷鋽的名刺上什么也没有……可吴应另一枚也没写。光凭这一枚，说不准。墓里还有别的名刺吗？', then: [['guess', 'noOffice'], ['answer', 'noRankQ', '大概是没做过官。']] },
  { a: 'd:noOffice', b: 'a:mingciB', clear: ['mingciB.ink'], t: '两枚名刺，都只是“……再拜”。要是做过官，总该有一枚写上吧。', then: [['memory', 'm2']] },
  { a: 'a:mingciA', b: 'n:pB.wu1', clear: ['mingciA.ink'], near: true, t: '这枚只写了名字和字……吴应另一枚写得不一样。' },

  // ④ 什么时候
  { a: 'a:daquan', b: 'n:pE.daquan', clear: ['daquan.text'], t: '东吴孙权铸的大钱。这是座东吴的墓？', then: [['guess', 'wu']] },
  { a: 'a:pankou', b: 'n:pF', op: 'shape', t: '比西晋的高，比东晋的矮……就在这两件中间。', then: [['ded', 'hu']] },
  { a: 'a:sixi', b: 'n:pF', op: 'shape', t: '比西晋那件高……东晋那张洇开了，看不清。大概在这附近。', then: [['ded', 'jar']] },
  { a: 'a:bo_ear', b: 'n:pF', clear: ['bo_ear.rim'], op: 'pattern', t: '这圈斜网格纹，和孙吴、西晋那几件上的一样。', then: [['ded', 'deco']] },
  { a: 'a:daquan', b: 'd:era', need: ['read:pE'], t: '大泉當千，二四六年就停用了。到他下葬，早就作废六七十年了。', then: [['ded', 'coinDead'], ['memory', 'm3']] },
  { a: 'a:daquan', b: 'd:era', near: true, t: '这钱是哪年停用的？笔记里好像抄过钱币表。' },
  // 依赖图：年代的结论加上 E 页的“246 年停用”。所以停用那一条和大钱、和年代推断放在一起也算（4.8 的另两种拿法）
  { a: 'a:daquan', b: 'n:pE.stop', need: ['d:era'], clear: ['daquan.text'], t: '大泉當千，二四六年就停用了。到他下葬，早就作废六七十年了。', then: [['ded', 'coinDead'], ['memory', 'm3']] },
  { a: 'd:era', b: 'n:pE.stop', need: ['seen:qian_erhi|qian_g1|qian_g2'], t: '大泉當千，二四六年就停用了。到他下葬，早就作废六七十年了。', then: [['ded', 'coinDead'], ['memory', 'm3']] },
  { a: 'a:daquan', b: 'n:pE.stop', clear: ['daquan.text'], near: true, t: '二四六年就停用了……那这座墓，是什么时候的？' },

  // ⑤ 漆器是哪来的
  { a: 'a:lian', b: 'a:erbei', need: ['d:gong'], t: '一样的好漆，和那只写着“上”的耳杯是一路的。贡品一样的东西。', then: [['ded', 'fine']] },
  { a: 'a:yantai', b: 'a:erbei', need: ['d:gong'], t: '一样的好漆，和那只写着“上”的耳杯是一路的。贡品一样的东西。', then: [['ded', 'fine']] },
  { a: 'a:lian', b: 'a:ge1', need: ['d:gong'], t: '一样的好漆，和那只底下写着“上”的漆槅是一路的。贡品一样的东西。', then: [['ded', 'fine']] },
  { a: 'a:yantai', b: 'a:ge1', need: ['d:gong'], t: '一样的好漆，和那只底下写着“上”的漆槅是一路的。贡品一样的东西。', then: [['ded', 'fine']] },
  { a: 'a:lian', b: 'a:tuopan1', need: ['d:gong'], t: '一样的好漆，和外面这些是一路的。外面的耳杯、漆槅都写着“上”……贡品一样的东西。', then: [['ded', 'fine']] },
  { a: 'a:yantai', b: 'a:tuopan1', need: ['d:gong'], t: '一样的好漆，和外面这些是一路的。外面的耳杯、漆槅都写着“上”……贡品一样的东西。', then: [['ded', 'fine']] },
  { a: 'a:lian', b: 'a:erbei', near: true, t: '一样的好漆。耳杯上那个“上”字……是什么意思？' },
  { a: 'a:yantai', b: 'a:erbei', near: true, t: '一样的好漆。耳杯上那个“上”字……是什么意思？' },
  { a: 'd:fine', b: 'd:noOffice', t: '一个没做过官的人，家里的田一年卖一块，哪来贡品一样的漆器？……是别人送的。', then: [['ded', 'gift'], ['memory', 'm4']] },
  { a: 'd:fine', b: 'd:noble', t: '一个没做过官的人，家里的田一年卖一块，哪来贡品一样的漆器？……是别人送的。', then: [['ded', 'gift'], ['memory', 'm4']] },

  // ⑦ 他自己（v3.3：通关必需）
  { a: 'a:zhan', b: 'a:erbei', t: '外面摆的是一桌请客的杯盘。棺里，只有一只杯子。', then: [['ded', 'oneCup']] },
  { a: 'a:zhan', b: 'a:tuopan1', t: '外面摆的是一桌请客的杯盘。棺里，只有一只杯子。', then: [['ded', 'oneCup']] },
  { a: 'a:zhan', b: 'a:ge1', t: '外面摆的是一桌请客的杯盘。棺里，只有一只杯子。', then: [['ded', 'oneCup']] },
  { a: 'a:zhan', b: 'n:pI', t: '外面摆的是一桌请客的杯盘。棺里，只有一只杯子。', then: [['ded', 'oneCup']] },
  { a: 'a:mo', b: 'n:pI', clear: ['mo.zoom'], t: '梳子、镜子，人人都用。这块墨不一样，是天天捏在手里的。贴着他放的，是笔墨。', then: [['ded', 'writes']] },
  { a: 'a:mo', b: 'a:yantai', clear: ['mo.zoom'], t: '梳子、镜子，人人都用。这块墨不一样，是天天捏在手里的。贴着他放的，是笔墨。', then: [['ded', 'writes']] },
  // v3.4：⑦ 从疑问“毛笔字是谁的”出发：墨或砚 × 这条疑问（墨还没放大时，差一点）
  // 11-26：放在前面。“他天天写字”本身就代表墨，排在后面会先撞上“墨 × 疑问”那条，只说“这个刚才想过了”
  { a: 'a:mo', b: 'd:whoseHand', need: ['!clear:mo.zoom'], near: true, t: '砚是干的，墨是旧的……有没有人天天用它？凑近看看。' },
  { a: 'a:yantai', b: 'd:whoseHand', need: ['!clear:mo.zoom'], near: true, t: '砚是干的，墨是旧的……有没有人天天用它？凑近看看。' },
  { a: 'a:mo', b: 'd:whoseHand', clear: ['mo.zoom'], t: '墨上的花纹磨平了一半，是手指天天捏着磨的。墓主人，是个天天写字的人。', then: [['ded', 'writes']] },
  { a: 'a:yantai', b: 'd:whoseHand', clear: ['mo.zoom'], t: '墨上的花纹磨平了一半，是手指天天捏着磨的。墓主人，是个天天写字的人。', then: [['ded', 'writes']] },
  // 7.4 还差一块时（v3.4：跟疑问“毛笔字是谁的”比）

  // ⑥ 我是谁
  { a: 'r:reg', b: 'n:diary', need: ['any:fill'], t: '日记是圆珠笔，是小肖的字。登记表上这些毛笔字……是我写的。可我不会写毛笔字。这到底是谁的字？', then: [['q', 'whoseHand']] },
  { a: 'r:ded', b: 'n:diary', need: ['any:fill'], t: '日记是圆珠笔，是小肖的字。登记表上这些毛笔字……是我写的。可我不会写毛笔字。这到底是谁的字？', then: [['q', 'whoseHand']] },
  { a: 'r:reg', b: 'n:diary', near: true, t: '日记是圆珠笔，是小肖的字。登记表上还没有我写的字。' },
  { a: 'r:hand', b: 'a:mingciA', need: ['full', 'm:m5'], clear: ['mingciA.ink'], op: 'trace', t: '……一笔一画，都对得上。登记表上的字，和名刺上的字，是同一只手写的。', then: [['ded', 'leiHand'], ['answer', 'whoseHand', '是雷鋽的。'], ['memory', 'm6'], ['reveal']] },
  { a: 'r:hand', b: 'a:mingciA', need: ['allset'], clear: ['mingciA.ink'], near: true, t: '表上还有一栏打着问号。没弄准的东西，先不比。' },
  { a: 'r:hand', b: 'a:mingciA', need: ['full'], clear: ['mingciA.ink'], near: true, t: '字有几分像……可墓主人自己写不写字，我还不知道。棺里有砚，有墨。' },
  { a: 'd:whoseHand', b: 'd:mine', need: ['full'], near: true, t: '我想起的，是墓主人的事……那这手毛笔字，会不会也是他的？墓里有他亲手写的字吗？前室那块名刺上，就写着“雷鋽”。' },
  { a: 'd:whoseHand', b: 'd:mine', near: true, t: '我想起的，是墓主人的事……那这手毛笔字，会不会也是他的？等登记表填满了，拿去和他亲手写的字比一比。' },
  { a: 'r:hand', b: 'a:mingciA', clear: ['mingciA.ink'], near: true, t: '有几分像……可表上才这么几个字，比不出来。等表填满了再比。' },

  // 玩家很自然会想到、表里原来没有的几对（v3.1 实现补充）：能推出来的照常推，推不出来的给一句方向
  { a: 'a:mingciA', b: 'a:mingciB', need: ['d:noOffice'], clear: ['mingciA.ink', 'mingciB.ink'], t: '两枚名刺，都只是“……再拜”。要是做过官，总该有一枚写上吧。', then: [['memory', 'm2']] },
  { a: 'a:mingciA', b: 'a:mingciB', clear: ['mingciA.ink', 'mingciB.ink'], near: true, t: '两枚名刺，都是“……再拜”。前面一个字也没有……别人的名刺上，开头会写些什么？' },
  { a: 'a:daquan', b: 'n:pD', clear: ['daquan.text'], near: true, t: '钱是东吴的……可墓要看最晚的那件东西。别的器物是什么时候的？' },
  { a: 'd:wu', b: 'n:pD', near: true, t: '钱是东吴的……可墓要看最晚的那件东西。别的器物是什么时候的？' },
  { a: 'a:pankou', b: 'n:pD', near: true, t: '要看最晚的那件……这把壶是什么时候的？得拿什么比一比。' },
  { a: 'a:sixi', b: 'n:pD', near: true, t: '要看最晚的那件……这只罐是什么时候的？得拿什么比一比。' },
  { a: 'a:lian', b: 'a:yantai', near: true, t: '奁和砚，一样的好漆……外面那些漆器里，有没有一样的？' },
  { a: 'a:lian', b: 'a:tuopan1', near: true, t: '一样的好漆……外面那只耳杯上好像写着字。' },
  { a: 'a:lian', b: 'a:ge1', near: true, t: '一样的好漆……漆槅底下写着“口……上”，“上”是什么意思？' },
  { a: 'a:yantai', b: 'a:tuopan1', near: true, t: '一样的好漆……外面那只耳杯上好像写着字。' },
  { a: 'a:yantai', b: 'a:ge1', near: true, t: '一样的好漆……漆槅底下写着“口……上”，“上”是什么意思？' },
  { a: 'a:guan', b: 'r:reg', near: true, t: '登记表上写着：全长约 7 米，带耳室，漆棺……墓本身能说明什么？笔记里好像讲过。' },
  { a: 'a:huzi', b: 'a:zan', near: true, t: '那只像老虎的东西，是做什么用的？笔记里会不会有？' },

  // 隐藏：这一带为什么这么多姓雷的（“仲”只说明两人各自排行第二，不能推出是兄弟）
  { a: 'a:mingciA', b: 'n:pB.lei', clear: ['mingciA.ink'], t: '雷陔，也是鄱阳人，字也带一个“仲”。登记表上写着，北边就是 97 年的东晋墓群……这一带，是雷家的墓地。', then: [['ded', 'clan'], ['memory', 'm7']] },
];
// 前面几条都成立的那一刻，自动得出（不用玩家再做什么）。
export const AUTO = [
  // 11-21：不再写出推断“我想起的，是墓主人的事”（太早点破）。mine 仍然记下（不显示），记忆从此能当证据用
  { id: '1.7a', need: ['m:m1'], t: '我为什么突然想到这个……鋽儿，仲處……这个仲處是谁？名刺上写的是“鄱阳雷鋽……字仲處”，那我想起的，是雷鋽的记忆？他是谁？', then: [['ded', 'mine']] },
  // 11-30：名刺格式的提示挪到记忆一之后：看完记忆，再读一遍名刺，才觉得排法眼熟（没读过 B 页时先问笔记里有没有，读过以后再说眼熟）
  { id: '1.7b', need: ['m:m1', 'read:pB', '!d:card'], t: '再看一遍名刺：“鄱阳雷鋽再拜　问起居……字仲處”。这几个字的排法，和小肖笔记上抄的那几枚名刺，好像有点像。', then: [] },
  { id: '1.7c', need: ['m:m1', '!read:pB', '!d:card'], t: '再看一遍名刺：“鄱阳雷鋽再拜　问起居……字仲處”。小肖的笔记里，会不会记着这种木片？', then: [] },
  // 11-22：看清大钱上的字时，先有一句想法（大钱这一问写在登记表上）
  { id: '4.0', need: ['clear:daquan.text', '!fill:coin'], t: '大泉當千？一个顶一千个？这么大面额的钱，下葬时还能用吗？', then: [] },
  { id: '1.10', need: ['d:xingLei', 'd:card', 'd:ownCard', '!d:name'], t: '姓雷，对上了。这座墓的主人，叫雷鋽，字仲處，鄱阳人。', then: [['ded', 'name']] },
  // 钵底的“雷”不是必需的：名刺是他自己的，名刺上又写明了名字，就够了（之后再推出姓雷，只是对上）
  { id: '1.10b', need: ['!d:xingLei', 'd:card', 'd:ownCard', '!d:name'], t: '名刺是他自己的，上面写着：鄱阳人雷鋽，字仲處。这座墓的主人，叫雷鋽。', then: [['ded', 'name']] },
  { id: '2.7', need: ['d:male', 'seen:lian|yantai'], t: '簪是他自己的。可这么讲究的一只漆奁，一方漆砚……是哪来的？', then: [['q', 'whence']] },
  // v3.2：有“他没做过官？”这条猜测、又斜着看清了名刺二（先后不论），自动想起记忆二
  { id: '3.3', need: ['d:noOffice', 'clear:mingciB.ink'], t: '两枚名刺，都只是“……再拜”。要是做过官，总该有一枚写上吧。', then: [['memory', 'm2']] },
  { id: '3.3a', need: ['m:m2'], t: '写了一辈子名刺，没换来一官半职。……他自己记得。', then: [['qmark', 'noOffice']] },
  // v3.2：问号不是开关。“没做过官”还带问号时也推得出，只是结论也带问号，登记表上写“一般贵族？”（不算填好）
  { id: '3.4', need: ['d:rank', 'd:noOffice'], t: '有身份，却没做过官。一般贵族。', tq: '有身份；名刺上又没写官职。大概是个一般贵族……“没做过官”还只是猜的。', then: [['ded', 'noble']] },
  { id: '4.6', need: ['two:hu,jar,deco'], t: null, then: [['ded', 'era']] },
  // ⑦ 他自己（v3.4：通往 ⑥ 的桥）：7.1、7.3 都有时自动，想起记忆五；之后有疑问“毛笔字是谁的”，就想到 7.5
  // v3.6：“他天天写字”就放记忆五；“热闹在外面”不再推，挪到了结（STEPS.ladle / ink）。盏 × 杯盘仍能对出 oneCup，但不挡路
  { id: '7.4b', need: ['d:writes', '!m:m5'], then: [['memory', 'm5']] },
  { id: '7.5', need: ['m:m5', 'd:whoseHand'], t: '研一池墨，写给自己看……天天写字的那个人，就躺在这座墓里。他亲手写的字，墓里有没有？……前室那块名刺上，就是墨写的“雷鋽”。', then: [] },
  { id: '4.7', need: ['d:era', 'd:wu'], t: '钱是东吴的，器物却晚得多。钱可以一代一代传下来……墓要看最晚的东西。', then: [['strike', 'wu']] },
  // 11-28：表哥推出“一样的好漆”以后想不到下一步。紧接着自己问一句，指向“他是什么人家、做没做过官”
  { id: '5.1a', need: ['d:fine', '!d:gift'], t: '贡品一样的好漆，寻常人家置办不起。……他家是什么人家？做过官吗？', then: [] },
  { id: '5.3', need: ['m:m4'], t: null, then: [['answer', 'whence', '耳杯，贵人所赐。']] },
];
// 4.6 的想法：前半句按成立的那两条拼
export function eraThought(has) {
  const head = has.deco ? '器形比西晋的晚，花纹还是西晋的老样子' : '壶和罐都比西晋的晚，又没到东晋那么高';
  return head + '……西晋末，到东晋初。';
}
export const SHEET_ANSWER_ON_REVEAL = ['whence', '奁和砚，是姐姐送的。'];   // 5.4：记忆六「镜」结束后（揭晓时）
// 一条猜测或推断，本来就是从某件器物上看出来的，拿它去比，就等于拿那件器物去比（看清那一处也算已经看清了）。
export const STANDS_FOR = {
  huang: { keys: ['a:erbei'], clear: ['erbei.ear'] },
  leiMaker: { keys: ['a:bo_ear'], clear: ['bo_ear.base'] },
  xingLei: { keys: ['a:bo_ear'], clear: ['bo_ear.base'] },
  card: { keys: ['a:mingciA'], clear: ['mingciA.ink', 'mingciA.zi'] },
  female: { keys: ['a:zan'], clear: [] },
  male: { keys: ['a:huzi'], clear: ['huzi.mouth'] },
  wu: { keys: ['a:daquan'], clear: ['daquan.text'] },
  coinDead: { keys: ['a:daquan'], clear: ['daquan.text'] },
  whence: { keys: ['a:lian', 'a:yantai'], clear: [] },
  fine: { keys: ['a:lian', 'a:yantai'], clear: [] },
  whoseHand: { keys: ['r:hand'], clear: [] },
  guestCard: { keys: ['a:mingciA'], clear: ['mingciA.ink'] },   // “客人留下的？”是从名刺一上看出来的
  oneCup: { keys: ['a:zhan'], clear: [] },
  writes: { keys: ['a:mo'], clear: ['mo.zoom'] },   // 疑问“毛笔字是谁的” = 登记表上的毛笔字
};
export const COMPARE_FAIL = ['这两样，说的不是一回事。', '这两样……说不到一块去。'];
export let QMARK_LEFT = '表上还有一栏打着问号。没弄准的东西，先不比。';   // 6.2：只剩问号没去掉时

/* ---------------- v3.2 方向对：每样东西和哪几个问题有关（只在后台，界面上不显示） ---------------- */
// Q1 他叫什么；Q2 男还是女；Q3 什么身份；Q4 什么时候（含大钱）；Q5 漆器是哪来的；Q6 我是谁
export const TOPICS = {
  'a:erbei': [1, 5], 'a:ge1': [1, 5], 'a:tuopan1': [5], 'a:yantai': [5, 7], 'a:lian': [2, 5], 'a:bo_ear': [1, 4],
  'a:mingciA': [1, 3, 6], 'a:mingciB': [3], 'a:zan': [2], 'a:shu': [2], 'a:bi': [2], 'a:jing': [2, 6], 'a:huzi': [2], 'a:guan': [3],
  'a:pankou': [4], 'a:sixi': [4], 'a:daquan': [4], 'a:wuzhu': [4], 'a:zhan': [7], 'a:mo': [7], 'a:pingji': [7], 'n:pI': [7],
  'n:pA': [1, 5], 'n:pB.format': [1], 'n:pB.gao': [1], 'n:pB.lei': [1], 'n:pB.wu1': [1, 3], 'n:pB.wu2': [3],
  'n:pD': [4], 'n:pE.daquan': [4], 'n:pE.stop': [4], 'n:pE.wuzhu': [4], 'n:pF': [4], 'n:pG': [3], 'n:pH': [2], 'n:diary': [6],
  'd:huang': [1], 'd:leiMaker': [1], 'd:xingLei': [1], 'd:card': [1], 'd:ownCard': [1], 'd:name': [1], 'd:guestCard': [1], 'd:noRankQ': [3],
  'd:oneCup': [7], 'd:writes': [7], 'd:apart': [7], 'm:m5': [7],
  'd:gong': [1, 5], 'd:mine': [1, 6],
  'd:female': [2], 'd:male': [2], 'd:whence': [2, 5],
  'd:rank': [3, 5], 'd:noble': [3, 5], 'd:noOffice': [3, 5],
  'd:wu': [4], 'd:hu': [4], 'd:jar': [4], 'd:deco': [4], 'd:era': [4], 'd:coinDead': [4, 5],
  'd:fine': [5], 'd:gift': [5],
  'd:mirror': [6], 'd:whoseHand': [6, 7], 'd:leiHand': [6],
  // 12-01：记忆不能拿去比（不知道是谁的，当不得证据），不再标问题
 
  'r:reg': [6], 'r:ded': [6],
  'g:shape': [3], 'g:coffin': [3],   // 11-30：登记表上能点的两栏；g:place 和什么都无关
  'f:name': [1], 'f:sex': [2], 'f:rank': [3], 'f:era': [4], 'f:coin': [4], 'f:lacquer': [5],
};
// 问题弄清了：这几栏都填好了（没有问号）；Q6 是推出“这是雷鋽的字”
export const Q_DONE = { 1: ['fill:name'], 2: ['fill:sex'], 3: ['fill:rank'], 4: ['fill:era', 'fill:coin'], 5: ['fill:lacquer'], 6: ['d:leiHand'], 7: ['d:writes'] };
export const Q_RIGHT = { 1: '这两样，都和他叫什么有关。', 2: '这两样，都和他是男是女有关。', 3: '这两样，都和他的身份有关。', 4: '这两样，都能帮着定年代。', 5: '这两样，都和那些漆器的来历有关。', 6: '这两样……都和我自己有关。', 7: '这两样，都和他自己的日子有关。' };
export const Q_RIGHT_FIELD = { 1: '这个，和他叫什么有关。', 2: '这个，和他是男是女有关。', 3: '这个，和他的身份有关。', 4: '这个，能帮着定年代。', 5: '这个，和那些漆器的来历有关。', 6: '这个……和我自己有关。', 7: '这个，和他自己的日子有关。' };
export let Q_SOLVED = '这件事已经弄清了。';
// 每个问题眼下还缺什么：从上往下，取第一条 when 成立的。when 的写法同 need。none: true 表示“不算方向对，当作对不上”
// about（11-21）：这一条和哪些东西有关。拿来比的两样里有它，就优先说这一条（拿名刺去比“墓主姓名”时，不会扯到黄得章）
export const Q_MISSING = {
  1: [{ when: ['d:huang'], about: ['a:erbei', 'a:ge1', 'd:huang', 'n:pA'], t: '可“黄得章上”的“上”是什么意思，还没弄明白。' },
    { when: ['d:leiMaker'], about: ['a:bo_ear', 'd:leiMaker', 'n:pA'], t: '钵底那个“雷”字，到底是谁的？' },
    { when: ['!d:xingLei', '!d:name'], about: ['a:bo_ear', 'd:leiMaker', 'n:pA'], t: '可墓主人姓什么，还没有着落。别的东西上有没有字？' },
    { when: ['!d:card'], about: ['a:mingciA', 'n:pB.format', 'd:guestCard', 'd:ownCard'], t: '木片上那几个字，哪个是地名，哪个是名字？' },
    { when: ['!d:ownCard'], about: ['a:mingciA', 'n:pB.gao', 'n:pB.wu1', 'n:pB.wu2', 'n:pB.lei', 'd:guestCard', 'd:card'], t: '名刺是客人留的，还是墓主人自己的？笔记里抄过几枚别人墓里出的名刺。哪一条写明了墓主人是谁？那座墓里的名刺，写的又是谁？' }],
  2: [{ when: ['!d:male'], t: '前室那只像老虎的东西，是做什么用的？' }],
  3: [{ when: ['!d:rank'], t: '他家是什么人家？墓本身能不能说明？' },
    // 11-22：不再说“名刺上会不会写”（没有信息量），直接指到笔记里的名刺
    { when: ['!d:noOffice', 'd:noRankQ'], about: ['a:mingciA', 'd:noRankQ', 'n:pB.format', 'n:pB.wu1', 'n:pB.wu2', 'n:pB.gao', 'n:pB.lei'], t: '他的名刺上，身份那一格是空的。笔记里抄的那几枚名刺，有没有在开头写了官职的？挑出来，和他的放在一起比比。' },
    { when: ['!d:noOffice', '!d:noRankQ'], about: ['a:mingciA', 'n:pB.format'], t: '名刺上会写身份吗？笔记里抄过名刺的格式，拿来和它对一对，看看哪一格是身份。' },
    { when: ['d:noOffice?'], t: '“没做过官”还只是猜的。前室不是还有一块木片吗？' }],
  4: [{ when: ['!d:hu', '!d:jar', '!d:deco'], t: '墓里哪件东西能定年代？得有东西可比。' },
    { when: ['!two:hu,jar,deco'], t: '光凭一样还定不了，再找一样来比。' },
    { when: ['d:era', '!fill:coin'], t: '年代有了。那几枚大钱，到那时候还能用吗？' }],
  // 11-26：一步一步引到“上”，不再一上来就问“上”是什么意思
  5: [{ when: ['!d:gong', '!clear:erbei.ear', '!clear:ge1.base'], t: '做得这么讲究，不像寻常人家的东西。甬道里那些耳杯、漆槅，也是这样的好漆。那些上面，有没有写着什么？' },
    { when: ['!d:gong', 'clear:erbei.ear'], t: '甬道里的耳杯也是这样的好漆，耳沿上写着“黄得章上”。这几个字，也许就说明了漆器是哪来的。笔记里讲过器物上的字。' },
    { when: ['!d:gong'], t: '甬道里的漆槅也是这样的好漆，底下写着“口……上”。这几个字，也许就说明了漆器是哪来的。笔记里讲过器物上的字。' },
    { when: ['!d:fine'], t: '“上”是进贡。那棺里这些漆器，和写着“上”的耳杯是不是一样的好漆？' },
    { when: ['!d:gift'], t: '这样的漆器，他家置办得起吗？他是什么人家，做没做过官？' }],
  6: [{ when: ['!any:fill'], none: true },
    { when: ['!d:whoseHand'], t: '登记表上这些字……是我写的吗？' },
    { when: ['!full'], t: '表上还空着几栏。等填满了再比。' },
    { when: ['full', '!d:writes'], t: '表填满了。墓里，还有谁写过毛笔字？棺里有砚，有墨。' },
    { when: ['full'], t: '表填满了。墓里哪儿还有毛笔字？前室那块名刺上，就写着“雷鋽”两个字。' }],
  7: [{ when: ['!d:writes'], t: '贴着身子放的，是什么？天天用的东西，会留下痕迹。' }],
};
/* 登记表的空栏也能拿去对照（v3.2 规则三）。键：f:栏 */
export const FIELD_NAME = { name: '姓名籍贯＿＿', sex: '墓主性别＿＿', rank: '墓主身份＿＿', era: '年代＿＿', coin: '大钱＿＿', lacquer: '漆器来历＿＿' };
export const FIELD_FAIL = { name: '从这上面，看不出他叫什么。', sex: '从这上面，看不出是男是女。',
  rank: '从这上面，看不出他是什么身份。', era: '这个定不了年代。', coin: '这和大钱说不到一块去。', lacquer: '这说明不了漆器是哪来的。' };
export let FIELD_DONE = '这一栏已经填上了。';
export let SLIP_DED = '推断页记下了：';   // 只写进推断页、不填表时，右下角的一小条
export let SLIP_STRIKE = '划掉了：';
export let COMPARE_AGAIN = '这个刚才想过了。';
export let COMPARE_NOTES = '两页笔记放在一起，看不出什么。得拿墓里的东西来比。';
// 12-01：日记只用来和登记表、推断页比笔迹；拿去比别的，一句话让玩家早点放弃
export let DIARY_NOT = '这是小肖自己的事，和墓里的东西说不到一块去。';
export let MEMORY_NOT_EVIDENCE = '这只是我脑子里冒出来的东西，当不得证据。';

/* ---------------- 有操作的对照 ---------------- */
// 1.8 标名刺格式：把三张小标签拖到名刺上对应的字上
export const OPS = {
  format: {
    title: '标出名刺的格式', how: '把小标签拖到名刺上对应的字上。',
    labels: { jun: '郡名', shen: '身份', ming: '名', zi: '字' },
    need: ['jun', 'ming', 'zi'],   // v3.3：“身份”那张放到哪儿都不对，三张放对以后它还留在手里
    wrong: { shen: '这几个字，没有一个是身份。', 'ming@jun': '鄱阳……像个地名。名字该在后面。', 'jun@ming': '这两个字不像地名。', zi: '字要用小字写在下面偏左。', other: '不是这几个字。' },
  },
  // 4.3、4.4 把器物的侧面剪影拖进器形图那一行，放在某一列上或两列之间
  shape: {
    between: '……也许它不在哪一个年代里，而是在两个年代之间。放到两格中间的线上试试？',
    title: '放进器形图里比一比', how: '把剪影拖到器形图上它那一行，放在某一列上，或者两列之间。',
    wrongRow: '这一行画的不是这个。',
    // 位置：wu 孙吴上；wu-xj 孙吴和西晋之间；xj 西晋上；xj-dj 西晋和东晋之间；dj 东晋上；dj-nc 东晋和南朝之间；nc 南朝上
    pankou: { wu: '比孙吴那件高多了，盘口也大。不在这儿。', 'wu-xj': '比孙吴那件高多了，盘口也大。不在这儿。', xj: '比西晋那件高一些，盘口也大一些。',
      'xj-dj': true, dj: '比东晋那件矮，也胖。', 'dj-nc': '比南朝那件矮胖多了。不在这儿。', nc: '比南朝那件矮胖多了。不在这儿。' },
    // 四系罐放在东晋上也算对
    sixi: { wu: '比孙吴那件高多了。不在这儿。', 'wu-xj': '比孙吴那件高多了。不在这儿。', xj: '比西晋那件高一点。',
      'xj-dj': true, dj: { ok: true, t: '东晋那张洇开了，看不清。' }, 'dj-nc': '比南朝那件矮胖多了。不在这儿。', nc: '比南朝那件矮胖多了。不在这儿。' },
  },
  // 4.5 把钵口沿那圈花纹拖到器形图上相同的纹饰上
  pattern: {
    title: '把花纹对上', how: '把这圈花纹拖到器形图上一样的纹饰上。',
    dots: '这是点上去的褐色斑点，不一样。', lotus: '这是莲瓣，不一样。', none: '这里没有这样的花纹。',
  },
  // 6.2 叠字：登记表上“雷鋽”两个毛笔字变成一张半透明的描图纸，叠到名刺上的“雷鋽”上，转一转、对准
  // 12-01：先在登记表上一个字一张描下“雷”“鋽”，再拿到名刺上（名刺是竖着写的）一个一个对
  trace: { title: '比一比笔迹', how: '一个字一张描图纸：按住鼠标，在登记表的“雷”和“鋽”上来回描，把两个字分别描下来', how2: '名刺上这两个字是竖着写的：把描好的“雷”“鋽”分别拖到名刺上的那个字上，对准',
    start: '包里有描图纸。先把表上这两个字描下来。', lifted: '描下来了。名刺上这两个字是竖着写的，一个一个对。' },
};

/* ---------------- 渗进来的念头 ---------------- */
// 想起某段记忆以后，第一次再看某件器物时出现。前半句是古人的事（记忆的样子），后半句是玩家的惊讶（想法的样子）。
export const SEEP = [
  { after: 'm1', id: 'zan', mem: '第一支簪，是父亲插的……', t: '我在想什么？' },
  { after: 'm2', id: 'mingciA', mem: '再拜，问起居。这几个字，写过多少遍了……', t: '谁写过？' },
  { after: 'm2', id: 'mingciB', mem: '又是一扇不开的门……', t: '什么门？' },
  { after: 'm3', id: 'daquan', mem: '红绳断的那天夜里……', t: '我怎么会知道这个？' },
  { after: 'm4', id: 'erbei', mem: '那回清谈散席，贵人把这只杯子赏给了……', t: '赏给了谁？' },
  { after: 'm4', id: 'yantai', mem: '这方砚上，写过多少枚名刺……', t: '谁写的？' },
  { after: 'm5', id: 'pingji', mem: '倚着它读书，一读就是一下午……', t: '这是谁的下午？' },
  { after: 'm5', id: 'mo', mem: '研一池墨，写给自己看……', t: '谁写给自己看？' },
];

/* ---------------- 卡住时的自言自语 ---------------- */
// 玩家 HINT_MINUTES 分钟没有新推断时出现一句，选下面第一件还没做完（done）的东西；同一件东西每隔一次升一级。
// 每一级的 skip：已经做到了，就跳过这一级。条件写法同 COMPARE 的 need，另有 'page:pA' 捡到那页、'seen:x' 看过、'clear:x' 看清。
export const HINT_MINUTES = 5;
export const HINT_MINUTES_END = 2;   // 登记表填满以后，离揭晓只差一步：提示来得快一些
export const HINTS = [
  { id: 'A', done: ['d:gong'], lv: [{ t: '前室那只四系罐，罐口黑黢黢的，往里看过吗？', skip: ['page:pA'] }, { t: '四系罐里好像塞着一张纸。凑近，往罐口里看。', skip: ['page:pA'] }, { t: '罐子里那张纸讲的是器物上的字。拿它和耳杯比一比。' }] },
  { id: 'ge', done: ['d:gong'], lv: [{ t: '外面那些漆器，底下会不会也有字？', skip: ['clear:ge1.base'] }, { t: '漆槅翻过来看看。', skip: ['clear:ge1.base'] }, { t: '漆槅底下的字，和 A 页放在一起看。' }] },
  { id: 'bo', done: ['d:xingLei'], lv: [{ t: '耳室里那只钵，还没仔细看过。', skip: ['seen:bo_ear'] }, { t: '钵底下会不会有东西？' }, { t: '把钵翻过来，看看底下。' }] },
  { id: 'mcA', done: ['clear:mingciA.zi'], lv: [{ t: '前室地上那块木片，正着看不清，换个角度呢？', skip: ['clear:mingciA.ink'] }, { t: '趴下去，把木片转一转，斜着看。', skip: ['clear:mingciA.ink'] }, { t: '木片左下角还有小字，放大看。' }] },
  { id: 'own', done: ['d:ownCard'], lv: [{ t: '墓里的名刺，会是客人留下的吗？' + '笔记里抄过几枚别人墓里出的名刺。哪一条写明了墓主人是谁？那座墓里的名刺，写的又是谁？' }, { t: 'B 页的高荣墓那一条：墓主人叫高荣，墓里的名刺写的也是高荣。' }, { t: '高荣墓的名刺，和这枚放在一起看。' }] },
  { id: 'fmt', done: ['d:card'], lv: [{ t: '木片上那几个字，排法像什么？' }, { t: 'B 页抄过名刺的格式。' }, { t: '木片和 B 页的格式放在一起看。' }] },
  { id: 'huzi', done: ['d:male'], lv: [{ t: '前室那只像老虎的东西，是做什么用的？' }, { t: '把它转一转，看看它的口朝哪儿。' }, { t: '虎子和 H 页放在一起看看。' }] },
  { id: 'noOff', done: ['d:noOffice'], lv: [{ t: '名刺上那一格空着的“身份”，别人的名刺上写的是什么？' }, { t: 'B 页吴应的两枚名刺，写得不一样。' }, { t: '吴应的名刺（二），和这枚放在一起看。' }] },
  { id: 'mcB', done: ['d:noOffice', '!d:noOffice?'], lv: [{ t: '前室还有一块木片，墨迹更淡。', skip: ['seen:mingciB'] }, { t: '那块淡的木片，也斜着照照看。', skip: ['clear:mingciB.ink'] }, { t: '两块木片上，都写了些什么？' }] },
  { id: 'F', done: ['page:pF'], lv: [{ t: '排水沟里好像泡着一张纸。' }, { t: '蹲下看看排水沟。' }, { t: '排水沟里那张纸，是笔记本掉的一页。' }] },
  { id: 'hu', done: ['d:hu'], lv: [{ t: '器形图上那几把壶，高矮不一样。' }, { t: '墓里的壶，该排在器形图的哪里？' }, { t: '壶和 F 页放在一起，把它放进图里比。' }] },
  // 11-30：身份原来没有卡住提示。指向登记表上的形制尺寸、葬具
  { id: 'rank', done: ['d:rank'], lv: [{ t: '这座墓有多大，用的什么棺？小肖在登记表上都记下了。' }, { t: '甬道里还有一张散页，讲怎么看墓的规模。', skip: ['page:pG'] }, { t: '登记表上的“形制尺寸”或者“葬具”，和“墓的规模”那页放在一起看。' }] },
  { id: 'lac', done: ['d:gift'], lv: [{ t: '登记表上小肖写着：漆器来历待查。', skip: ['d:fine'] }, { t: '棺里那只漆奁，做工和外面的耳杯很像。', skip: ['d:fine'] }, { t: '漆奁和耳杯放在一起看看。', skip: ['d:fine'] },
    // 11-28：有了“一样的好漆”以后，接着指向“没做过官”
    { t: '贡品一样的漆器……一个没做过官的人，置办得起吗？' }, { t: '推断页上“一样的好漆”那一条，和“他没做过官”放在一起想想。' }] },
  // v3.4：“我是谁”一行。还没有 7.4 时先指向砚和墨（他天天写字），有了 7.4 再指向名刺
  { id: 'meInk', done: ['m:m5'], lv: [{ t: '登记表上这些字，是我写的吗？', skip: ['d:whoseHand'] }, { t: '墓里，还有谁写过毛笔字？' }, { t: '棺里有砚，有墨。那块墨，被谁用过？', skip: ['d:writes'] }, { t: '墨放大看看，再和 I 页比一比。', skip: ['d:writes'] }] },   // 11-26：有了“他天天写字”，接着指向那只盏
  { id: 'me', done: ['d:leiHand'], lv: [{ t: '登记表上这些字，是我写的吗？', skip: ['d:whoseHand'] }, { t: '前室那块木名刺上，写的就是毛笔字。' }, { t: '推断页上“毛笔字是谁的”那个问题，或者登记表，拿去和前室的名刺放在一起，比比两边的“雷鋽”。' }] },
];

/* ---------------- 不属于我的记忆 ---------------- */
// 文字一句一句出现，玩家点一下翻下一句。scene: 模糊画面的样子（memories.js 用游戏里的器物模型摆成当年的场景）。
export const MEMORIES = {
  m1: { title: '字', scene: '庭院里，一树花开着。一个年轻人跪着，父亲给他插上发簪；兄长站在一旁，眼圈红着。', p: [
    '二十岁那年加冠。',
    '父亲给我挽起头发，插上第一支簪，说：“鋽儿，今日为父给你取字，叫仲處。君子立身，处世。雷家往后，就看你了。”',
    '兄长站在边上。他十五岁便丢了书，替父亲守那几亩薄田，好教我读书。那天他眼圈红着。',
    '我跪着应了一声。心里想的，是洛阳。'] },
  m2: { title: '门外', scene: '雨中紧闭的大门，门前几级石阶，雨水一级一级往下流；前景一只手，捏着一枚木名刺。', p: [
    '名刺写了不知多少枚。弟子雷鋽再拜，问起居。一枚一枚，递进人家门里。',
    '郡里中正评人，先看门第。雷家的门第，早不够看了。文章誊了三遍送去，评回来一个中下。',
    '到了洛阳，人家听我一开口便笑：吴楚之人，亡国之余。吴亡那年，我还不会走路。',
    '那年秋天听说，吴郡张季鹰在洛阳见秋风起，想起家乡的菰菜羹、鲈鱼脍，说：“人生贵得适意尔，何能羁宦数千里以要名爵！”当天便驾车回去了。我听了，笑他傻。',
    '有一年冬天，我在一位贵人门外站了一下午。雨顺着石阶，一级一级往下淌。门房把名刺接进去，再没出来。',
    '回去的路上，我把剩下的名刺一枚一枚丢进水里。第二天，又一枚一枚地写。家里还等着。',
    '写了一辈子名刺，没换来一官半职。'] },
  m3: { title: '大钱', scene: '床帐一角，帐钩上挂着一串红绳穿的三枚大钱；一只枯瘦的手从被子里伸出来，指着它。', p: [
    '祖父那一辈，雷家是使大钱的人家。父亲说，吴国铸的大钱，一枚当一千，揣一枚出门，换得回半车米。',
    '后来朝廷说大钱不便，收回去熔了，铸成器物。再后来，吴国也没了。雷家的田，一年卖掉一块。',
    '父亲还留着三枚，红绳穿了，挂在床头。我笑他：早不值钱了。',
    '他说：我晓得。',
    '他走那年冬天，把我叫到床前，指着那三枚钱，半天说不出话。末了只一句：雷家，就看你了。',
    '当夜，红绳断了。三枚钱我收进袖里，带了一辈子。舍不得的是钱，还是一枚当一千的那些年月，我也说不清。'] },
  m4: { title: '步障', scene: '一道薄绢步障，后面一个模糊的坐着的身影；步障前一张矮案，上面是漆耳杯、漆槅；灯火。', p: [
    '郡里有位贵人，爱才，不问门第，常请我去家里清谈。从午后谈到掌灯，我坐末席。',
    '主人家的长女坐在步障后头听。她比我大几岁，我随她的弟妹，叫她姐姐。',
    '有一回谈《逍遥游》，说到惠子那只五石的大瓠：盛水，撑不住自己的分量；剖开做瓢，又大得没处放。惠子嫌它无用，一锤砸了。',
    '我说：鋽便是那只瓠。读了一肚子书，大而无用。',
    '满座都笑。步障后面没有笑。',
    '过了一会儿，婢女出来传话，只两句：',
    '“何不虑以为大樽，而浮乎江湖？”',
    '“好好一只瓠，何苦定要拿去舀水。”',
    '我张了张口，没答上来。',
    '散席时，贵人把案上一只耳杯赏了我。杯上画着一条鱼，一只鸟。'] },
  m5: { title: '归去', scene: '冬天水落的湖滩，远处一道低山；近处一张木几，几上一只盏、一方砚、一块墨，一卷摊开的书。没有人。', p: [
    '也有不出门的日子。',
    '冬天湖水落了，我一个人沿着湖滩走，走到望不见人家的地方，坐下来读张平子的《归田赋》。读到“苟纵心于物外，安知荣辱之所如”，便笑出声来。',
    '回到家，倚着几，研一池墨，把白天想的写下来。一盏薄酒，一个人，写到灯花落了也不觉得。',
    '那时候的字写得最好。不用“再拜”，不用“问起居”，是写给自己看的。',
    '也想过：就这样罢，做个处士。',
    '第二天醒来，摸到袖里那三枚钱，想起兄长在田里，又去研墨，写名刺。',
    '归田的赋念了一辈子，一步也没有归去。'] },
  m6: { title: '镜', scene: '一只打开的漆奁，里面十支簪、梳、篦、一面铜镜；最后一幅：铜镜里映着一张模糊的、头发花白的脸，看不清五官。', p: [
    '姐姐出嫁，是家里做的主。那户人家的门第，和她家一般高。人人都说好。',
    '出嫁前一日，府里的婢女送来一只漆奁、一方漆砚。奁里十支簪，一把梳，一把篦，一面铜镜。',
    '没有信。我也没有回信。',
    '后来许多年，我每天早上对着这面镜子束发，在那方砚上写名刺。',
    '最后一回照它，是个冬天的早上。病了许久，手抖，簪子插不进去。镜子里那人，头发白了，眼睛还望着门外。',
    '我一时想不起，他是谁。'], frame2At: 4 },   // 从第 5 句起换成第二幅画面（镜中的脸）
  m7: { title: '高地', scene: '一只大手握着一只小手，在木片上写字；窗外一片缓缓的高地。', p: [
    '族里有个孩子，字里也排一个“仲”。他来找我，要学写名刺。',
    '我握着他的手写：弟子雷陔，再拜，问起居。鄱阳，字仲之。',
    '他写得极认真，一笔一画。我没告诉他，这条路上门很多，开的少。',
    '族里老人说，这片高地往后就是雷家的地方。他将来也睡在这里，离我不远。到那时，不知他还写不写名刺。'] },
};
export let MEMORY_EYEBROW = '不属于我的记忆';

/* ---------------- 揭晓 ---------------- */
export const DARK_LINES = ['手电闪了几下……灭了。', '一片漆黑。', '只有棺里，有一点微光。'];
export const REFLECTION_EMPTY = { title: '镜面', text: '铜镜面上映着一支手电的光，悬在半空。看不见拿手电的人。' };
export const REVEAL_LINES = ['镜子里有一张脸。', '头发挽着，插一支簪。眼睛不再望着门外了。', '……是我。', '鄱阳雷鋽，字仲處。'];
export const AFTER_REVEAL_LINES = ['灯灭了，倒看得清楚。', '这里一件一件，都是我的东西。'];
export const SELF = ['墓主人', '我'];   // 揭晓后推断页上的替换（不用解释，玩家看得懂）

/* ---------------- 了结 ---------------- */
// 每一步只有一个动作。hint 是屏幕上方的小提示（设计里没有，为了不让人卡住而加）。
// 12-01：拾漆勺时回到记忆四的大瓠；答在第 4 步舀水里
export const STEPS = {   // v3.3：只翻进棺一次。漆勺 → 名刺二 → 排水沟（洗名刺、舀水，两次 E，先后不论）→ 翻进棺，不再出来
  ladle: { lines: ['杯、槅、托盘，一桌是摆给客人的。', '这只勺，也是给客人舀酒的。', '鋽便是那只瓠，大而无用。', '“好好一只瓠，何苦定要拿去舀水。”', '那一回，我没答上来。'], hint: '甬道里有一只漆勺', buried: '翻出棺，推一推甬道里塌下来的砖土' },
  take: { line: '又是这一枚。', hint: '拾起前室那枚模糊的名刺' },
  wash: { lines: ['名刺浸进水里。“再拜”淡了，“弟子”淡了。', '有几个字吃进了木头，洗不掉。', '那就留着罢。'] },
  water: { line: '舀一勺水。这一回，是给自己的。', noLadle: '手捧不住水。' },
  ditch: { both: '到前室的排水沟：把名刺浸进水里，再舀一勺水', wash: '在排水沟里，把名刺浸进水里', water: '在排水沟里，舀一勺水' },
  ink: { lines: ['贴着我的，一方砚，一块墨，一只盏。', '就这几样，是我自己的。', '水落在砚上。松烟墨，研开来，一股松林的气味。'], hint: '翻进棺里，在砚上研墨', dry: '砚是干的。', noCard: '名刺还在前室。', unwashed: '名刺上还是旧字。' },
  letter: { hint: '在砚边，给小肖写几句话（对着砚按 E）' },
  card: { hint: '在砚边，写名刺' },
};
// 寄语：写在小肖“要是座大墓……”底下，毛笔字，按住“写”一笔一笔写出来
export const LETTER = ['后生：', '你的本子，我都读过了。', '我也在人家门外站过，捧着一枚名刺，等一扇不开的门。等得久了，连自己叫什么也忘了。',
  '你说小时候在田里拾瓷片，不问值几个钱，只觉得好看。', '那样就好。', '天快亮了，去罢。门开不开，不必再等。', '　　　　　　　　鄱阳雷鋽，字仲處'];
// 写名刺：放下不需要的词，留下自己的名字。没有“错”。
export const CARD_BLOCKS = ['弟子', '再拜', '问起居', '鄱阳', '雷鋽', '字仲處'];
export const CARD_LET_GO = { '弟子': '不必再称弟子了。', '再拜': '不必再拜了。', '问起居': '谁的起居，也不必再问了。' };
export const CARD_KEEP = ['鄱阳', '雷鋽', '字仲處'];
export const CARD_DONE = ['鄱阳雷鋽，字仲處。', '就这几个字。', '够了。'];

/* ---------------- 天亮 ---------------- */
export const DAWN = [
  { t: '（铁锹声）', ms: 2200, sfx: 'dig' },
  { t: '（有人在说话）', ms: 2400, sfx: 'dig' },
  { t: '（砖土松动了）', ms: 2200, sfx: 'collapse' },
];
export const WALK_LINES = ['若有来生，', '先去湖上走走。', '再读几卷书，写几行字，', '写给自己看。'];
export let XIAO_LINE = '（小肖停住，回头看了一眼。什么也没看见。）';
export const RESIDUE = '□……再拜……弟……';
export const FADE_LINES = ['有的字洗得掉，有的吃进了木头。', '后来的人，只认出这几个。'];

/* ---------------- 尾声 ---------------- */
export const EPILOGUE = [
  '3 月 5 日，上午。',
  '塌方挖开了。我第一个下去的。说不清为什么，在前室停了一下，好像有谁从我身边过去了。',
  '笔记本在棺边找到了。登记表被人填完了，毛笔字，端端正正，不是我的。最后一页，我写的那句底下，多了几行字。',
  '落款：鄱阳雷鋽，字仲處。',
  '下午清理前室，出了两枚木名刺。一枚写着：鄱阳雷鋽再拜，问起居，字仲處。另一枚字迹模糊，只认得出几个字。',
  '组长问我，昨晚一个人下去，看见什么了。',
  '我说，没什么。就是一个人，在等天亮。',
  '傍晚收工，所长的女儿来工地送资料，问我昨晚一个人在下面，怕不怕。我说不怕，就是想起了一些小时候的事。她说，改天讲给她听。',
  '晚上给妈打了个电话。没提考公务员的事。我跟她说，过阵子想回老家一趟，看看小时候捡瓷片的那块地，还在不在。'];

/* ---------------- 考古档案（通关后） ---------------- */
// 每条推断注明真实出处；故事部分明确说是虚构。
export const ARCHIVE = [
  { h: '墓主姓名：雷鋽，字仲處',
    p: '木名刺墨书“鄱阳雷鋽再拜，问起居，字仲處”；一件青瓷钵底部墨书“雷”字。耳杯耳上的“黄得章上”、漆槅底的“口……上”是器物上的题记。',
    src: '江西省文物考古研究所《南昌东晋雷鋽墓发掘的主要收获》；杨军《江西南昌火车站东晋雷鋽墓》' },
  { h: '“雷”字在哪件钵上',
    p: '报告只说“有一件钵的底部墨书‘雷’字”。游戏把它放在耳室那件钵上。',
    src: '《主要收获》' },
  { h: '墓主性别：男',
    p: '青瓷虎子又称夜壶，从造型和功用分析，多为男子便溺所用，为判断墓主性别提供了依据。棺内的簪、梳、篦、镜男女都用。',
    src: '《主要收获》；簪梳篦镜一条经考古工作者确认' },
  { h: '年代：西晋晚期至东晋早期',
    p: '发掘者根据墓葬形制和随葬器物的特征定年，年代稍早于 1997 年发掘的南昌火车站东晋墓葬群。随葬青铜器的葬俗、青瓷器的造型和“大泉当千”铜钱，都带有东吴、西晋的遗风；随葬器物实用器多、冥器少。大泉当千为孙权赤乌元年（238 年）所铸。',
    src: '《主要收获》；《三国志·吴主传》' },
  { h: '器形断代',
    p: '墓里的盘口壶、四系罐比西晋的高、比东晋的矮，钵上的网格纹还是孙吴西晋的花样；发掘者综合形制和器物特征，定为西晋晚期至东晋早期。游戏里的器形图是按大的趋势画的示意图，不是某一件实物。',
    src: '《主要收获》；王睿《三国两晋南北朝时期盘口壶的形制与功能》' },
  { h: '籍贯：鄱阳',
    p: '名刺先在开头写明郡名、身份、姓名并书“再拜”，稍空后书“问起居”，再在下部偏左以小字注明乡里和字。南昌东吴、两晋墓葬常有名刺出土。',
    src: '《主要收获》；吕静、程博丽《汉晋时期における名谒・名刺についての考察》（高荣墓、吴应墓、雷陔墓名刺原文）' },
  { h: '身份：一般贵族',
    p: '专家把本墓的大泉当千和漆器与南昌东吴高荣墓、老福山西晋墓、吴应墓比较，判断墓主是贵族；名刺上没有官职爵位，发掘者判断身份是一般贵族。报告用的词是“基本可确认”。游戏里改用墓本身（规模、耳室、漆棺）说明是有身份的人家，“没做过官”先是猜测，由记忆坐实。',
    src: '《主要收获》；江西日报 2006-03-14《晋墓文物细端详》' },
  { h: '雷氏家族墓地', hiddenOnly: true,
    p: '1997 年火车站东晋墓群 M3 出土“弟子雷陔再拜　问起居　鄱阳字仲之”名刺。发掘者结合两处发现认为，南昌火车站站前广场一带两晋时期为鄱阳雷氏家族墓地。“仲”只说明两人各自排行第二，不能据此推断两人的亲属关系。',
    src: '《江西南昌火车站东晋雷鋽墓考古发掘情况汇报表》；吕静、程博丽文' },
  { h: '墓葬实测',
    p: '长方形带耳室的券顶砖室墓，方向 65 度，长 7.09、宽 1.95 米，0.74 米处起券（小肖步量的“约 7 米、宽约 2 米”）。墓内积有深约 0.6 米的淤泥。2006 年 3 月 5 日在火车站站前广场施工中发现，棺木保存基本完好，未被盗。',
    src: '《主要收获》' },
  { h: '名刺为什么放进墓里',
    p: '学界有几种看法：当作明器、向另一个世界通报身份、生前实用的交往文书等。故事采用“通报身份”一说。',
    src: '王彬《汉晋间名刺、名谒的书写及其交往功能》，《出土文献》第八辑' },
  { h: '器物今藏', p: '南昌市博物馆。', src: '考古工作者确认' },
  { h: '大泉當千', p: '赤乌元年（238）铸，赤乌九年（246）下诏停用、熔铸为器物。下葬时已作废六七十年。', src: '《三国志·吴主传》' },
  { h: '两晋的南人', p: '吴亡后，北方士族轻视吴人，有“吴楚之人，亡国之余”的说法。', src: '《晋书·华谭传》' },
  { h: '九品中正', p: '“上品无寒门，下品无势族”。', src: '《晋书·刘毅传》' },
  { h: '张翰', p: '在洛阳见秋风起，思吴中菰菜羹、鲈鱼脍，辞官南归。', src: '《世说新语·识鉴》' },
  { h: '洪州窑', p: '墓中青瓷是丰城洪州窑两晋时期的产品。', src: '《主要收获》' },
  { h: '清谈与大瓠', p: '两晋士人好清谈，《庄子》是常谈的书。惠子嫌五石之瓠大而无用，庄子说：“何不虑以为大樽，而浮乎江湖？”大瓠剖开就是瓢。', src: '《庄子·逍遥游》' },
  { h: '归田与归去', p: '记忆五里他读的是东汉张衡的《归田赋》。几十年后，鄱阳湖边柴桑的陶渊明写下《归去来兮辞》（405 年）。两人都没有留下彼此的消息；雷鋽没能做到的事，后来有人做到了。', src: '《文选》卷十五；《陶渊明集》' },
];
export let ARCHIVE_HIDDEN_LEFT = '还有一件事没有想通：这一带，为什么有这么多姓雷的？';
export const FICTION_NOTE = [
  '故事是虚构的：小肖、塌方、魂、照不出人的镜子；雷鋽的家世、父亲、兄长、姐姐，冠礼取字的情形，洛阳求官，清谈；寄语和重写的名刺；所有记忆和“我的想法”，都是编的。笔记本里的器形图是按大的趋势画的示意图。',
  '墓的位置、发现的时间和经过、每一件器物、每一条推断，都依据真实的发掘资料。大钱停用、“亡国之余”、九品中正、张翰的故事，是真实的历史。'];

/* ---------------- 说明（12-01：一份以目标为主的指南。目标 → 怎么填 → 卡住了 → 按键） ----------------
   touch: 手机上的说法（没有就和电脑一样）。 */
export const GUIDE = {
  title: '说明',
  goal: { h: '目标：把登记表填满', t: '按 N 打开笔记本，第一页是这座墓的登记表，墓主人那几栏还空着。弄清楚墓主人是谁，把空栏一栏一栏填上。',
    touch: '点「笔记」打开笔记本，第一页是这座墓的登记表，墓主人那几栏还空着。弄清楚墓主人是谁，把空栏一栏一栏填上。' },
  how: { h: '怎么填', steps: [
    { b: '找东西。', t: '在墓里走，凑近器物，屏幕中间出现它的名字时按 E，拿起来看。地上的纸页也按 E 捡起来。',
      touch: '在墓里走，凑近器物，屏幕中间出现它的名字时点「查看/推」，拿起来看。地上的纸页也这样捡起来。' },
    { b: '看仔细。', t: '线索常常不在第一眼能看到的地方：拖动转一转、斜着看；滚轮放大小字；按 R 翻过来看底下；有口的东西往里看。',
      touch: '线索常常不在第一眼能看到的地方：拖动转一转、斜着看；双指放大小字；点「翻过来」看底下；有口的东西往里看。' },
    { b: '放在一起比。', t: '这是填登记表的唯一办法：两样东西放在一起看，对上了就得出一条推断，推断够了，登记表上的空栏就填上了。',
      subs: [
        { h: '什么能和什么比：', items: [
          '器物和器物，比如两件器物上的字、花纹。',
          '器物和笔记本里的一条：笔记上的一条、一张图、登记表上的一栏，反过来也一样。',
          '推断和笔记本里的一条：已经得出的推断，还能拿去和笔记、登记表、想起的事比，推出新的结论，反过来也一样。',
          '登记表上空着的栏，也能拿去和任何东西比。'] },
        { h: '怎么比：', items: [
          '手上拿着器物时：在放大镜里点“放在旁边…”，从列表里挑另一样。列表分四类：器物、笔记、推断、登记表。',
          '在笔记本里：点任何一条（笔记里的条目、一条推断、登记表上的一栏、想起的事），再从列表里挑另一样。',
          '两样会并排摆着，想法会说出你从中看出了什么。对不上，它也会直说。'] },
      ] },
  ] },
  stuck: { h: '卡住了', items: [
    '拿登记表上空着的一栏去和东西比，想法会告诉你方向对不对。',
    '一段时间没有进展，屏幕上方会出现金黄色的提示。关掉了，点工具栏上的“💡提示”能再看。',
    '忘了比过什么：翻笔记本里的“比过的”。'] },
  keys: { h: '按键', rows: [
    ['走 / 快走', 'WASD · 按住 Shift'],
    ['环顾', '鼠标（点画面锁定，Esc 放开）'],
    ['蹲 / 爬', 'C · Z（墓里很矮，多数地方要蹲着或爬着走）'],
    ['翻越', '按住空格'],
    ['查看 · 拾起 · 推棺盖', 'E'],
    ['笔记本 · 手电', 'N · L']],
    touch: '左半屏拖动走，右半屏拖动看；右下角的按钮对应查看、笔记、翻越、蹲、爬；放大镜里双指放大。' },
  go: '继续',
};

/* ---------------- 新手教程（捡起笔记本以后，一步一步出现在屏幕上方；做到了就换下一条） ----------------
   where: world = 在墓里走的时候；insp = 放大镜打开的时候。done: 做到哪件事算这一条学会了。after: 先要学会哪几条。
   wait: （11-30 起不用了：操作指导一直留着，点 × 或做到了才走）touch: 手机上的说法。 */
export const TUTORIAL = [
  // hl: 出现时把屏幕上的哪一块框出来高亮一会儿（keys = 左下角的操作说明；手机上是右下角的按钮）
  { id: 'move', where: 'world', done: 'move', hl: 'keys', t: 'WASD 走动 · 鼠标环顾 · C 蹲下 · Z 趴下 · 按住空格翻越　更多操作说明在左下角', touch: '左半屏拖动走动 · 右半屏拖动环顾 · 「蹲」「爬」「翻越」在右下角' },
  { id: 'book', where: 'world', after: ['move'], done: 'book', t: 'N 打开笔记本：登记表、推断、捡到的笔记都在里面', touch: '点「笔记」打开笔记本：登记表、推断、捡到的笔记都在里面' },
  { id: 'stance', where: 'world', after: ['book'], done: 'stance', wait: 20, t: '墓里很矮，多数地方要蹲着（C）或趴着（Z）走；按住空格，翻过矮的东西', touch: '矮的地方要自己低下去：「蹲」「爬」；按住「翻越」翻过矮的东西' },
  { id: 'look', where: 'world', after: ['book'], done: 'inspect', t: '走到器物跟前，屏幕中间出现它的名字时，按 E 用放大镜看', touch: '走到器物跟前，屏幕中间出现它的名字时，点「查看/推」用放大镜看' },
  // 11-28：第一次走到前后室连接处（棺材头）时教翻上去爬进后室
  { id: 'junction', where: 'world', after: ['book'], need: 'junction', done: 'rearIn', t: '后室在棺材后面：对着棺盖，按住 W 和空格，翻上去爬进后室', touch: '后室在棺材后面：对着棺盖，按住前进和「翻越」，翻上去爬进后室' },
  // 11-26：第一次进后室时教推棺盖；推开一边以后教翻进去
  { id: 'lid', where: 'world', after: ['book'], need: 'rear', done: 'lid', t: '棺盖能推开：走到棺材长边旁边，对着棺盖按 E 推。盖子很重，要推好几下', touch: '棺盖能推开：走到棺材长边旁边，对着棺盖点「查看/推」。盖子很重，要推好几下' },
  { id: 'lidIn', where: 'world', after: ['lid'], need: 'lidOpen', done: 'lidIn', t: '棺盖推开了一边：走到推开的那一侧，贴着棺材，按住空格翻进去', touch: '棺盖推开了一边：走到推开的那一侧，贴着棺材，按住「翻越」翻进去' },
  { id: 'ded', where: 'world', after: ['look'], done: 'never', wait: 9, need: 'ded', t: '比出来的结论，记在笔记本的「推断」页；有的会填进登记表。把登记表填满' },
];
// 11-21：放大镜里的操作不再按固定顺序教，而是在玩家第一次遇到“需要这样操作才看得出东西”的器物时教一次。
// 器物第一眼的想法里，用固定的说法点出要怎么看（cue），教程里也用同一个说法，玩家以后听到这句就知道该怎么做：
//   太小了，看不清 → 放大；正着看不出什么端倪 → 转一转、换个角度；底下会不会有什么 → 翻过来；里面好像有东西 → 往里看
export const OP_TIPS = {
  zoom: { t: '太小了看不清的时候，试试滚轮放大：朝着光标所在的地方放大，小字要放得很大', touch: '太小了看不清的时候，试试双指放大：小字要放得很大' },
  turn: { t: '正着看不出什么端倪的时候，按住拖动，把它转一转，换个角度看看（侧面、斜着）', touch: '正着看不出什么端倪的时候，拖动把它转一转，换个角度看看（侧面、斜着）' },
  flip: { t: '想知道底下有没有东西，按 R 把它翻过来看看', touch: '想知道底下有没有东西，点「翻过来」看看' },
  inside: { t: '里面好像有东西的时候，把口转过来朝着自己，凑近往里看', touch: '里面好像有东西的时候，把口转过来朝着自己，凑近往里看' },
};
// 对照的教程：在虎子上手把手做一遍（11-21）。看清虎子的口以后，想法提到笔记，然后：
//   一、框出「放在旁边…」按钮；二、打开的列表里切到“笔记”，框出「虎子」那一条；点了以后教程消失。
export const COMPARE_GUIDE = {
  side: '把它和笔记里写的放在一起比一比：点亮着的「放在旁边…」',
  pick: '在“笔记”里选「虎子」那一条，和它并排看',
};
// 笔记拿去和器物比的教程：在器形图上手把手做一遍（11-21）。捡到 F 页、笔记本翻到那一页时开始：
//   一、本子上方提示，框出器形图；二、点了以后想法说拿哪件来比，列表里只框出一件看过的器物；三、比完以后想法指向下一件或让玩家去找。
// 登记表空栏拿去比的教程（11-29）：登记表第一次写上一栏时开始。
//   一、框出空着的「墓主姓名」；二、列表里框出看过的耳杯、名刺、青瓷钵；三、比完以后一句想法收尾。
export const REG_GUIDE = {
  book: '登记表上空着的一栏也能点：点一下亮着的「墓主姓名」，拿它和别的东西放在一起看看',
  pick: '再挑一件你觉得和它有关的东西：耳杯、名刺、青瓷钵都行',
  pickAny: '再挑一件看过的东西试试',
  end: '不知道一件东西有什么用的时候，就拿它和登记表上空着的一栏比一比。',
  items: ['erbei', 'mingciA', 'mingciB', 'bo_ear', 'bo_hs'],
};
export const FIG_GUIDE = {
  book: '笔记上的条目也能点，拿去和器物比：点一下亮着的器形图。',
  pick: '点亮着的「{name}」，和器形图并排看',
  intro: { jar: '器形图上画了罐子，那我拿墓里的罐子来对照一下。', hu: '器形图上画了壶，那我拿墓里的壶来对照一下。', deco: '器形图上画了网格纹，青瓷钵上也有网格纹，拿来对照一下。' },
  none: '器形图上画的是壶和罐……墓里有没有这样的东西？先去找找。',
  // 一件都还没看过时：玩家去找，找到第一件能比的（钵要看清网格纹）时想到器形图，再框出「放在旁边…」和笔记里的「器形图」
  seek: { jar: '罐子好像在之前的器形图里出现过，对照器形图看看。', hu: '壶好像在之前的器形图里出现过，对照器形图看看。', deco: '网格纹好像在之前的器形图里出现过，对照器形图看看。' },
  side: '点亮着的「放在旁边…」，把它和器形图放在一起比',
  pickNote: '在“笔记”里选「器形图」那一条，和它并排看',
  more: '看看器形图上还画了什么？',
  next: '墓里看过的{name}，也能拿来和器形图比一比。',
  find: '图上画的别的东西，墓里还有没有？去找找。',
};
// 笔记本打开时，上方那句提示在玩家第一次从本子里点出一条之前一直亮着
export let NB_PICK_TIP = '笔记本里的每一条都能点：点推断、登记表或笔记里的一条，就能拿去和器物放在一起比。';
export let TUT_LABEL = '操作';
// 想法框右下角的小字：点一下才出下一句
export let SAY_MORE = '点一下继续 ▸';
// 画面太卡的时候（11-19：公司电脑上一卡一卡。多半是浏览器没用上显卡）
export const PERF_MSG = {
  soft: '这台电脑的浏览器没有用上显卡（硬件加速没开），画面已经调糊了一些。想更流畅：浏览器设置里打开“使用图形加速”，再重开浏览器。',
  slow: '画面还是很卡：这台电脑的浏览器可能没有用上显卡。可以在浏览器设置里打开“使用图形加速”（硬件加速），再重开浏览器。',
};
// 走不动的时候（v3.4 试玩：一开始往前挪一步就卡住，不知道要蹲下）
export const MOVE_MSG = {
  low: '这里太低了，要蹲下或趴下（C 蹲下 · Z 趴下）',
  lowCrouch: '还是太低了，要趴下（Z）',
  lowTouch: '这里太低了，要蹲下或趴下（点「蹲」或「爬」）',
  narrow: '太窄了，过不去',
  canClimb: '前方可以翻越：按住空格',
  climbFail: '翻不过去……退后几步，按住 Shift 跑过来，跑着按住空格：助跑一下试试',
  climbFailTouch: '翻不过去……退后几步，跑过来再按住「翻越」：助跑一下试试',
  climbRun: '还是翻不过去。正对着它，往中间靠一点再跑。',
  climbSide: '从侧面翻不上去，太挤了。绕到头上那一边，正对着它翻。',
};

/* ---------------- 登记表填满以后：接到 ⑥ 我是谁 ---------------- */
export const TABLE_FULL_LINES = {
  noQ: ['表填满了。……一页毛笔字，端端正正。', '是我写的？可我从来不会写毛笔字。这到底是谁的字？', '墓里，还有谁写过毛笔字？'],
  q: ['表填满了。……一页毛笔字，端端正正。', '这一手字，到底是谁的？墓里，还有谁写过毛笔字？'],
};

/* ---------------- 英文版 ---------------- */
// 写在名刺、钱上的字（CARD_BLOCKS、CARD_KEEP、RESIDUE）和揭晓时的替换（SELF）不翻：它们本来就是那几个汉字。
if (isEN) {
  deepTr([GUIDE, OP_TIPS, COMPARE_GUIDE, FIG_GUIDE, REG_GUIDE, PERF_MSG, AFTER_REVEAL_LINES, ARCHIVE, AUTO, CARD_DONE, CARD_LET_GO, CLUES, COMPARE, COMPARE_FAIL, DARK_LINES, DAWN, DEDUCTIONS, EPILOGUE, FADE_LINES, FICTION_NOTE, FIELD_FAIL, FIELD_NAME, FILL, HINTS, KNOWN_NAME, LETTER, LOOSE_PAGES, MEMORIES, MOVE_MSG, NOTEBOOK_LINES, NOT_CLEAR_CLUE, NOT_CLEAR_HOW, OPENING, OPS, PAGES, PAGE_PICK, Q_MISSING, Q_RIGHT, Q_RIGHT_FIELD, REFLECTION_EMPTY, REGISTER_FIELDS, REGISTER_FILLED, REVEAL_LINES, RUB, RUBBLE_LINES, RUBBLE_LOOSE, SEEP, SHEET_ANSWER_ON_REVEAL, SHORT, STEPS, TABLE_FULL_LINES, THOUGHTS, TORCH_LINES, TUTORIAL, WAKE_LINES, WALK_LINES, WATER_LOOK]);
  ARCHIVE_HIDDEN_LEFT = tr(ARCHIVE_HIDDEN_LEFT);
  COMPARE_AGAIN = tr(COMPARE_AGAIN);
  COMPARE_NOTES = tr(COMPARE_NOTES); DIARY_NOT = tr(DIARY_NOT);
  DED_HEAD = tr(DED_HEAD);
  FEMALE_GUESS = tr(FEMALE_GUESS);
  FIELD_DONE = tr(FIELD_DONE);
  FILLED_STAMP = tr(FILLED_STAMP);
  MEMORY_EYEBROW = tr(MEMORY_EYEBROW);
  MEMORY_NOT_EVIDENCE = tr(MEMORY_NOT_EVIDENCE);
  NOT_CLEAR = tr(NOT_CLEAR);
  QMARK_LEFT = tr(QMARK_LEFT);
  Q_SOLVED = tr(Q_SOLVED);
  REG_NOTE = tr(REG_NOTE);
  SLIP_DED = tr(SLIP_DED);
  SLIP_STRIKE = tr(SLIP_STRIKE);
  TUT_LABEL = tr(TUT_LABEL);
  NB_PICK_TIP = tr(NB_PICK_TIP);
  SAY_MORE = tr(SAY_MORE);
  XIAO_LINE = tr(XIAO_LINE);
}
