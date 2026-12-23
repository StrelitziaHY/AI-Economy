import { DT, validateParams } from './parameters.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const safeDiv = (a, b, fallback = 0) => Math.abs(b) > 1e-10 ? a / b : fallback;
const sigmoid = (x) => 1 / (1 + Math.exp(-clamp(x, -40, 40)));
const logGrowth = (value, rate, dt) => value * Math.exp(rate * dt);

export const BOTTLENECKS = {
  machine: '机器与AI资本',
  expert: '专家与责任节点',
  general: '一般人类劳动',
  energy: '能源供给',
  resource: '资源流量',
};

export function laborDemandRatio(outputGrowth, augmentationGrowth, years) {
  return Math.exp((outputGrowth - augmentationGrowth) * years);
}

export function staticUtilization(laborShare, autonomousRatio, workerSaving = 0.1, capitalSaving = 0.6) {
  const saving = workerSaving * laborShare + capitalSaving * (1 - laborShare);
  return autonomousRatio / saving;
}

export function bottleneckGrowth(machine, energy, human) {
  return Math.min(machine, energy, human);
}

export function groupedGini(populations, incomes) {
  const rows = populations.map((population, i) => ({ population, income: incomes[i] }))
    .filter((row) => row.population > 0 && Number.isFinite(row.income))
    .sort((a, b) => safeDiv(a.income, a.population) - safeDiv(b.income, b.population));
  const totalPopulation = rows.reduce((sum, row) => sum + row.population, 0);
  const totalIncome = rows.reduce((sum, row) => sum + Math.max(0, row.income), 0);
  if (totalPopulation <= 0 || totalIncome <= 0) return 0;
  let cumulativePopulation = 0;
  let cumulativeIncome = 0;
  let area = 0;
  for (const row of rows) {
    const nextPopulation = cumulativePopulation + row.population / totalPopulation;
    const nextIncome = cumulativeIncome + Math.max(0, row.income) / totalIncome;
    area += (nextPopulation - cumulativePopulation) * (cumulativeIncome + nextIncome) / 2;
    cumulativePopulation = nextPopulation;
    cumulativeIncome = nextIncome;
  }
  return clamp(1 - 2 * area, 0, 1);
}

function taskFactors(state, p) {
  const expertAutomation = p.expertAutomationRatio * state.a;
  return {
    general: Math.max(0.03, 1 - state.a + p.newTasksGeneral * state.n),
    expert: Math.max(0.03, 1 - expertAutomation + p.expertOversight * state.a + p.newTasksExpert * state.n),
  };
}

function innovationRate(state, output, p) {
  const researchFactor = Math.pow(state.A, 0.35)
    * Math.pow(safeDiv(p.rdShare, 0.025), 0.6)
    * Math.pow(safeDiv(state.lfExpert, state.initialLfExpert), 0.2)
    * Math.pow(safeDiv(state.energySupply, state.initialEnergySupply), 0.1);
  const fishingOut = Math.max(0, 1 - state.n / 0.8);
  const potential = p.researchEfficiency * researchFactor * fishingOut;
  const expectedNetReturn = (1 - p.substitutionShare) * 0.08 * Math.max(output, 0);
  const commercialization = sigmoid(80 * (expectedNetReturn - p.entryCost));
  const commercial = potential * commercialization;
  return { commercial, net: commercial - p.innovationDecay * state.n, potential, commercialization };
}

