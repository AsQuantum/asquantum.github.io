/* Video transcription; data only. Unknown rewards are null, never a neutral multiplier. */
(function(){
'use strict';
if(typeof require==='function'&&!globalThis.OGAchievementLocales)require('../i18n/achievement-locales.js');
const source='VRChat 2026-12-08 21-32-55.mp4';
const pages=[
  [
    "最初的火花",
    "卫星诞生",
    "行星系",
    "恒星之灯",
    "双子太阳",
    "星之群落",
    "十重轨道",
    "心跳",
    "重力觉醒",
    "一线连珠",
    "百万之光",
    "十亿光辉",
    "临界",
    "设计者",
    "阶层之塔",
    "沉重的天空",
    "万亿之光",
    "连点之神",
    "熬夜的天文学家",
    "以万为单位",
    "拂晓的观测者",
    "对数的诗人",
    "一小时的观测",
    "最初的坍缩",
    "坍缩之链",
    "连结群星",
    "星座的轮廓",
    "最初的星座",
    "星云摇篮",
    "星系之涡",
    "天文数字",
    "无尽之光",
    "电光石火",
    "静观之美",
    "自动驾驶",
    "星尘之山"
  ],
  [
    "重力之笼",
    "放置的奥义",
    "千重轨道",
    "千度连珠",
    "不息的心跳",
    "三个星座",
    "悠久的寂静",
    "五小时的观测",
    "七日的宇宙",
    "星尘风暴",
    "超新星",
    "群星的葬列",
    "元素合成",
    "铁之心",
    "周期的探求",
    "异常的观测者",
    "重力的叛逆者",
    "全天星图",
    "无数的太阳",
    "古戈尔",
    "光速圆舞",
    "八重宇宙",
    "重力的深渊",
    "一万亿圈",
    "满天繁星",
    "周期过半",
    "极致的元素",
    "优先顺序",
    "十小时的观测",
    "整整一天的观测",
    "一个月的宇宙",
    "五十项成就",
    "超新星风暴",
    "奇异的宇宙",
    "周期表完成",
    "沉默的尽头"
  ],
  [
    "事件视界",
    "奇点",
    "虚无的常客",
    "重力暴君",
    "记录者",
    "时间的主宰",
    "十万轨道",
    "连珠之历",
    "元素的极致",
    "千次超新星",
    "虚无的住民",
    "旋转的虚无",
    "辐射的奔流",
    "最初的试炼",
    "深渊的研究",
    "一切交给机器",
    "五十小时的观测",
    "一百项成就",
    "视界彼方",
    "越境",
    "暗黑睿智",
    "创世",
    "千位数的宇宙",
    "永劫回归",
    "一千次坍缩",
    "一万次坍缩",
    "一万次超新星",
    "十万次超新星",
    "百万次超新星",
    "千万次超新星",
    "虚无的长老",
    "一万次奇点",
    "十万次奇点",
    "百万次奇点",
    "千万次奇点",
    "重力的皇帝"
  ],
  [
    "质量的尽头",
    "虚无的饲主",
    "吸积的顶点",
    "试炼的征服者",
    "暗黑的睿智 II",
    "五个宇宙",
    "十个宇宙",
    "二十五个宇宙",
    "五十个宇宙",
    "深渊的下行者",
    "迅速的创世",
    "起源之泉",
    "起源的大河",
    "起源之海",
    "万位数的宇宙",
    "自动之记忆",
    "自律的宇宙",
    "最初的枝",
    "繁茂的枝叶",
    "起源的园丁",
    "反复的鼓动",
    "最初的遗物",
    "遗物的书架",
    "遗物的宝库",
    "传说的碎片",
    "打磨的遗物",
    "最初的套组",
    "遗物收藏家",
    "百小时的观测",
    "最远之阶",
    "永劫的旅人",
    "传说的承载者",
    "十万位之光",
    "成就的求道者",
    "扭曲的创世",
    "最初的常数"
  ],
  [
    "常数的探求者",
    "多元的旅人",
    "禁忌的一步",
    "越过禁忌之人",
    "重叠的扭曲",
    "下沉宇宙",
    "霜冻之时",
    "冷寂真空",
    "崩塌真空",
    "迷途之夜",
    "余晖宇宙",
    "饥饿熔炉",
    "空无宇宙",
    "扭曲全图",
    "稀有的宇宙",
    "特质收藏家",
    "原初之门",
    "原初的创世",
    "第三次原初",
    "第五次原初",
    "原初三冠王",
    "最初之光",
    "十个天体",
    "二十个天体",
    "三十个天体",
    "图鉴的守护者",
    "八十个天体",
    "一百二十个天体",
    "一百六十个天体",
    "二百个天体",
    "太阳的全家福",
    "从摇篮到终点",
    "银河系地图",
    "光所能及的尽头",
    "第一个书架",
    "满满的书架"
  ],
  [
    "十五个书架",
    "所有的书架",
    "传说天体",
    "传说的观测者",
    "传说的天空",
    "传说名录",
    "所有传说的见证者",
    "最初的观测",
    "夜空的常客",
    "夜空的探索者",
    "夜空的见证者",
    "一起仰望的天空",
    "满员的观测所",
    "数天花板上的星星",
    "望远镜的另一端",
    "转动望远镜",
    "扭曲四重奏",
    "禁断的幸运",
    "不眠的观测者",
    "一瞬的闪光",
    "打磨过的刻印",
    "首次大冻结",
    "渐渐冷却的宇宙",
    "五个周期",
    "热之司祭",
    "大冷却",
    "深度冷却",
    "累积的无序",
    "无序之海",
    "首次立法",
    "半数法则",
    "法则的书写者",
    "重生之光",
    "重生之门",
    "重生的见证者",
    "一日周期"
  ],
  [
    "快速冷却",
    "过早的冷却",
    "终焉之树",
    "午夜天文学家",
    "静观的贤者",
    "见证到最后",
    "翻转的沙漏",
    "首次探测",
    "遥远的探测",
    "宇宙测量员",
    "二星刻印",
    "三星刻印",
    "永劫之热",
    "永劫之磨",
    "冻结的永劫",
    "第一个超重元素",
    "稳定岛",
    "周期表的尽头",
    "深渊大冻结",
    "二百小时的观测",
    "五百小时的观测",
    "二十五个周期",
    "五十个周期",
    "一百个周期",
    "二百个周期",
    "一千个周期",
    "一万个周期",
    "十万个周期",
    "积攒的热",
    "热之大海",
    "热之银河",
    "一百个宇宙",
    "一千个宇宙",
    "一万个宇宙",
    "十万个宇宙",
    "一百万个宇宙"
  ],
  [
    "一千万个宇宙",
    "迈入重生纪元",
    "首次点燃",
    "三重冠冕",
    "尚未结束",
    "一百五十项成就",
    "第一个泡",
    "七层",
    "完全衰变",
    "泡的碰撞",
    "破裂的泡",
    "真真空",
    "十五种组合",
    "深渊之泡",
    "二十五个泡",
    "五十个泡",
    "七十五个泡",
    "一百个泡",
    "一百二十五个泡",
    "一百五十个泡",
    "一百七十五个泡",
    "二百个泡",
    "二百二十五个泡",
    "二百五十个泡",
    "二百项成就",
    "第一条丝线",
    "第一个空洞",
    "宇宙标尺",
    "巨引源",
    "拉尼亚凯亚",
    "所有空洞",
    "一张网"
  ]
];
const detail={
  "恒星之灯": [
    5,
    "购买恒星",
    "allOrbit",
    1.01,
    "always"
  ],
  "临界": [
    10,
    "将过载充能至最大",
    "allOrbit",
    1.01,
    "always"
  ],
  "最初的坍缩": [
    150,
    "进行引力坍缩",
    "allOrbit",
    1.02,
    "always",
    "见习观测者"
  ],
  "星座的轮廓": [
    18,
    "获取10颗星",
    "allOrbit",
    1.02,
    "always"
  ],
  "五小时的观测": [
    5,
    "累计眺望宇宙5小时",
    "record",
    null,
    null
  ],
  "群星的葬列": [
    30,
    "引发超新星10次",
    "allOrbit",
    1.03,
    "always"
  ],
  "十小时的观测": [
    40,
    "累计眺望宇宙10小时",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "重力暴君": [
    48,
    "黑洞累计强化10级",
    "allOrbit",
    1.04,
    "always"
  ],
  "一切交给机器": [
    55,
    "解锁所有自动化",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "永劫回归": [
    60,
    "进行创世3次",
    "allOrbit",
    1.05,
    "always"
  ],
  "五十个宇宙": [
    75,
    "进行创世50次",
    "allOrbit",
    1.05,
    "afterGenesis"
  ],
  "最初的常数": [
    90,
    "获得1个宇宙常数",
    "allOrbit",
    1.05,
    "afterGenesis"
  ],
  "余晖宇宙": [
    98,
    "在微光宇宙 Lv3 与短夜 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "余晖的旅人"
  ],
  "扭曲全图": [
    100,
    "获得全部8个组合",
    "allOrbit",
    1.05,
    "afterGenesis"
  ],
  "最初之光": [
    105,
    "发现1个天体",
    "allOrbit",
    1.05,
    "afterGenesis"
  ],
  "二百个天体": [
    110,
    "发现全部200个天体",
    "title",
    null,
    null,
    "苍穹记录者"
  ],
  "传说名录": [
    120,
    "发现15个传说天体",
    "record",
    null,
    null
  ],
  "重生之光": [
    135,
    "立下「重生之光」",
    "allOrbit",
    1.05,
    "afterGenesis"
  ],
  "二百小时的观测": [
    150,
    "累计眺望宇宙200小时",
    "record",
    null,
    null
  ],
  "热之大海": [
    156,
    "累计获得10,000潜热",
    "record",
    null,
    null
  ],
  "迈入重生纪元": [
    165,
    "制成118号元素，开启纪元 IX",
    "record",
    null,
    null
  ],
  "真真空": [
    175,
    "发掘最深的谷，用真真空引发完全衰变",
    "title",
    null,
    null,
    "真空发现者"
  ],
  "宇宙标尺": [
    183,
    "拉起所有与宇宙标尺相合的丝线",
    "record",
    null,
    null
  ]
};
Object.assign(detail,{"最初的火花":[3,"购买火花","allOrbit",1.01,"always"],"卫星诞生":[4,"购买卫星","allOrbit",1.01,"always"],"行星系":[4.25,"购买行星","allOrbit",1.01,"always"],"双子太阳":[5.25,"购买双星","allOrbit",1.01,"always"],"星之群落":[6.25,"购买星团","allOrbit",1.01,"always"],"十重轨道":[7,"任意一条轨道购买10个","allOrbit",1.01,"always"],"心跳":[7.5,"点击核心100次","allOrbit",1.01,"always"],"重力觉醒":[8,"购买重力井","allOrbit",1.01,"always"],"一线连珠":[8.5,"发动行星连珠","alignment",1.1,"always"],"百万之光":[9,"能量达到 1.00M","allOrbit",1.01,"always"],"十亿光辉":[9.5,"能量达到 1.00B","allOrbit",1.01,"always"],"设计者":[10.5,"购买全部轨道强化","allOrbit",1.01,"always"],"阶层之塔":[11,"任意一条轨道购买50个","allOrbit",1.01,"always"],"沉重的天空":[11.5,"将重力井提升到10级","allOrbit",1.01,"always"]});
Object.assign(detail,{
  "万亿之光": [
    11.75,
    "能量达到 1.00T",
    "allOrbit",
    1.01,
    "always"
  ],
  "连点之神": [
    12.25,
    "点击核心1000次",
    "click",
    2,
    "always"
  ],
  "熬夜的天文学家": [
    13.5,
    "按你设备上的时间，在凌晨2点～4点眺望宇宙",
    "allOrbit",
    1.01,
    "always"
  ],
  "以万为单位": [
    14,
    "将数字格式设为「万进制」",
    "allOrbit",
    1.01,
    "always"
  ],
  "拂晓的观测者": [
    14.25,
    "按你设备上的时间，在早上5点～6点眺望宇宙",
    "allOrbit",
    1.01,
    "afterGenesis"
  ],
  "对数的诗人": [
    14.5,
    "将数字格式设为「对数」",
    "allOrbit",
    1.01,
    "afterGenesis"
  ],
  "一小时的观测": [
    15,
    "累计眺望宇宙 1 小时",
    "record",
    null,
    null
  ],
  "最初的坍缩": [
    15.75,
    "进行引力坍缩",
    "allOrbit",
    1.02,
    "always",
    "见习观测者"
  ],
  "坍缩之链": [
    17,
    "进行引力坍缩10次",
    "allOrbit",
    1.02,
    "always"
  ],
  "连结群星": [
    17.5,
    "获取1颗星",
    "allOrbit",
    1.02,
    "always"
  ],
  "最初的星座": [
    18.25,
    "完成1个星座",
    "allOrbit",
    1.02,
    "always"
  ],
  "星云摇篮": [
    18.5,
    "购买星云",
    "allOrbit",
    1.02,
    "always"
  ],
  "星系之涡": [
    19,
    "购买星系",
    "allOrbit",
    1.02,
    "always"
  ],
  "天文数字": [
    20,
    "能量达到 1.00e20",
    "allOrbit",
    1.02,
    "always"
  ],
  "无尽之光": [
    20.5,
    "能量达到 1.00e30",
    "allOrbit",
    1.02,
    "always"
  ],
  "电光石火": [
    20.75,
    "在30秒内引力坍缩",
    "allOrbit",
    1.02,
    "always"
  ],
  "静观之美": [
    21.25,
    "不触碰核心完成引力坍缩",
    "allOrbit",
    1.02,
    "always"
  ],
  "自动驾驶": [
    21.5,
    "解锁自动购买",
    "allOrbit",
    1.02,
    "always"
  ],
  "星尘之山": [
    22.5,
    "持有100星尘",
    "dust",
    1.1,
    "always"
  ]
});
Object.assign(detail,{
  "重力之笼": [
    24.5,
    "将重力井提升到50级",
    "allOrbit",
    1.02,
    "always"
  ],
  "放置的奥义": [
    25.25,
    "10分钟内不购买任何东西",
    "allOrbit",
    1.02,
    "always"
  ],
  "千重轨道": [
    25.5,
    "任意一条轨道购买1000个",
    "allOrbit",
    1.02,
    "afterGenesis"
  ],
  "千度连珠": [
    26,
    "发动行星连珠1000次",
    "allOrbit",
    1.02,
    "afterGenesis"
  ],
  "不息的心跳": [
    26.5,
    "点击核心10000次",
    "allOrbit",
    1.02,
    "afterGenesis"
  ],
  "三个星座": [
    27,
    "完成3个星座",
    "allOrbit",
    1.02,
    "afterGenesis"
  ],
  "悠久的寂静": [
    28,
    "1小时内不购买任何东西",
    "allOrbit",
    1.02,
    "afterGenesis"
  ],
  "五小时的观测": [
    28.25,
    "累计眺望宇宙 5 小时",
    "record",
    null,
    null
  ],
  "七日的宇宙": [
    28.5,
    "初次到来后满 7 天",
    "record",
    null,
    null
  ],
  "星尘风暴": [
    29.25,
    "进行引力坍缩100次",
    "allOrbit",
    1.03,
    "always"
  ],
  "超新星": [
    29.75,
    "引发超新星",
    "allOrbit",
    1.03,
    "always"
  ],
  "群星的葬列": [
    30.25,
    "引发超新星10次",
    "allOrbit",
    1.03,
    "always"
  ],
  "元素合成": [
    31,
    "合成元素",
    "allOrbit",
    1.03,
    "always"
  ],
  "铁之心": [
    31.5,
    "合成铁",
    "novaCore",
    1.2,
    "always"
  ],
  "周期的探求": [
    31.75,
    "合成10种元素",
    "allOrbit",
    1.03,
    "always"
  ],
  "异常的观测者": [
    32.5,
    "攻克1个异常天体",
    "allOrbit",
    1.03,
    "always"
  ],
  "重力的叛逆者": [
    32.75,
    "攻克4个异常天体",
    "allOrbit",
    1.03,
    "always"
  ],
  "全天星图": [
    33.25,
    "完成所有星座",
    "allOrbit",
    1.03,
    "always",
    "观星者"
  ],
  "无数的太阳": [
    34.5,
    "能量达到 1.00e50",
    "allOrbit",
    1.03,
    "always"
  ],
  "古戈尔": [
    35.25,
    "能量达到 1.00e100",
    "allOrbit",
    1.03,
    "always"
  ],
  "光速圆舞": [
    35.75,
    "火花的公转速度超过每秒100圈",
    "revolution",
    1.05,
    "always"
  ],
  "八重宇宙": [
    36.25,
    "同时拥有全部8条轨道",
    "allOrbit",
    1.03,
    "always"
  ],
  "重力的深渊": [
    36.5,
    "将重力井提升到1000级",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "一万亿圈": [
    37,
    "轨道累计公转达到1万亿圈",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "满天繁星": [
    38,
    "获取包括北极星在内的所有星",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "周期过半": [
    38.5,
    "合成15种元素",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "极致的元素": [
    39,
    "将1种元素提升到最高等级",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "优先顺序": [
    39.5,
    "开启自动超新星的「优先超新星」（视界突破后，在该宇宙引发奇点后出现）",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "十小时的观测": [
    40,
    "累计眺望宇宙10小时",
    "allOrbit",
    1.03,
    "afterGenesis"
  ],
  "整整一天的观测": [
    40.5,
    "累计眺望宇宙 24 小时",
    "record",
    null,
    null
  ],
  "一个月的宇宙": [
    41.5,
    "初次到来后满 30 天",
    "record",
    null,
    null
  ],
  "五十项成就": [
    42,
    "完成 50 项成就（记录除外）",
    "record",
    null,
    null
  ],
  "超新星风暴": [
    42.5,
    "引发超新星50次",
    "allOrbit",
    1.04,
    "always"
  ],
  "奇异的宇宙": [
    43,
    "攻克所有异常天体",
    "allOrbit",
    1.04,
    "always",
    "异常的调停者"
  ],
  "周期表完成": [
    43.5,
    "合成所有元素",
    "allOrbit",
    1.04,
    "always"
  ],
  "沉默的尽头": [
    44,
    "能量达到 1.00e200",
    "allOrbit",
    1.04,
    "always"
  ]
});
Object.assign(detail,{
  "事件视界": [
    46.25,
    "能量抵达视界",
    "allOrbit",
    1.04,
    "always"
  ],
  "奇点": [
    46.75,
    "抵达奇点",
    "allOrbit",
    1.04,
    "always"
  ],
  "记录者": [
    48.5,
    "达成所有里程碑",
    "allOrbit",
    1.04,
    "always",
    "超新星的讲述者"
  ],
  "时间的主宰": [
    49.25,
    "使时间流速达到 ×10 以上",
    "allOrbit",
    1.04,
    "always"
  ],
  "十万轨道": [
    50,
    "任意一条轨道购买100000个",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "连珠之历": [
    50.75,
    "发动行星连珠100000次",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "元素的极致": [
    51.25,
    "将所有有上限的元素提升到最高等级",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "千次超新星": [
    51.5,
    "引发超新星1000次",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "虚无的住民": [
    52,
    "抵达奇点100次",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "旋转的虚无": [
    52.75,
    "使黑洞自旋达到50%",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "辐射的奔流": [
    53.25,
    "在一个宇宙中引发辐射迸发50次",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "最初的试炼": [
    54,
    "攻克1个视界试炼",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "深渊的研究": [
    54.5,
    "完成1项暗黑研究 II",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "一切交给机器": [
    55,
    "解锁所有自动化",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "五十小时的观测": [
    55.25,
    "累计眺望宇宙50小时",
    "allOrbit",
    1.04,
    "afterGenesis"
  ],
  "一百项成就": [
    56.25,
    "完成100项成就（记录除外）",
    "record",
    null,
    null
  ],
  "视界彼方": [
    57,
    "研究「视界突破」",
    "allOrbit",
    1.05,
    "always",
    "越过地平线之人"
  ],
  "越境": [
    57.75,
    "能量达到 1.00e500",
    "allOrbit",
    1.05,
    "always"
  ],
  "暗黑睿智": [
    58,
    "完成所有暗黑研究",
    "allOrbit",
    1.05,
    "always"
  ],
  "创世": [
    58.75,
    "进行创世",
    "allOrbit",
    1.05,
    "always",
    "创世者"
  ],
  "千位数的宇宙": [
    59,
    "能量达到 1.00e1000",
    "allOrbit",
    1.05,
    "always"
  ],
  "永劫回归": [
    60,
    "进行创世3次",
    "allOrbit",
    1.05,
    "always"
  ],
  "一千次坍缩": [
    61,
    "进行引力坍缩 1,000 次",
    "record",
    null,
    null
  ],
  "一万次坍缩": [
    61.5,
    "进行引力坍缩 10,000 次",
    "record",
    null,
    null
  ],
  "一万次超新星": [
    62.25,
    "引发超新星 10,000 次",
    "record",
    null,
    null
  ],
  "十万次超新星": [
    62.75,
    "引发超新星 100,000 次",
    "record",
    null,
    null
  ],
  "百万次超新星": [
    63.5,
    "引发超新星 1,000,000 次",
    "record",
    null,
    null
  ],
  "千万次超新星": [
    64,
    "引发超新星 10,000,000 次",
    "record",
    null,
    null
  ],
  "虚无的长老": [
    65.25,
    "抵达奇点1000次",
    "allOrbit",
    1.05,
    "afterGenesis"
  ],
  "一万次奇点": [
    65.5,
    "抵达奇点 10,000 次",
    "record",
    null,
    null
  ],
  "十万次奇点": [
    66,
    "抵达奇点 100,000 次",
    "record",
    null,
    null
  ],
  "百万次奇点": [
    66.5,
    "抵达奇点 1,000,000 次",
    "record",
    null,
    null
  ],
  "千万次奇点": [
    67,
    "抵达奇点 10,000,000 次",
    "record",
    null,
    null
  ],
  "重力的皇帝": [
    67.75,
    "黑洞累计强化40级",
    "allOrbit",
    1.05,
    "afterGenesis"
  ]
});
Object.assign(detail,{
  "质量的尽头": [
    70.25,
    "黑洞质量达到 1.00e1000",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "虚无的饲主": [
    71,
    "使黑洞自旋达到90%",
    "allOrbit",
    1.05,
    "afterGenesis",
    "虚无的饲主"
  ],
  "吸积的顶点": [
    71.5,
    "达成全部8个吸积阶段",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "试炼的征服者": [
    72.25,
    "攻克所有视界试炼",
    "allOrbit",
    1.05,
    "afterGenesis",
    "试炼的征服者"
  ],
  "暗黑的睿智 II": [
    72.75,
    "完成10项暗黑研究 II（未选择的路线除外）",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "五个宇宙": [
    73,
    "进行创世5次",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "十个宇宙": [
    73.75,
    "进行创世10次",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "二十五个宇宙": [
    74.25,
    "进行创世25次",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "五十个宇宙": [
    74.5,
    "进行创世50次",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "深渊的下行者": [
    75,
    "抵达创世之阶 40",
    "allOrbit",
    1.05,
    "afterGenesis",
    "深渊的下行者"
  ],
  "迅速的创世": [
    75.5,
    "在一个宇宙的10分钟内创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "起源之泉": [
    76.25,
    "累计获得起源100",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "起源的大河": [
    77,
    "累计获得起源10000",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "起源之海": [
    77.5,
    "累计获得起源1000000",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "万位数的宇宙": [
    78,
    "能量达到 1.00e10000",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "自动之记忆": [
    78.25,
    "获取1个起源自动化",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "自律的宇宙": [
    78.5,
    "获取全部5个起源自动化",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "最初的枝": [
    79,
    "获取1个起源之树节点",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "繁茂的枝叶": [
    80,
    "获取13个起源之树节点",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "起源的园丁": [
    80.5,
    "获取所有起源之树节点（反复除外）",
    "allOrbit",
    1.05,
    "afterGenesis",
    "起源的园丁"
  ],
  "反复的鼓动": [
    80.75,
    "使反复节点合计达到 Lv10",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "最初的遗物": [
    81.5,
    "获得遗物",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "遗物的书架": [
    81.75,
    "收集21种遗物",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "遗物的宝库": [
    82.5,
    "收集所有种类的遗物",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "传说的碎片": [
    83.5,
    "获得传说遗物",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "打磨的遗物": [
    84,
    "将1件遗物提升到 Lv5",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "最初的套组": [
    84.5,
    "完成1个遗物套组",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "遗物收藏家": [
    85,
    "完成所有遗物套组",
    "allOrbit",
    1.05,
    "afterGenesis",
    "遗物收藏家"
  ],
  "百小时的观测": [
    85.25,
    "累计眺望宇宙100小时",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "最远之阶": [
    86,
    "抵达创世之阶 60",
    "title",
    null,
    null,
    "最远之阶"
  ],
  "永劫的旅人": [
    87.5,
    "抵达创世之阶 100（到达过的最深之阶）",
    "title",
    null,
    null,
    "永劫的旅人"
  ],
  "传说的承载者": [
    88,
    "将所有传说遗物提升到 Lv5",
    "title",
    null,
    null,
    "传说的承载者"
  ],
  "十万位之光": [
    88.5,
    "能量达到 1.00e100000",
    "title",
    null,
    null,
    "十万位的观测者"
  ],
  "成就的求道者": [
    89,
    "完成除高难度、逐步增加的记录与纪元 IX 的记录以外的所有成就",
    "title",
    null,
    null,
    "成就的求道者"
  ],
  "扭曲的创世": [
    89.25,
    "在有扭曲的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "最初的常数": [
    89.75,
    "获得 1 个宇宙常数",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "常数的探求者": [
    92.5,
    "获得 4 个宇宙常数",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "多元的旅人": [
    93,
    "获得全部 8 个宇宙常数",
    "allOrbit",
    1.05,
    "afterGenesis",
    "多元的旅人"
  ],
  "禁忌的一步": [
    93.5,
    "在有 Lv4 扭曲的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "越过禁忌之人": [
    94,
    "在 4 个扭曲都为 Lv4 的宇宙中创世",
    "title",
    null,
    null,
    "越过禁忌之人"
  ],
  "重叠的扭曲": [
    94.75,
    "在扭曲等级合计为 12 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "虚无的常客": [
    null,
    "抵达奇点10次",
    "allOrbit",
    1.04,
    "always"
  ]
});
Object.assign(detail,{
  "下沉宇宙": [
    95,
    "在沉重引力 Lv3 与迟缓时间 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "渡过下沉宇宙之人"
  ],
  "霜冻之时": [
    95.75,
    "在迟缓时间 Lv3 与冷寂连珠 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "霜冻之时的观测者"
  ],
  "冷寂真空": [
    96.5,
    "在冷寂连珠 Lv3 与真空衰变 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "冷寂真空的见证者"
  ],
  "崩塌真空": [
    97,
    "在真空衰变 Lv3 与沉重引力 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "越过崩塌真空之人"
  ],
  "迷途之夜": [
    97.25,
    "在残破星图 Lv3 与短夜 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "迷途之夜的旅人"
  ],
  "余晖宇宙": [
    98,
    "在微光宇宙 Lv3 与短夜 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "余晖的居民"
  ],
  "饥饿熔炉": [
    98.5,
    "在元素不足 Lv3 与微光宇宙 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "饥饿熔炉的守火人"
  ],
  "空无宇宙": [
    99.5,
    "在残破星图 Lv3 与元素不足 Lv3 的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "空无宇宙之主"
  ],
  "扭曲全图": [
    100,
    "获得全部 8 个组合",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "稀有的宇宙": [
    100.25,
    "在拥有稀有特质的宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "特质收藏家": [
    101,
    "见到全部 10 种宇宙特质",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "原初之门": [
    101.25,
    "开启通往原初宇宙之门",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "原初的创世": [
    102,
    "在原初宇宙中创世",
    "allOrbit",
    1.05,
    "afterGenesis",
    "原初的创世者"
  ],
  "第三次原初": [
    103.25,
    "进行原初的创世 3 次",
    "record",
    null,
    null,
    null
  ],
  "第五次原初": [
    103.5,
    "进行原初的创世 5 次",
    "record",
    null,
    null,
    null
  ],
  "原初三冠王": [
    104.25,
    "在同一个原初宇宙中达成光速、不动与试炼",
    "title",
    null,
    null,
    "原初三冠王"
  ],
  "最初之光": [
    104.75,
    "发现 1 个天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "十个天体": [
    105,
    "发现 10 个天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "二十个天体": [
    105.75,
    "发现 20 个天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "三十个天体": [
    106.75,
    "发现 30 个天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "图鉴的守护者": [
    107.25,
    "发现「宇宙奇观」中的全部 40 个天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    "图鉴的守护者"
  ],
  "八十个天体": [
    107.75,
    "发现 80 个天体",
    "record",
    null,
    null,
    null
  ],
  "一百二十个天体": [
    108.25,
    "发现 120 个天体",
    "record",
    null,
    null,
    null
  ],
  "一百六十个天体": [
    108.5,
    "发现 160 个天体",
    "record",
    null,
    null,
    null
  ],
  "二百个天体": [
    109.5,
    "发现全部 200 个天体",
    "title",
    null,
    null,
    "苍穹记录者"
  ],
  "太阳的全家福": [
    110.25,
    "发现「太阳的家族」中的全部 40 个天体",
    "record",
    null,
    null,
    null
  ],
  "从摇篮到终点": [
    111.5,
    "发现「恒星的一生」中的全部 40 个天体",
    "record",
    null,
    null,
    null
  ],
  "银河系地图": [
    112,
    "发现「银河系之内」中的全部 40 个天体",
    "record",
    null,
    null,
    null
  ],
  "光所能及的尽头": [
    112.75,
    "发现「银河系之外」中的全部 40 个天体",
    "record",
    null,
    null,
    null
  ],
  "第一个书架": [
    113.25,
    "集齐「宇宙奇观」的 1 个书架",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "满满的书架": [
    116.75,
    "集齐「宇宙奇观」的全部 5 个书架",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "十五个书架": [
    117.5,
    "集齐 15 个图鉴书架",
    "record",
    null,
    null,
    null
  ],
  "所有的书架": [
    118,
    "集齐全部 25 个图鉴书架",
    "record",
    null,
    null,
    null
  ],
  "传说天体": [
    118.5,
    "发现 1 个传说天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "传说的观测者": [
    119,
    "发现 4 个传说天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "传说的天空": [
    119.25,
    "发现「宇宙奇观」中的全部 7 个传说天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "传说名录": [
    120,
    "发现 15 个传说天体",
    "record",
    null,
    null,
    null
  ],
  "所有传说的见证者": [
    120.75,
    "发现全部 31 个传说天体",
    "title",
    null,
    null,
    "所有传说的见证者"
  ],
  "夜空的见证者": [
    122.75,
    "观测暂现天体 100 次",
    "allOrbit",
    1.05,
    "afterGenesis",
    "夜空的见证者"
  ]
});
Object.assign(detail,{
  "最初的观测": [
    121.5,
    "观测暂现天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "夜空的常客": [
    122,
    "观测暂现天体 10 次",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "夜空的探索者": [
    122.5,
    "观测暂现天体 50 次",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "一起仰望的天空": [
    123.75,
    "在观测所与 2 人以上一同观测暂现天体（在公开实例中）",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "满员的观测所": [
    124.25,
    "在观测所与 6 人以上一同观测暂现天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "数天花板上的星星": [
    124.75,
    "仰望观测所的天花板 10 分钟",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "望远镜的另一端": [
    125.25,
    "透过望远镜看到第一个天体",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "转动望远镜": [
    125.75,
    "把望远镜对准图鉴的一个书架",
    "record",
    null,
    null,
    null
  ],
  "扭曲四重奏": [
    126,
    "在同时满足 4 个组合的宇宙中创世",
    "title",
    null,
    null,
    "四重奏大师"
  ],
  "禁断的幸运": [
    126.75,
    "在拥有稀有特质与 Lv4 扭曲的宇宙中创世",
    "title",
    null,
    null,
    "扭曲命运者"
  ],
  "不眠的观测者": [
    127.5,
    "连续 5 次观测暂现天体，不放过任何一次",
    "title",
    null,
    null,
    "守夜人"
  ],
  "一瞬的闪光": [
    128,
    "在暂现天体出现后 10 秒内观测",
    "title",
    null,
    null,
    "闪光捕手"
  ],
  "打磨过的刻印": [
    128.5,
    "将 16 个常数与组合全部打磨到 ★1",
    "allOrbit",
    1.05,
    "afterGenesis",
    "刻印打磨者"
  ],
  "首次大冻结": [
    129,
    "迎来大冻结",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "渐渐冷却的宇宙": [
    129.25,
    "迎来 3 次大冻结",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "五个周期": [
    130.25,
    "迎来 5 次大冻结",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "热之司祭": [
    131,
    "迎来 10 次大冻结",
    "allOrbit",
    1.05,
    "afterGenesis",
    "热之司祭"
  ],
  "大冷却": [
    131.5,
    "在一次大冻结中获得 10 潜热",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "深度冷却": [
    132,
    "在一次大冻结中获得 100 潜热",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "累积的无序": [
    132.5,
    "累计获得 100 潜热",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "无序之海": [
    132.75,
    "累计获得 1000 潜热",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "首次立法": [
    133.75,
    "立下一条法则",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "半数法则": [
    134.25,
    "立下 6 条法则",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "法则的书写者": [
    134.75,
    "立下全部 12 条法则",
    "allOrbit",
    1.05,
    "afterGenesis",
    "法则的书写者"
  ],
  "重生之光": [
    135.25,
    "立下「重生之光」",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "重生之门": [
    135.5,
    "立下「重生之门」",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "重生的见证者": [
    136.25,
    "立下「宇宙重生」",
    "allOrbit",
    1.05,
    "afterGenesis",
    "重生的见证者"
  ],
  "一日周期": [
    136.5,
    "在 24 小时内结束一个大冻结周期",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "快速冷却": [
    138.5,
    "在 10 小时内结束一个大冻结周期",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ]
});
Object.assign(detail,{
  "快速冷却": [
    138.75,
    "在 10 小时内结束一个大冻结周期",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "过早的冷却": [
    139.25,
    "在 5 小时内结束一个大冻结周期",
    "title",
    null,
    null,
    "过早的冷却"
  ],
  "终焉之树": [
    140,
    "获得起源之树的两个终焉节点",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "午夜天文学家": [
    140.5,
    "按你设备上的时间，在凌晨2点～4点迎来大冻结",
    "allOrbit",
    1.05,
    "afterGenesis",
    "午夜天文学家"
  ],
  "静观的贤者": [
    141,
    "从上一次大冻结到下一次大冻结，不亲手购买，也不亲手转生",
    "allOrbit",
    1.05,
    "afterGenesis",
    "静观的贤者"
  ],
  "见证到最后": [
    142,
    "不跳过片尾字幕，看到最后",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "翻转的沙漏": [
    142.75,
    "在热之祭坛前看着沙漏翻转",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "首次探测": [
    143.25,
    "深空探测抵达 1 处目的地",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "遥远的探测": [
    143.75,
    "深空探测抵达 10 处目的地",
    "allOrbit",
    1.05,
    "afterGenesis",
    null
  ],
  "宇宙测量员": [
    144.25,
    "深空探测抵达全部 20 处目的地",
    "allOrbit",
    1.05,
    "afterGenesis",
    "宇宙测量员"
  ],
  "二星刻印": [
    144.5,
    "将 16 个常数与组合全部打磨到 ★2",
    "allOrbit",
    1.05,
    "afterGenesis",
    "二星刻印师"
  ],
  "三星刻印": [
    145.25,
    "将 16 个常数与组合全部打磨到 ★3",
    "allOrbit",
    1.05,
    "afterGenesis",
    "三星刻印师"
  ],
  "永劫之热": [
    146,
    "累计获得 40,000 潜热",
    "record",
    null,
    null,
    null
  ],
  "永劫之磨": [
    146.5,
    "将 4 个常数或组合打磨到 ★3",
    "record",
    null,
    null,
    null
  ],
  "冻结的永劫": [
    147,
    "迎来 500 次大冻结",
    "record",
    null,
    null,
    null
  ],
  "第一个超重元素": [
    147.5,
    "在纪元 VIII，以深度大冻结制成113号元素",
    "none",
    null,
    null,
    null
  ],
  "稳定岛": [
    147.75,
    "在纪元 VIII，制成114号元素",
    "none",
    null,
    null,
    null
  ],
  "周期表的尽头": [
    148.5,
    "在纪元 VIII，制成全部 6 种超重元素",
    "title",
    null,
    null,
    "周期表的尽头"
  ],
  "深渊大冻结": [
    149.5,
    "在纪元 VIII，登到比大冻结所需阶数高 50 阶，再大冻结",
    "title",
    null,
    null,
    "深渊冻结者"
  ],
  "二百小时的观测": [
    150,
    "累计眺望宇宙 200 小时",
    "record",
    null,
    null,
    null
  ],
  "五百小时的观测": [
    150.75,
    "累计眺望宇宙 500 小时",
    "record",
    null,
    null,
    "宇宙的居民"
  ],
  "二十五个周期": [
    151.25,
    "迎来 25 次大冻结",
    "record",
    null,
    null,
    null
  ],
  "五十个周期": [
    151.5,
    "迎来 50 次大冻结",
    "record",
    null,
    null,
    null
  ],
  "一百个周期": [
    152.25,
    "迎来 100 次大冻结",
    "record",
    null,
    null,
    null
  ],
  "二百个周期": [
    153,
    "迎来 200 次大冻结",
    "record",
    null,
    null,
    null
  ],
  "一千个周期": [
    153.5,
    "迎来 1,000 次大冻结",
    "record",
    null,
    null,
    "越过千个周期之人"
  ],
  "一万个周期": [
    153.75,
    "迎来 10,000 次大冻结",
    "record",
    null,
    null,
    null
  ],
  "十万个周期": [
    154.25,
    "迎来 100,000 次大冻结",
    "record",
    null,
    null,
    null
  ],
  "积攒的热": [
    154.75,
    "累计获得 5,000 潜热",
    "record",
    null,
    null,
    null
  ],
  "热之大海": [
    155.25,
    "累计获得 10,000 潜热",
    "record",
    null,
    null,
    null
  ],
  "热之银河": [
    156.25,
    "累计获得 100,000 潜热",
    "record",
    null,
    null,
    null
  ],
  "一百个宇宙": [
    157,
    "进行创世 100 次",
    "record",
    null,
    null,
    null
  ],
  "一千个宇宙": [
    157.5,
    "进行创世 1,000 次",
    "record",
    null,
    null,
    null
  ],
  "一万个宇宙": [
    158,
    "进行创世 10,000 次",
    "record",
    null,
    null,
    null
  ],
  "十万个宇宙": [
    158.25,
    "进行创世 100,000 次",
    "record",
    null,
    null,
    "不断孕育宇宙之人"
  ],
  "一百万个宇宙": [
    159,
    "进行创世 1,000,000 次",
    "record",
    null,
    null,
    null
  ],
  "一千万个宇宙": [
    164.5,
    "进行创世 10,000,000 次",
    "record",
    null,
    null,
    null
  ],
  "迈入重生纪元": [
    165.25,
    "制成118号元素，开启纪元 IX",
    "record",
    null,
    null,
    null
  ],
  "首次点燃": [
    168.75,
    "点燃冠之星①",
    "record",
    null,
    null,
    null
  ],
  "三重冠冕": [
    169,
    "点燃全部 3 颗冠之星",
    "record",
    null,
    null,
    null
  ],
  "尚未结束": [
    169.75,
    "在片尾字幕之后，发现宇宙仍将继续",
    "record",
    null,
    null,
    null
  ],
  "一百五十项成就": [
    171,
    "完成 150 项成就（记录除外）",
    "record",
    null,
    null,
    null
  ],
  "第一个泡": [
    172.75,
    "第一次通过泡获得真空能量",
    "none",
    null,
    null,
    null
  ],
  "七层": [
    173.25,
    "在第 VII 层停下泡壁",
    "record",
    null,
    null,
    null
  ],
  "完全衰变": [
    173.5,
    "让泡壁越过全部八层",
    "none",
    null,
    null,
    null
  ],
  "泡的碰撞": [
    174.25,
    "让两个泡相撞",
    "record",
    null,
    null,
    null
  ],
  "破裂的泡": [
    174.5,
    "泡壁崩塌",
    "record",
    null,
    null,
    null
  ],
  "真真空": [
    175.25,
    "发掘最深的谷，用真真空引发完全衰变",
    "title",
    null,
    null,
    "真空发掘者"
  ],
  "十五种组合": [
    175.75,
    "找齐全部十五种碰撞组合",
    "record",
    null,
    null,
    null
  ],
  "深渊之泡": [
    176.25,
    "在比大冻结所需的阶深 40 阶以上时生成泡，并引发完全衰变",
    "record",
    null,
    null,
    null
  ],
  "二十五个泡": [
    176.75,
    "没有崩塌的泡达到 25 个",
    "record",
    null,
    null,
    null
  ],
  "五十个泡": [
    177.25,
    "没有崩塌的泡达到 50 个",
    "record",
    null,
    null,
    null
  ],
  "七十五个泡": [
    177.75,
    "没有崩塌的泡达到 75 个",
    "record",
    null,
    null,
    null
  ],
  "一百个泡": [
    178.25,
    "没有崩塌的泡达到 100 个",
    "record",
    null,
    null,
    null
  ],
  "一百二十五个泡": [
    178.75,
    "没有崩塌的泡达到 125 个",
    "record",
    null,
    null,
    null
  ],
  "一百五十个泡": [
    179.25,
    "没有崩塌的泡达到 150 个",
    "record",
    null,
    null,
    null
  ],
  "一百七十五个泡": [
    179.75,
    "没有崩塌的泡达到 175 个",
    "record",
    null,
    null,
    null
  ],
  "二百个泡": [
    180,
    "没有崩塌的泡达到 200 个",
    "record",
    null,
    null,
    null
  ],
  "二百二十五个泡": [
    180.5,
    "没有崩塌的泡达到 225 个",
    "record",
    null,
    null,
    null
  ],
  "二百五十个泡": [
    181,
    "没有崩塌的泡达到 250 个",
    "record",
    null,
    null,
    null
  ],
  "二百项成就": [
    181.75,
    "完成 200 项成就（记录除外）",
    "record",
    null,
    null,
    null
  ],
  "第一条丝线": [
    182.25,
    "拉起第一条丝线",
    "record",
    null,
    null,
    null
  ],
  "第一个空洞": [
    182.75,
    "第一次围合空洞",
    "record",
    null,
    null,
    null
  ],
  "宇宙标尺": [
    183,
    "拉起所有与宇宙标尺相合的丝线",
    "record",
    null,
    null,
    null
  ],
  "巨引源": [
    183.5,
    "沿着拉尼亚凯亚的流动找到巨引源",
    "record",
    null,
    null,
    null
  ],
  "拉尼亚凯亚": [
    184.25,
    "连通拉尼亚凯亚流域，向巨引源汇集物质",
    "title",
    null,
    null,
    "织网者"
  ],
  "所有空洞": [
    185,
    "围合所有空洞",
    "record",
    null,
    null,
    null
  ],
  "一张网": [
    185.5,
    "将所有节点连成一张网",
    "record",
    null,
    null,
    null
  ]
});
const icons={
  "质量的尽头": "orbits2",
  "虚无的饲主": "nested4",
  "吸积的顶点": "nested8",
  "试炼的征服者": "poly5",
  "五个宇宙": "star5ring",
  "十个宇宙": "orbits2",
  "二十五个宇宙": "eye",
  "五十个宇宙": "star6",
  "深渊的下行者": "eye",
  "迅速的创世": "orbits2",
  "起源之泉": "orbits2",
  "起源的大河": "orbits2",
  "起源之海": "orbits2",
  "万位数的宇宙": "eye",
  "自动之记忆": "nested7",
  "自律的宇宙": "star5ring",
  "最初的枝": "orbits2",
  "繁茂的枝叶": "star8ring",
  "起源的园丁": "eye",
  "反复的鼓动": "orbits2",
  "最初的遗物": "nested6",
  "遗物的书架": "eye",
  "遗物的宝库": "star4ring",
  "传说的碎片": "nested8",
  "打磨的遗物": "star4",
  "最初的套组": "orbits2",
  "遗物收藏家": "nested7",
  "百小时的观测": "nested7",
  "最远之阶": "poly5",
  "永劫的旅人": "nested3",
  "传说的承载者": "nested3",
  "十万位之光": "orbits2",
  "成就的求道者": "star5",
  "扭曲的创世": "poly6",
  "最初的常数": "nested3",
  "常数的探求者": "eye",
  "多元的旅人": "poly7",
  "禁忌的一步": "star6",
  "越过禁忌之人": "orbits2",
  "虚无的常客": "star5",
  "一千次坍缩": "nested3",
  "一万次坍缩": "nested3",
  "一万次超新星": "star4",
  "十万次超新星": "star4",
  "百万次超新星": "star4",
  "千万次超新星": "star4",
  "虚无的长老": "orbits2",
  "一万次奇点": "orbits2",
  "十万次奇点": "orbits2",
  "百万次奇点": "orbits2",
  "千万次奇点": "orbits2",
  "重力的皇帝": "nested5"
};
// Shapes transcribed from the visible first three catalogue pages (approximate geometry).
const firstPageIcons=[["nested4","star4","star6","eye","nested6","nested4","nested6","nested7","eye","star6","orbits2","star8","orbits2","orbits2","nested4","eye","nested4","star5","star8","star5","orbits2","star8","orbits2","star5","poly5","eye","star5","orbits2","orbits2","eye","eye","star4","orbits2","star8","nested6","star6"],["star5","eye","star8","nested6","orbits2","nested3","star4","eye","nested6","poly3","star8","star6","poly6","star6","orbits2","star4","orbits2","star6","eye","nested3","orbits2","nested3","star8","orbits2","nested7","orbits2","star4","star4","eye","orbits2","poly6","star5","orbits2","nested4","star8","nested4"],["star4","star6","star5","star4","nested6","star8","nested3","nested5","eye","star4","poly5","star8","poly3","orbits2","eye","poly6","orbits2","star5","orbits2","star8","nested4","orbits2","star5","nested5","poly3","poly3","star4","star4","star4","star4","orbits2","orbits2","orbits2","orbits2","orbits2","nested5"]];
for(let p=0;p<firstPageIcons.length;p++)for(let j=0;j<pages[p].length;j++)icons[pages[p][j]]=firstPageIcons[p][j];
icons["暗黑的睿智 II"]="star5";
const fifthPageIcons=["eye","poly7","star6","orbits2","star6","nested5","orbits2","nested6","star5","star8","star4","star6","orbits2","star8","orbits2","nested4","poly6","eye","eye","eye","orbits2","star8","nested7","eye","star4","star8","star8","star8","star8","star8","eye","eye","eye","orbits2","star8","orbits2"];
for(let j=0;j<pages[4].length;j++)icons[pages[4][j]]=fifthPageIcons[j];
// Detailed frames supersede earlier thumbnail classifications.
const detailIcons={
  "下沉宇宙": "poly5",
  "霜冻之时": "orbits2",
  "冷寂真空": "nested5",
  "崩塌真空": "star5",
  "饥饿熔炉": "star6",
  "空无宇宙": "orbits2",
  "扭曲全图": "star7",
  "稀有的宇宙": "orbits2",
  "特质收藏家": "poly4",
  "原初之门": "poly6",
  "原初的创世": "eye",
  "第三次原初": "eye",
  "第五次原初": "eye",
  "原初三冠王": "orbits2",
  "最初之光": "star7",
  "十个天体": "nested7",
  "二十个天体": "eye",
  "三十个天体": "star4ring",
  "图鉴的守护者": "star7ring",
  "八十个天体": "star7ring",
  "一百二十个天体": "star7ring",
  "一百六十个天体": "star7ring",
  "二百个天体": "star7ring",
  "太阳的全家福": "orbits2",
  "从摇篮到终点": "orbits2",
  "银河系地图": "orbits2",
  "光所能及的尽头": "orbits2",
  "第一个书架": "star7ring",
  "满满的书架": "orbits2",
  "十五个书架": "star7ring",
  "所有的书架": "star7ring",
  "传说天体": "star7ring",
  "传说的观测者": "eye",
  "传说的天空": "star5ring",
  "传说名录": "star5ring",
  "所有传说的见证者": "star5ring"
};
Object.assign(detailIcons,{"最初的观测":"star7ring","夜空的常客":"poly7","夜空的探索者":"star7","一起仰望的天空":"nested3","满员的观测所":"eye","数天花板上的星星":"star5ring","望远镜的另一端":"nested6","转动望远镜":"nested6","扭曲四重奏":"poly5","禁断的幸运":"poly4","不眠的观测者":"star8","一瞬的闪光":"star5","打磨过的刻印":"star5ring","首次大冻结":"nested6","渐渐冷却的宇宙":"nested6","五个周期":"orbits2","热之司祭":"poly5","大冷却":"eye","深度冷却":"star4","累积的无序":"poly6","无序之海":"orbits2","首次立法":"orbits2","半数法则":"nested4","法则的书写者":"star5","重生之光":"orbits2","重生之门":"eye","重生的见证者":"star8ring","一日周期":"poly7","快速冷却":"orbits2"});
Object.assign(detailIcons,{"快速冷却":"orbits2","过早的冷却":"eye90","终焉之树":"eye","午夜天文学家":"orbits2","见证到最后":"star8ring","翻转的沙漏":"eye","首次探测":"eye","遥远的探测":"star4ring","宇宙测量员":"nested7","二星刻印":"star6ring","三星刻印":"nested3","永劫之热":"poly6","永劫之磨":"poly6","冻结的永劫":"star4","第一个超重元素":"nested6","稳定岛":"star4ring","周期表的尽头":"orbits2","深渊大冻结":"eye","二百小时的观测":"orbits2","五百小时的观测":"orbits2","二十五个周期":"poly5","五十个周期":"poly5","一百个周期":"poly5","二百个周期":"poly5","一千个周期":"poly5","一万个周期":"poly5","十万个周期":"poly5","积攒的热":"orbits2","热之大海":"orbits2","热之银河":"orbits2","一百个宇宙":"star6","一千个宇宙":"star6","一万个宇宙":"star6","十万个宇宙":"star6","一百万个宇宙":"star6","一千万个宇宙":"star6","迈入重生纪元":"orbitsCross","首次点燃":"orbitsCross","三重冠冕":"eye90","尚未结束":"star8ring","一百五十项成就":"star5","第一个泡":"bubble","七层":"arcs7","完全衰变":"burstCircle","泡的碰撞":"collision","破裂的泡":"brokenBubble","真真空":"valley","十五种组合":"network6","深渊之泡":"deepValley","二十五个泡":"orbitsCross","五十个泡":"orbitsCross","七十五个泡":"orbitsCross","一百个泡":"orbitsCross","一百二十五个泡":"orbitsCross","一百五十个泡":"orbitsCross","一百七十五个泡":"orbitsCross","二百个泡":"orbitsCross","二百二十五个泡":"orbitsCross","二百五十个泡":"orbitsCross","二百项成就":"star5","第一条丝线":"filament","第一个空洞":"void","宇宙标尺":"ruler","巨引源":"attractor","拉尼亚凯亚":"branches","所有空洞":"cells","一张网":"web"});
Object.assign(icons,detailIcons);
const monoIcons=new Set(["原初之门","原初的创世","第三次原初","第五次原初","原初三冠王","八十个天体","一百二十个天体","一百六十个天体","二百个天体","太阳的全家福","从摇篮到终点","银河系地图","光所能及的尽头","十五个书架","所有的书架","传说名录","所有传说的见证者","转动望远镜","首次大冻结","渐渐冷却的宇宙","五个周期","热之司祭","大冷却","深度冷却","累积的无序","无序之海","首次立法","半数法则","法则的书写者","重生之光","重生之门","重生的见证者","一日周期","快速冷却"]);
for(const name of ["快速冷却","过早的冷却","终焉之树","午夜天文学家","静观的贤者","见证到最后","翻转的沙漏","首次探测","遥远的探测","宇宙测量员","二星刻印","三星刻印","永劫之热","永劫之磨","冻结的永劫","第一个超重元素","稳定岛","周期表的尽头","深渊大冻结","二百小时的观测","五百小时的观测","二十五个周期","五十个周期","一百个周期","二百个周期","一千个周期","一万个周期","十万个周期","积攒的热","热之大海","热之银河","一百个宇宙","一千个宇宙","一万个宇宙","十万个宇宙","一百万个宇宙","一千万个宇宙","迈入重生纪元","首次点燃","三重冠冕","尚未结束","一百五十项成就","第一个泡","七层","完全衰变","泡的碰撞","破裂的泡","真真空","十五种组合","深渊之泡","二十五个泡","五十个泡","七十五个泡","一百个泡","一百二十五个泡","一百五十个泡","一百七十五个泡","二百个泡","二百二十五个泡","二百五十个泡","二百项成就","第一条丝线","第一个空洞","宇宙标尺","巨引源","拉尼亚凯亚","所有空洞","一张网"])monoIcons.add(name);
const exNames=new Set(["最远之阶","永劫的旅人","传说的承载者","十万位之光","成就的求道者","越过禁忌之人"]);
exNames.add("原初三冠王");for(const name of ["扭曲四重奏","禁断的幸运","不眠的观测者","一瞬的闪光"])exNames.add(name);
for(const name of ["过早的冷却","深渊大冻结","十五种组合","深渊之泡","所有空洞","一张网"])exNames.add(name);
// Whole-catalogue shape pass against the original page and detail frames. Small or oblique icons retain the review marker.
const shapeAudit={"双子太阳":"nested7","星之群落":"star4","十重轨道":"nested7","心跳":"nested7","临界":"orbits2","万亿之光":"poly4","熬夜的天文学家":"star7ring","拂晓的观测者":"orbits2","一小时的观测":"orbits2","星座的轮廓":"star4","星云摇篮":"orbits2","天文数字":"eye45","静观之美":"star7ring","星尘之山":"star6","三个星座":"nested3","七日的宇宙":"poly6","群星的葬列":"star6ring","无数的太阳":"eye45","古戈尔":"poly3","光速圆舞":"orbits2","重力的深渊":"star7ring","周期过半":"orbits2","极致的元素":"star4","优先顺序":"star4ring","一个月的宇宙":"poly7","沉默的尽头":"poly4","奇点":"star7ring","十万轨道":"nested3","连珠之历":"nested6","虚无的住民":"poly6","最初的试炼":"orbits2","深渊的研究":"eye45","一切交给机器":"poly6","暗黑睿智":"nested4","一千次坍缩":"poly3","一万次坍缩":"poly3","永劫回归":"nested5","千位数的宇宙":"star5","重力的皇帝":"nested5","质量的尽头":"orbits2","吸积的顶点":"nested7","五个宇宙":"star5ring","万位数的宇宙":"eye90","自动之记忆":"nested7","繁茂的枝叶":"star8ring","起源的园丁":"eye45","传说的碎片":"nested7","遗物的宝库":"star4ring","扭曲的创世":"nested6","禁忌的一步":"star7","迷途之夜":"star7","余晖宇宙":"star4","夜空的见证者":"poly7","静观的贤者":"orbits2","二十个天体":"eye45","传说的观测者":"eye90","满员的观测所":"eye45","一起仰望的天空":"nested3","重生之门":"eye90","大冷却":"eye45","重生之光":"orbitsCross","最初的坍缩":"star5ring","最初的星座":"orbits2","一瞬的闪光":"star5","二星刻印":"star6ring","三星刻印":"nested3","深渊大冻结":"eye45"};
Object.assign(icons,shapeAudit);
// Explicit player corrections from 2026-12-08.
Object.assign(icons,{"对数的诗人":"star7","静观之美":"star6"});
const playerShapeConfirmed=new Set(["对数的诗人","静观之美"]);
// Detail-frame ring crops: shape corrections indexed by stable catalogue position.
const contourShapeAudit={"3":"star6ring","4":"eye-20","6":"star4ring","10":"star6ring","12":"star7","13":"orbits3v","16":"eye-10","21":"orbitsCross","22":"star7ring","23":"orbits2","26":"orbits2h","27":"star4ring","28":"orbits3v","29":"orbits2v","30":"eye-15","31":"eye-60","33":"orbits3","34":"star6ring","36":"star6ring","37":"star5ring","38":"orbits2","42":"poly3","44":"orbits2","50":"star6ring","55":"orbits2v","57":"orbits3","60":"orbits3","63":"star4ring","65":"orbits2","69":"orbits2","71":"star7","80":"nested5","84":"star7ring","85":"nested3","87":"eye-35","89":"orbits2","91":"orbits3","94":"orbits3","99":"star4ring","100":"star4ring","101":"star4ring","102":"star4ring","103":"orbits3","104":"orbits3","105":"orbits3","106":"orbits3","107":"orbits3","109":"orbits2","115":"orbits3","119":"orbits3","120":"orbits3","121":"orbits3v","122":"orbits3v","126":"orbits3v","129":"orbits3","131":"eye-35","135":"orbits2v","141":"orbitsCross","143":"poly6","145":"eye45","147":"star6","148":"orbits3","151":"orbits3","157":"orbits3","159":"orbits3","162":"orbits2h","163":"orbits2h","164":"orbits2h","165":"orbits3","168":"eye-15","175":"orbitsCross","176":"orbitsCross","177":"orbitsCross","178":"orbitsCross","180":"orbits3v","193":"eye30","204":"orbits2","206":"eye-45","208":"poly7","214":"eye90","219":"eye","223":"orbits2h","224":"orbits2h","234":"orbits3","236":"orbits2","237":"orbits2","246":"orbits3","247":"orbits3"};
const contourConfirmed=new Set([1,2,3,4,6,7,8,9,10,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,37,38,39,42,43,44,45,46,48,49,50,51,52,54,55,56,57,58,60,61,62,63,64,66,67,68,73,75,78,79,80,84,85,90,91,92,96,102,103,104,109,110,112,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,150,151,152,153,156,157,158,159,160,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,186,187,188,189,190,192,193,194,195,197,198,199,200,201,204,205,206,207,208,210,211,212,213,214,217,218,219,222,223,224,225,228,229,231,234,235,236,237,238,240,241,242,243,246,247,248,249,250,251,252,254,255,256,259,260,261,262,264,265,266,267,270,271,272,273,274,276,277,278,279,280,282,283,284]);
for(const [id,shape] of Object.entries(contourShapeAudit))icons[pages[Math.floor((Number(id)-1)/36)][(Number(id)-1)%36]]=shape;
// Second cross-check: catalogue grids, not mislabeled detail crops.
const gridConfirmed={"11":5,"17":5,"35":5,"36":5,"65":30,"69":30,"70":30,"72":30,"76":60,"77":60,"81":60,"82":60,"83":60,"87":60,"88":60,"93":60,"94":60,"95":60,"97":60,"98":60,"99":60,"100":60,"101":60,"105":60,"106":60,"107":60,"108":60,"113":75,"149":100,"155":100,"161":100,"196":135,"216":135,"221":150};
const gridShapeCorrections={"11":"orbits2","17":"poly4","35":"nested6","36":"star6ring","76":"star4","81":"eye","82":"star4ring","93":"nested4","149":"star6ring","155":"star4","161":"poly6","221":"orbits2h"};
for(const [id,shape] of Object.entries(gridShapeCorrections))icons[pages[Math.floor((Number(id)-1)/36)][(Number(id)-1)%36]]=shape;
// Matching title and larger detail crop, within one frame of the original evidence.
const finalDetailAudit={"47":[29.45,"star7rim"],"40":[25.75,"nested7"],"71":[43.25,"star6ring"],"86":[54,"orbits2h"],"89":[55.25,"orbits2"],"111":[71.25,"nested7"],"202":[128.75,"nested6"],"203":[129.25,"nested6"]};
for(const [id,[second,shape]] of Object.entries(finalDetailAudit)){contourConfirmed.add(Number(id));icons[pages[Math.floor((Number(id)-1)/36)][(Number(id)-1)%36]]=shape;}
// Last enlarged catalogue cells. Supernova uses a separate 20fps detail-frame audit.
const lastGridAudit={"5":[5,"nested7"],"41":[30,"orbits2"],"53":[30,"orbits2v"],"59":[30,"star8ring"],"74":[60,"star7ring"],"154":[100,"star6"],"191":[135,"poly7"]};
for(const [id,[second,shape]] of Object.entries(lastGridAudit)){gridConfirmed[id]=second;icons[pages[Math.floor((Number(id)-1)/36)][(Number(id)-1)%36]]=shape;}
const review=new Set(["重力的叛逆者","一万亿圈","暗黑睿智","暗黑的睿智 II","沉默的尽头","最远之阶","不眠的观测者","终焉之树","永劫之磨","尚未结束","七层","拉尼亚凯亚","重力之笼","十重轨道","星之群落","坍缩之链","连珠之历","满员的观测所","翻转的沙漏","首次点燃"]);
review.delete("十重轨道");review.delete("星之群落");review.delete("坍缩之链");
for(const name of ["重力之笼","放置的奥义","千重轨道","千度连珠","不息的心跳","三个星座","悠久的寂静","五小时的观测","七日的宇宙","星尘风暴","超新星","群星的葬列","元素合成","铁之心","周期的探求","异常的观测者","重力的叛逆者","全天星图","无数的太阳","古戈尔","光速圆舞","八重宇宙","重力的深渊","一万亿圈","满天繁星","周期过半","极致的元素","优先顺序","十小时的观测","整整一天的观测","一个月的宇宙","五十项成就","超新星风暴","奇异的宇宙","周期表完成","沉默的尽头"])review.delete(name);
for(const name of ["事件视界","奇点","记录者","时间的主宰","十万轨道","连珠之历","元素的极致","千次超新星","虚无的住民","旋转的虚无","辐射的奔流","最初的试炼","深渊的研究","一切交给机器","五十小时的观测","一百项成就","视界彼方","越境","暗黑睿智","创世","千位数的宇宙","永劫回归","一千次坍缩","一万次坍缩","一万次超新星","十万次超新星","百万次超新星","千万次超新星","虚无的长老","一万次奇点","十万次奇点","百万次奇点","千万次奇点","重力的皇帝"])review.delete(name);
for(const name of ["质量的尽头","虚无的饲主","吸积的顶点","试炼的征服者","暗黑的睿智 II","五个宇宙","十个宇宙","二十五个宇宙","五十个宇宙","深渊的下行者","迅速的创世","起源之泉","起源的大河","起源之海","万位数的宇宙","自动之记忆","自律的宇宙","最初的枝","繁茂的枝叶","起源的园丁","反复的鼓动","最初的遗物","遗物的书架","遗物的宝库","传说的碎片","打磨的遗物","最初的套组","遗物收藏家","百小时的观测","最远之阶","永劫的旅人","传说的承载者","十万位之光","成就的求道者","扭曲的创世","最初的常数","常数的探求者","多元的旅人","禁忌的一步","越过禁忌之人","重叠的扭曲","虚无的常客"])review.delete(name);
for(const name of ["下沉宇宙","霜冻之时","冷寂真空","崩塌真空","迷途之夜","余晖宇宙","饥饿熔炉","空无宇宙","扭曲全图","稀有的宇宙","特质收藏家","原初之门","原初的创世","第三次原初","第五次原初","原初三冠王","最初之光","十个天体","二十个天体","三十个天体","图鉴的守护者","八十个天体","一百二十个天体","一百六十个天体","二百个天体","太阳的全家福","从摇篮到终点","银河系地图","光所能及的尽头","第一个书架","满满的书架","十五个书架","所有的书架","传说天体","传说的观测者","传说的天空","传说名录","所有传说的见证者","夜空的见证者"])review.delete(name);
for(const name of ["最初的观测","夜空的常客","夜空的探索者","一起仰望的天空","满员的观测所","数天花板上的星星","望远镜的另一端","转动望远镜","扭曲四重奏","禁断的幸运","不眠的观测者","一瞬的闪光","打磨过的刻印","首次大冻结","渐渐冷却的宇宙","五个周期","热之司祭","大冷却","深度冷却","累积的无序","无序之海","首次立法","半数法则","法则的书写者","重生之光","重生之门","重生的见证者","一日周期","快速冷却"])review.delete(name);
for(const name of ["快速冷却","过早的冷却","终焉之树","午夜天文学家","静观的贤者","见证到最后","翻转的沙漏","首次探测","遥远的探测","宇宙测量员","二星刻印","三星刻印","永劫之热","永劫之磨","冻结的永劫","第一个超重元素","稳定岛","周期表的尽头","深渊大冻结","二百小时的观测","五百小时的观测","二十五个周期","五十个周期","一百个周期","二百个周期","一千个周期","一万个周期","十万个周期","积攒的热","热之大海","热之银河","一百个宇宙","一千个宇宙","一万个宇宙","十万个宇宙","一百万个宇宙","一千万个宇宙","迈入重生纪元","首次点燃","三重冠冕","尚未结束","一百五十项成就","第一个泡","七层","完全衰变","泡的碰撞","破裂的泡","真真空","十五种组合","深渊之泡","二十五个泡","五十个泡","七十五个泡","一百个泡","一百二十五个泡","一百五十个泡","一百七十五个泡","二百个泡","二百二十五个泡","二百五十个泡","二百项成就","第一条丝线","第一个空洞","宇宙标尺","巨引源","拉尼亚凯亚","所有空洞","一张网"])review.delete(name);
const pageTimes=[1,30,60,75,100,120,150,165];
const totals=[23,22,23,22,194];
const tierOf=i=>i<23?1:i<45?2:i<68?3:i<90?4:5;
// Source identifiers from og_data.json; preserve stable local IDs and UI groups.
const gameAchievementIndex=Object.freeze({"ach-001":{"gameId":"ach_ring0","gameTier":1,"gameStage":1},"ach-002":{"gameId":"ach_ring1","gameTier":1,"gameStage":1},"ach-003":{"gameId":"ach_ring2","gameTier":1,"gameStage":1},"ach-004":{"gameId":"ach_ring3","gameTier":1,"gameStage":1},"ach-005":{"gameId":"ach_ring4","gameTier":1,"gameStage":1},"ach-006":{"gameId":"ach_ring5","gameTier":1,"gameStage":1},"ach-007":{"gameId":"ach_tier","gameTier":1,"gameStage":1},"ach-008":{"gameId":"ach_click","gameTier":1,"gameStage":1},"ach-009":{"gameId":"ach_grav","gameTier":1,"gameStage":1},"ach-010":{"gameId":"ach_syz","gameTier":1,"gameStage":1},"ach-011":{"gameId":"ach_e6","gameTier":1,"gameStage":1},"ach-012":{"gameId":"ach_e9","gameTier":1,"gameStage":1},"ach-013":{"gameId":"ach_od","gameTier":1,"gameStage":1},"ach-014":{"gameId":"ach_upg","gameTier":1,"gameStage":1},"ach-015":{"gameId":"ach_tier5","gameTier":1,"gameStage":1},"ach-016":{"gameId":"ach_grav10","gameTier":1,"gameStage":1},"ach-017":{"gameId":"ach_e12","gameTier":1,"gameStage":1},"ach-018":{"gameId":"ach_click1k","gameTier":1,"gameStage":1},"ach-019":{"gameId":"ach_night","gameTier":1,"gameStage":1},"ach-020":{"gameId":"ach_notation","gameTier":1,"gameStage":1},"ach-021":{"gameId":"ach_dawn","gameTier":1,"gameStage":1},"ach-022":{"gameId":"ach_lognote","gameTier":1,"gameStage":1},"ach-023":{"gameId":"ach_play1h","gameTier":1,"gameStage":1},"ach-024":{"gameId":"ach_col1","gameTier":2,"gameStage":1},"ach-025":{"gameId":"ach_col10","gameTier":2,"gameStage":1},"ach-026":{"gameId":"ach_star1","gameTier":2,"gameStage":1},"ach-027":{"gameId":"ach_star10","gameTier":2,"gameStage":1},"ach-028":{"gameId":"ach_const1","gameTier":2,"gameStage":1},"ach-029":{"gameId":"ach_ring6","gameTier":2,"gameStage":1},"ach-030":{"gameId":"ach_ring7","gameTier":2,"gameStage":1},"ach-031":{"gameId":"ach_e20","gameTier":2,"gameStage":1},"ach-032":{"gameId":"ach_e30","gameTier":2,"gameStage":1},"ach-033":{"gameId":"ach_fastcol","gameTier":2,"gameStage":1},"ach-034":{"gameId":"ach_noclick","gameTier":2,"gameStage":1},"ach-035":{"gameId":"ach_auto","gameTier":2,"gameStage":1},"ach-036":{"gameId":"ach_sd100","gameTier":2,"gameStage":1},"ach-037":{"gameId":"ach_grav50","gameTier":2,"gameStage":1},"ach-038":{"gameId":"ach_idle","gameTier":2,"gameStage":1},"ach-039":{"gameId":"ach_ring1k","gameTier":2,"gameStage":1},"ach-040":{"gameId":"ach_syz1k","gameTier":2,"gameStage":1},"ach-041":{"gameId":"ach_click10k","gameTier":2,"gameStage":1},"ach-042":{"gameId":"ach_const3","gameTier":2,"gameStage":1},"ach-043":{"gameId":"ach_idle1h","gameTier":2,"gameStage":1},"ach-044":{"gameId":"ach_play5h","gameTier":2,"gameStage":1},"ach-045":{"gameId":"ach_day7","gameTier":2,"gameStage":1},"ach-046":{"gameId":"ach_col100","gameTier":3,"gameStage":1},"ach-047":{"gameId":"ach_sn1","gameTier":3,"gameStage":1},"ach-048":{"gameId":"ach_sn10","gameTier":3,"gameStage":1},"ach-049":{"gameId":"ach_el1","gameTier":3,"gameStage":1},"ach-050":{"gameId":"ach_fe","gameTier":3,"gameStage":1},"ach-051":{"gameId":"ach_el10","gameTier":3,"gameStage":1},"ach-052":{"gameId":"ach_an1","gameTier":3,"gameStage":1},"ach-053":{"gameId":"ach_an4","gameTier":3,"gameStage":1},"ach-054":{"gameId":"ach_constall","gameTier":3,"gameStage":1},"ach-055":{"gameId":"ach_e50","gameTier":3,"gameStage":1},"ach-056":{"gameId":"ach_e100","gameTier":3,"gameStage":1},"ach-057":{"gameId":"ach_speed","gameTier":3,"gameStage":1},"ach-058":{"gameId":"ach_rings8","gameTier":3,"gameStage":1},"ach-059":{"gameId":"ach_grav1k","gameTier":3,"gameStage":1},"ach-060":{"gameId":"ach_rev1t","gameTier":3,"gameStage":1},"ach-061":{"gameId":"ach_starall","gameTier":3,"gameStage":1},"ach-062":{"gameId":"ach_el15","gameTier":3,"gameStage":1},"ach-063":{"gameId":"ach_elmax","gameTier":3,"gameStage":1},"ach-064":{"gameId":"ach_snfirst","gameTier":3,"gameStage":1},"ach-065":{"gameId":"ach_play10h","gameTier":3,"gameStage":1},"ach-066":{"gameId":"ach_play24h","gameTier":3,"gameStage":1},"ach-067":{"gameId":"ach_day30","gameTier":3,"gameStage":1},"ach-068":{"gameId":"ach_count50","gameTier":3,"gameStage":1},"ach-069":{"gameId":"ach_sn50","gameTier":4,"gameStage":1},"ach-070":{"gameId":"ach_an8","gameTier":4,"gameStage":1},"ach-071":{"gameId":"ach_elall","gameTier":4,"gameStage":1},"ach-072":{"gameId":"ach_e200","gameTier":4,"gameStage":1},"ach-073":{"gameId":"ach_horizon","gameTier":4,"gameStage":1},"ach-074":{"gameId":"ach_sing1","gameTier":4,"gameStage":1},"ach-075":{"gameId":"ach_sing10","gameTier":4,"gameStage":1},"ach-076":{"gameId":"ach_bh","gameTier":4,"gameStage":1},"ach-077":{"gameId":"ach_ms","gameTier":4,"gameStage":1},"ach-078":{"gameId":"ach_time","gameTier":4,"gameStage":1},"ach-079":{"gameId":"ach_ring100k","gameTier":4,"gameStage":1},"ach-080":{"gameId":"ach_syz100k","gameTier":4,"gameStage":1},"ach-081":{"gameId":"ach_elmaxall","gameTier":4,"gameStage":1},"ach-082":{"gameId":"ach_sn1000","gameTier":4,"gameStage":1},"ach-083":{"gameId":"ach_sing100","gameTier":4,"gameStage":1},"ach-084":{"gameId":"ach_spin50","gameTier":4,"gameStage":1},"ach-085":{"gameId":"ach_burst50","gameTier":4,"gameStage":1},"ach-086":{"gameId":"ach_trial1","gameTier":4,"gameStage":1},"ach-087":{"gameId":"ach_d2one","gameTier":4,"gameStage":1},"ach-088":{"gameId":"ach_autoall","gameTier":4,"gameStage":1},"ach-089":{"gameId":"ach_play50h","gameTier":4,"gameStage":1},"ach-090":{"gameId":"ach_count100","gameTier":4,"gameStage":1},"ach-091":{"gameId":"ach_breach","gameTier":5,"gameStage":1},"ach-092":{"gameId":"ach_e500","gameTier":5,"gameStage":1},"ach-093":{"gameId":"ach_darkall","gameTier":5,"gameStage":1},"ach-094":{"gameId":"ach_genesis","gameTier":5,"gameStage":1},"ach-095":{"gameId":"ach_e1000","gameTier":5,"gameStage":1},"ach-096":{"gameId":"ach_gen3","gameTier":5,"gameStage":1},"ach-097":{"gameId":"ach_cnt_col1k","gameTier":5,"gameStage":1},"ach-098":{"gameId":"ach_cnt_col10k","gameTier":5,"gameStage":1},"ach-099":{"gameId":"ach_cnt_sn10k","gameTier":5,"gameStage":1},"ach-100":{"gameId":"ach_cnt_sn100k","gameTier":5,"gameStage":1},"ach-101":{"gameId":"ach_cnt_sn1m","gameTier":5,"gameStage":1},"ach-102":{"gameId":"ach_cnt_sn10m","gameTier":5,"gameStage":1},"ach-103":{"gameId":"ach_sing1000","gameTier":5,"gameStage":1},"ach-104":{"gameId":"ach_cnt_sg10k","gameTier":5,"gameStage":1},"ach-105":{"gameId":"ach_cnt_sg100k","gameTier":5,"gameStage":1},"ach-106":{"gameId":"ach_cnt_sg1m","gameTier":5,"gameStage":1},"ach-107":{"gameId":"ach_cnt_sg10m","gameTier":5,"gameStage":1},"ach-108":{"gameId":"ach_bh40","gameTier":5,"gameStage":1},"ach-109":{"gameId":"ach_mass1k","gameTier":5,"gameStage":1},"ach-110":{"gameId":"ach_spin90","gameTier":5,"gameStage":1},"ach-111":{"gameId":"ach_stage8","gameTier":5,"gameStage":1},"ach-112":{"gameId":"ach_trialall","gameTier":5,"gameStage":1},"ach-113":{"gameId":"ach_d2all","gameTier":5,"gameStage":1},"ach-114":{"gameId":"ach_gen5","gameTier":5,"gameStage":1},"ach-115":{"gameId":"ach_gen10","gameTier":5,"gameStage":1},"ach-116":{"gameId":"ach_gen25","gameTier":5,"gameStage":1},"ach-117":{"gameId":"ach_gen50","gameTier":5,"gameStage":1},"ach-118":{"gameId":"ach_rung40","gameTier":5,"gameStage":1},"ach-119":{"gameId":"ach_gen10m","gameTier":5,"gameStage":1},"ach-120":{"gameId":"ach_origin100","gameTier":5,"gameStage":1},"ach-121":{"gameId":"ach_origin1e4","gameTier":5,"gameStage":1},"ach-122":{"gameId":"ach_origin1e6","gameTier":5,"gameStage":1},"ach-123":{"gameId":"ach_e1e4","gameTier":5,"gameStage":1},"ach-124":{"gameId":"ach_oa1","gameTier":5,"gameStage":1},"ach-125":{"gameId":"ach_oaall","gameTier":5,"gameStage":1},"ach-126":{"gameId":"ach_tree1","gameTier":5,"gameStage":1},"ach-127":{"gameId":"ach_tree13","gameTier":5,"gameStage":1},"ach-128":{"gameId":"ach_treeall","gameTier":5,"gameStage":1},"ach-129":{"gameId":"ach_repeat10","gameTier":5,"gameStage":1},"ach-130":{"gameId":"ach_relic1","gameTier":5,"gameStage":1},"ach-131":{"gameId":"ach_relic21","gameTier":5,"gameStage":1},"ach-132":{"gameId":"ach_relicall","gameTier":5,"gameStage":1},"ach-133":{"gameId":"ach_legend1","gameTier":5,"gameStage":1},"ach-134":{"gameId":"ach_relic5","gameTier":5,"gameStage":1},"ach-135":{"gameId":"ach_set1","gameTier":5,"gameStage":1},"ach-136":{"gameId":"ach_setall","gameTier":5,"gameStage":1},"ach-137":{"gameId":"ach_play100h","gameTier":5,"gameStage":1},"ach-138":{"gameId":"ach_x_rung60","gameTier":5,"gameStage":1},"ach-139":{"gameId":"ach_x_gen100","gameTier":5,"gameStage":1},"ach-140":{"gameId":"ach_x_legend","gameTier":5,"gameStage":1},"ach-141":{"gameId":"ach_x_e1e5","gameTier":5,"gameStage":1},"ach-142":{"gameId":"ach_x_all","gameTier":5,"gameStage":1},"ach-143":{"gameId":"ach_s2_mvgen","gameTier":5,"gameStage":1},"ach-144":{"gameId":"ach_s2_const1","gameTier":5,"gameStage":1},"ach-145":{"gameId":"ach_s2_const4","gameTier":5,"gameStage":1},"ach-146":{"gameId":"ach_s2_const8","gameTier":5,"gameStage":1},"ach-147":{"gameId":"ach_s2_lv4","gameTier":5,"gameStage":1},"ach-148":{"gameId":"ach_s2_lv4x4","gameTier":5,"gameStage":1},"ach-149":{"gameId":"ach_s2_sum12","gameTier":5,"gameStage":1},"ach-150":{"gameId":"ach_s2_k_sink","gameTier":5,"gameStage":1},"ach-151":{"gameId":"ach_s2_k_frozen","gameTier":5,"gameStage":1},"ach-152":{"gameId":"ach_s2_k_coldvac","gameTier":5,"gameStage":1},"ach-153":{"gameId":"ach_s2_k_collapse","gameTier":5,"gameStage":1},"ach-154":{"gameId":"ach_s2_k_lost","gameTier":5,"gameStage":1},"ach-155":{"gameId":"ach_s2_k_twilight","gameTier":5,"gameStage":1},"ach-156":{"gameId":"ach_s2_k_hunger","gameTier":5,"gameStage":1},"ach-157":{"gameId":"ach_s2_k_empty","gameTier":5,"gameStage":1},"ach-158":{"gameId":"ach_s2_k_all","gameTier":5,"gameStage":1},"ach-159":{"gameId":"ach_s2_rare","gameTier":5,"gameStage":1},"ach-160":{"gameId":"ach_s2_seen10","gameTier":5,"gameStage":1},"ach-161":{"gameId":"ach_s2_door","gameTier":5,"gameStage":1},"ach-162":{"gameId":"ach_s2_prim","gameTier":5,"gameStage":1},"ach-163":{"gameId":"ach_prim3","gameTier":5,"gameStage":1},"ach-164":{"gameId":"ach_prim5","gameTier":5,"gameStage":1},"ach-165":{"gameId":"ach_s2_triple","gameTier":5,"gameStage":1},"ach-166":{"gameId":"ach_s2_cx1","gameTier":5,"gameStage":1},"ach-167":{"gameId":"ach_s2_cx10","gameTier":5,"gameStage":1},"ach-168":{"gameId":"ach_s2_cx20","gameTier":5,"gameStage":1},"ach-169":{"gameId":"ach_s2_cx30","gameTier":5,"gameStage":1},"ach-170":{"gameId":"ach_s2_cx40","gameTier":5,"gameStage":1},"ach-171":{"gameId":"ach_cx2_80","gameTier":5,"gameStage":3},"ach-172":{"gameId":"ach_cx2_120","gameTier":5,"gameStage":3},"ach-173":{"gameId":"ach_cx2_160","gameTier":5,"gameStage":3},"ach-174":{"gameId":"ach_cx2_200","gameTier":5,"gameStage":3},"ach-175":{"gameId":"ach_cx2_vol2","gameTier":5,"gameStage":3},"ach-176":{"gameId":"ach_cx2_vol3","gameTier":5,"gameStage":3},"ach-177":{"gameId":"ach_cx2_vol4","gameTier":5,"gameStage":3},"ach-178":{"gameId":"ach_cx2_vol5","gameTier":5,"gameStage":3},"ach-179":{"gameId":"ach_s2_cat1","gameTier":5,"gameStage":1},"ach-180":{"gameId":"ach_s2_cat5","gameTier":5,"gameStage":1},"ach-181":{"gameId":"ach_cx2_cat15","gameTier":5,"gameStage":3},"ach-182":{"gameId":"ach_cx2_cat25","gameTier":5,"gameStage":3},"ach-183":{"gameId":"ach_s2_leg1","gameTier":5,"gameStage":1},"ach-184":{"gameId":"ach_s2_leg4","gameTier":5,"gameStage":1},"ach-185":{"gameId":"ach_s2_leg7","gameTier":5,"gameStage":1},"ach-186":{"gameId":"ach_cx2_leg15","gameTier":5,"gameStage":3},"ach-187":{"gameId":"ach_cx2_leg31","gameTier":5,"gameStage":3},"ach-188":{"gameId":"ach_s2_obs1","gameTier":5,"gameStage":1},"ach-189":{"gameId":"ach_s2_obs10","gameTier":5,"gameStage":1},"ach-190":{"gameId":"ach_s2_obs50","gameTier":5,"gameStage":1},"ach-191":{"gameId":"ach_s2_obs100","gameTier":5,"gameStage":1},"ach-192":{"gameId":"ach_s2_shared","gameTier":5,"gameStage":1},"ach-193":{"gameId":"ach_s2_full","gameTier":5,"gameStage":1},"ach-194":{"gameId":"ach_s2_ceiling","gameTier":5,"gameStage":1},"ach-195":{"gameId":"ach_s2_scope","gameTier":5,"gameStage":1},"ach-196":{"gameId":"ach_cx2_aim","gameTier":5,"gameStage":3},"ach-197":{"gameId":"ach_s2_x_quartet","gameTier":5,"gameStage":1},"ach-198":{"gameId":"ach_s2_x_fortune","gameTier":5,"gameStage":1},"ach-199":{"gameId":"ach_s2_x_vigil","gameTier":5,"gameStage":1},"ach-200":{"gameId":"ach_s2_x_instant","gameTier":5,"gameStage":1},"ach-201":{"gameId":"ach_s2_polish16","gameTier":5,"gameStage":1},"ach-202":{"gameId":"ach_s3_hd1","gameTier":5,"gameStage":3},"ach-203":{"gameId":"ach_s3_hd3","gameTier":5,"gameStage":3},"ach-204":{"gameId":"ach_s3_hd5","gameTier":5,"gameStage":3},"ach-205":{"gameId":"ach_s3_hd10","gameTier":5,"gameStage":3},"ach-206":{"gameId":"ach_s3_gain10","gameTier":5,"gameStage":3},"ach-207":{"gameId":"ach_s3_gain100","gameTier":5,"gameStage":3},"ach-208":{"gameId":"ach_s3_tot100","gameTier":5,"gameStage":3},"ach-209":{"gameId":"ach_s3_tot1000","gameTier":5,"gameStage":3},"ach-210":{"gameId":"ach_s3_law1","gameTier":5,"gameStage":3},"ach-211":{"gameId":"ach_s3_law6","gameTier":5,"gameStage":3},"ach-212":{"gameId":"ach_s3_law12","gameTier":5,"gameStage":3},"ach-213":{"gameId":"ach_s3_omen","gameTier":5,"gameStage":4},"ach-214":{"gameId":"ach_s3_gate","gameTier":5,"gameStage":4},"ach-215":{"gameId":"ach_s3_rebirth","gameTier":5,"gameStage":4},"ach-216":{"gameId":"ach_s3_cyc24","gameTier":5,"gameStage":3},"ach-217":{"gameId":"ach_s3_cyc10","gameTier":5,"gameStage":3},"ach-218":{"gameId":"ach_s3_cyc5","gameTier":5,"gameStage":3},"ach-219":{"gameId":"ach_s3_late","gameTier":5,"gameStage":3},"ach-220":{"gameId":"ach_s3_midnight","gameTier":5,"gameStage":3},"ach-221":{"gameId":"ach_s3_still","gameTier":5,"gameStage":3},"ach-222":{"gameId":"ach_s3_endfull","gameTier":5,"gameStage":4},"ach-223":{"gameId":"ach_s3_hourglass","gameTier":5,"gameStage":3},"ach-224":{"gameId":"ach_s3_probe1","gameTier":5,"gameStage":3},"ach-225":{"gameId":"ach_s3_probe10","gameTier":5,"gameStage":3},"ach-226":{"gameId":"ach_s3_probe20","gameTier":5,"gameStage":3},"ach-227":{"gameId":"ach_s3_star2","gameTier":5,"gameStage":3},"ach-228":{"gameId":"ach_s3_star3","gameTier":5,"gameStage":3},"ach-229":{"gameId":"ach_s3_aeon_heat","gameTier":5,"gameStage":3},"ach-230":{"gameId":"ach_s3_aeon_star","gameTier":5,"gameStage":3},"ach-231":{"gameId":"ach_s3_aeon_freeze","gameTier":5,"gameStage":3},"ach-232":{"gameId":"ach_s3_syn1","gameTier":5,"gameStage":3},"ach-233":{"gameId":"ach_s3_syn2","gameTier":5,"gameStage":3},"ach-234":{"gameId":"ach_s3_syn6","gameTier":5,"gameStage":3},"ach-235":{"gameId":"ach_s3_deep","gameTier":5,"gameStage":3},"ach-236":{"gameId":"ach_play200h","gameTier":5,"gameStage":1},"ach-237":{"gameId":"ach_play500h","gameTier":5,"gameStage":1},"ach-238":{"gameId":"ach_s3_hd25","gameTier":5,"gameStage":3},"ach-239":{"gameId":"ach_s3_hd50","gameTier":5,"gameStage":3},"ach-240":{"gameId":"ach_s3_hd100","gameTier":5,"gameStage":3},"ach-241":{"gameId":"ach_s3_hd200","gameTier":5,"gameStage":3},"ach-242":{"gameId":"ach_s3_hd1000","gameTier":5,"gameStage":3},"ach-243":{"gameId":"ach_cnt_hd10k","gameTier":5,"gameStage":3},"ach-244":{"gameId":"ach_cnt_hd100k","gameTier":5,"gameStage":3},"ach-245":{"gameId":"ach_s3_tot5k","gameTier":5,"gameStage":3},"ach-246":{"gameId":"ach_s3_tot10k","gameTier":5,"gameStage":3},"ach-247":{"gameId":"ach_s3_tot100k","gameTier":5,"gameStage":3},"ach-248":{"gameId":"ach_gen100","gameTier":5,"gameStage":1},"ach-249":{"gameId":"ach_gen1k","gameTier":5,"gameStage":1},"ach-250":{"gameId":"ach_gen10k","gameTier":5,"gameStage":1},"ach-251":{"gameId":"ach_gen100k","gameTier":5,"gameStage":1},"ach-252":{"gameId":"ach_cnt_gen1m","gameTier":5,"gameStage":1},"ach-253":{"gameId":"ach_cnt_gen10m","gameTier":5,"gameStage":1},"ach-254":{"gameId":"ach_ix_open","gameTier":5,"gameStage":4},"ach-255":{"gameId":"ach_ix_ignite","gameTier":5,"gameStage":4},"ach-256":{"gameId":"ach_ix_three","gameTier":5,"gameStage":4},"ach-257":{"gameId":"ach_ix_twist","gameTier":5,"gameStage":4},"ach-258":{"gameId":"ach_count150","gameTier":5,"gameStage":1},"ach-259":{"gameId":"ach_fate_first","gameTier":5,"gameStage":5},"ach-260":{"gameId":"ach_fate_seven","gameTier":5,"gameStage":5},"ach-261":{"gameId":"ach_fate_full","gameTier":5,"gameStage":5},"ach-262":{"gameId":"ach_fate_collide","gameTier":5,"gameStage":5},"ach-263":{"gameId":"ach_fate_break","gameTier":5,"gameStage":5},"ach-264":{"gameId":"ach_fate_goal","gameTier":5,"gameStage":5},"ach-265":{"gameId":"ach_fate_pairs","gameTier":5,"gameStage":5},"ach-266":{"gameId":"ach_fate_depth","gameTier":5,"gameStage":5},"ach-267":{"gameId":"ach_fate_b25","gameTier":5,"gameStage":5},"ach-268":{"gameId":"ach_fate_b50","gameTier":5,"gameStage":5},"ach-269":{"gameId":"ach_fate_b75","gameTier":5,"gameStage":5},"ach-270":{"gameId":"ach_fate_b100","gameTier":5,"gameStage":5},"ach-271":{"gameId":"ach_fate_b125","gameTier":5,"gameStage":5},"ach-272":{"gameId":"ach_fate_b150","gameTier":5,"gameStage":5},"ach-273":{"gameId":"ach_fate_b175","gameTier":5,"gameStage":5},"ach-274":{"gameId":"ach_fate_b200","gameTier":5,"gameStage":5},"ach-275":{"gameId":"ach_fate_b225","gameTier":5,"gameStage":5},"ach-276":{"gameId":"ach_fate_b250","gameTier":5,"gameStage":5},"ach-277":{"gameId":"ach_count200","gameTier":5,"gameStage":5},"ach-278":{"gameId":"ach_xi_thread","gameTier":5,"gameStage":6},"ach-279":{"gameId":"ach_xi_void","gameTier":5,"gameStage":6},"ach-280":{"gameId":"ach_xi_ruler","gameTier":6,"gameStage":6},"ach-281":{"gameId":"ach_xi_ga","gameTier":6,"gameStage":6},"ach-282":{"gameId":"ach_xi_goal","gameTier":7,"gameStage":6},"ach-283":{"gameId":"ach_xi_voids","gameTier":8,"gameStage":6},"ach-284":{"gameId":"ach_xi_all","gameTier":8,"gameStage":6},"ach-memento-001":{"gameId":"ach_x_fastgen","gameTier":5,"gameStage":1},"ach-memento-002":{"gameId":"ach_x_noclick","gameTier":5,"gameStage":1},"ach-memento-003":{"gameId":"ach_x_trials","gameTier":5,"gameStage":1}});
const items=Object.freeze(pages.flatMap((names,p)=>names.map((name,j)=>{
 const index=p*36+j,d=detail[name];
 return Object.freeze({id:'ach-'+String(index+1).padStart(3,'0'),...gameAchievementIndex['ach-'+String(index+1).padStart(3,'0')],index,page:p+1,slot:j+1,tier:tierOf(index),name,icon:icons[name]??null,iconStyle:tierOf(index)<5?'tier':monoIcons.has(name)||['一千次坍缩','一万次坍缩','一万次超新星','十万次超新星','百万次超新星','千万次超新星','一万次奇点','十万次奇点','百万次奇点','千万次奇点'].includes(name)?'mono':'gradient',iconReview:!playerShapeConfirmed.has(name)&&!contourConfirmed.has(index+1)&&!Object.hasOwn(gridConfirmed,index+1)&&!!icons[name]&&(!Object.hasOwn(detailIcons,name)||["十个天体","原初之门","夜空的常客","一日周期","望远镜的另一端","转动望远镜","首次大冻结","渐渐冷却的宇宙","累积的无序"].includes(name))&&name!=='虚无的常客',iconEvidence:icons[name]?Object.freeze({source:playerShapeConfirmed.has(name)?'user correction 2026-12-08':name==='虚无的常客'?'image(20261208-144757).webp':source,second:playerShapeConfirmed.has(name)?null:Object.hasOwn(finalDetailAudit,index+1)?finalDetailAudit[index+1][0]:Object.hasOwn(gridConfirmed,index+1)?gridConfirmed[index+1]:contourConfirmed.has(index+1)?d?.[0]??null:name==='虚无的常客'?null:name==='夜空的见证者'?122.75:name==='静观的贤者'?141:Object.hasOwn(detailIcons,name)?d?.[0]??null:p<3?[5,30,60][p]:p===4?93.5:name==='暗黑的睿智 II'?70.5:d?.[0]??null}):null,ex:exNames.has(name),reviewName:review.has(name),condition:d?.[1]??null,reward:d?Object.freeze({kind:d[2],value:d[3],gate:d[4],title:d[5]??null}):null,evidence:Object.freeze({source:name==='虚无的常客'?'image(20261208-144757).webp':source,listSecond:name==='虚无的常客'?null:pageTimes[p],detailSecond:d?.[0]??null})});
})));
const mementos=Object.freeze(([
  [
    "光速的创世",
    "从开始游戏起，在游玩时间 7 小时内完成第 1 次创世",
    "光速的创世者",
    "image(20261208-141934).webp",
    "eye"
  ],
  [
    "不动的创世",
    "从开始游戏到第 1 次创世，一次也不触碰核心",
    "不动的观测者",
    "image(20261208-141936).webp",
    "orbit"
  ],
  [
    "原初的试炼",
    "在游戏的第一个宇宙中（第 1 次创世之前）攻克所有视界试炼",
    "原初的征服者",
    "image(20261208-141944).webp",
    "poly6"
  ]
]).map(([name,condition,title,source,icon],index)=>Object.freeze({id:'ach-memento-'+String(index+1).padStart(3,'0'),...gameAchievementIndex['ach-memento-'+String(index+1).padStart(3,'0')],index,page:1,slot:index+1,tier:5,ex:true,kind:'memento',countsTowardTotal:false,name,reviewName:false,condition,icon,iconStyle:'gradient',observedAchieved:true,reward:Object.freeze({kind:'title',value:null,gate:null,title}),evidence:Object.freeze({source,type:'screenshot',listSecond:null,detailSecond:null})})));
// Titles are a separate catalogue view, not additional counted achievements.
// Order, glyph and colour from the two title catalogue pages at 200s and 215s.
const titleLayout=[["ach-174","pink","star"],["ach-187","pink","star"],["ach-162","silver","clock"],["ach-165","gold","clock"],["ach-282","pink","star"],["ach-264","pink","star"],["ach-215","gold","star"],["ach-237","pink","clock"],["ach-251","gold","clock"],["ach-234","pink","star"],["ach-235","gold","clock"],["ach-142","gold","star"],["ach-212","pink","star"],["ach-228","pink","star"],["ach-226","silver","clock"],["ach-205","pink","star"],["ach-191","silver","star"],["ach-221","silver","star"],["ach-220","purple","star"],["ach-218","pink","clock"],["ach-227","pink","star"],["ach-139","silver","star"],["ach-140","pink","star"],["ach-170","silver","star"],["ach-136","pink","star"],["ach-201","silver","star"],["ach-148","pink","star"],["ach-197","pink","star"],["ach-198","silver","star"],["ach-156","purple","star"],["ach-153","purple","star"],["ach-151","purple","star"],["ach-154","purple","star"],["ach-146","silver","star"],["ach-157","purple","star"],["ach-199","pink","star"],["ach-155","purple","star"],["ach-152","purple","star"],["ach-200","silver","star"],["ach-150","purple","star"],["ach-141","pink","clock"],["ach-138","gold","clock"],["ach-128","silver","star"],["ach-118","pink","clock"],["ach-094","purple","star"],["ach-memento-001","pink","clock"],["ach-memento-002","silver","clock"],["ach-112","purple","star"],["ach-memento-003","silver","clock"],["ach-091","pink","star"],["ach-077","orange","star"],["ach-110","purple","star"],["ach-070","orange","star"],["ach-054","gold","star"],["ach-024","silver","star"],["ach-242","gold","clock"]];
const titleSources=new Map([...items,...mementos].filter(a=>a.reward?.title).map(a=>[a.id,a]));
const titles=Object.freeze(titleLayout.map(([sourceId,titleStyle,titleGlyph])=>{
 const a=titleSources.get(sourceId);if(!a)throw Error('Missing title source '+sourceId);
 return Object.freeze({id:'title-'+a.id,kind:'title',name:a.reward.title,sourceId:a.id,sourceName:a.name,tier:a.tier,ex:a.ex,icon:a.icon,iconStyle:a.iconStyle,iconReview:a.iconReview,condition:a.condition,evidence:a.evidence,reward:a.reward,countsTowardTotal:false,titleStyle,titleGlyph});
}));

// Seasonal titles are shown below the regular title catalogue, but do not count towards its 56 titles. The original detail describes the seasonal source only.
const seasonalTitles=Object.freeze([["南瓜观测者","purple"],["万圣夜空守护者","silver"],["糖果收藏家","orange"],["抓鬼达人","purple"],["万圣节之主","gold"],["南瓜农夫","purple"],["宇宙第一南瓜农夫","gold"],["冬季寻星者","orange"],["冬季星空向导","silver"]].map(([name,titleStyle],i)=>Object.freeze({id:'title-season-'+String(i+1).padStart(2,'0'),kind:'title',seasonal:true,name,titleStyle,titleGlyph:'star',tier:5,icon:null,iconStyle:'mono',countsTowardTotal:false,evidence:Object.freeze({source, listSecond:215,detailSecond:i===0?219:null})})));
const maxOrbitMultiplier=items.filter(a=>a.reward?.kind==='allOrbit').reduce((v,a)=>v*a.reward.value,1);
// Official EN/JA names transcribed from VRChat 2026-12-08 23-53-57.mp4 (8 pages, mementos, 2 title pages).
const localizedNames=Object.freeze(Object.fromEntries(Object.entries(OGAchievementLocales).map(([language,locale])=>[language,Object.freeze(locale.names)])));
const localizedConditions=Object.freeze(Object.fromEntries(Object.entries(OGAchievementLocales).map(([language,locale])=>[language,Object.freeze(locale.conditions)])));
const coverage=()=>({total:items.length,names:items.filter(x=>x.name&&!x.reviewName).length,transcribed:items.filter(x=>x.name).length,icons:items.filter(x=>x.icon!==null).length,iconsDetailed:items.filter(x=>x.icon!==null&&!x.iconReview).length,conditions:items.filter(x=>x.condition!==null).length,rewards:items.filter(x=>x.reward!==null).length,complete:items.filter(x=>x.name&&!x.reviewName&&x.condition!==null&&x.reward!==null).length});
globalThis.OGAchievementData=Object.freeze({items,mementos,titles,seasonalTitles,localizedNames,localizedConditions,maxOrbitMultiplier,totals:Object.freeze(totals),coverage,source});
})();
