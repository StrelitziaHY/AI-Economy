export const DT = 0.25;

export const GROUPS = [
  { id: 'ai', label: 'AI能力与扩散', icon: 'spark', description: '前沿能力、企业采用与实际任务自动化相互分离。' },
  { id: 'innovation', label: '创新与新任务', icon: 'branch', description: '研发、商业化、净新增需求和创造性破坏。' },
  { id: 'labor', label: '劳动与工时', icon: 'people', description: '工资议价、劳动节约在失业与闲暇之间的分配。' },
  { id: 'policy', label: '分配与所有权', icon: 'scale', description: '税收、转移支付、公共支出和社会所有权。' },
  { id: 'physical', label: '能源与资源', icon: 'bolt', description: '供给增长、强度下降与新产业的物质消耗。' },
  { id: 'structure', label: '结构校准 · 高级', icon: 'settings', description: '初始状态和行为参数；改动会重新校准基期。', advanced: true },
];

export const PARAMETER_DEFS = [
  { id: 'aiGrowth', group: 'ai', label: 'AI能力指数年增速', value: 0.08, min: 0, max: 0.30, step: 0.005, format: 'percent', evidence: '情景假设', tip: '前沿能力指数的连续年增速，不是GDP或TFP增速。' },
  { id: 'adoptionInitial', group: 'ai', label: '初始企业采用率', value: 0.20, min: 0.01, max: 0.95, step: 0.01, format: 'percent', evidence: 'OECD锚定', tip: '采用AI不等于完成组织改造或任务自动化。' },
  { id: 'adoptionSpeed', group: 'ai', label: '采用扩散速度', value: 0.20, min: 0.02, max: 0.80, step: 0.01, format: 'number', evidence: '情景假设', tip: 'Logistic扩散参数；越大越快接近普遍采用。' },
  { id: 'exposureInitial', group: 'ai', label: '初始任务暴露率', value: 0.30, min: 0.05, max: 0.90, step: 0.01, format: 'percent', evidence: 'ILO锚定', tip: '技术上受影响的任务比例，不是失业概率。' },
  { id: 'automationCeiling', group: 'ai', label: '长期自动化上限', value: 0.50, min: 0.05, max: 0.95, step: 0.01, format: 'percent', evidence: '情景假设', tip: '在完全采用和能力充分提高后，可自动化的任务上限。' },
  { id: 'automationAdjustment', group: 'ai', label: '任务重组速度', value: 0.10, min: 0.01, max: 0.60, step: 0.01, format: 'number', evidence: '情景假设', tip: '实际自动化向技术可行水平靠拢的速度。' },
  { id: 'expertAutomationRatio', group: 'ai', label: '专家任务可自动化比例', value: 0.40, min: 0, max: 1, step: 0.05, format: 'percent', tip: '相对一般任务自动化程度的专家自动化比例。' },
  { id: 'expertOversight', group: 'ai', label: '自动化监督需求', value: 0.25, min: 0, max: 1.5, step: 0.05, format: 'number', tip: '自动化引致的验证、责任和合法性节点需求。' },

  { id: 'rdShare', group: 'innovation', label: '研发投入 / GDP', value: 0.025, min: 0, max: 0.10, step: 0.0025, format: 'percent', evidence: '情景假设', tip: '研发支出已经包含在投资和政府支出中，不重复加入需求。' },
  { id: 'substitutionShare', group: 'innovation', label: '新产业替代旧需求比例', value: 0.75, min: 0, max: 1, step: 0.05, format: 'percent', tip: '100%表示全部蚕食旧消费；越低则净新增需求越大。' },
  { id: 'researchEfficiency', group: 'innovation', label: '潜在创新形成效率', value: 0.020, min: 0, max: 0.10, step: 0.002, format: 'number', tip: '归一化研发效率，同时受AI、专家、能源和好点子递减约束。' },
  { id: 'entryCost', group: 'innovation', label: '商业化进入成本', value: 0.015, min: 0, max: 0.08, step: 0.0025, format: 'number', tip: '与预期净经营收益比较；越高越难商业化。' },
  { id: 'innovationDecay', group: 'innovation', label: '新产业活动衰减率', value: 0.06, min: 0, max: 0.30, step: 0.01, format: 'percent', tip: '新产业成熟、退出或并入旧部门的速度。' },
  { id: 'newTasksGeneral', group: 'innovation', label: '一般新任务强度', value: 0.80, min: 0, max: 2, step: 0.05, format: 'number', tip: '新产业活动对一般人类任务需求的带动。' },
  { id: 'newTasksExpert', group: 'innovation', label: '专家新任务强度', value: 0.35, min: 0, max: 2, step: 0.05, format: 'number', tip: '新产业活动对专家和责任节点需求的带动。' },
  { id: 'creativeDestruction', group: 'innovation', label: '创造性破坏报废系数', value: 0.50, min: 0, max: 2, step: 0.05, format: 'number', tip: '商业化越快，旧资本额外报废越多。' },

  { id: 'laborStruggle', group: 'labor', label: '劳工斗争与议价强度', value: 0.30, min: 0, max: 1, step: 0.05, format: 'number', tip: '同时影响工资议价和把劳动节约转化为缩短工时的能力。' },
  { id: 'worktimeResponse', group: 'labor', label: '工时调整传导系数', value: 1.0, min: 0, max: 1.5, step: 0.05, format: 'number', tip: '与劳工斗争共同决定劳动节约中有多少转化为闲暇。' },
  { id: 'wagePassThrough', group: 'labor', label: '生产率工资传导', value: 0.90, min: 0, max: 1.30, step: 0.05, format: 'percent', tip: '实际小时工资对实际劳动生产率增长的长期传导。' },
  { id: 'employmentSensitivity', group: 'labor', label: '就业—工资敏感度', value: 1.20, min: 0, max: 3, step: 0.05, format: 'number', tip: '就业率高于基准时工资增长加快，反之减慢。' },
  { id: 'employmentAdjustment', group: 'labor', label: '就业调整速度', value: 1.5, min: 0.2, max: 5, step: 0.1, format: 'number', tip: '裁员和在岗闲置调整速度；用工扩张可快于裁员。' },
  { id: 'expertTrainingSpeed', group: 'labor', label: '专家培养调整速度', value: 0.03, min: 0, max: 0.20, step: 0.005, format: 'number', tip: '教育培训和工资溢价改变专家供给的年度速度。' },
  { id: 'credentialRestriction', group: 'labor', label: '认证准入收紧程度', value: 0, min: 0, max: 0.20, step: 0.01, format: 'percent', tip: '正值减少专家供给目标，形成更强的认证稀缺。' },

  { id: 'redistributionReform', group: 'policy', label: '新增分配改革强度', value: 0, min: 0, max: 1, step: 0.05, format: 'number', tip: '提高资本税、租金税、转移支付和公共服务；0表示延续现有制度。' },
  { id: 'socialOwnership', group: 'policy', label: '社会所有权年转移速度', value: 0, min: 0, max: 0.05, step: 0.0025, format: 'percent', tip: '每年由控制性所有者转向一般家庭的财产份额。' },
  { id: 'rentTax', group: 'policy', label: '基础租金税率', value: 0.10, min: 0, max: 0.70, step: 0.05, format: 'percent', tip: '对IP、能源和资源租金额外征税。' },
  { id: 'competitionPolicy', group: 'policy', label: '竞争与开放扩散政策', value: 0.50, min: 0, max: 1, step: 0.05, format: 'number', tip: '越高越弱化了平台和知识产权的超额排他租金。' },
  { id: 'governmentSpending', group: 'policy', label: '政府消费及投资 / GDP', value: 0.18, min: 0.05, max: 0.40, step: 0.01, format: 'percent', evidence: '发达经济体校准', tip: '不含现金转移支付；研发不重复计入。' },
  { id: 'transferBase', group: 'policy', label: '基础转移支付 / GDP', value: 0.12, min: 0, max: 0.35, step: 0.01, format: 'percent', tip: '含现有社会保障；失业上升时另有自动稳定器。' },
  { id: 'fiscalRule', group: 'policy', label: '财政债务反馈强度', value: 0.20, min: 0, max: 1, step: 0.05, format: 'number', tip: '债务率超过基准时逐步提高税收；0表示不自动纠偏。' },
  { id: 'initialDebt', group: 'policy', label: '初始政府债务 / GDP', value: 1.10, min: 0, max: 3, step: 0.05, format: 'percent', evidence: 'OECD锚定' },
  { id: 'realInterest', group: 'policy', label: '实际有效利率', value: 0.02, min: 0, max: 0.10, step: 0.0025, format: 'percent', tip: '实际存量债务成本，不直接采用新发行国债名义收益率。' },

  { id: 'energyGrowth', group: 'physical', label: '能源供给年增速', value: 0.01, min: -0.05, max: 0.10, step: 0.005, format: 'percent', evidence: 'IEA锚定' },
  { id: 'energyIntensityDecline', group: 'physical', label: '能源强度年降幅', value: 0.01, min: -0.02, max: 0.08, step: 0.0025, format: 'percent', evidence: 'IEA锚定' },
  { id: 'resourceGrowth', group: 'physical', label: '资源可用流量年增速', value: 0.005, min: -0.05, max: 0.08, step: 0.0025, format: 'percent', evidence: '情景假设' },
  { id: 'resourceIntensityDecline', group: 'physical', label: '资源强度年降幅', value: 0.015, min: -0.02, max: 0.08, step: 0.0025, format: 'percent', evidence: '情景假设' },
  { id: 'innovationEnergy', group: 'physical', label: '新产业能耗系数', value: 0.10, min: -0.50, max: 1, step: 0.05, format: 'number', tip: '正值表示新产业增加单位产出能耗，负值表示促进节能。' },
  { id: 'innovationResource', group: 'physical', label: '新产业材料系数', value: 0.15, min: -0.50, max: 1, step: 0.05, format: 'number', tip: '正值表示新产业增加单位产出材料需求。' },

  { id: 'initialUtilization', group: 'structure', label: '初始产能利用率', value: 0.78, min: 0.50, max: 0.98, step: 0.01, format: 'percent', evidence: 'Fed锚定' },
  { id: 'initialUnemployment', group: 'structure', label: '初始失业率', value: 0.05, min: 0.01, max: 0.25, step: 0.01, format: 'percent', evidence: 'OECD锚定' },
  { id: 'initialLaborShare', group: 'structure', label: '初始劳动收入份额', value: 0.55, min: 0.30, max: 0.80, step: 0.01, format: 'percent', evidence: 'ILO锚定' },
  { id: 'capitalOutputRatio', group: 'structure', label: '资本 / 年产出', value: 3.0, min: 1, max: 6, step: 0.1, format: 'number', evidence: 'Fed/BEA锚定' },
  { id: 'depreciationOutput', group: 'structure', label: '折旧 / GDP', value: 0.16, min: 0.05, max: 0.35, step: 0.01, format: 'percent', evidence: 'BEA锚定' },
  { id: 'investmentOutput', group: 'structure', label: '初始总投资 / GDP', value: 0.22, min: 0.08, max: 0.40, step: 0.01, format: 'percent', evidence: 'BEA锚定' },
  { id: 'trendGrowth', group: 'structure', label: '基准积累与增长趋势', value: 0.02, min: -0.02, max: 0.08, step: 0.005, format: 'percent', tip: '用于一致化初始投资、财政赤字和趋势，不是外生锁定的产出增长。' },
  { id: 'ownerPopulation', group: 'structure', label: '控制性所有者人口份额', value: 0.05, min: 0.01, max: 0.20, step: 0.01, format: 'percent', evidence: '风格化分组' },
  { id: 'expertPopulation', group: 'structure', label: '初始专家人口份额', value: 0.15, min: 0.03, max: 0.50, step: 0.01, format: 'percent', evidence: '风格化分组' },
  { id: 'ownerPropertyShare', group: 'structure', label: '所有者财产持有份额', value: 0.70, min: 0.10, max: 0.95, step: 0.01, format: 'percent', evidence: '风格化分组' },
  { id: 'expertPropertyShare', group: 'structure', label: '专家财产持有份额', value: 0.15, min: 0, max: 0.50, step: 0.01, format: 'percent', evidence: '风格化分组' },
  { id: 'wagePremium', group: 'structure', label: '初始专家工资溢价', value: 2.2, min: 1, max: 6, step: 0.1, format: 'number', tip: '专家相对一般劳动者的小时工资比。' },
  { id: 'ownerMpc', group: 'structure', label: '所有者消费倾向', value: 0.35, min: 0.05, max: 0.95, step: 0.05, format: 'percent' },
  { id: 'expertMpc', group: 'structure', label: '专家消费倾向', value: 0.70, min: 0.05, max: 0.99, step: 0.05, format: 'percent' },
];

