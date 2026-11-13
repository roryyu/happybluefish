/**
 * 社会化成熟度量表（Vineland Social Maturity Scale, VSMS）· 成人自评改编版
 *
 * 原始量表由美国文兰训练学校 Edgar A. Doll 于 1935 年编制，是国际上第一个
 * 标准化的适应行为评定工具；中国修订版（姚树桥、龚耀先）共 118 项，归为
 * 8 个因子，由熟悉受评者的知情人评定。本页面将其核心条目梳理、改编为面向
 * 成人的自评问卷（8 个维度 × 5 题 = 40 题），结果仅供自我参考，不构成临床诊断。
 */

/* ============ 类型 ============ */

export interface Domain {
  id: string;
  /** 维度全称 */
  name: string;
  /** 雷达图用的两字短名 */
  short: string;
  /** 英文因子名 */
  en: string;
  /** 维度测量内容说明 */
  desc: string;
  /** 作为「最突出能力」时的解读 */
  asStrength: string;
  /** 作为「最需补强环节」时的解读 */
  asWeakness: string;
  /** 维度详解卡片：高 / 中 / 低 三档一句话点评 */
  comments: { high: string; mid: string; low: string };
  /** 该维度的 5 道题目 */
  items: string[];
}

export interface Tier {
  id: "low" | "mid" | "high";
  name: string;
  range: string;
  min: number;
  max: number;
  profile: { tag: string; symptom: string; risk: string };
  deep: string;
  behavior: string;
  improve: string;
}

export interface Option {
  value: number;
  label: string;
  hint: string;
}

/* ============ 作答选项（4 级计分 0-3） ============ */

export const OPTIONS: Option[] = [
  { value: 3, label: "完全做到", hint: "无需提醒，独立完成" },
  { value: 2, label: "基本做到", hint: "多数时候能独立完成" },
  { value: 1, label: "偶尔做到", hint: "需要提醒或部分帮助" },
  { value: 0, label: "几乎不能", hint: "基本依赖他人完成" },
];

export const MAX_ITEM_SCORE = 3;

/* ============ 八个维度与题目 ============ */