function capacities(state, p) {
  const factors = taskFactors(state, p);
  const hGeneral = state.hBaseGeneral * factors.general;
  const hExpert = state.hBaseExpert * factors.expert;
  const energyIntensity = Math.exp(-p.energyIntensityDecline * state.t)
    * safeDiv(1 + p.innovationEnergy * state.n, 1 + p.innovationEnergy * state.initialN, 1);
  const resourceIntensity = Math.exp(-p.resourceIntensityDecline * state.t)
    * safeDiv(1 + p.innovationResource * state.n, 1 + p.innovationResource * state.initialN, 1);
  const result = {
    machine: state.capitalProductivity * state.K,
    expert: safeDiv(state.augmentationExpert * state.lfExpert * state.hoursExpert, hExpert, 1e6),
    general: safeDiv(state.augmentationGeneral * state.lfGeneral * state.hoursGeneral, hGeneral, 1e6),
    energy: safeDiv(state.energySupply, energyIntensity, 1e6),
    resource: safeDiv(state.resourceSupply, resourceIntensity, 1e6),
  };
  return { ...result, hGeneral, hExpert, energyIntensity, resourceIntensity };
}

function baseRates(p, scale, debtGap) {
  const surcharge = p.fiscalRule * 0.05 * Math.max(0, debtGap);
  return {
    K: clamp(scale * (0.45 + 0.10 * p.redistributionReform) + surcharge, 0, 0.95),
    S: clamp(scale * (0.25 + 0.02 * p.redistributionReform) + surcharge, 0, 0.95),
    O: clamp(scale * (0.21 - 0.03 * p.redistributionReform) + surcharge, 0, 0.95),
  };
}