export const DEFAULTS = Object.fromEntries(PARAMETER_DEFS.map((p) => [p.id, p.value]));

export const PRESETS = [
  { id: 'neutral', name: '中性延续', description: '渐进扩散 · 制度延续', values: {} },
  { id: 'accelerated', name: 'AI加速', description: '快速能力增长 · 弱改革', values: { aiGrowth: 0.20, adoptionSpeed: 0.45, automationAdjustment: 0.25, automationCeiling: 0.75 } },
  { id: 'social', name: '共享繁荣', description: '快速AI · 强工时与分配改革', values: { aiGrowth: 0.16, adoptionSpeed: 0.35, automationAdjustment: 0.20, automationCeiling: 0.70, laborStruggle: 0.85, worktimeResponse: 1.2, redistributionReform: 0.75, socialOwnership: 0.015, rentTax: 0.35 } },
  { id: 'scarcity', name: '资源紧缩', description: '能源负增长 · 材料约束增强', values: { aiGrowth: 0.14, adoptionSpeed: 0.35, energyGrowth: -0.01, energyIntensityDecline: 0.005, resourceGrowth: -0.01, resourceIntensityDecline: 0.005 } },
  { id: 'guild', name: '人类节点', description: '认证收紧 · 专家稀缺', values: { aiGrowth: 0.14, automationCeiling: 0.65, expertAutomationRatio: 0.15, expertOversight: 0.85, credentialRestriction: 0.12, newTasksExpert: 0.70 } },
  { id: 'innovation', name: '创新投资', description: '高研发 · 高净新增需求', values: { aiGrowth: 0.12, rdShare: 0.05, researchEfficiency: 0.04, substitutionShare: 0.35, entryCost: 0.0075, creativeDestruction: 0.8 } },
];

export function makeParams(preset = 'neutral', overrides = {}) {
  const selected = PRESETS.find((p) => p.id === preset) || PRESETS[0];
  return { ...DEFAULTS, ...selected.values, ...overrides };
}

export function validateParams(params) {
  const errors = [];
  for (const def of PARAMETER_DEFS) {
    const value = params[def.id];
    if (!Number.isFinite(value) || value < def.min || value > def.max) {
      errors.push(`${def.label}超出允许范围`);
    }
  }
  if (params.ownerPopulation + params.expertPopulation >= 1) errors.push('所有者与专家人口份额之和必须小于100%');
  if (params.ownerPropertyShare + params.expertPropertyShare > 1) errors.push('所有者与专家财产份额之和不能超过100%');
  if (params.investmentOutput + params.governmentSpending >= 0.95) errors.push('初始投资与政府支出之和过高');
  return errors;
}