export const DOMAINS: Domain[] = [
  {
    id: "shg",
    name: "独立生活",
    short: "独立",
    en: "Self-Help General",
    desc: "安排作息、就医、理财与应对突发状况等一般生活自理能力。",
    asStrength:
      "你能把自己的生活打理得井井有条：作息、财务、就医、突发状况都有章法，不依赖他人兜底。这份「靠自己也能过得很好」的底气，是你身上最先被看见的能力。",
    asWeakness:
      "日常事务里仍有不少环节需要他人提醒或代劳。先把「独立生活」稳住——从自己安排一次就医、记一周账开始，改变会最快被自己感受到。",
    comments: {
      high: "生活事务基本无需他人操心，自理能力扎实。",
      mid: "多数日常事务能独立处理，偶有环节需要搭把手。",
      low: "不少日常事务仍依赖他人提醒或协助，练习空间大。",
    },
    items: [
      "我能独立安排自己的日常作息，不需要他人催促或提醒。",
      "生病时，我知道如何挂号就医、买药并按时服用。",
      "我能独立处理个人财务：收支记账、按时缴费、合理储蓄。",
      "遇到突发状况（如证件丢失、停水停电），我知道该找谁、按什么流程处理。",
      "我能独立完成购物、比价，并在需要时办理退换货或售后维权。",
    ],
  },
  {
    id: "lom",
    name: "运动出行",
    short: "出行",
    en: "Locomotion",
    desc: "独立出行、认路导航、办理交通手续与身体活动能力。",
    asStrength:
      "你能独立抵达任何想去的地方：认路、导航、购票、值机都不在话下。行动上的自由，让你在社会生活里始终握有主动权。",
    asWeakness:
      "出行这件事还在消耗你不少心力。先从「独立到达一个陌生地点」练起，把认路、导航、购票走通一遍，行动半径会随之打开。",
    comments: {
      high: "出行完全自主，陌生环境也能从容抵达。",
      mid: "常规出行没问题，复杂路线偶尔需要求助。",
      low: "出行较多依赖他人带领或接送，独立抵达经验不足。",
    },
    items: [
      "我能独立乘坐公共交通工具，到达一个陌生的地点。",
      "我能看懂地图或导航，并为自己规划合理的出行路线。",
      "我能独立办理出行手续，如购票、值机、托运等。",
      "我的身体活动能力，足以支撑日常通勤与外出活动。",
      "在陌生环境中，我能安全地步行或骑行到达目的地。",
    ],
  },
  {
    id: "occ",
    name: "作业操作",
    short: "作业",
    en: "Occupation",
    desc: "专注完成任务、操作设备、保管物品与有始有终的做事能力。",
    asStrength:
      "交到你手上的事，总能被妥帖地完成：专注、有条理、有始有终。这种「靠得住」的做事能力，是别人愿意把重要任务交给你的原因。",
    asWeakness:
      "做事的「收尾」与「专注」是当前最容易被卡住的环节。先练习把一件小事从头到尾独立完成，不半途而废，可靠感会一点点累积。",
    comments: {
      high: "做事专注、有始有终，设备与物品管理得当。",
      mid: "能完成多数任务，偶尔需要他人提醒收尾。",
      low: "任务常半途而废或依赖他人收尾，专注与条理待加强。",
    },
    items: [
      "我能按要求完成一件需要耐心的事务性或手工任务。",
      "我能持续专注地完成 30 分钟以上的工作或学习。",
      "我能保管好自己的工具与物品，并做到物归原处。",
      "我能独立操作常用设备，如打印机、自助终端、办公软件。",
      "我做事有始有终，不需要别人替我收尾。",
    ],
  },
  {
    id: "com",
    name: "交往沟通",
    short: "交往",
    en: "Communication",
    desc: "表达需求、读懂言外之意、开启对话与书面沟通的能力。",
    asStrength:
      "你能把需求说清楚、把言外之意听明白，也能用文字准确传递复杂信息。沟通上的顺畅，让你在任何群体里都能被理解、被听见。",
    asWeakness:
      "沟通是你最容易吃亏的环节：要么没说清，要么没听懂。先练「向陌生人清楚说明一次需求」，把表达这块稳住，关系里的误会会明显减少。",
    comments: {
      high: "表达清晰、善解人意，口头与书面沟通都顺畅。",
      mid: "日常沟通无碍，复杂或陌生场合偶尔词不达意。",
      low: "表达需求或理解他人时常感吃力，沟通练习空间大。",
    },
    items: [
      "我能清楚地向陌生人说明自己的需求。",
      "我能读懂对方的言外之意，并作出恰当的回应。",
      "我能主动开启并维持一段自然的对话。",
      "我能用文字（消息、邮件）准确表达复杂的事项。",
      "在群体讨论中，我能听懂要点并清楚发表自己的意见。",
    ],
  },
  {
    id: "sd",
    name: "自我指导",
    short: "自主",
    en: "Self-Direction",
    desc: "设定目标、独立决策、管理时间、抵制诱惑与主动学习的能力。",
    asStrength:
      "你有清晰的目标感，能独立决策、管理时间、抵制诱惑，并主动学习补齐短板。这份自我驱动，让你的人生节奏始终掌握在自己手里。",
    asWeakness:
      "「自己拿主意、自己推进」是当前最薄弱的一环。先为一个目标拆出三步并执行第一步，自我指导的能力会在一次次小决定里长出来。",
    comments: {
      high: "目标清晰、决策独立，时间与自我管理能力强。",
      mid: "能管理多数事务，重大决定偶尔犹豫或拖延。",
      low: "较依赖他人替自己拿主意，目标与时间管理待建立。",
    },
    items: [
      "我为自己设定目标，并能把它拆解成可执行的步骤。",
      "我能独立做出重要决定，并愿意承担相应的后果。",
      "我能管理自己的时间，分清事情的轻重缓急。",
      "我能抵制即时诱惑，坚持完成长期计划。",
      "遇到新问题时，我能主动学习新技能来解决它。",
    ],
  },
  {
    id: "soc",
    name: "社会化",
    short: "社会",
    en: "Socialization",
    desc: "遵守规则、尊重差异、团队合作、维持友谊与处理冲突的能力。",
    asStrength:
      "你懂规则、尊重差异、能合作也能化解冲突，是群体里让人安心的存在。成熟的社会化，让你走到哪里都能建立起稳定而舒服的关系。",
    asWeakness:
      "融入群体、处理冲突是你最容易受挫的环节。先从「在团队里完成一次分工合作」练起，社会化能力会在真实互动中慢慢成熟。",
    comments: {
      high: "守规则、善合作，能建立并维持稳定的关系。",
      mid: "能融入多数群体，冲突或差异面前偶尔退缩。",
      low: "群体合作与冲突处理经验不足，社会化仍在起步。",
    },
    items: [
      "我能自觉遵守公共场合的规则与礼仪。",
      "我能理解并尊重与自己不同的观点和生活方式。",
      "我能在团队中与他人合作，并完成自己的分工。",
      "我能建立并维持稳定、互相信任的友谊。",
      "与人发生冲突时，我能控制言行，寻求双方都能接受的解决办法。",
    ],
  },
  {
    id: "she",
    name: "进食自理",
    short: "进食",
    en: "Self-Help Eating",
    desc: "独立进餐、安排饮食、准备餐食与遵守餐桌礼仪的能力。",
    asStrength:
      "你能独立、得体地照顾好自己的一日三餐，懂得按健康安排饮食，也守得住餐桌礼仪。这份对身体的自我照料，是成熟生活最朴素的底色。",
    asWeakness:
      "吃饭这件小事还在依赖他人。先练「独立准备一顿便饭」，把进食自理稳住，是对自己身体最直接的负责。",
    comments: {
      high: "进餐独立得体，能按健康安排饮食、守餐桌礼仪。",
      mid: "能独立进餐，饮食安排与礼仪偶尔需要留意。",
      low: "进餐较多依赖他人准备或提醒，自理习惯待养成。",
    },
    items: [
      "我能独立、得体地完成一日三餐，包括外出就餐时的基本礼仪。",
      "我能根据自己的健康状况，主动安排合理的饮食。",
      "我能独立准备简单的餐食（如煮面、做一顿便饭）。",
      "在正式宴请或聚餐中，我懂得并遵守基本的餐桌礼仪。",
      "我能规律进餐，不需要他人提醒或催促。",
    ],
  },
  {
    id: "shd",
    name: "衣着仪表",
    short: "仪表",
    en: "Self-Help Dressing",
    desc: "按场合着装、打理衣物、增减衣物与保持仪表整洁的能力。",
    asStrength:
      "你总能按场合穿得得体，把自己的衣物与仪表打理得清爽妥帖。外在的整洁有序，是你给世界的第一张成熟名片。",
    asWeakness:
      "着装与仪表还在消耗你的注意力。先练「按场合选一次得体着装」，把衣着仪表稳住，自信会从外在的妥帖里慢慢长出来。",
    comments: {
      high: "着装得体、仪表整洁，衣物打理完全自主。",
      mid: "基本能打理好仪表，场合着装偶尔拿不准。",
      low: "着装与衣物打理较多依赖他人，仪表习惯待建立。",
    },
    items: [
      "我能根据场合（工作、休闲、正式活动）选择得体的着装。",
      "我能独立打理自己的衣物：清洗、晾晒、熨烫与收纳。",
      "我能根据天气变化，主动增减衣物、照顾好自己的冷暖。",
      "我能保持个人卫生与仪表整洁，不需要他人提醒。",
      "我能独立选购合身、符合场合需要的衣物。",
    ],
  },
];