function computeRecord(state, p, previous = null) {
  const cap = capacities(state, p);
  const entries = ['machine', 'expert', 'general', 'energy', 'resource'].map((id) => [id, cap[id]]);
  entries.sort((a, b) => a[1] - b[1]);
  const bottleneck = entries[0][0];
  const Q = Math.max(0, entries[0][1]);
  const innovation = innovationRate(state, previous?.Y ?? 1, p);
  const impulse = (1 - p.substitutionShare) * innovation.commercial;

  let desiredConsumption;
  let desiredInvestment;
  let desiredGovernment;
  if (!previous) {
    const totalConsumption = 1 - p.investmentOutput - p.governmentSpending;
    desiredConsumption = {
      K: p.ownerMpc * state.initialDisposable.K,
      S: p.expertMpc * state.initialDisposable.S,
      O: totalConsumption - p.ownerMpc * state.initialDisposable.K - p.expertMpc * state.initialDisposable.S,
    };
    desiredInvestment = p.investmentOutput;
    desiredGovernment = p.governmentSpending;
  } else {
    const innovationConsumption = 0.5 * (impulse - state.baselineImpulse) * previous.Y;
    desiredConsumption = {
      K: p.ownerMpc * previous.disposable.K,
      S: p.expertMpc * previous.disposable.S,
      O: Math.max(0, state.generalMpc * previous.disposable.O + innovationConsumption),
    };
    const investmentRate = clamp(
      state.depreciationRate + p.trendGrowth
        + 0.025 * (previous.u - p.initialUtilization)
        + 0.12 * (previous.afterTaxReturn - state.initialAfterTaxReturn)
        + 0.50 * (impulse - state.baselineImpulse),
      0,
      0.25,
    );
    desiredInvestment = Math.max(0, state.K * investmentRate);
    desiredGovernment = Math.max(0, (p.governmentSpending + 0.02 * p.redistributionReform) * previous.Y);
  }

  const desiredC = desiredConsumption.K + desiredConsumption.S + desiredConsumption.O;
  const D = Math.max(0, desiredC + desiredInvestment + desiredGovernment);
  const Y = Math.max(0, Math.min(Q, D));
  const rationing = D > 1e-10 ? Y / D : 0;
  const C = desiredC * rationing;
  const I = desiredInvestment * rationing;
  const G = desiredGovernment * rationing;
  const classConsumption = {
    K: desiredConsumption.K * rationing,
    S: desiredConsumption.S * rationing,
    O: desiredConsumption.O * rationing,
  };

  const requiredExpert = clamp(safeDiv(cap.hExpert * Y, state.augmentationExpert * state.hoursExpert), 0, state.lfExpert);
  const requiredGeneral = clamp(safeDiv(cap.hGeneral * Y, state.augmentationGeneral * state.hoursGeneral), 0, state.lfGeneral);
  let employedExpert;
  let employedGeneral;
  if (!previous) {
    employedExpert = state.lfExpert * (1 - p.initialUnemployment);
    employedGeneral = state.lfGeneral * (1 - p.initialUnemployment);
  } else {
    const targetExpert = clamp(requiredExpert / state.laborUtilizationTarget, 0, state.lfExpert);
    const targetGeneral = clamp(requiredGeneral / state.laborUtilizationTarget, 0, state.lfGeneral);
    employedExpert = clamp(Math.max(requiredExpert, previous.employedExpert + p.employmentAdjustment * (targetExpert - previous.employedExpert) * DT), 0, state.lfExpert);
    employedGeneral = clamp(Math.max(requiredGeneral, previous.employedGeneral + p.employmentAdjustment * (targetGeneral - previous.employedGeneral) * DT), 0, state.lfGeneral);
  }
  const unemploymentExpert = clamp(1 - safeDiv(employedExpert, state.lfExpert, 1), 0, 0.98);
  const unemploymentGeneral = clamp(1 - safeDiv(employedGeneral, state.lfGeneral, 1), 0, 0.98);
  const laborForce = state.lfExpert + state.lfGeneral;
  const unemployment = clamp(safeDiv(unemploymentExpert * state.lfExpert + unemploymentGeneral * state.lfGeneral, laborForce), 0, 0.98);
  const paidHours = employedExpert * state.hoursExpert + employedGeneral * state.hoursGeneral;
  const laborProductivity = safeDiv(Y, paidHours);

  const wageExpert = state.wageExpert * state.hoursExpert * employedExpert;
  const wageGeneral = state.wageGeneral * state.hoursGeneral * employedGeneral;
  const wages = { K: 0, S: wageExpert, O: wageGeneral };
  const property = Y - wageExpert - wageGeneral;
  const ownership = { K: state.ownerProperty, S: p.expertPropertyShare, O: 1 - state.ownerProperty - p.expertPropertyShare };
  const interest = p.realInterest * state.B;

  let rents = { ip: 0, energy: 0, resource: 0, total: 0 };
  if (property > 0) {
    const weights = {
      ip: 0.24 * (1 - p.competitionPolicy),
      energy: 0.05 * (1 + 2 * Math.max(0, safeDiv(D, cap.energy) - 1)),
      resource: 0.08 * (1 + 2 * Math.max(0, safeDiv(D, cap.resource) - 1)),
    };
    const weightSum = weights.ip + weights.energy + weights.resource;
    const weightScale = weightSum > 0.65 ? 0.65 / weightSum : 1;
    rents = {
      ip: property * weights.ip * weightScale,
      energy: property * weights.energy * weightScale,
      resource: property * weights.resource * weightScale,
      total: property * weightSum * weightScale,
    };
  }
  const productiveProfit = property - rents.total;
  const depreciation = state.depreciationRate * state.K;
  const creativeDestructionAmount = p.creativeDestruction * innovation.commercial * state.K;
  const grossReturn = safeDiv(productiveProfit, state.K);
  const netReturn = safeDiv(productiveProfit - depreciation, state.K);

  const rates = baseRates(p, state.taxScale, safeDiv(state.B, Y, state.B) - p.initialDebt);
  const effectiveRentTax = clamp(p.rentTax + 0.15 * p.redistributionReform, 0, 0.9);
  const population = { K: p.ownerPopulation, S: state.lfExpert, O: state.lfGeneral };
  const grossClass = {
    K: ownership.K * (property + interest),
    S: wageExpert + ownership.S * (property + interest),
    O: wageGeneral + ownership.O * (property + interest),
  };
  const taxable = Object.fromEntries(Object.entries(grossClass).map(([key, value]) => [key, Math.max(0, value)]));
  const incomeTax = { K: rates.K * taxable.K, S: rates.S * taxable.S, O: rates.O * taxable.O };
  const rentTax = {
    K: effectiveRentTax * ownership.K * rents.total,
    S: effectiveRentTax * ownership.S * rents.total,
    O: effectiveRentTax * ownership.O * rents.total,
  };
  const totalTransfers = Math.max(0,
    p.transferBase * Y
    + 0.04 * p.redistributionReform * Y
    + 0.20 * Math.max(0, unemployment - p.initialUnemployment) * Y);
  const transfers = { K: 0, S: 0.25 * totalTransfers, O: 0.75 * totalTransfers };
  const disposable = {
    K: grossClass.K - incomeTax.K - rentTax.K + transfers.K,
    S: grossClass.S - incomeTax.S - rentTax.S + transfers.S,
    O: grossClass.O - incomeTax.O - rentTax.O + transfers.O,
  };
  const tax = incomeTax.K + incomeTax.S + incomeTax.O + rentTax.K + rentTax.S + rentTax.O;
  const deficit = G + totalTransfers + interest - tax;
  const privateSaving = disposable.K + disposable.S + disposable.O - C;
  const perCapita = { K: safeDiv(disposable.K, population.K), S: safeDiv(disposable.S, population.S), O: safeDiv(disposable.O, population.O) };
  const afterTaxReturn = netReturn * (1 - rates.K);
  const outputInstant = previous ? safeDiv(Y, previous.Y, 1) - 1 : p.trendGrowth * DT;
  const productivityInstant = previous ? safeDiv(laborProductivity, previous.laborProductivity, 1) - 1 : p.trendGrowth * DT;
  const outputGrowth = previous ? previous.outputGrowth + 0.35 * (outputInstant / DT - previous.outputGrowth) : p.trendGrowth;
  const productivityGrowth = previous ? previous.productivityGrowth + 0.35 * (productivityInstant / DT - previous.productivityGrowth) : p.trendGrowth;

  return {
    t: state.t, Y, Q, D, C, I, G, u: safeDiv(Y, Q), bottleneck,
    capacities: { machine: cap.machine, expert: cap.expert, general: cap.general, energy: cap.energy, resource: cap.resource },
    A: state.A, adoption: state.adoption, automation: state.a, n: state.n,
    commercial: innovation.commercial, innovationNet: innovation.net, commercialization: innovation.commercialization,
    K: state.K, B: state.B, wealth: state.K + state.B,
    employedExpert, employedGeneral, requiredExpert, requiredGeneral,
    unemployment, unemploymentExpert, unemploymentGeneral,
    hoursExpert: state.hoursExpert, hoursGeneral: state.hoursGeneral,
    laborProductivity, outputGrowth, productivityGrowth,
    laborUtilization: safeDiv(requiredExpert + requiredGeneral, employedExpert + employedGeneral),
    wageExpert: state.wageExpert, wageGeneral: state.wageGeneral,
    annualWageExpert: state.wageExpert * state.hoursExpert,
    annualWageGeneral: state.wageGeneral * state.hoursGeneral,
    wageExpertTotal: wageExpert, wageGeneralTotal: wageGeneral,
    laborShare: safeDiv(wageExpert + wageGeneral, Y), property,
    rents, productiveProfit, depreciation, creativeDestructionAmount,
    grossReturn, netReturn, afterTaxReturn,
    ownership, population, disposable, classConsumption, perCapita,
    transfers: totalTransfers, tax, deficit, privateSaving,
    gini: groupedGini([population.K, population.S, population.O], [disposable.K, disposable.S, disposable.O]),
    ownerGeneralIncomeRatio: safeDiv(perCapita.K, perCapita.O),
    expertGeneralIncomeRatio: safeDiv(perCapita.S, perCapita.O),
    energyUse: cap.energyIntensity * Y, resourceUse: cap.resourceIntensity * Y,
    energyIntensity: cap.energyIntensity, resourceIntensity: cap.resourceIntensity,
    energySupply: state.energySupply, resourceSupply: state.resourceSupply,
    demandPressure: safeDiv(D, Q), unmetDemand: Math.max(0, D - Y),
    accountingResidual: Y - C - I - G,
    incomeResidual: Y - wageExpert - wageGeneral - property,
    savingResidual: privateSaving - I - deficit,
  };
}

export function initialize(input) {
  const p = { ...input };
  const errors = validateParams(p);
  if (errors.length) throw new Error(errors.join('；'));
  const Q = 1 / p.initialUtilization;
  const K = p.capitalOutputRatio;
  const B = p.initialDebt;
  const ownerPopulation = p.ownerPopulation;
  const lfExpert = p.expertPopulation;
  const lfGeneral = 1 - ownerPopulation - lfExpert;
  const adoption = p.adoptionInitial;
  const a = clamp(p.exposureInitial * adoption * 0.25, 0, p.automationCeiling);
  const n = 0.03;
  const machineCapacity = Q * 1.03;
  const humanCapacity = Q * 1.01;
  const energySupply = Q * 1.02;
  const resourceSupply = Q;
  const initial = {
    t: 0, A: 1, adoption, a, n, initialN: n, K, B,
    capitalProductivity: machineCapacity / K,
    augmentationExpert: 1, augmentationGeneral: 1,
    hoursExpert: 1, hoursGeneral: 1,
    lfExpert, lfGeneral, initialLfExpert: lfExpert,
    energySupply, resourceSupply, initialEnergySupply: energySupply,
    energySupply0: energySupply, resourceSupply0: resourceSupply,
    wageExpert: 1, wageGeneral: 1,
    wageGrowthExpert: p.trendGrowth * p.wagePassThrough,
    wageGrowthGeneral: p.trendGrowth * p.wagePassThrough,
    expertShare: safeDiv(lfExpert, lfExpert + lfGeneral),
    ownerProperty: p.ownerPropertyShare,
    depreciationRate: p.depreciationOutput / p.capitalOutputRatio,
  };
  const factors = taskFactors(initial, p);
  initial.hBaseExpert = safeDiv(lfExpert, humanCapacity) / factors.expert;
  initial.hBaseGeneral = safeDiv(lfGeneral, humanCapacity) / factors.general;

  const employedExpert = lfExpert * (1 - p.initialUnemployment);
  const employedGeneral = lfGeneral * (1 - p.initialUnemployment);
  const expertWageShare = safeDiv(p.wagePremium * employedExpert, p.wagePremium * employedExpert + employedGeneral);
  const wageExpertTotal = p.initialLaborShare * expertWageShare;
  const wageGeneralTotal = p.initialLaborShare - wageExpertTotal;
  initial.wageExpert = safeDiv(wageExpertTotal, employedExpert);
  initial.wageGeneral = safeDiv(wageGeneralTotal, employedGeneral);
  const initialRequired = safeDiv(1, humanCapacity) * (lfExpert + lfGeneral);
  initial.laborUtilizationTarget = safeDiv(initialRequired, employedExpert + employedGeneral);

  const property = 1 - p.initialLaborShare;
  const interest = p.realInterest * B;
  const rentTotal = property * (0.24 * (1 - p.competitionPolicy) + 0.05 + 0.08);
  const ownership = { K: p.ownerPropertyShare, S: p.expertPropertyShare, O: 1 - p.ownerPropertyShare - p.expertPropertyShare };
  const gross = {
    K: ownership.K * (property + interest),
    S: wageExpertTotal + ownership.S * (property + interest),
    O: wageGeneralTotal + ownership.O * (property + interest),
  };
  const targetDeficit = p.trendGrowth * B;
  const targetTax = p.governmentSpending + p.transferBase + interest - targetDeficit;
  const baseRentTax = p.rentTax * rentTotal;
  const baseTax = 0.45 * gross.K + 0.25 * gross.S + 0.21 * gross.O;
  initial.taxScale = clamp(safeDiv(targetTax - baseRentTax, baseTax, 1), 0.05, 3);
  const rates = baseRates(p, initial.taxScale, 0);
  const disposable = {
    K: gross.K - rates.K * Math.max(0, gross.K) - p.rentTax * ownership.K * rentTotal,
    S: gross.S - rates.S * Math.max(0, gross.S) - p.rentTax * ownership.S * rentTotal + 0.25 * p.transferBase,
    O: gross.O - rates.O * Math.max(0, gross.O) - p.rentTax * ownership.O * rentTotal + 0.75 * p.transferBase,
  };
  initial.initialDisposable = disposable;
  const targetConsumption = 1 - p.investmentOutput - p.governmentSpending;
  initial.generalMpc = clamp(safeDiv(targetConsumption - p.ownerMpc * disposable.K - p.expertMpc * disposable.S, disposable.O, 0.88), 0.05, 0.995);
  const innovation = innovationRate(initial, 1, p);
  initial.baselineImpulse = (1 - p.substitutionShare) * innovation.commercial;
  const productiveProfit = property - rentTotal;
  initial.initialAfterTaxReturn = safeDiv(productiveProfit - initial.depreciationRate * K, K) * (1 - rates.K);
  initial.initialWagePremium = p.wagePremium;
  initial.initialExpertShare = initial.expertShare;

  const record = computeRecord(initial, p);
  return { state: initial, record };
}