/* ============ 三个成熟度分级 ============ */

export const TIERS: Tier[] = [
  {
    id: "low",
    name: "成长依赖者",
    range: "0-60",
    min: 0,
    max: 60,
    profile: {
      tag: "成长依赖者",
      symptom: "日常事务较多依赖他人提醒与协助，独立应对复杂情境的经验仍在积累。",
      risk: "长期被「代劳」，容易错过练习独立的机会，自信心建立偏慢。",
    },
    deep: "你目前的社会成熟度正处在成长期。许多生活与社会事务，你更习惯由他人提醒、协助甚至代劳，独立应对陌生或复杂情境的经验还在积累。这并不意味着能力不足，而是「练习的机会」还不够多——成熟度本质上是一系列被反复练熟的生活技能，而非天生的性格。",
    behavior: "遇到需要独立处理的事务时，倾向于先求助或等待他人安排；在陌生环境、正式场合或冲突面前容易退缩；做事常需要他人提醒开头与收尾，事后又因「没能自己搞定」而有些挫败。",
    improve: "从最小、最安全的一件事开始练习独立：自己挂一次号、自己坐一次地铁到陌生地点、自己准备一顿便饭。每独立完成一件，就给自己一个明确的肯定。记住：成熟不是「一下子什么都会」，而是「会的越来越多」。",
  },
  {
    id: "mid",
    name: "稳步自立者",
    range: "60-80",
    min: 60,
    max: 80,
    profile: {
      tag: "稳步自立者",
      symptom: "基本生活事务能独立处理，但在陌生或高压情境下仍会犹豫、求助。",
      risk: "容易停留在「够用就好」，遇到更复杂的社会情境时成长放缓。",
    },
    deep: "你已经具备了扎实的生活自理基础，日常事务基本能独立处理，是让人放心的「稳步自立者」。你的成长空间在于：当情境变得更陌生、更复杂或更有压力时，你仍会下意识地犹豫或退回求助。换句话说，你的能力已经「够用」，但还没有「游刃有余」。",
    behavior: "熟悉的事务处理得干脆利落，陌生或高压情境下则明显放慢、反复确认；能完成多数任务，但偶尔在关键决定上拖延；在群体里配合度高，却较少主动主导或表达不同意见。",
    improve: "刻意给自己制造一点「不舒服的练习」：主动主导一次小组分工、独立办理一次复杂手续、在讨论中清楚表达一次不同意见。把「够用」升级为「从容」，你会明显感到自己对生活的掌控感上了一个台阶。",
  },
  {
    id: "high",
    name: "成熟自主者",
    range: "80-100",
    min: 80,
    max: 100,
    profile: {
      tag: "成熟自主者",
      symptom: "能独立、得体地处理生活与社会事务，游刃有余地安排自己的节奏。",
      risk: "需警惕过度独立而忽略求助与协作，偶尔把「全能」当成负担。",
    },
    deep: "你的社会成熟度处于较高水平：生活事务独立得体，社会互动从容有度，能把自己的节奏安排得井井有条，是典型的「成熟自主者」。你不仅能照顾好自己，也常常是他人愿意依靠的对象。这份成熟，是长期独立练习与自我反思累积出来的真实能力。",
    behavior: "面对陌生与复杂情境依然稳定，能独立决策并承担后果；做事有始有终、有条理；在群体中既能合作也能主导，冲突面前倾向于寻求双赢；偶尔因为「什么都能自己扛」而忽略了求助与分担。",
    improve: "在保持独立的同时，练习「适度依赖」：把一些事务放心地交给他人，允许自己求助、允许不完美。真正的成熟不是事事亲力亲为，而是知道何时独立、何时协作。照顾好自己，也给自己留出被照顾的空间。",
  },
];

/* ============ 计分与报告生成 ============ */

export interface DomainScore {
  domain: Domain;
  score: number;
  level: "high" | "mid" | "low";
}

export interface Report {
  total: number;
  tier: Tier;
  domainScores: DomainScore[];
  strongest: DomainScore;
  weakest: DomainScore;
  secondWeakest: DomainScore;
  action: string;
}

export const TOTAL_ITEMS = DOMAINS.reduce((n, d) => n + d.items.length, 0);

/** 把扁平的答案数组按维度切分（每维度 5 题，顺序与 DOMAINS 一致） */
export function computeReport(answers: number[]): Report {
  const domainScores: DomainScore[] = [];
  let offset = 0;
  for (const domain of DOMAINS) {
    const slice = answers.slice(offset, offset + domain.items.length);
    offset += domain.items.length;
    const sum = slice.reduce((a, b) => a + (b ?? 0), 0);
    const max = domain.items.length * MAX_ITEM_SCORE;
    const score = Math.round((sum / max) * 100);
    const level: DomainScore["level"] = score >= 80 ? "high" : score >= 60 ? "mid" : "low";
    domainScores.push({ domain, score, level });
  }

  const total = Math.round(
    domainScores.reduce((a, d) => a + d.score, 0) / domainScores.length
  );

  const tier = TIERS.find((t) => total >= t.min && total < t.max) ?? TIERS[TIERS.length - 1];
  // 满分 100 归入最高档
  const finalTier = total >= 80 ? TIERS[2] : tier;

  const sorted = [...domainScores].sort((a, b) => b.score - a.score);
  const strongest = sorted[0];
  const ascending = [...domainScores].sort((a, b) => a.score - b.score);
  const weakest = ascending[0];
  const secondWeakest = ascending[1];

  const gap = strongest.score - weakest.score;
  const action =
    gap <= 0
      ? `八维得分全部为 ${strongest.score} 分，发展很均衡。本周挑一个最想提升的维度做主线，再用其余维度的稳定表现托底。`
      : `先练 ${weakest.domain.name}，再用 ${strongest.domain.name} 做支撑；${secondWeakest.domain.name} 放到第二周处理。`;

  return { total, tier: finalTier, domainScores, strongest, weakest, secondWeakest, action };
}

/** 生成可复制的文字版报告摘要 */
export function buildSummary(report: Report): string {
  const lines: string[] = [];
  lines.push("【社会化成熟度量表 · 成人自评版】");
  lines.push(`社会成熟度得分：${report.total} 分（${report.tier.name}）`);
  lines.push("");
  lines.push(`画像标签：${report.tier.profile.tag}`);
  lines.push(`主要特征：${report.tier.profile.symptom}`);
  lines.push(`潜在风险：${report.tier.profile.risk}`);
  lines.push("");
  lines.push("八维得分：");
  for (const d of report.domainScores) {
    lines.push(`  · ${d.domain.name}：${d.score} 分`);
  }
  lines.push("");
  lines.push(`最突出的能力：${report.strongest.domain.name}（${report.strongest.score} 分）`);
  lines.push(`最需补强的环节：${report.weakest.domain.name}（${report.weakest.score} 分）`);
  lines.push("");
  lines.push(`这一周的行动主线：${report.action}`);
  lines.push("");
  lines.push("※ 本结果为成人自评改编版，仅供自我参考，不构成临床诊断。");
  return lines.join("\n");
}