export function advance(previousState, previous, input) {
  const p = { ...input };
  const state = { ...previousState, t: previousState.t + DT };
  state.K = Math.max(0.05, previousState.K + (previous.I - previous.depreciation - previous.creativeDestructionAmount) * DT);
  state.B = previousState.B + previous.deficit * DT;
  state.A = logGrowth(previousState.A, p.aiGrowth, DT);
  state.adoption = 1 / (1 + (1 / previousState.adoption - 1) * Math.exp(-p.adoptionSpeed * DT));
  const automationTarget = p.automationCeiling * state.adoption
    * safeDiv(Math.pow(state.A, 1.4), Math.pow(state.A, 1.4) + Math.pow(2, 1.4));
  state.a = clamp(previousState.a + p.automationAdjustment * (automationTarget - previousState.a) * DT, 0, p.automationCeiling);
  state.n = clamp(previousState.n + previous.innovationNet * DT, 0, 0.8);
  state.energySupply = state.energySupply0 * Math.exp(p.energyGrowth * state.t);
  state.resourceSupply = state.resourceSupply0 * Math.exp(p.resourceGrowth * state.t);
  const effectiveAiGrowth = p.aiGrowth * state.adoption;
  state.capitalProductivity = logGrowth(previousState.capitalProductivity, 0.005 + 0.15 * effectiveAiGrowth, DT);
  state.augmentationExpert = logGrowth(previousState.augmentationExpert, 0.010 + 0.20 * effectiveAiGrowth, DT);
  state.augmentationGeneral = logGrowth(previousState.augmentationGeneral, 0.010 + 0.25 * effectiveAiGrowth, DT);

  for (const kind of ['Expert', 'General']) {
    const employmentRate = 1 - previous[`unemployment${kind}`];
    const targetLaborShare = clamp(p.initialLaborShare * Math.exp(0.15 * (p.laborStruggle - 0.30)), 0.35, 0.75);
    const shareCorrection = -0.25 * Math.log(clamp(previous.laborShare, 0.05, 1.5) / targetLaborShare);
    const wageTarget = p.wagePassThrough * previous.productivityGrowth
      + clamp(p.employmentSensitivity * (employmentRate - (1 - p.initialUnemployment)), -0.06, 0.06)
      + 0.015 * (p.laborStruggle - 0.30)
      + shareCorrection;
    const growthKey = `wageGrowth${kind}`;
    state[growthKey] = previousState[growthKey] + 0.5 * (wageTarget - previousState[growthKey]) * DT;
    state[growthKey] = clamp(state[growthKey], -0.10, 0.15);
    state[`wage${kind}`] = logGrowth(previousState[`wage${kind}`], state[growthKey], DT);
    const hoursGrowth = clamp(-p.worktimeResponse * p.laborStruggle * Math.max(0, previous.productivityGrowth - previous.outputGrowth), -0.04, 0.04);
    state[`hours${kind}`] = clamp(logGrowth(previousState[`hours${kind}`], hoursGrowth, DT), 0.30, 1.30);
  }

  const wageRatio = safeDiv(state.wageExpert, state.wageGeneral, p.wagePremium);
  const expertTarget = clamp(
    state.initialExpertShare
      + 0.20 * (safeDiv(previous.G, previous.Y) - p.governmentSpending)
      + 0.01 * Math.log(safeDiv(wageRatio, state.initialWagePremium, 1))
      - p.credentialRestriction,
    0.02,
    0.60,
  );
  state.expertShare = previousState.expertShare + p.expertTrainingSpeed * (expertTarget - previousState.expertShare) * DT;
  const nonOwnerPopulation = 1 - p.ownerPopulation;
  state.lfExpert = nonOwnerPopulation * state.expertShare;
  state.lfGeneral = nonOwnerPopulation - state.lfExpert;
  state.ownerProperty = clamp(previousState.ownerProperty - p.socialOwnership * DT, 0.05, 1 - p.expertPropertyShare);

  const record = computeRecord(state, p, previous);
  return { state, record };
}

export function simulate(params, years = 30) {
  let { state, record } = initialize(params);
  const history = [record];
  let stable = true;
  let issue = null;
  for (let i = 0; i < Math.round(years / DT); i += 1) {
    const next = advance(state, record, params);
    state = next.state;
    record = next.record;
    const values = [record.Y, record.Q, record.K, record.B, record.unemployment, record.laborShare, record.gini];
    if (values.some((value) => !Number.isFinite(value)) || record.Y > 1e8 || Math.abs(record.B) > 1e8) {
      stable = false;
      issue = `第 ${record.t.toFixed(2)} 年出现数值失稳，后续结果已停止。`;
      break;
    }
    history.push(record);
  }
  return { history, stable, issue, params: { ...params } };
}

export function uncertainty(params, years = 30, samples = 80, seed = 20261223) {
  let randomState = seed >>> 0;
  const random = () => {
    randomState = (1664525 * randomState + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  const normal = () => {
    const u = Math.max(1e-9, random());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
  };
  const runs = [];
  for (let i = 0; i < samples; i += 1) {
    const varied = {
      ...params,
      aiGrowth: clamp(params.aiGrowth * Math.exp(0.35 * normal()), 0, 0.30),
      adoptionSpeed: clamp(params.adoptionSpeed * Math.exp(0.25 * normal()), 0.02, 0.80),
      substitutionShare: clamp(params.substitutionShare + 0.08 * normal(), 0, 1),
      energyGrowth: clamp(params.energyGrowth + 0.005 * normal(), -0.05, 0.10),
      resourceGrowth: clamp(params.resourceGrowth + 0.005 * normal(), -0.05, 0.08),
    };
    runs.push(simulate(varied, years).history);
  }
  const length = Math.min(...runs.map((run) => run.length));
  const variables = ['Y', 'unemployment', 'laborShare', 'u'];
  const result = { t: runs[0].slice(0, length).map((row) => row.t) };
  for (const variable of variables) {
    result[variable] = Array.from({ length }, (_, index) => {
      const values = runs.map((run) => run[index][variable]).sort((a, b) => a - b);
      const pick = (q) => values[Math.min(values.length - 1, Math.floor(q * (values.length - 1)))];
      return { p10: pick(0.1), median: pick(0.5), p90: pick(0.9) };
    });
  }
  return result;
}
