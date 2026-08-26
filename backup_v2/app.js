/* ==========================================================================
   Estudo Central de Concreto - Motor de Cálculo e Interface (app.js)
   ========================================================================== */

// Helper para formatar números no estilo brasileiro
function formatBRL(value) {
  if (value === null || value === undefined || isNaN(value)) return "R$ 0,00";
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatFloat(value, decimals = 2) {
  if (value === null || value === undefined || isNaN(value)) return "0";
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
}

// Converte String ISO de mês (YYYY-MM) para Nome legível em Português
function formatMonthName(monthStr) {
  if (!monthStr) return "";
  const parts = monthStr.split('-');
  const date = new Date(parts[0], parts[1] - 1, 1);
  return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
             .replace('.', '')
             .replace(/^\w/, c => c.toUpperCase());
}

// Incrementa meses
function addMonths(monthStr, increment) {
  const parts = monthStr.split('-');
  const date = new Date(parts[0], parts[1] - 1, 1);
  date.setMonth(date.getMonth() + increment);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Converte minutos decimais para string HH:MM:SS
function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  const s = Math.round((minutes * 60) % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ESTADO GLOBAL DO APLICATIVO (Valores padrão da Planilha original)
const DEFAULT_STATE = {
  projeto: {
    nome: "REIDI",
    cidade: "",
    estado: "MG",
    reidi: true
  },
  
  // 1. Demanda
  traços: [
    { id: 1, concreto: "Concreto de 10 MPa", fck: 10, tipo: "Convencional", und: "m³", volume: 104.537, utilizacao: "Lastros e regularizações", obs: "" },
    { id: 2, concreto: "Concreto de 15 MPa", fck: 15, tipo: "Convencional", und: "m³", volume: 2183.289, utilizacao: "Envelopamentos e enchimentos", obs: "" },
    { id: 3, concreto: "Concreto de 20 MPa", fck: 20, tipo: "Convencional", und: "m³", volume: 25834.760, utilizacao: "Superestrutura / Fundações", obs: "" },
    { id: 4, concreto: "Concreto de 25 Mpa", fck: 20, tipo: "Convencional", und: "m³", volume: 3570.120, utilizacao: "Superestrutura", obs: "FCK real 20 MPa" },
    { id: 5, concreto: "Concreto de 30 MPa", fck: 30, tipo: "Convencional", und: "m³", volume: 43.512, utilizacao: "Estruturas especiais", obs: "" }
  ],
  
  // 2. Dosagens
  dosagens: {
    // Indexado por ID do traço
    1: { slump: 102, cimentoTipo: "CP V ARI RS", cimento: 190, silica: 0, areiaNat: 891, areiaArt: 0, brita0: 208, brita1: 831, asp: 0, ap: 1.615, aditivoExtra: 0, agua: 193, gelo: 0 },
    2: { slump: 102, cimentoTipo: "CP V ARI RS", cimento: 230, silica: 0, areiaNat: 854, areiaArt: 0, brita0: 208, brita1: 833, asp: 0, ap: 1.955, aditivoExtra: 0, agua: 193, gelo: 0 },
    3: { slump: 102, cimentoTipo: "CP V ARI RS", cimento: 300, silica: 0, areiaNat: 790, areiaArt: 0, brita0: 209, brita1: 837, asp: 0, ap: 2.550, aditivoExtra: 0, agua: 193, gelo: 0 },
    4: { slump: 102, cimentoTipo: "CP V ARI RS", cimento: 325, silica: 0, areiaNat: 766, areiaArt: 0, brita0: 210, brita1: 839, asp: 0, ap: 2.765, aditivoExtra: 0, agua: 193, gelo: 0 },
    5: { slump: 102, cimentoTipo: "CP V ARI RS", cimento: 350, silica: 0, areiaNat: 743, areiaArt: 0, brita0: 210, brita1: 840, asp: 0, ap: 2.975, aditivoExtra: 0, agua: 193, gelo: 0 }
  },
  
  // 3. Histograma
  histConfig: {
    startDate: "2023-06",
    workingDays: 22,
    dailyHours: 7,
    plantEff: 0.7,
    btEff: 0.85,
    dmt: 15,
    btVolume: 6,
    
    // Tempos em minutos
    tEspera: 3,
    tCarga: 10,
    tMistura: 5,
    tDescarga: 50,
    tRepos: 2
  },
  
  // Volume mensal por traço (18 colunas)
  volumesMensais: {
    // Array com 18 valores para cada ID de traço
    1: [0, 0, 0, 0, 11.305, 14.433, 4.015, 0.114, 0, 0, 5.646, 34.334, 24.433, 10.257, 0, 0, 0, 0],
    2: [500, 0, 24.343, 0, 67.226, 124.145, 96.181, 30.790, 30.790, 30.790, 151.878, 486.614, 400.691, 239.839, 0, 0, 0, 0],
    3: [200, 1000, 1661.434, 3707, 3707, 3707, 1518.883, 198.566, 198.566, 198.566, 111.924, 799.823, 4413, 4413, 0, 0, 0, 0],
    4: [0, 450, 0, 0, 457.739, 419.366, 0, 0, 0, 0, 219.728, 892, 892, 239.287, 0, 0, 0, 0],
    5: [0, 0, 0, 0, 0, 0.228, 7.554, 8.085, 0, 0, 2.072, 5.830, 6.225, 13.518, 0, 0, 0, 0]
  },
  
  // 4. Insumos - Preços de Compra dos Materiais
  precosInsumos: {
    cimento: 677.00,        // R$/ton
    areiaNat: 163.33,       // R$/ton (baseado em 245 R$/m³ dividido por 1.5 densidade)
    areiaArt: 0.00,         // R$/ton
    brita0: 111.36,         // R$/ton (baseado em 155.9 R$/m³ dividido por 1.4)
    brita1: 111.36,         // R$/ton (baseado em 155.9 R$/m³ dividido por 1.4)
    asp: 0.00,              // R$/L
    ap: 4.56,               // R$/L (Polifuncional)
    aditivoExtra: 0.00,     // R$/L
    silica: 0.00,           // R$/kg
    gelo: 0.00,             // R$/kg
    agua: 0.01              // R$/L
  },
  
  // 5. Premissas - Mão de Obra (Taxas de Salário Mensal)
  salariosMO: {
    operadorCentral: 6835.40, // Baseado em 31.07 R$/h * 220h
    operadorBetoneira: 6835.40,
    operadorPa: 8459.00,      // Baseado em 38.45 R$/h * 220h
    operadorBomba: 6835.40,
    ajudanteCentral: 3784.00,  // Baseado em 17.20 R$/h * 220h
    ajudanteBomba: 3784.00,
    encarregado: 12870.00,    // Baseado em 58.50 R$/h * 220h
    mochila: 3630.00          // Custos indiretos por trabalhador
  },
  
  // Premissas - Mobilização de Equipamentos
  mobilizacao: {
    central: { origem: "Vespasiano", dmt: 657, qty: 1, tipo: "B2 - Cavalo 6x4", precoUnt: 9341.28 },
    silo: { origem: "", dmt: 0, qty: 1, tipo: "B6 - Pracha hidráulica 3 eixos", precoUnt: 7570.59 },
    betoneira: { origem: "Goiânia", dmt: 511, qty: 1, tipo: "B5 - Pracha hidráulica 2 eixos", precoUnt: 2810.50 }, // precoUnt = 5.5 * DMT
    pa: { origem: "Região", dmt: 300, qty: 1, tipo: "B5 - Pracha hidráulica 2 eixos", precoUnt: 7548.78 },
    gerador: { origem: "Região", dmt: 300, qty: 1, tipo: "A7 - Carga seca 2 eixos", precoUnt: 4925.61 },
    bomba: { origem: "", dmt: 0, qty: 1, tipo: "B6 - Pracha hidráulica 3 eixos", precoUnt: 0.00 }
  },
  
  // 6. Composição Central - Locações Mensais
  locacaoMensal: {
    central: 60000.00,
    betoneira: 27500.00,
    pa: 25000.00,
    gerador: 8200.00
  }
};

let state = JSON.parse(JSON.stringify(DEFAULT_STATE));
let charts = {};

// Coeficientes F fixos de perdas para Insumos
const COEF_PERDAS = {
  cimento: 1.03,
  areiaNat: 1.05,
  areiaArt: 1.05,
  brita0: 1.05,
  brita1: 1.05,
  asp: 1.03,
  ap: 1.03,
  aditivoExtra: 1.03,
  silica: 1.03,
  gelo: 1.10,
  agua: 1.10
};

// Alíquotas de desconto fiscal REIDI
const REDUCOES_REIDI = {
  cimento: 0.0925,       // 9.25%
  areiaNat: 0.0000,      // 0.00% (areia natural é isenta de crédito tributário na planilha)
  areiaArt: 0.0365,
  brita0: 0.0365,
  brita1: 0.0365,
  asp: 0.0925,
  ap: 0.0925,
  aditivoExtra: 0.0925,
  silica: 0.0365,
  gelo: 0.00,
  agua: 0.00
};

// Objeto de Resultados de Cálculo
let calcResults = {};

// ==========================================================================
// MOTOR DE CÁLCULO PRINCIPAL (Recalcula todo o modelo com base no estado)
// ==========================================================================
function calculateModel() {
  const results = {
    months: [],
    monthlyTotals: [],
    monthlyLogistics: [],
    insumosPorTracao: {},
    insumosConsolidados: {
      cimento: { qty: 0, cost: 0, costReidi: 0 },
      areiaNat: { qty: 0, cost: 0, costReidi: 0 },
      areiaArt: { qty: 0, cost: 0, costReidi: 0 },
      brita0: { qty: 0, cost: 0, costReidi: 0 },
      brita1: { qty: 0, cost: 0, costReidi: 0 },
      asp: { qty: 0, cost: 0, costReidi: 0 },
      ap: { qty: 0, cost: 0, costReidi: 0 },
      aditivoExtra: { qty: 0, cost: 0, costReidi: 0 },
      silica: { qty: 0, cost: 0, costReidi: 0 },
      gelo: { qty: 0, cost: 0, costReidi: 0 },
      agua: { qty: 0, cost: 0, costReidi: 0 }
    },
    premissasDiesel: {
      betoneira: { hoursTotal: 0, consumption: 0 },
      pa: { hoursTotal: 0, consumption: 0 },
      bomba: { hoursTotal: 0, consumption: 0 },
      gerador: { hoursTotal: 0, consumption: 0 },
      totalLiters: 0,
      totalCost: 0
    },
    composicaoOverhead: [],
    diluicaoTracoes: {},
    resumoFinal: []
  };

  // 18 Meses do Cabeçalho
  for (let m = 0; m < 18; m++) {
    results.months.push(addMonths(state.histConfig.startDate, m));
  }

  // --- CÁLCULOS LOGÍSTICOS GERAIS ---
  const dmt = state.histConfig.dmt;
  // Tempo de percurso em minutos:
  // Ida = (DMT / 30 km/h) * 60 minutos
  const tIdaMin = (dmt / 30) * 60;
  // Volta = (DMT / 40 km/h) * 60 minutos
  const tVoltaMin = (dmt / 40) * 60;
  
  const totalCycleMin = state.histConfig.tEspera + state.histConfig.tCarga + state.histConfig.tMistura + tIdaMin + state.histConfig.tDescarga + tVoltaMin + state.histConfig.tRepos;
  const totalCycleDays = totalCycleMin / (24 * 60);
  
  // Viagens por BT por dia = floor( 8 / (ciclo_total_min / 60) )
  const tripsPerBtDay = Math.floor(8 / (totalCycleMin / 60));
  const volPerBtDay = tripsPerBtDay * state.histConfig.btVolume;

  results.btIdaTime = formatDuration(tIdaMin);
  results.btVoltaTime = formatDuration(tVoltaMin);
  results.btTotalCycleTime = formatDuration(totalCycleMin);
  results.tripsPerBtDay = tripsPerBtDay;
  results.volPerBtDay = volPerBtDay;

  // --- HISTOGRAMA MENSAL ---
  let peakMixers = 0;
  let peakLoaders = 0;
  let peakGenerators = 0;
  let peakPumps = 0;
  
  let totalMixerMonths = 0;
  let totalLoaderMonths = 0;
  let totalGeneratorMonths = 0;
  let totalPumpMonths = 0;
  
  let totalOpCentralMonths = 0;
  let totalOpBtMonths = 0;
  let totalOpPaMonths = 0;
  let totalOpBombaMonths = 0;
  let totalAjudCentralMonths = 0;
  let totalAjudBombaMonths = 0;
  let totalEncarregadoMonths = 0;
  let totalMochilaMonths = 0;

  for (let m = 0; m < 18; m++) {
    let mVolume = 0;
    state.traços.forEach(t => {
      const volArr = state.volumesMensais[t.id] || Array(18).fill(0);
      mVolume += (volArr[m] || 0);
    });
    
    const mDailyVol = mVolume / state.histConfig.workingDays;
    const mHourlyVolEfect = mDailyVol / state.histConfig.dailyHours;
    const mHourlyVolNominal = mHourlyVolEfect / state.histConfig.plantEff;

    // Equipamentos
    const plantActive = mVolume > 0 ? 1 : 0;
    
    // Betoneiras reais: se volume > 0, arredonda( teorico / btEff ). Se teorico <= 1, vira 2.
    let btQty = 0;
    if (mVolume > 0) {
      let theoreticMixers = Math.ceil(mDailyVol / volPerBtDay);
      if (theoreticMixers <= 1) theoreticMixers = 2;
      btQty = Math.ceil(theoreticMixers / state.histConfig.btEff);
    }
    
    const paQty = plantActive;
    const gerQty = plantActive;
    const bombaQty = 0; // Conforme modelo da planilha original

    peakMixers = Math.max(peakMixers, btQty);
    peakLoaders = Math.max(peakLoaders, paQty);
    peakGenerators = Math.max(peakGenerators, gerQty);
    peakPumps = Math.max(peakPumps, bombaQty);

    totalMixerMonths += btQty;
    totalLoaderMonths += paQty;
    totalGeneratorMonths += gerQty;
    totalPumpMonths += bombaQty;

    // Mão de Obra
    const opCentral = plantActive;
    const opBt = btQty;
    const opPa = paQty;
    const opBomba = bombaQty;
    const ajudCentral = opCentral * 3;
    const ajudBomba = opBomba * 2;
    const encarregado = 0;
    const moTotal = opCentral + opBt + opPa + opBomba + ajudCentral + ajudBomba + encarregado;

    totalOpCentralMonths += opCentral;
    totalOpBtMonths += opBt;
    totalOpPaMonths += opPa;
    totalOpBombaMonths += opBomba;
    totalAjudCentralMonths += ajudCentral;
    totalAjudBombaMonths += ajudBomba;
    totalEncarregadoMonths += encarregado;
    totalMochilaMonths += moTotal;

    results.monthlyTotals.push({
      monthName: results.months[m],
      volume: mVolume,
      dailyVol: mDailyVol,
      hourlyVolEfect: mHourlyVolEfect,
      hourlyVolNominal: mHourlyVolNominal
    });

    results.monthlyLogistics.push({
      plantQty: plantActive,
      btQty: btQty,
      paQty: paQty,
      gerQty: gerQty,
      bombaQty: bombaQty,
      opCentral: opCentral,
      opBt: opBt,
      opPa: opPa,
      opBomba: opBomba,
      ajudCentral: ajudCentral,
      ajudBomba: ajudBomba,
      encarregado: encarregado,
      moTotal: moTotal
    });
  }

  results.totalsLogistics = {
    plantMonths: totalLoaderMonths, // Central segue a pá carregadeira no volume > 0
    mixerMonths: totalMixerMonths,
    loaderMonths: totalLoaderMonths,
    generatorMonths: totalGeneratorMonths,
    pumpMonths: totalPumpMonths,
    opCentralMonths: totalOpCentralMonths,
    opBtMonths: totalOpBtMonths,
    opPaMonths: totalOpPaMonths,
    opBombaMonths: totalOpBombaMonths,
    ajudCentralMonths: totalAjudCentralMonths,
    ajudBombaMonths: totalAjudBombaMonths,
    encarregadoMonths: totalEncarregadoMonths,
    moTotalMonths: totalMochilaMonths,
    
    // Picos para Mob/Desmob
    peakMixers,
    peakLoaders,
    peakGenerators,
    peakPumps,
    peakCentral: 1 // Sempre 1 central no pico
  };

  // --- CÁLCULO DE DIESEL DA OPERAÇÃO ---
  // Tabela 1: Consumo com base em locação-meses
  const workingDays = state.histConfig.workingDays;
  const eqDailyHours = state.premissas.eqDailyHours || 6; // h/dia de trabalho
  
  // Betoneira
  const btHoursTotal = eqDailyHours * workingDays * totalMixerMonths;
  const btCons = btHoursTotal * state.premissas.conDieselBt;
  
  // Pá Carregadeira (Horas/dia = 80% do tempo base de 6 horas = 4.8)
  const paDailyHours = eqDailyHours * 0.8;
  const paHoursTotal = paDailyHours * workingDays * totalLoaderMonths;
  const paCons = paHoursTotal * state.premissas.conDieselPa;
  
  // Bomba
  const bombaHoursTotal = eqDailyHours * workingDays * totalPumpMonths;
  const bombaCons = bombaHoursTotal * state.premissas.conDieselBomba;
  
  // Gerador (Horas/dia = Horas Central/dia = 7h)
  const gerDailyHours = state.histConfig.dailyHours;
  const gerHoursTotal = gerDailyHours * workingDays * totalGeneratorMonths;
  const gerCons = gerHoursTotal * state.premissas.conDieselGer;

  const totalDieselLiters = btCons + paCons + bombaCons + gerCons;
  const totalDieselCost = totalDieselLiters * state.premissas.dieselPrice;

  results.premissasDiesel = {
    betoneira: { rate: state.premissas.conDieselBt, hDia: eqDailyHours, unitMonths: totalMixerMonths, hMes: eqDailyHours * workingDays, hoursTotal: btHoursTotal, consumption: btCons },
    pa: { rate: state.premissas.conDieselPa, hDia: paDailyHours, unitMonths: totalLoaderMonths, hMes: paDailyHours * workingDays, hoursTotal: paHoursTotal, consumption: paCons },
    bomba: { rate: state.premissas.conDieselBomba, hDia: eqDailyHours, unitMonths: totalPumpMonths, hMes: eqDailyHours * workingDays, hoursTotal: bombaHoursTotal, consumption: bombaCons },
    gerador: { rate: state.premissas.conDieselGer, hDia: gerDailyHours, unitMonths: totalGeneratorMonths, hMes: gerDailyHours * workingDays, hoursTotal: gerHoursTotal, consumption: gerCons },
    totalLiters: totalDieselLiters,
    totalCost: totalDieselCost
  };

  // --- CÁLCULO DOS INSUMOS POR TRAÇO E CONSOLIDADO ---
  let grandTotalConcreteVol = 0;
  state.traços.forEach(t => {
    grandTotalConcreteVol += t.volume;
  });

  state.traços.forEach(t => {
    const dos = state.dosagens[t.id];
    if (!dos) return;

    // Calcular relação A/C
    const cementDensity = 3.1;
    const silicaDensity = 2.2;
    const acDenom = ((dos.cimento / cementDensity) + (dos.silica / silicaDensity)) * cementDensity;
    const acRatio = acDenom > 0 ? (dos.agua + dos.gelo) / acDenom : 0;
    
    // Insumos detalhados
    const materials = [
      { key: "cimento", name: "Cimento", und: "ton", consumption: dos.cimento / 1000 },
      { key: "areiaNat", name: "Areia Natural", und: "ton", consumption: dos.areiaNat / 1000 },
      { key: "areiaArt", name: "Areia Artificial", und: "ton", consumption: dos.areiaArt / 1000 },
      { key: "brita0", name: "Brita 0", und: "ton", consumption: dos.brita0 / 1000 },
      { key: "brita1", name: "Brita 1", und: "ton", consumption: dos.brita1 / 1000 },
      { key: "asp", name: "Superplastificante", und: "l", consumption: dos.asp },
      { key: "ap", name: "Polifuncional", und: "l", consumption: dos.ap },
      { key: "aditivoExtra", name: "Aditivo Extra", und: "l", consumption: dos.aditivoExtra },
      { key: "silica", name: "Sílica", und: "kg", consumption: dos.silica },
      { key: "gelo", name: "Gelo", und: "kg", consumption: dos.gelo },
      { key: "agua", name: "Água", und: "l", consumption: dos.agua }
    ];

    let totalTracaoPerM3 = 0;
    let totalTracaoPerM3Reidi = 0;
    
    const matDetails = [];

    materials.forEach(m => {
      const k = COEF_PERDAS[m.key];
      const consPerda = m.consumption * k;
      const totalQty = t.volume * consPerda;
      const unitPrice = state.precosInsumos[m.key];
      const costPerM3 = consPerda * unitPrice;
      
      const red = REDUCOES_REIDI[m.key];
      const unitPriceReidi = unitPrice * (1 - red);
      const costPerM3Reidi = consPerda * unitPriceReidi;

      totalTracaoPerM3 += costPerM3;
      totalTracaoPerM3Reidi += costPerM3Reidi;

      matDetails.push({
        key: m.key,
        name: m.name,
        und: m.und,
        consM3: m.consumption,
        k: k,
        consPerda: consPerda,
        totalQty: totalQty,
        unitPrice: unitPrice,
        costPerM3: costPerM3,
        unitPriceReidi: unitPriceReidi,
        costPerM3Reidi: costPerM3Reidi
      });

      // Acumula no consolidado
      results.insumosConsolidados[m.key].qty += totalQty;
    });

    results.insumosPorTracao[t.id] = {
      concreto: t.concreto,
      acRatio: acRatio,
      totalPerM3: totalTracaoPerM3,
      totalPerM3Reidi: totalTracaoPerM3Reidi,
      materials: matDetails
    };
  });

  // Consolidar compras e custos de materiais
  let grandTotalMatCost = 0;
  let grandTotalMatCostReidi = 0;

  Object.keys(results.insumosConsolidados).forEach(key => {
    const item = results.insumosConsolidados[key];
    const unitPrice = state.precosInsumos[key];
    const red = REDUCOES_REIDI[key];
    const unitPriceReidi = unitPrice * (1 - red);

    item.cost = item.qty * unitPrice;
    item.costReidi = item.qty * unitPriceReidi;

    grandTotalMatCost += item.cost;
    grandTotalMatCostReidi += item.costReidi;
  });

  results.grandTotalMatCost = grandTotalMatCost;
  results.grandTotalMatCostReidi = grandTotalMatCostReidi;

  // --- DIESEL MÉTODO 2: BASEADO NO VOLUME REAL E VIAGENS ---
  const btCap = state.histConfig.btVolume || 6;
  const totalBtTrips = btCap > 0 ? grandTotalConcreteVol / btCap : 0;
  
  // Viagem betoneiras:
  const cycleTimeHours = totalCycleMin / 60;
  const btHoursM2 = totalBtTrips * cycleTimeHours;
  const btHoursLossM2 = btHoursM2 * 1.15; // 15% perda operacional
  const btConsM2 = btHoursLossM2 * state.premissas.conDieselBt;
  
  // Gerador e Loader:
  // Produção média horária efetiva: média de m³ central/hora efetivo para meses com volume
  const activeMonthsList = results.monthlyTotals.filter(m => m.volume > 0);
  const avgProdHour = activeMonthsList.length > 0 ? activeMonthsList.reduce((acc, m) => acc + m.hourlyVolEfect, 0) / activeMonthsList.length : 14.719;
  
  const loaderHoursM2 = avgProdHour > 0 ? grandTotalConcreteVol / avgProdHour : 0;
  const loaderConsM2 = loaderHoursM2 * state.premissas.conDieselPa; // 0% perda
  
  const gerHoursM2 = avgProdHour > 0 ? grandTotalConcreteVol / avgProdHour : 0;
  const gerHoursLossM2 = gerHoursM2 * 1.15; // 15% perda
  const gerConsM2 = gerHoursLossM2 * state.premissas.conDieselGer;

  const totalDieselLitersM2 = btConsM2 + loaderConsM2 + gerConsM2;

  results.dieselM2 = {
    betoneira: {
      rate: state.premissas.conDieselBt,
      trips: totalBtTrips,
      loss: 0.15,
      cycleHours: cycleTimeHours,
      hoursLoss: btHoursLossM2,
      consumption: btConsM2
    },
    gerador: {
      rate: state.premissas.conDieselGer,
      avgProd: avgProdHour,
      loss: 0.15,
      hours: gerHoursM2,
      hoursLoss: gerHoursLossM2,
      consumption: gerConsM2
    },
    pa: {
      rate: state.premissas.conDieselPa,
      avgProd: avgProdHour,
      loss: 0.00,
      hours: loaderHoursM2,
      hoursLoss: loaderHoursM2,
      consumption: loaderConsM2
    },
    totalLiters: totalDieselLitersM2
  };

  // --- CUSTOS DE MOBILIZAÇÃO E DESMOBILIZAÇÃO ---
  // 1. Para Composição Central (Overhead) - Mantém a duplicação por 2 (Ida e Volta)
  const mobCosts = {};
  Object.keys(state.mobilizacao).forEach(key => {
    const item = state.mobilizacao[key];
    let qtyMob = 0;
    if (key === "central") {
      qtyMob = results.totalsLogistics.peakCentral * 2; // Ida e Volta
    } else if (key === "silo") {
      qtyMob = 2; // 2 viagens
    } else if (key === "betoneira") {
      qtyMob = results.totalsLogistics.peakMixers * 2;
    } else if (key === "pa") {
      qtyMob = results.totalsLogistics.peakLoaders * 2;
    } else if (key === "gerador") {
      qtyMob = results.totalsLogistics.peakGenerators * 2;
    } else if (key === "bomba") {
      qtyMob = results.totalsLogistics.peakPumps * 2;
    }

    mobCosts[key] = {
      qty: qtyMob,
      precoUnt: item.precoUnt,
      total: qtyMob * item.precoUnt
    };
  });

  // 2. Para a aba Premissas - Quantidade de Equipamentos (sem multiplicar por 2)
  const mobCostsPremissas = {};
  let totalMobCostPremissas = 0;

  Object.keys(state.mobilizacao).forEach(key => {
    const item = state.mobilizacao[key];
    let qtyPrem = 1; // A quantidade de equipamentos nesta tabela é mantida em 1 para todos os itens conforme a planilha original

    const totalItemPrem = qtyPrem * item.precoUnt;
    totalMobCostPremissas += totalItemPrem;

    mobCostsPremissas[key] = {
      qty: qtyPrem,
      precoUnt: item.precoUnt,
      total: totalItemPrem
    };
  });

  results.mobCostsDetail = mobCostsPremissas; // exibido na aba Premissas
  results.totalMobCost = totalMobCostPremissas; // total exibido na aba Premissas

  // --- CUSTO OPERACIONAL DA CENTRAL (OVERHEAD) ---
  // Itens: Locação de equipamentos, Mão de Obra, Insumos Extras (Água Betoneira, Diesel)
  const opCentralMonths = results.totalsLogistics.opCentralMonths;
  const mixerMonths = results.totalsLogistics.mixerMonths;
  const loaderMonths = results.totalsLogistics.loaderMonths;
  const generatorMonths = results.totalsLogistics.generatorMonths;
  const pumpMonths = results.totalsLogistics.pumpMonths;

  const mCentralLoc = state.locacaoMensal.central * totalLoaderMonths; // Usa meses de central (iguais a loader)
  const mBtLoc = state.locacaoMensal.betoneira * mixerMonths;
  const mPaLoc = state.locacaoMensal.pa * loaderMonths;
  const mGerLoc = state.locacaoMensal.gerador * generatorMonths;
  
  // Mão de Obra total
  const moCentralCost = state.salariosMO.operadorCentral * results.totalsLogistics.opCentralMonths;
  const moBtCost = state.salariosMO.operadorBetoneira * results.totalsLogistics.opBtMonths;
  const moPaCost = state.salariosMO.operadorPa * results.totalsLogistics.opPaMonths;
  const moBombaCost = state.salariosMO.operadorBomba * results.totalsLogistics.opBombaMonths;
  const moAjudCentralCost = state.salariosMO.ajudanteCentral * results.totalsLogistics.ajudCentralMonths;
  const moAjudBombaCost = state.salariosMO.ajudanteBomba * results.totalsLogistics.ajudBombaMonths;
  const moEncarregadoCost = state.salariosMO.encarregado * results.totalsLogistics.encarregadoMonths;
  const moMochilaCost = state.salariosMO.mochila * results.totalsLogistics.moTotalMonths;
  
  const totalMOCost = moCentralCost + moBtCost + moPaCost + moBombaCost + moAjudCentralCost + moAjudBombaCost + moEncarregadoCost + moMochilaCost;

  // Insumos Extras
  // Água de lavagem = 110 L / m³ * total_concrete_vol * agua_custo_m3 (agua_custo_L * 1000)
  const totalConcreteVolume = grandTotalConcreteVol;
  const waterWashQty = (110 / 1000) * totalConcreteVolume; // m³ de água
  const waterWashCost = waterWashQty * (state.precosInsumos.agua * 1000); // 10 R$ por m³ se água for 0.01 R$/L

  const dieselCost = totalDieselCost;

  // Consolidação de Itens de Custos Diluídos
  const overheadItems = [
    // 1. Equipamentos Locações & Mob
    { id: "1.1", desc: "Central de Concreto", und: "Unt*Mês", qty: totalLoaderMonths, unit: state.locacaoMensal.central, cat: "Equipamento" },
    { id: "1.3", desc: "Mob e desmob da Central", und: "VB", qty: mobCosts.central.qty, unit: mobCosts.central.precoUnt + mobCosts.silo.precoUnt, cat: "Equipamento" }, // Central + Silo
    { id: "1.4", desc: "Obras civis", und: "VB", qty: 1, unit: state.premissas.ocCentralFixa, cat: "Equipamento" },
    { id: "1.6", desc: "Betoneiras", und: "Unt*Mês", qty: mixerMonths, unit: state.locacaoMensal.betoneira, cat: "Equipamento" },
    { id: "1.7", desc: "Mob e desmob da betoneiras", und: "VB", qty: mobCosts.betoneira.qty, unit: mobCosts.betoneira.precoUnt, cat: "Equipamento" },
    { id: "1.8", desc: "Pá carregadeira", und: "Unt*Mês", qty: loaderMonths, unit: state.locacaoMensal.pa, cat: "Equipamento" },
    { id: "1.9", desc: "Mob e desmob da Pá carregadeira", und: "VB", qty: mobCosts.pa.qty, unit: mobCosts.pa.precoUnt, cat: "Equipamento" },
    { id: "1.10", desc: "Bomba Lança", und: "Unt*Mês", qty: pumpMonths, unit: 0.00, cat: "Equipamento" },
    { id: "1.11", desc: "Mob e desmob bombas", und: "VB", qty: mobCosts.bomba.qty, unit: mobCosts.bomba.precoUnt, cat: "Equipamento" },
    { id: "1.12", desc: "Gerador de 200 KVA", und: "Unt*Mês", qty: generatorMonths, unit: state.locacaoMensal.gerador, cat: "Equipamento" },
    { id: "1.13", desc: "Mob e desmob do gerador", und: "VB", qty: mobCosts.gerador.qty, unit: mobCosts.gerador.precoUnt, cat: "Equipamento" },

    // 2. Mão de Obra
    { id: "2.1", desc: "Operador de Central", und: "Unt*Mês", qty: results.totalsLogistics.opCentralMonths, unit: state.salariosMO.operadorCentral, cat: "Mão de Obra" },
    { id: "2.2", desc: "Operador de Betoneira", und: "Unt*Mês", qty: results.totalsLogistics.opBtMonths, unit: state.salariosMO.operadorBetoneira, cat: "Mão de Obra" },
    { id: "2.3", desc: "Operador da Pá Carregadeira", und: "Unt*Mês", qty: results.totalsLogistics.opPaMonths, unit: state.salariosMO.operadorPa, cat: "Mão de Obra" },
    { id: "2.4", desc: "Operador da Bomba", und: "Unt*Mês", qty: results.totalsLogistics.opBombaMonths, unit: state.salariosMO.operadorBomba, cat: "Mão de Obra" },
    { id: "2.5", desc: "Ajudantes Central", und: "Unt*Mês", qty: results.totalsLogistics.ajudCentralMonths, unit: state.salariosMO.ajudanteCentral, cat: "Mão de Obra" },
    { id: "2.6", desc: "Ajudante de Bomba", und: "Unt*Mês", qty: results.totalsLogistics.ajudBombaMonths, unit: state.salariosMO.ajudanteBomba, cat: "Mão de Obra" },
    { id: "2.7", desc: "Encarregado", und: "Unt*Mês", qty: results.totalsLogistics.encarregadoMonths, unit: state.salariosMO.encarregado, cat: "Mão de Obra" },
    { id: "2.8", desc: "Mochila", und: "Unt*Mês", qty: results.totalsLogistics.moTotalMonths, unit: state.salariosMO.mochila, cat: "Mão de Obra" },

    // 3. Extras
    { id: "3.1", desc: "Agua para lavagem da betoneira", und: "m³", qty: waterWashQty, unit: state.precosInsumos.agua * 1000, cat: "Diesel/Extras" },
    { id: "3.2", desc: "Diesel", und: "l", qty: totalDieselLiters, unit: state.precosInsumos.diesel || state.premissas.dieselPrice, cat: "Diesel/Extras" }
  ];

  let totalOverhead = 0;
  overheadItems.forEach(item => {
    item.total = item.qty * item.unit;
    item.totalReidi = item.total; // Equipamentos, MO e Extras não têm diferenciação REIDI
    totalOverhead += item.total;
  });

  results.totalOverhead = totalOverhead;
  results.overheadItems = overheadItems;

  // Amortecimento operacional por m³
  const overheadPerM3 = totalConcreteVolume > 0 ? totalOverhead / totalConcreteVolume : 0;
  results.overheadPerM3 = overheadPerM3;

  // --- DILUIÇÃO E CUSTO UNITÁRIO FINAL POR TRAÇO ---
  let grandTotalCostNoReidi = 0;
  let grandTotalCostReidi = 0;

  state.traços.forEach(t => {
    const matInfo = results.insumosPorTracao[t.id];
    
    // Diluição final
    const finalUnitCost = matInfo.totalPerM3 + overheadPerM3;
    const finalUnitCostReidi = matInfo.totalPerM3Reidi + overheadPerM3;
    
    const finalTotalCost = finalUnitCost * t.volume;
    const finalTotalCostReidi = finalUnitCostReidi * t.volume;
    
    grandTotalCostNoReidi += finalTotalCost;
    grandTotalCostReidi += finalTotalCostReidi;

    results.diluicaoTracoes[t.id] = {
      concreto: t.concreto,
      volume: t.volume,
      matUnitCost: matInfo.totalPerM3,
      matUnitCostReidi: matInfo.totalPerM3Reidi,
      overheadM3: overheadPerM3,
      finalUnitCost: finalUnitCost,
      finalUnitCostReidi: finalUnitCostReidi,
      finalTotalCost: finalTotalCost,
      finalTotalCostReidi: finalTotalCostReidi
    };
  });

  results.grandTotalCostNoReidi = grandTotalCostNoReidi;
  results.grandTotalCostReidi = grandTotalCostReidi;
  results.totalSavings = grandTotalCostNoReidi - grandTotalCostReidi;
  results.savingPercent = grandTotalCostNoReidi > 0 ? (results.totalSavings / grandTotalCostNoReidi) * 100 : 0;
  results.grandTotalConcreteVol = totalConcreteVolume;
  results.avgCostPerM3Reidi = totalConcreteVolume > 0 ? grandTotalCostReidi / totalConcreteVolume : 0;
  results.avgCostPerM3NoReidi = totalConcreteVolume > 0 ? grandTotalCostNoReidi / totalConcreteVolume : 0;

  calcResults = results;
}

// ==========================================================================
// RENDERIZADOR DE INTERFACE E ENLACE DE DADOS (DOM Binding)
// ==========================================================================
function renderAll() {
  // Recalcular o modelo com base no estado atual
  calculateModel();

  // Atualizar cabeçalho superior e KPIs rápidos
  document.getElementById("display-project-name").textContent = state.projeto.nome;
  document.getElementById("display-location").textContent = `${state.projeto.cidade || "(Cidade)"} / ${state.projeto.estado}`;
  
  const reidiBadge = document.getElementById("display-reidi-badge");
  if (state.projeto.reidi) {
    reidiBadge.className = "project-badge-reidi";
    reidiBadge.textContent = "Com REIDI";
  } else {
    reidiBadge.className = "project-badge-no-reidi";
    reidiBadge.textContent = "Sem REIDI";
  }

  document.getElementById("kpi-top-volume").textContent = `${formatFloat(calcResults.grandTotalConcreteVol, 2)} m³`;
  document.getElementById("kpi-top-cost").textContent = formatBRL(state.projeto.reidi ? calcResults.grandTotalCostReidi : calcResults.grandTotalCostNoReidi);

  // Renderizar Abas específicas
  renderDemanda();
  renderDosagens();
  renderHistograma();
  renderInsumos();
  renderPremissas();
  renderComposicaoCentral();
  renderResumo();
}

// 1. Aba Demanda
function renderDemanda() {
  document.getElementById("input-proj-name").value = state.projeto.nome;
  document.getElementById("input-proj-city").value = state.projeto.cidade;
  document.getElementById("input-proj-state").value = state.projeto.estado;
  document.getElementById("input-proj-reidi").value = String(state.projeto.reidi);

  const tbody = document.getElementById("tbody-demanda");
  tbody.innerHTML = "";

  state.traços.forEach((t, index) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td><input type="text" class="table-input text-left" value="${t.concreto}" data-id="${t.id}" data-field="concreto"></td>
      <td><input type="text" class="table-input text-left" value="${t.fck}" data-id="${t.id}" data-field="fck"></td>
      <td><input type="text" class="table-input text-left" value="${t.tipo}" data-id="${t.id}" data-field="tipo"></td>
      <td><input type="text" class="table-input text-left" value="${t.und}" data-id="${t.id}" data-field="und"></td>
      <td><input type="number" class="table-input" value="${t.volume}" data-id="${t.id}" data-field="volume" step="0.001"></td>
      <td><input type="text" class="table-input text-left" value="${t.utilizacao}" data-id="${t.id}" data-field="utilizacao"></td>
      <td><input type="text" class="table-input text-left" value="${t.obs}" data-id="${t.id}" data-field="obs"></td>
      <td style="text-align: center;">
        <button class="btn btn-danger btn-icon-only btn-delete-tracao" data-id="${t.id}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("demanda-total-volume").textContent = formatFloat(calcResults.grandTotalConcreteVol, 3);
}

// 2. Aba Dosagens
function renderDosagens() {
  const tbody = document.getElementById("tbody-dosagens");
  tbody.innerHTML = "";

  const CIMENTO_OPTIONS = [
    "CP I-25", "CP I-32", "CP I-40", "CP I-S-25", "CP I-S-32", "CP I-S-40",
    "CP II-E-25", "CP II-E-32", "CP II-E-40", "CP II-Z-25", "CP II-Z-32", "CP II-Z-40",
    "CP II-F-25", "CP II-F-32", "CP II-F-40", "CP III-25", "CP III-32", "CP III-40",
    "CP IV-25", "CP IV-32", "CP IV-40", "CP V-ARI"
  ];

  state.traços.forEach(t => {
    const dos = state.dosagens[t.id] || { slump: 100, cimentoTipo: "CP V-ARI", cimento: 0, silica: 0, areiaNat: 0, areiaArt: 0, brita0: 0, brita1: 0, asp: 0, ap: 0, aditivoExtra: 0, agua: 0, gelo: 0 };
    const calcs = calcResults.insumosPorTracao[t.id] || { acRatio: 0 };

    // Build select dropdown html
    let selectHtml = `<select class="table-input" data-id="${t.id}" data-field="cimentoTipo">`;
    CIMENTO_OPTIONS.forEach(opt => {
      const selected = (dos.cimentoTipo === opt) ? "selected" : "";
      selectHtml += `<option value="${opt}" ${selected}>${opt}</option>`;
    });
    if (dos.cimentoTipo && !CIMENTO_OPTIONS.includes(dos.cimentoTipo)) {
      selectHtml += `<option value="${dos.cimentoTipo}" selected>${dos.cimentoTipo}</option>`;
    }
    selectHtml += `</select>`;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="sticky-col bold">${t.concreto}</td>
      <td>${t.fck}</td>
      <td>${t.tipo}</td>
      <td><input type="number" class="table-input" value="${dos.slump}" data-id="${t.id}" data-field="slump"></td>
      <td>${selectHtml}</td>
      <td><input type="number" class="table-input" value="${dos.cimento}" data-id="${t.id}" data-field="cimento"></td>
      <td><input type="number" class="table-input" value="${dos.silica}" data-id="${t.id}" data-field="silica"></td>
      <td><input type="number" class="table-input" value="${dos.areiaNat}" data-id="${t.id}" data-field="areiaNat"></td>
      <td><input type="number" class="table-input" value="${dos.areiaArt}" data-id="${t.id}" data-field="areiaArt"></td>
      <td><input type="number" class="table-input" value="${dos.brita0}" data-id="${t.id}" data-field="brita0"></td>
      <td><input type="number" class="table-input" value="${dos.brita1}" data-id="${t.id}" data-field="brita1"></td>
      <td><input type="number" class="table-input" value="${dos.asp}" data-id="${t.id}" data-field="asp" step="0.001"></td>
      <td><input type="number" class="table-input" value="${dos.ap}" data-id="${t.id}" data-field="ap" step="0.001"></td>
      <td><input type="number" class="table-input" value="${dos.aditivoExtra}" data-id="${t.id}" data-field="aditivoExtra" step="0.001"></td>
      <td><input type="number" class="table-input" value="${dos.agua}" data-id="${t.id}" data-field="agua"></td>
      <td><input type="number" class="table-input" value="${dos.gelo}" data-id="${t.id}" data-field="gelo"></td>
      <td class="bold text-accent-emerald">${formatFloat(calcs.acRatio, 4)}</td>
    `;
    tbody.appendChild(tr);
  });
}

// 3. Aba Histograma
function renderHistograma() {
  document.getElementById("input-hist-start-date").value = state.histConfig.startDate;
  document.getElementById("input-hist-working-days").value = state.histConfig.workingDays;
  document.getElementById("input-hist-daily-hours").value = state.histConfig.dailyHours;
  document.getElementById("input-hist-plant-eff").value = state.histConfig.plantEff;
  document.getElementById("input-hist-bt-eff").value = state.histConfig.btEff;
  document.getElementById("input-hist-dmt").value = state.histConfig.dmt;
  document.getElementById("input-hist-bt-volume").value = state.histConfig.btVolume;

  document.getElementById("input-t-espera").value = state.histConfig.tEspera;
  document.getElementById("input-t-carga").value = state.histConfig.tCarga;
  document.getElementById("input-t-mistura").value = state.histConfig.tMistura;
  document.getElementById("input-t-descarga").value = state.histConfig.tDescarga;
  document.getElementById("input-t-repos").value = state.histConfig.tRepos;
  
  // Tempos calculados
  document.getElementById("input-t-ida").value = calcResults.btIdaTime;
  document.getElementById("input-t-volta").value = calcResults.btVoltaTime;
  document.getElementById("display-cycle-time").textContent = calcResults.btTotalCycleTime;
  document.getElementById("display-trips-per-day").textContent = calcResults.tripsPerBtDay;
  document.getElementById("display-vol-per-bt-day").textContent = formatFloat(calcResults.volPerBtDay, 2);

  // Renderizar Cabeçalhos das 4 Tabelas do Histograma
  const headerIds = [
    "thead-row-months-volumes",
    "thead-row-months-indicadores",
    "thead-row-months-equipamentos",
    "thead-row-months-maodeobra"
  ];

  headerIds.forEach(id => {
    const theadRow = document.getElementById(id);
    if (!theadRow) return;
    // Remover colunas antigas de meses
    while (theadRow.cells.length > 2) {
      theadRow.deleteCell(2);
    }
    // Adicionar meses
    calcResults.months.forEach(mName => {
      const th = document.createElement("th");
      th.style.width = "110px";
      th.style.textAlign = "right";
      th.textContent = formatMonthName(mName);
      theadRow.appendChild(th);
    });
  });

  // --- TABELA 1: Volumes Mensais por Traço ---
  const tbodyVol = document.getElementById("tbody-histograma-volumes");
  tbodyVol.innerHTML = "";

  state.traços.forEach(t => {
    const volArr = state.volumesMensais[t.id] || Array(18).fill(0);
    const tr = document.createElement("tr");
    let html = `
      <td class="sticky-col bold">${t.concreto}</td>
      <td class="text-right bold" style="color: var(--accent-cyan);">${formatFloat(t.volume, 2)}</td>
    `;
    for (let m = 0; m < 18; m++) {
      html += `<td><input type="number" class="table-input" value="${volArr[m] || 0}" data-id="${t.id}" data-month="${m}" data-type="hist-vol" step="0.1"></td>`;
    }
    tr.innerHTML = html;
    tbodyVol.appendChild(tr);
  });

  // Linha de Volume Total Produzido
  const trVolTotal = document.createElement("tr");
  trVolTotal.style.backgroundColor = "rgba(240, 83, 0, 0.08)";
  trVolTotal.style.fontWeight = "bold";
  let htmlVolTotal = `
    <td class="sticky-col bold">Volume Total Produzido (m³)</td>
    <td class="text-right text-accent-cyan">${formatFloat(calcResults.grandTotalConcreteVol, 2)}</td>
  `;
  for (let m = 0; m < 18; m++) {
    const val = calcResults.monthlyTotals[m].volume;
    htmlVolTotal += `<td class="text-right text-accent-cyan">${formatFloat(val, 2)}</td>`;
  }
  trVolTotal.innerHTML = htmlVolTotal;
  tbodyVol.appendChild(trVolTotal);

  // --- TABELA 2: Indicadores de Produção ---
  const tbodyInd = document.getElementById("tbody-histograma-indicadores");
  tbodyInd.innerHTML = "";

  const indRows = [
    { label: "M³ Central/dia", key: "dailyVol" },
    { label: "M³ Central/hora - Efetivo", key: "hourlyVolEfect" },
    { label: "M³ Central/hora - Nominal", key: "hourlyVolNominal" }
  ];

  indRows.forEach(ind => {
    const tr = document.createElement("tr");
    // Calcular a média dos meses ativos
    const activeMonths = calcResults.monthlyTotals.filter(m => m.volume > 0);
    const avgVal = activeMonths.length > 0 ? activeMonths.reduce((acc, m) => acc + m[ind.key], 0) / activeMonths.length : 0;
    
    let html = `
      <td class="sticky-col bold">${ind.label}</td>
      <td class="text-right bold" style="color: var(--accent-cyan);">${formatFloat(avgVal, 2)}</td>
    `;
    for (let m = 0; m < 18; m++) {
      const val = calcResults.monthlyTotals[m][ind.key];
      html += `<td class="text-right">${formatFloat(val, 2)}</td>`;
    }
    tr.innerHTML = html;
    tbodyInd.appendChild(tr);
  });

  // --- TABELA 3: Locações de Equipamentos (Frota) ---
  const tbodyEq = document.getElementById("tbody-histograma-equipamentos");
  tbodyEq.innerHTML = "";

  const eqRows = [
    { label: "Locações: Central de Concreto", key: "plantQty", sum: calcResults.totalsLogistics.plantMonths },
    { label: "Locações: Betoneiras (BTs)", key: "btQty", sum: calcResults.totalsLogistics.mixerMonths },
    { label: "Locações: Pá Carregadeira", key: "paQty", sum: calcResults.totalsLogistics.loaderMonths },
    { label: "Locações: Gerador 200 kva", key: "gerQty", sum: calcResults.totalsLogistics.generatorMonths },
    { label: "Locações: Bomba Lança", key: "bombaQty", sum: calcResults.totalsLogistics.pumpMonths }
  ];

  eqRows.forEach(eq => {
    const tr = document.createElement("tr");
    let html = `
      <td class="sticky-col bold text-accent-cyan">${eq.label}</td>
      <td class="text-right bold text-accent-cyan">${eq.sum}</td>
    `;
    
    // Find maximum BT value to scale colors
    let maxBt = 0;
    if (eq.key === "btQty") {
      for (let j = 0; j < 18; j++) {
        maxBt = Math.max(maxBt, calcResults.monthlyLogistics[j].btQty);
      }
    }

    for (let m = 0; m < 18; m++) {
      const val = calcResults.monthlyLogistics[m][eq.key];
      if (eq.key === "btQty" && val > 0 && maxBt > 0) {
        const ratio = val / maxBt;
        const opacity = 0.15 + 0.75 * ratio;
        const textColor = opacity > 0.55 ? "#ffffff" : "var(--text-main)";
        html += `<td class="text-right" style="background-color: rgba(239, 68, 68, ${opacity}) !important; color: ${textColor} !important; font-weight: bold;">${val}</td>`;
      } else {
        html += `<td class="text-right">${val}</td>`;
      }
    }
    tr.innerHTML = html;
    tbodyEq.appendChild(tr);
  });

  // --- TABELA 4: Efetivo de Mão de Obra ---
  const tbodyMO = document.getElementById("tbody-histograma-maodeobra");
  tbodyMO.innerHTML = "";

  const moRows = [
    { label: "Operadores: Central", key: "opCentral", sum: calcResults.totalsLogistics.opCentralMonths },
    { label: "Operadores: Betoneira", key: "opBt", sum: calcResults.totalsLogistics.opBtMonths },
    { label: "Operadores: Pá Carregadeira", key: "opPa", sum: calcResults.totalsLogistics.opPaMonths },
    { label: "Operadores: Bomba", key: "opBomba", sum: calcResults.totalsLogistics.opBombaMonths },
    { label: "Ajudantes: Central (3 por central)", key: "ajudCentral", sum: calcResults.totalsLogistics.ajudCentralMonths },
    { label: "Ajudantes: Bomba", key: "ajudBomba", sum: calcResults.totalsLogistics.ajudBombaMonths },
    { label: "Encarregado", key: "encarregado", sum: calcResults.totalsLogistics.encarregadoMonths },
    { label: "Mão de Obra Total (Efetivo)", key: "moTotal", sum: calcResults.totalsLogistics.moTotalMonths, style: "bold text-accent-emerald" }
  ];

  moRows.forEach(mo => {
    const tr = document.createElement("tr");
    if (mo.style) tr.className = mo.style;
    let html = `
      <td class="sticky-col bold">${mo.label}</td>
      <td class="text-right bold">${mo.sum}</td>
    `;
    for (let m = 0; m < 18; m++) {
      html += `<td class="text-right">${calcResults.monthlyLogistics[m][mo.key]}</td>`;
    }
    tr.innerHTML = html;
    tbodyMO.appendChild(tr);
  });
}

// 4. Aba Insumos
function renderInsumos() {
  const containerPrecos = document.getElementById("container-precos-insumos");
  containerPrecos.innerHTML = "";

  const insumosMap = [
    { key: "cimento", label: "Cimento", unit: "R$/ton" },
    { key: "areiaNat", label: "Areia Natural", unit: "R$/ton" },
    { key: "areiaArt", label: "Areia Artificial", unit: "R$/ton" },
    { key: "brita0", label: "Brita 0", unit: "R$/ton" },
    { key: "brita1", label: "Brita 1", unit: "R$/ton" },
    { key: "asp", label: "Superplastificante", unit: "R$/Litro" },
    { key: "ap", label: "Polifuncional", unit: "R$/Litro" },
    { key: "aditivoExtra", label: "Aditivo Extra", unit: "R$/Litro" },
    { key: "silica", label: "Sílica", unit: "R$/kg" },
    { key: "gelo", label: "Gelo", unit: "R$/kg" },
    { key: "agua", label: "Água", unit: "R$/Litro" }
  ];

  // Certificar inicialização do dicionário detalhesInsumos
  if (!state.detalhesInsumos) state.detalhesInsumos = {};

  insumosMap.forEach(item => {
    const val = state.precosInsumos[item.key];
    if (!state.detalhesInsumos[item.key]) {
      state.detalhesInsumos[item.key] = { produto: "", fornecedor: "" };
    }
    const details = state.detalhesInsumos[item.key];

    const card = document.createElement("div");
    card.className = "card";
    card.style.padding = "16px";
    card.style.marginBottom = "0px"; // Usar flex gap do container
    card.innerHTML = `
      <div class="bold" style="font-size: 0.95rem; margin-bottom: 12px; color: var(--accent-orange);">${item.label}</div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px;">
        <div class="form-group">
          <label>Preço de Compra <span class="unit">${item.unit}</span></label>
          <input type="number" class="form-input input-preco-insumo" value="${val}" data-key="${item.key}" step="0.01" min="0">
        </div>
        <div class="form-group">
          <label>Produto</label>
          <input type="text" class="form-input input-detalhe-produto" value="${details.produto || ""}" data-key="${item.key}" placeholder="Ex: Produto/Nome">
        </div>
        <div class="form-group">
          <label>Fornecedor / Origem</label>
          <input type="text" class="form-input input-detalhe-fornecedor" value="${details.fornecedor || ""}" data-key="${item.key}" placeholder="Ex: Marca/Fornecedor">
        </div>
      </div>
    `;
    containerPrecos.appendChild(card);
  });

  // Renderizar Tabela Resumo Consolidado de Insumos
  const tbodyResumo = document.getElementById("tbody-insumos-resumo");
  tbodyResumo.innerHTML = "";

  insumosMap.forEach(item => {
    const data = calcResults.insumosConsolidados[item.key];
    const price = state.precosInsumos[item.key];
    const red = REDUCOES_REIDI[item.key];
    const priceReidi = price * (1 - red);
    
    // Share de custos
    const totalProjectCostReidi = calcResults.grandTotalMatCostReidi;
    const share = totalProjectCostReidi > 0 ? (data.costReidi / totalProjectCostReidi) * 100 : 0;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="bold">${item.label}</td>
      <td style="text-align: center;">${item.unit.split('/')[1]}</td>
      <td class="text-right">${formatFloat(data.qty, 2)}</td>
      <td class="text-right">${formatFloat(price, 2)}</td>
      <td class="text-right">${formatFloat(priceReidi, 2)}</td>
      <td class="text-right">${formatBRL(data.cost)}</td>
      <td class="text-right bold text-accent-cyan">${formatBRL(data.costReidi)}</td>
      <td class="text-right">${formatFloat(share, 2)}%</td>
    `;
    tbodyResumo.appendChild(tr);
  });

  // Rodapé do consolidado
  const trTotal = document.createElement("tr");
  trTotal.style.backgroundColor = "rgba(11, 15, 25, 0.5)";
  trTotal.innerHTML = `
    <td class="bold" colspan="5">CUSTO TOTAL DE INGREDIENTES (MATERIAIS)</td>
    <td class="text-right bold">${formatBRL(calcResults.grandTotalMatCost)}</td>
    <td class="text-right bold text-accent-emerald" style="font-size: 1.05rem;">${formatBRL(calcResults.grandTotalMatCostReidi)}</td>
    <td class="text-right bold">100,00%</td>
  `;
  tbodyResumo.appendChild(trTotal);

  // Renderizar os cards de detalhes de receitas dos traços
  const containerCards = document.getElementById("container-insumos-detalhe-cards");
  containerCards.innerHTML = "";

  state.traços.forEach(t => {
    const trData = calcResults.insumosPorTracao[t.id];
    if (!trData) return;

    const card = document.createElement("div");
    card.className = "card";
    card.style.width = "100%";
    
    let html = `
      <div class="card-title" style="justify-content: space-between;">
        <span>${t.concreto} - Volume: ${formatFloat(t.volume, 2)} m³</span>
        <span style="font-size: 0.9rem; color: var(--accent-emerald);">A/C: ${formatFloat(trData.acRatio, 4)}</span>
      </div>
      <div class="table-container">
        <table class="custom-table">
          <thead>
            <tr>
              <th>Ingrediente</th>
              <th>Consumo/m³</th>
              <th>K Perda</th>
              <th>Consumo c/ Perda</th>
              <th style="text-align: right;">Unitário</th>
              <th style="text-align: right;">Total / m³</th>
              <th style="text-align: right;">Unit. c/ REIDI</th>
              <th style="text-align: right; color: var(--accent-emerald);">Total c/ REIDI</th>
            </tr>
          </thead>
          <tbody>
    `;

    trData.materials.forEach(mat => {
      // Pular materiais sem consumo na receita
      if (mat.consM3 === 0) return;
      
      html += `
        <tr>
          <td>${mat.name}</td>
          <td>${formatFloat(mat.consM3, 3)} ${mat.und}</td>
          <td>${formatFloat(mat.k, 2)}</td>
          <td>${formatFloat(mat.consPerda, 3)} ${mat.und}</td>
          <td class="text-right">${formatFloat(mat.unitPrice, 2)}</td>
          <td class="text-right">${formatBRL(mat.costPerM3)}</td>
          <td class="text-right">${formatFloat(mat.unitPriceReidi, 2)}</td>
          <td class="text-right bold text-accent-emerald">${formatBRL(mat.costPerM3Reidi)}</td>
        </tr>
      `;
    });

    html += `
          <tr style="background-color: rgba(11, 15, 25, 0.4); font-weight: 600;">
            <td colspan="5">CUSTO DO METRO CÚBICO DE MATERIAL</td>
            <td class="text-right">${formatBRL(trData.totalPerM3)}</td>
            <td colspan="1"></td>
            <td class="text-right text-accent-emerald">${formatBRL(trData.totalPerM3Reidi)}</td>
          </tr>
          </tbody>
        </table>
      </div>
    `;

    card.innerHTML = html;
    containerCards.appendChild(card);
  });
}

// 5. Aba Premissas
function renderPremissas() {
  // Salários
  const containerSalarios = document.getElementById("container-premissas-mo");
  containerSalarios.innerHTML = "";

  const moFields = [
    { key: "operadorCentral", label: "Operador de Central" },
    { key: "operadorBetoneira", label: "Operador de Betoneira" },
    { key: "operadorPa", label: "Operador de Pá Carregadeira" },
    { key: "operadorBomba", label: "Operador de Bomba" },
    { key: "ajudanteCentral", label: "Ajudante de Central" },
    { key: "ajudanteBomba", label: "Ajudante de Bomba" },
    { key: "encarregado", label: "Encarregado" },
    { key: "mochila", label: "Mochila (Indireto por Homem)" }
  ];

  moFields.forEach(mo => {
    const val = state.salariosMO[mo.key];
    const div = document.createElement("div");
    div.className = "flex-row-center";
    div.style.padding = "6px 0";
    div.style.borderBottom = "1px solid rgba(255, 255, 255, 0.03)";
    div.innerHTML = `
      <span style="font-size: 0.9rem; color: var(--text-muted);">${mo.label}</span>
      <input type="number" class="form-input input-prem-mo" style="width: 140px; text-align: right;" value="${val}" data-key="${mo.key}" step="10">
    `;
    containerSalarios.appendChild(div);
  });

  // Outros
  document.getElementById("input-prem-diesel").value = state.premissas.dieselPrice;
  document.getElementById("input-prem-oc-towgo").value = state.premissas.ocCentralTowGo;
  document.getElementById("input-prem-oc-fixa").value = state.premissas.ocCentralFixa;
  document.getElementById("input-prem-eq-hours").value = state.premissas.eqDailyHours;

  // Consumos
  document.getElementById("input-prem-con-bt").value = state.premissas.conDieselBt;
  document.getElementById("input-prem-con-pa").value = state.premissas.conDieselPa;
  document.getElementById("input-prem-con-ger").value = state.premissas.conDieselGer;
  document.getElementById("input-prem-con-bomba").value = state.premissas.conDieselBomba;

  // Renderizar Mob/Desmob
  const tbodyMob = document.getElementById("tbody-premissas-mob");
  tbodyMob.innerHTML = "";

  const mobMap = [
    { key: "central", label: "Central de Concreto" },
    { key: "silo", label: "Silo de Cimento" },
    { key: "betoneira", label: "Betoneiras" },
    { key: "pa", label: "Pá Carregadeira" },
    { key: "gerador", label: "Gerador de 200 KVA" },
    { key: "bomba", label: "Bomba Lança" }
  ];

  mobMap.forEach(item => {
    const mob = state.mobilizacao[item.key];
    const details = calcResults.mobCostsDetail[item.key] || { qty: 0, total: 0 };
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="bold">${item.label}</td>
      <td><input type="text" class="table-input text-left input-mob-text" value="${mob.origem}" data-key="${item.key}" data-field="origem"></td>
      <td><input type="number" class="table-input input-mob-num" value="${mob.dmt}" data-key="${item.key}" data-field="dmt"></td>
      <td><input type="number" class="table-input" value="${details.qty}" readonly></td>
      <td><input type="text" class="table-input text-left input-mob-text" value="${mob.tipo}" data-key="${item.key}" data-field="tipo"></td>
      <td><input type="number" class="table-input input-mob-num" value="${mob.precoUnt}" data-key="${item.key}" data-field="precoUnt" step="10"></td>
      <td class="text-right bold">${formatBRL(details.total)}</td>
    `;
    tbodyMob.appendChild(tr);
  });

  const trTotalMob = document.createElement("tr");
  trTotalMob.style.backgroundColor = "rgba(11, 15, 25, 0.4)";
  trTotalMob.innerHTML = `
    <td class="bold" colspan="6">TOTAL GERAL DE MOBILIZAÇÃO E DESMOBILIZAÇÃO</td>
    <td class="text-right bold text-accent-cyan" style="font-size: 1.05rem;">${formatBRL(calcResults.totalMobCost)}</td>
  `;
  tbodyMob.appendChild(trTotalMob);

  // Detalhe de consumo de Diesel (Demonstrativo 1: Locação-Meses)
  const tbodyDiesel = document.getElementById("tbody-premissas-diesel-details");
  tbodyDiesel.innerHTML = "";

  const dieselMap = [
    { label: "Betoneiras (BTs)", data: calcResults.premissasDiesel.betoneira },
    { label: "Pá Carregadeira", data: calcResults.premissasDiesel.pa },
    { label: "Bomba Lança", data: calcResults.premissasDiesel.bomba },
    { label: "Gerador 200 kva", data: calcResults.premissasDiesel.gerador }
  ];

  dieselMap.forEach(item => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.label}</td>
      <td class="text-right">${formatFloat(item.data.rate, 2)}</td>
      <td class="text-right">${formatFloat(item.data.hDia, 1)}</td>
      <td class="text-right">${item.data.unitMonths}</td>
      <td class="text-right">${formatFloat(item.data.hMes, 1)}</td>
      <td class="text-right">${formatFloat(item.data.hoursTotal, 1)}</td>
      <td class="text-right bold">${formatFloat(item.data.consumption, 2)} L</td>
    `;
    tbodyDiesel.appendChild(tr);
  });

  // Tabela Demonstrativo 2: Viagens (Betoneiras)
  const tbodyTrips = document.getElementById("tbody-premissas-diesel-trips");
  tbodyTrips.innerHTML = `
    <tr>
      <td>Betoneiras (BTs)</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.betoneira.rate, 2)}</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.betoneira.trips, 2)}</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.betoneira.loss * 100, 1)}%</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.betoneira.cycleHours, 4)} h</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.betoneira.hoursLoss, 2)} h</td>
      <td class="text-right bold">${formatFloat(calcResults.dieselM2.betoneira.consumption, 2)} L</td>
    </tr>
  `;

  // Tabela Demonstrativo 3: Produção Média (Gerador e Loader)
  const tbodyProd = document.getElementById("tbody-premissas-diesel-prod");
  tbodyProd.innerHTML = `
    <tr>
      <td>Gerador 200 kva</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.gerador.rate, 2)}</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.gerador.avgProd, 2)} m³/h</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.gerador.loss * 100, 1)}%</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.gerador.hours, 2)} h</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.gerador.hoursLoss, 2)} h</td>
      <td class="text-right bold">${formatFloat(calcResults.dieselM2.gerador.consumption, 2)} L</td>
    </tr>
    <tr>
      <td>Pá Carregadeira</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.pa.rate, 2)}</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.pa.avgProd, 2)} m³/h</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.pa.loss * 100, 1)}%</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.pa.hours, 2)} h</td>
      <td class="text-right">${formatFloat(calcResults.dieselM2.pa.hoursLoss, 2)} h</td>
      <td class="text-right bold">${formatFloat(calcResults.dieselM2.pa.consumption, 2)} L</td>
    </tr>
  `;

  // Atualizar resumo comparativo
  document.getElementById("display-total-diesel-m1").textContent = `${formatFloat(calcResults.premissasDiesel.totalLiters, 2)} Litros`;
  document.getElementById("display-total-diesel-m2").textContent = `${formatFloat(calcResults.dieselM2.totalLiters, 2)} Litros`;
}

// 6. Aba Composição Central
function renderComposicaoCentral() {
  document.getElementById("input-comp-loc-central").value = state.locacaoMensal.central;
  document.getElementById("input-comp-loc-bt").value = state.locacaoMensal.betoneira;
  document.getElementById("input-comp-loc-pa").value = state.locacaoMensal.pa;
  document.getElementById("input-comp-loc-ger").value = state.locacaoMensal.gerador;

  const tbody = document.getElementById("tbody-composicao-central");
  tbody.innerHTML = "";

  calcResults.overheadItems.forEach(item => {
    const shareGeral = calcResults.grandTotalCostNoReidi > 0 ? (item.total / calcResults.grandTotalCostNoReidi) * 100 : 0;
    const shareCentral = calcResults.totalOverhead > 0 ? (item.total / calcResults.totalOverhead) * 100 : 0;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.id}</td>
      <td class="bold">${item.desc}</td>
      <td style="text-align: center;">${item.und}</td>
      <td class="text-right">${formatFloat(item.qty, 2)}</td>
      <td class="text-right">${formatFloat(item.unit, 2)}</td>
      <td class="text-right">${formatBRL(item.total)}</td>
      <td class="text-right text-accent-cyan">${formatBRL(item.totalReidi)}</td>
      <td class="text-right">${formatFloat(shareGeral, 2)}%</td>
      <td class="text-right" style="color: var(--accent-cyan);">${formatFloat(shareCentral, 2)}%</td>
    `;
    tbody.appendChild(tr);
  });

  // Rodapé do Overhead
  const trTotalOH = document.createElement("tr");
  trTotalOH.style.backgroundColor = "rgba(11, 15, 25, 0.5)";
  trTotalOH.innerHTML = `
    <td class="bold" colspan="5">CUSTO OPERACIONAL TOTAL DA CENTRAL (OVERHEAD)</td>
    <td class="text-right bold">${formatBRL(calcResults.totalOverhead)}</td>
    <td class="text-right bold text-accent-emerald" style="font-size: 1.05rem;">${formatBRL(calcResults.totalOverhead)}</td>
    <td class="text-right bold">${formatFloat(calcResults.grandTotalCostNoReidi > 0 ? (calcResults.totalOverhead / calcResults.grandTotalCostNoReidi) * 100 : 0, 2)}%</td>
    <td class="text-right bold">100,00%</td>
  `;
  tbody.appendChild(trTotalOH);

  // Renderizar Diluição por Traço
  const tbodyDiluicao = document.getElementById("tbody-composicao-diluicao");
  tbodyDiluicao.innerHTML = "";

  state.traços.forEach((t, index) => {
    const itemData = calcResults.diluicaoTracoes[t.id];
    if (!itemData) return;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td class="bold">${t.concreto}</td>
      <td class="text-right">${formatFloat(t.volume, 2)}</td>
      <td class="text-right">${formatBRL(itemData.matUnitCost)}</td>
      <td class="text-right">${formatBRL(itemData.matUnitCostReidi)}</td>
      <td class="text-right bold text-accent-cyan">${formatBRL(itemData.finalUnitCost)}</td>
      <td class="text-right bold text-accent-emerald">${formatBRL(itemData.finalUnitCostReidi)}</td>
      <td class="text-right">${formatBRL(itemData.finalTotalCost)}</td>
      <td class="text-right text-accent-emerald">${formatBRL(itemData.finalTotalCostReidi)}</td>
    `;
    tbodyDiluicao.appendChild(tr);
  });

  const trTotalGeral = document.createElement("tr");
  trTotalGeral.style.backgroundColor = "rgba(11, 15, 25, 0.6)";
  trTotalGeral.innerHTML = `
    <td class="bold" colspan="2">TOTAL GERAL DO PROJETO (MATERIAIS + OPERAÇÃO CENTRAL)</td>
    <td class="text-right bold">${formatFloat(calcResults.grandTotalConcreteVol, 2)}</td>
    <td class="text-right" colspan="4"></td>
    <td class="text-right bold" style="font-size: 1.05rem;">${formatBRL(calcResults.grandTotalCostNoReidi)}</td>
    <td class="text-right bold text-accent-emerald" style="font-size: 1.1rem;">${formatBRL(calcResults.grandTotalCostReidi)}</td>
  `;
  tbodyDiluicao.appendChild(trTotalGeral);
}

// 7. Aba Resumo
function renderResumo() {
  document.getElementById("resumo-kpi-volume").textContent = `${formatFloat(calcResults.grandTotalConcreteVol, 2)} m³`;
  document.getElementById("resumo-kpi-avg-cost").textContent = formatBRL(calcResults.avgCostPerM3Reidi);
  document.getElementById("resumo-kpi-avg-cost-no-reidi").textContent = formatBRL(calcResults.avgCostPerM3NoReidi);
  document.getElementById("resumo-kpi-saving").textContent = formatBRL(calcResults.totalSavings);
  document.getElementById("resumo-kpi-saving-percent").textContent = `${formatFloat(calcResults.savingPercent, 1)}%`;

  // Renderizar Tabela Resumo Final de Custos por Concreto
  const tbody = document.getElementById("tbody-resumo-final");
  tbody.innerHTML = "";

  state.traços.forEach((t, index) => {
    const itemData = calcResults.diluicaoTracoes[t.id];
    if (!itemData) return;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td class="bold">${t.concreto}</td>
      <td class="text-right">${formatFloat(t.volume, 2)}</td>
      <td class="text-right">${formatBRL(itemData.finalUnitCost)}</td>
      <td class="text-right text-accent-emerald">${formatBRL(itemData.finalUnitCostReidi)}</td>
      <td class="text-right">${formatBRL(itemData.finalTotalCost)}</td>
      <td class="text-right bold text-accent-emerald">${formatBRL(itemData.finalTotalCostReidi)}</td>
    `;
    tbody.appendChild(tr);
  });

  const trTotal = document.createElement("tr");
  trTotal.style.backgroundColor = "rgba(11, 15, 25, 0.5)";
  trTotal.innerHTML = `
    <td class="bold" colspan="2">TOTAIS CONSOLIDADOS DO PROJETO</td>
    <td class="text-right bold">${formatFloat(calcResults.grandTotalConcreteVol, 2)}</td>
    <td colspan="2"></td>
    <td class="text-right bold">${formatBRL(calcResults.grandTotalCostNoReidi)}</td>
    <td class="text-right bold text-accent-emerald" style="font-size: 1.1rem;">${formatBRL(calcResults.grandTotalCostReidi)}</td>
  `;
  tbody.appendChild(trTotal);

  // Desenhar/Atualizar Gráficos do Dashboard
  updateCharts();
}

// ==========================================================================
// RENDERIZADOR DE GRÁFICOS (Chart.js Wrapper)
// ==========================================================================
function updateCharts() {
  // Destruir gráficos anteriores se existirem
  if (charts.production) charts.production.destroy();
  if (charts.cost) charts.cost.destroy();

  // 1. Histograma de Produção Mensal
  const ctxProd = document.getElementById("chart-production-monthly").getContext("2d");
  const monthLabels = calcResults.months.map(m => formatMonthName(m));
  
  // Agrupar volumes por traço para gráfico empilhado
  const datasets = state.traços.map((t, index) => {
    const colors = [
      '#10b981', // emerald
      '#06b6d4', // cyan
      '#8b5cf6', // violet
      '#f59e0b', // amber
      '#ec4899', // pink
      '#3b82f6'  // blue
    ];
    const color = colors[index % colors.length];
    return {
      label: t.concreto,
      data: state.volumesMensais[t.id] || Array(18).fill(0),
      backgroundColor: color,
      borderWidth: 0,
      borderRadius: 4
    };
  });

  charts.production = new Chart(ctxProd, {
    type: 'bar',
    data: {
      labels: monthLabels,
      datasets: datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 } }
        },
        tooltip: {
          mode: 'index',
          intersect: false
        }
      },
      scales: {
        x: {
          stacked: true,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#94a3b8', font: { family: 'Inter' } }
        },
        y: {
          stacked: true,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#94a3b8', font: { family: 'Inter' } }
        }
      }
    }
  });

  // 2. Gráfico Rosca de Estrutura de Custos da Central (Overhead + Materiais com REIDI)
  const ctxCost = document.getElementById("chart-cost-breakdown").getContext("2d");
  
  // Categorizar overhead
  let eqLocTotal = 0;
  let moTotal = 0;
  let extrasTotal = 0; // Diesel + Água

  calcResults.overheadItems.forEach(item => {
    if (item.cat === "Equipamento") {
      eqLocTotal += item.totalReidi;
    } else if (item.cat === "Mão de Obra") {
      moTotal += item.totalReidi;
    } else {
      extrasTotal += item.totalReidi;
    }
  });

  const materialsCost = calcResults.grandTotalMatCostReidi;
  const grandTotal = materialsCost + eqLocTotal + moTotal + extrasTotal;
  
  const pctMat = grandTotal > 0 ? (materialsCost / grandTotal) * 100 : 0;
  const pctEq = grandTotal > 0 ? (eqLocTotal / grandTotal) * 100 : 0;
  const pctMo = grandTotal > 0 ? (moTotal / grandTotal) * 100 : 0;
  const pctExt = grandTotal > 0 ? (extrasTotal / grandTotal) * 100 : 0;

  charts.cost = new Chart(ctxCost, {
    type: 'doughnut',
    data: {
      labels: [
        `Materiais (${formatFloat(pctMat, 1)}%)`,
        `Equipamentos (${formatFloat(pctEq, 1)}%)`,
        `Mão de Obra (${formatFloat(pctMo, 1)}%)`,
        `Combustíveis/Outros (${formatFloat(pctExt, 1)}%)`
      ],
      datasets: [{
        data: [materialsCost, eqLocTotal, moTotal, extrasTotal],
        backgroundColor: ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b'],
        borderWidth: 2,
        borderColor: '#131b2e'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 } }
        }
      },
      cutout: '65%'
    }
  });
}

// ==========================================================================
// GESTÃO DE EVENTOS E INTERATIVIDADE (DOM Events)
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  // Navegação de Abas
  const navItems = document.querySelectorAll(".nav-item");
  const tabPanes = document.querySelectorAll(".tab-pane");

  window.switchTab = function(tabId) {
    navItems.forEach(i => {
      if (i.getAttribute("data-tab") === tabId) {
        i.classList.add("active");
      } else {
        i.classList.remove("active");
      }
    });
    tabPanes.forEach(pane => {
      if (pane.id === `pane-${tabId}`) {
        pane.classList.add("active");
      } else {
        pane.classList.remove("active");
      }
    });
    if (tabId === "resumo") {
      setTimeout(updateCharts, 50);
    }
  };

  navItems.forEach(item => {
    item.addEventListener("click", () => {
      const tabId = item.getAttribute("data-tab");
      switchTab(tabId);
    });
  });

  // --- EVENTOS DE ENTRADAS ---
  
  // 1. Demanda: Informações do projeto
  document.getElementById("input-proj-name").addEventListener("input", (e) => {
    state.projeto.nome = e.target.value;
    document.getElementById("display-project-name").textContent = e.target.value;
  });
  
  document.getElementById("input-proj-city").addEventListener("input", (e) => {
    state.projeto.cidade = e.target.value;
    document.getElementById("display-location").textContent = `${e.target.value || "(Cidade)"} / ${state.projeto.estado}`;
  });

  document.getElementById("input-proj-state").addEventListener("input", (e) => {
    state.projeto.estado = e.target.value.toUpperCase();
    document.getElementById("display-location").textContent = `${state.projeto.cidade || "(Cidade)"} / ${state.projeto.estado.toUpperCase()}`;
  });

  document.getElementById("input-proj-reidi").addEventListener("change", (e) => {
    state.projeto.reidi = e.target.value === "true";
    renderAll();
  });

  // Tabela Demanda: Modificações dinâmicas
  document.getElementById("table-demanda").addEventListener("input", (e) => {
    if (e.target.classList.contains("table-input")) {
      const id = parseInt(e.target.getAttribute("data-id"));
      const field = e.target.getAttribute("data-field");
      let val = e.target.value;
      
      if (field === "volume" || field === "fck") {
        val = parseFloat(val) || 0;
      }
      
      const tracao = state.traços.find(t => t.id === id);
      if (tracao) {
        tracao[field] = val;
        
        // Se mudou o nome da tração, atualizar nas outras referências
        if (field === "concreto") {
          renderDosagens();
          renderHistograma();
          renderInsumos();
          renderComposicaoCentral();
          renderResumo();
        } else {
          renderAll();
        }
      }
    }
  });

  // 2. Dosagens: Alteração de quantidades de materiais e replicação de cimento
  const handleDosagemInput = (e) => {
    if (e.target.classList.contains("table-input")) {
      const id = parseInt(e.target.getAttribute("data-id"));
      const field = e.target.getAttribute("data-field");
      let val = e.target.value;
      
      if (field !== "cimentoTipo") {
        val = parseFloat(val) || 0;
      }
      
      if (state.dosagens[id]) {
        state.dosagens[id][field] = val;
        
        // Se for tipo de cimento e a replicação estiver ativa, copiar para todos
        if (field === "cimentoTipo") {
          const chk = document.getElementById("chk-replicate-cimento");
          if (chk && chk.checked) {
            Object.keys(state.dosagens).forEach(k => {
              state.dosagens[k].cimentoTipo = val;
            });
          }
        }
        
        renderAll();
      }
    }
  };

  const tableDosagens = document.getElementById("table-dosagens");
  tableDosagens.addEventListener("input", handleDosagemInput);
  tableDosagens.addEventListener("change", handleDosagemInput);

  // Escuta alteração direta no checkbox de replicação
  tableDosagens.addEventListener("change", (e) => {
    if (e.target.id === "chk-replicate-cimento") {
      if (e.target.checked && state.traços.length > 0) {
        const firstId = state.traços[0].id;
        const targetCimento = state.dosagens[firstId].cimentoTipo;
        Object.keys(state.dosagens).forEach(k => {
          state.dosagens[k].cimentoTipo = targetCimento;
        });
        renderAll();
      }
    }
  });

  // 3. Histograma: Parâmetros e volumes mensais
  document.getElementById("input-hist-start-date").addEventListener("change", (e) => {
    state.histConfig.startDate = e.target.value;
    renderAll();
  });

  const histParams = [
    { id: "input-hist-working-days", key: "workingDays" },
    { id: "input-hist-daily-hours", key: "dailyHours" },
    { id: "input-hist-plant-eff", key: "plantEff" },
    { id: "input-hist-bt-eff", key: "btEff" },
    { id: "input-hist-dmt", key: "dmt" },
    { id: "input-hist-bt-volume", key: "btVolume" },
    { id: "input-t-espera", key: "tEspera" },
    { id: "input-t-carga", key: "tCarga" },
    { id: "input-t-mistura", key: "tMistura" },
    { id: "input-t-descarga", key: "tDescarga" },
    { id: "input-t-repos", key: "tRepos" }
  ];

  histParams.forEach(param => {
    document.getElementById(param.id).addEventListener("input", (e) => {
      let val = parseFloat(e.target.value) || 0;
      state.histConfig[param.key] = val;
      
      // Auto-ajustar preco unitario da Betoneira se DMT mudou
      if (param.id === "input-hist-dmt") {
        state.mobilizacao.betoneira.precoUnt = val * 5.5;
      }
      renderAll();
    });
  });

  // Tabela Histograma: Inserir volumes mensais e colagem rápida
  const tableVol = document.getElementById("table-histograma-volumes");
  tableVol.addEventListener("input", (e) => {
    if (e.target.classList.contains("table-input") && e.target.getAttribute("data-type") === "hist-vol") {
      const id = parseInt(e.target.getAttribute("data-id"));
      const monthIndex = parseInt(e.target.getAttribute("data-month"));
      const val = parseFloat(e.target.value) || 0;

      if (!state.volumesMensais[id]) {
        state.volumesMensais[id] = Array(18).fill(0);
      }
      state.volumesMensais[id][monthIndex] = val;
      
      // Atualizar o volume acumulado da tração em Demanda (Soma de F4:W4)
      const tracao = state.traços.find(t => t.id === id);
      if (tracao) {
        tracao.volume = state.volumesMensais[id].reduce((a, b) => a + b, 0);
      }
      
      renderAll();
    }
  });

  // Evento de colagem rápida (Ctrl + V) do Excel
  tableVol.addEventListener("paste", (e) => {
    const activeElem = document.activeElement;
    if (activeElem && activeElem.classList.contains("table-input") && activeElem.getAttribute("data-type") === "hist-vol") {
      e.preventDefault();
      
      const clipboardData = e.clipboardData || window.clipboardData;
      const pastedText = clipboardData.getData('text');
      if (!pastedText) return;

      const rows = pastedText.split(/\r?\n/).filter(r => r.trim() !== "");
      const matrix = rows.map(r => r.split('\t').map(cell => {
        const cleaned = cell.replace(/\./g, "").replace(",", ".").trim();
        return parseFloat(cleaned) || 0;
      }));

      if (matrix.length === 0 || matrix[0].length === 0) return;

      const startId = parseInt(activeElem.getAttribute("data-id"));
      const startMonth = parseInt(activeElem.getAttribute("data-month"));

      const startTracaoIndex = state.traços.findIndex(t => t.id === startId);
      if (startTracaoIndex === -1) return;

      for (let r = 0; r < matrix.length; r++) {
        const tracaoIndex = startTracaoIndex + r;
        if (tracaoIndex >= state.traços.length) break;

        const currentTracao = state.traços[tracaoIndex];
        const currentId = currentTracao.id;

        if (!state.volumesMensais[currentId]) {
          state.volumesMensais[currentId] = Array(18).fill(0);
        }

        for (let c = 0; c < matrix[r].length; c++) {
          const mIndex = startMonth + c;
          if (mIndex >= 18) break;

          state.volumesMensais[currentId][mIndex] = matrix[r][c];
        }

        // Atualizar volume total da tração
        currentTracao.volume = state.volumesMensais[currentId].reduce((a, b) => a + b, 0);
      }

      renderAll();
    }
  });

  // 4. Insumos: Preços de compra, Produto e Fornecedor
  document.getElementById("container-precos-insumos").addEventListener("input", (e) => {
    const key = e.target.getAttribute("data-key");
    if (!key) return;

    if (!state.detalhesInsumos) state.detalhesInsumos = {};
    if (!state.detalhesInsumos[key]) {
      state.detalhesInsumos[key] = { produto: "", fornecedor: "" };
    }

    if (e.target.classList.contains("input-preco-insumo")) {
      const val = parseFloat(e.target.value) || 0;
      state.precosInsumos[key] = val;
      renderAll();
    } else if (e.target.classList.contains("input-detalhe-produto")) {
      state.detalhesInsumos[key].produto = e.target.value;
    } else if (e.target.classList.contains("input-detalhe-fornecedor")) {
      state.detalhesInsumos[key].fornecedor = e.target.value;
    }
  });

  // 5. Premissas: Salários de MO
  document.getElementById("container-premissas-mo").addEventListener("input", (e) => {
    if (e.target.classList.contains("input-prem-mo")) {
      const key = e.target.getAttribute("data-key");
      const val = parseFloat(e.target.value) || 0;
      state.salariosMO[key] = val;
      renderAll();
    }
  });

  // Premissas: Combustível, OC, etc.
  document.getElementById("input-prem-diesel").addEventListener("input", (e) => {
    state.premissas.dieselPrice = parseFloat(e.target.value) || 0;
    renderAll();
  });
  document.getElementById("input-prem-oc-towgo").addEventListener("input", (e) => {
    state.premissas.ocCentralTowGo = parseFloat(e.target.value) || 0;
    renderAll();
  });
  document.getElementById("input-prem-oc-fixa").addEventListener("input", (e) => {
    state.premissas.ocCentralFixa = parseFloat(e.target.value) || 0;
    renderAll();
  });
  document.getElementById("input-prem-eq-hours").addEventListener("input", (e) => {
    state.premissas.eqDailyHours = parseFloat(e.target.value) || 0;
    renderAll();
  });
  
  // Fatores de Diesel
  const dieselInputs = ["input-prem-con-bt", "input-prem-con-pa", "input-prem-con-ger", "input-prem-con-bomba"];
  const dieselKeys = ["conDieselBt", "conDieselPa", "conDieselGer", "conDieselBomba"];
  
  dieselInputs.forEach((inpId, i) => {
    document.getElementById(inpId).addEventListener("input", (e) => {
      state.premissas[dieselKeys[i]] = parseFloat(e.target.value) || 0;
      renderAll();
    });
  });

  // Premissas: Mobilização
  document.getElementById("table-premissas-mob").addEventListener("input", (e) => {
    if (e.target.classList.contains("table-input")) {
      const key = e.target.getAttribute("data-key");
      const field = e.target.getAttribute("data-field");
      let val = e.target.value;

      if (e.target.classList.contains("input-mob-num")) {
        val = parseFloat(val) || 0;
      }

      if (state.mobilizacao[key]) {
        state.mobilizacao[key][field] = val;
        renderAll();
      }
    }
  });

  // 6. Composição Central: Preço de Locação de Equipamentos
  const locInputs = [
    { id: "input-comp-loc-central", key: "central" },
    { id: "input-comp-loc-bt", key: "betoneira" },
    { id: "input-comp-loc-pa", key: "pa" },
    { id: "input-comp-loc-ger", key: "gerador" }
  ];

  locInputs.forEach(inp => {
    document.getElementById(inp.id).addEventListener("input", (e) => {
      state.locacaoMensal[inp.key] = parseFloat(e.target.value) || 0;
      renderAll();
    });
  });

  // --- CONTROLE DE AÇÕES DE TRAÇOS (Adicionar e Excluir) ---

  // Botão Adicionar Traço (Abre Modal)
  const modal = document.getElementById("modal-add-tracao");
  
  document.getElementById("btn-add-tracao").addEventListener("click", () => {
    // Limpar campos modal
    document.getElementById("input-modal-name").value = "";
    document.getElementById("input-modal-fck").value = "";
    document.getElementById("input-modal-tipo").value = "Convencional";
    document.getElementById("input-modal-volume").value = "";
    document.getElementById("input-modal-util").value = "";
    document.getElementById("input-modal-obs").value = "";
    
    modal.classList.add("show");
  });

  // Cancelar ou fechar modal
  const closeModal = () => modal.classList.remove("show");
  document.getElementById("btn-modal-close").addEventListener("click", closeModal);
  document.getElementById("btn-modal-cancel").addEventListener("click", closeModal);

  // Salvar no Modal
  document.getElementById("btn-modal-save").addEventListener("click", () => {
    const name = document.getElementById("input-modal-name").value.trim();
    const fck = parseInt(document.getElementById("input-modal-fck").value) || 0;
    const tipo = document.getElementById("input-modal-tipo").value.trim() || "Convencional";
    const volume = parseFloat(document.getElementById("input-modal-volume").value) || 0;
    const util = document.getElementById("input-modal-util").value.trim();
    const obs = document.getElementById("input-modal-obs").value.trim();

    if (!name) {
      alert("Por favor, preencha o nome do concreto.");
      return;
    }

    const nextId = state.traços.length > 0 ? Math.max(...state.traços.map(t => t.id)) + 1 : 1;
    
    // 1. Adicionar em Traços
    state.traços.push({
      id: nextId,
      concreto: name,
      fck: fck,
      tipo: tipo,
      und: "m³",
      volume: volume,
      utilizacao: util,
      obs: obs
    });

    // 2. Adicionar em Dosagens (Padrões baseados no Concreto de 10 MPa)
    state.dosagens[nextId] = {
      slump: 102,
      cimentoTipo: "CP V ARI RS",
      cimento: 300,
      silica: 0,
      areiaNat: 800,
      areiaArt: 0,
      brita0: 200,
      brita1: 800,
      asp: 0,
      ap: 2.0,
      aditivoExtra: 0,
      agua: 180,
      gelo: 0
    };

    // 3. Adicionar em Histograma (Colocar todo o volume no mês 1 por padrão, ou diluído)
    state.volumesMensais[nextId] = Array(18).fill(0);
    if (volume > 0) {
      state.volumesMensais[nextId][0] = volume; // Põe tudo no mês 1
    }

    closeModal();
    renderAll();
  });

  // Deletar Traço
  document.getElementById("tbody-demanda").addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-delete-tracao");
    if (btn) {
      const id = parseInt(btn.getAttribute("data-id"));
      const tracao = state.traços.find(t => t.id === id);
      
      if (tracao && confirm(`Deseja realmente excluir o traço "${tracao.concreto}"?`)) {
        // Remover de traços
        state.traços = state.traços.filter(t => t.id !== id);
        // Remover de dosagens
        delete state.dosagens[id];
        // Remover de volumesMensais
        delete state.volumesMensais[id];
        
        renderAll();
      }
    }
  });

  // --- EXPORTAR EXCEL / PDF ---

  // Exportar Excel (XLS com abas)
  document.getElementById("btn-export-excel").addEventListener("click", () => {
    exportToExcel();
  });

  // Exportar PDF
  document.getElementById("btn-export-pdf").addEventListener("click", () => {
    window.print();
  });

  // Resetar Modelo Padrão
  document.getElementById("btn-reset-values").addEventListener("click", () => {
    if (confirm("Deseja realmente redefinir todos os valores para o modelo padrão da planilha original? As alterações não salvas serão perdidas.")) {
      // Padrão inicial
      state = JSON.parse(JSON.stringify(DEFAULT_STATE));
      renderAll();
    }
  });

  // Configuração da IA (Carregar do localStorage se existir)
  state.aiConfig = {
    apiKey: localStorage.getItem("gemini_api_key") || "",
    model: localStorage.getItem("gemini_model") || "gemini-2.5-flash",
    reportHtml: localStorage.getItem("gemini_last_report_html") || "",
    reportText: localStorage.getItem("gemini_last_report_text") || ""
  };

  // Se já houver um relatório salvo, renderizar
  if (state.aiConfig.reportHtml) {
    document.getElementById("card-ai-report").style.display = "block";
    document.getElementById("ai-report-content").innerHTML = state.aiConfig.reportHtml;
  }

  // --- IA EVENT LISTENERS ---

  const modalConfigAi = document.getElementById("modal-config-ai");
  const inputAiApiKey = document.getElementById("input-ai-api-key");
  const selectAiModel = document.getElementById("select-ai-model");

  // Abrir Modal de IA
  document.getElementById("btn-config-ai").addEventListener("click", () => {
    inputAiApiKey.value = state.aiConfig.apiKey;
    selectAiModel.value = state.aiConfig.model;
    modalConfigAi.classList.add("active");
  });

  // Fechar Modal
  const closeAiModal = () => {
    modalConfigAi.classList.remove("active");
  };
  document.getElementById("btn-ai-modal-close").addEventListener("click", closeAiModal);
  document.getElementById("btn-ai-modal-cancel").addEventListener("click", closeAiModal);

  // Salvar Configurações
  document.getElementById("btn-ai-modal-save").addEventListener("click", () => {
    state.aiConfig.apiKey = inputAiApiKey.value.trim();
    state.aiConfig.model = selectAiModel.value;
    localStorage.setItem("gemini_api_key", state.aiConfig.apiKey);
    localStorage.setItem("gemini_model", state.aiConfig.model);
    closeAiModal();
    alert("Configurações da IA salvas com sucesso!");
  });

  // Copiar Relatório
  document.getElementById("btn-copy-ai-report").addEventListener("click", () => {
    if (state.aiConfig.reportText) {
      navigator.clipboard.writeText(state.aiConfig.reportText).then(() => {
        const btn = document.getElementById("btn-copy-ai-report");
        const originalText = btn.textContent;
        btn.textContent = "Copiado!";
        setTimeout(() => { btn.textContent = originalText; }, 1500);
      });
    }
  });

  // Imprimir Relatório
  document.getElementById("btn-print-ai-report").addEventListener("click", () => {
    window.print();
  });

  // Gerar Relatório
  document.getElementById("btn-generate-report").addEventListener("click", async () => {
    // Ir para a aba de Resumo Final
    switchTab("resumo");

    const card = document.getElementById("card-ai-report");
    const loading = document.getElementById("ai-report-loading");
    const content = document.getElementById("ai-report-content");
    const loadingStep = document.getElementById("ai-loading-step");

    card.style.display = "block";
    loading.style.display = "block";
    content.style.display = "none";
    content.innerHTML = "";

    // Scroll suave para o relatório
    card.scrollIntoView({ behavior: "smooth" });

    // Passos do loading simulado
    const steps = [
      "Analisando dados de custo e receitas de traço...",
      "Avaliando dimensionamento de frota de betoneiras...",
      "Comparando modelos de consumo de combustível diesel...",
      "Processando análise executiva no servidor do Firebase..."
    ];

    let stepIndex = 0;
    loadingStep.textContent = steps[0];
    const intervalId = setInterval(() => {
      stepIndex = (stepIndex + 1) % steps.length;
      loadingStep.textContent = steps[stepIndex];
    }, 1500);

    try {
      let text = "";
      let success = false;

      // 1. Tentar chamar a rota de backend primeiro
      try {
        const response = await fetch("/api/generateReport", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            prompt: buildAIPrompt(),
            model: state.aiConfig.model,
            apiKey: state.aiConfig.apiKey // Envia a chave local se configurada, senão usa a chave padrão do servidor
          })
        });

        if (response.ok) {
          const resData = await response.json();
          text = resData.text;
          success = true;
        } else if (response.status !== 404) {
          // Se falhar no servidor com outro erro (que não seja página não encontrada 404), relança o erro
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Erro HTTP ${response.status}`);
        }
      } catch (backendErr) {
        console.warn("Falha no proxy de backend, tentando fallback local...", backendErr);
        // Se der erro que não seja 404 (por exemplo, sem conexão ou erro de sintaxe) e o usuário não tiver chave local
        if (!state.aiConfig.apiKey) {
          throw backendErr;
        }
      }

      // 2. Fallback: Se o backend não foi implantado (404) ou falhou, mas o usuário tem chave local configurada
      if (!success) {
        if (!state.aiConfig.apiKey) {
          throw new Error("O servidor de IA do Firebase ainda não foi implantado (pendente atualização para Plano Blaze no console do Firebase) e nenhuma chave local foi configurada no ícone de engrenagem.");
        }

        // Importar SDK do Gemini diretamente no navegador do cliente
        const { GoogleGenerativeAI } = await import("https://esm.run/@google/generative-ai");
        const genAI = new GoogleGenerativeAI(state.aiConfig.apiKey);
        const model = genAI.getGenerativeModel({ model: state.aiConfig.model });

        const prompt = buildAIPrompt();
        const result = await model.generateContent(prompt);
        const response = await result.response;
        text = response.text();
      }

      clearInterval(intervalId);
      loading.style.display = "none";

      const html = parseMarkdown(text);
      content.innerHTML = html;
      content.style.display = "block";

      // Salvar no estado e localStorage
      state.aiConfig.reportHtml = html;
      state.aiConfig.reportText = text;
      localStorage.setItem("gemini_last_report_html", html);
      localStorage.setItem("gemini_last_report_text", text);

      // Scroll suave de novo para centralizar com o texto carregado
      card.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      clearInterval(intervalId);
      loading.style.display = "none";
      content.style.display = "block";
      content.innerHTML = `
        <div style="color: var(--error-color); padding: 16px; border: 1px dashed var(--error-color); border-radius: var(--radius-md); background-color: rgba(239, 68, 68, 0.05);">
          <strong>Erro ao gerar relatório com a IA:</strong><br>
          ${err.message || err}<br><br>
          <span style="color: var(--text-muted); font-size: 0.82rem;">Verifique se a chave de API do Gemini está configurada corretamente no servidor ou insira sua própria chave de teste no ícone de engrenagem.</span>
        </div>
      `;
      console.error(err);
    }
  });

  // Inicialização inicial das premissas móveis
  state.premissas = {
    dieselPrice: 6.82,
    ocCentralTowGo: 230000,
    ocCentralFixa: 250000,
    eqDailyHours: 6,
    conDieselBt: 9.64,
    conDieselPa: 10.76,
    conDieselGer: 35.00,
    conDieselBomba: 9.50
  };

  // Carregar e rodar render inicial
  renderAll();
});

// ==========================================================================
// EXPORTADOR MULTI-ABA PARA EXCEL (SpreadsheetML XML)
// ==========================================================================
function exportToExcel() {
  let xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Bottom"/>
      <Borders/>
      <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
      <Interior/>
      <NumberFormat/>
      <Protection/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#0F4C81" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="Bold">
      <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Bold="1"/>
    </Style>
    <Style ss:ID="Currency">
      <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11"/>
      <NumberFormat ss:Format="&quot;R$&quot;\ #,##0.00;[Red]\(&quot;R$&quot;\ #,##0.00\)"/>
    </Style>
    <Style ss:ID="Decimal">
      <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11"/>
      <NumberFormat ss:Format="#,##0.000"/>
    </Style>
    <Style ss:ID="Integer">
      <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11"/>
      <NumberFormat ss:Format="#,##0"/>
    </Style>
  </Styles>
  `;

  // --- SHEET 1: DEMANDA ---
  xml += `  <Worksheet ss:Name="Demanda">
    <Table>
      <Row>
        <Cell ss:StyleID="Bold"><Data ss:Type="String">Projeto:</Data></Cell>
        <Cell><Data ss:Type="String">${state.projeto.nome}</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="Bold"><Data ss:Type="String">Cidade/Estado:</Data></Cell>
        <Cell><Data ss:Type="String">${state.projeto.cidade} / ${state.projeto.estado}</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="Bold"><Data ss:Type="String">REIDI:</Data></Cell>
        <Cell><Data ss:Type="String">${state.projeto.reidi ? "Sim" : "Não"}</Data></Cell>
      </Row>
      <Row></Row>
      <Row ss:StyleID="Header">
        <Cell><Data ss:Type="String">Item</Data></Cell>
        <Cell><Data ss:Type="String">Concreto</Data></Cell>
        <Cell><Data ss:Type="String">FCK (MPa)</Data></Cell>
        <Cell><Data ss:Type="String">Tipo</Data></Cell>
        <Cell><Data ss:Type="String">Und</Data></Cell>
        <Cell><Data ss:Type="String">Volume (m³)</Data></Cell>
        <Cell><Data ss:Type="String">Utilização</Data></Cell>
        <Cell><Data ss:Type="String">Observações</Data></Cell>
      </Row>
  `;
  state.traços.forEach((t, i) => {
    xml += `      <Row>
        <Cell><Data ss:Type="Number">${i + 1}</Data></Cell>
        <Cell><Data ss:Type="String">${t.concreto}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${t.fck}</Data></Cell>
        <Cell><Data ss:Type="String">${t.tipo}</Data></Cell>
        <Cell><Data ss:Type="String">${t.und}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${t.volume}</Data></Cell>
        <Cell><Data ss:Type="String">${t.utilizacao}</Data></Cell>
        <Cell><Data ss:Type="String">${t.obs}</Data></Cell>
      </Row>
    `;
  });
  xml += `      <Row>
        <Cell ss:StyleID="Bold"><Data ss:Type="String">Total Volume</Data></Cell>
        <Cell></Cell><Cell></Cell><Cell></Cell><Cell></Cell>
        <Cell ss:StyleID="Decimal" ss:Formula="=SUM(R[-${state.traços.length}]C:R[-1]C)"><Data ss:Type="Number">${calcResults.grandTotalConcreteVol}</Data></Cell>
      </Row>
    </Table>
  </Worksheet>
  `;

  // --- SHEET 2: DOSAGENS ---
  xml += `  <Worksheet ss:Name="Dosagens">
    <Table>
      <Row ss:StyleID="Header">
        <Cell><Data ss:Type="String">Traço</Data></Cell>
        <Cell><Data ss:Type="String">FCK</Data></Cell>
        <Cell><Data ss:Type="String">Tipo</Data></Cell>
        <Cell><Data ss:Type="String">Slump</Data></Cell>
        <Cell><Data ss:Type="String">Cimento Tipo</Data></Cell>
        <Cell><Data ss:Type="String">Cimento (kg)</Data></Cell>
        <Cell><Data ss:Type="String">Sílica (kg)</Data></Cell>
        <Cell><Data ss:Type="String">Areia Nat (kg)</Data></Cell>
        <Cell><Data ss:Type="String">Areia Art (kg)</Data></Cell>
        <Cell><Data ss:Type="String">Brita 0 (kg)</Data></Cell>
        <Cell><Data ss:Type="String">Brita 1 (kg)</Data></Cell>
        <Cell><Data ss:Type="String">Superplast. (L)</Data></Cell>
        <Cell><Data ss:Type="String">Polifunc. (L)</Data></Cell>
        <Cell><Data ss:Type="String">Aditivo Ext (L)</Data></Cell>
        <Cell><Data ss:Type="String">Água (L)</Data></Cell>
        <Cell><Data ss:Type="String">Gelo (kg)</Data></Cell>
        <Cell><Data ss:Type="String">A/C Ratio</Data></Cell>
      </Row>
  `;
  state.traços.forEach(t => {
    const d = state.dosagens[t.id] || {};
    const c = calcResults.insumosPorTracao[t.id] || { acRatio: 0 };
    xml += `      <Row>
        <Cell><Data ss:Type="String">${t.concreto}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${t.fck}</Data></Cell>
        <Cell><Data ss:Type="String">${t.tipo}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.slump || 0}</Data></Cell>
        <Cell><Data ss:Type="String">${d.cimentoTipo || ""}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.cimento || 0}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.silica || 0}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.areiaNat || 0}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.areiaArt || 0}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.brita0 || 0}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.brita1 || 0}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${d.asp || 0}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${d.ap || 0}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${d.aditivoExtra || 0}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.agua || 0}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${d.gelo || 0}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${c.acRatio}</Data></Cell>
      </Row>
    `;
  });
  xml += `    </Table>
  </Worksheet>
  `;

  // --- SHEET 3: HISTOGRAMA ---
  xml += `  <Worksheet ss:Name="Histograma">
    <Table>
      <Row ss:StyleID="Header">
        <Cell><Data ss:Type="String">Linha / Mês</Data></Cell>
        <Cell><Data ss:Type="String">Total</Data></Cell>
  `;
  calcResults.months.forEach(m => {
    xml += `        <Cell><Data ss:Type="String">${formatMonthName(m)}</Data></Cell>\n`;
  });
  xml += `      </Row>\n`;

  // Volumes por traço
  state.traços.forEach(t => {
    const volArr = state.volumesMensais[t.id] || Array(18).fill(0);
    xml += `      <Row>
        <Cell><Data ss:Type="String">${t.concreto}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${t.volume}</Data></Cell>
    `;
    for (let m = 0; m < 18; m++) {
      xml += `        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${volArr[m] || 0}</Data></Cell>\n`;
    }
    xml += `      </Row>\n`;
  });

  // Total produzido
  xml += `      <Row ss:StyleID="Bold">
        <Cell><Data ss:Type="String">Volume Total Produzido (m³)</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${calcResults.grandTotalConcreteVol}</Data></Cell>
  `;
  for (let m = 0; m < 18; m++) {
    xml += `        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${calcResults.monthlyTotals[m].volume}</Data></Cell>\n`;
  }
  xml += `      </Row>\n`;

  // Indicadores
  const indRows = [
    { label: "M³ Central/dia", key: "dailyVol" },
    { label: "M³ Central/hora - Efetivo", key: "hourlyVolEfect" },
    { label: "M³ Central/hora - Nominal", key: "hourlyVolNominal" }
  ];
  indRows.forEach(ind => {
    xml += `      <Row>
        <Cell><Data ss:Type="String">${ind.label}</Data></Cell>
        <Cell><Data ss:Type="String">-</Data></Cell>
    `;
    for (let m = 0; m < 18; m++) {
      xml += `        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${calcResults.monthlyTotals[m][ind.key]}</Data></Cell>\n`;
    }
    xml += `      </Row>\n`;
  });

  // Equipamentos
  const eqRows = [
    { label: "Locações: Central de Concreto", key: "plantQty", sum: calcResults.totalsLogistics.plantMonths },
    { label: "Locações: Betoneiras (BTs)", key: "btQty", sum: calcResults.totalsLogistics.mixerMonths },
    { label: "Locações: Pá Carregadeira", key: "paQty", sum: calcResults.totalsLogistics.loaderMonths },
    { label: "Locações: Gerador 200 kva", key: "gerQty", sum: calcResults.totalsLogistics.generatorMonths },
    { label: "Locações: Bomba Lança", key: "bombaQty", sum: calcResults.totalsLogistics.pumpMonths }
  ];
  eqRows.forEach(eq => {
    xml += `      <Row>
        <Cell><Data ss:Type="String">${eq.label}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${eq.sum}</Data></Cell>
    `;
    for (let m = 0; m < 18; m++) {
      xml += `        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${calcResults.monthlyLogistics[m][eq.key]}</Data></Cell>\n`;
    }
    xml += `      </Row>\n`;
  });

  xml += `    </Table>
  </Worksheet>
  `;

  // --- SHEET 4: INSUMOS ---
  xml += `  <Worksheet ss:Name="Insumos">
    <Table>
      <Row ss:StyleID="Header">
        <Cell><Data ss:Type="String">Insumo</Data></Cell>
        <Cell><Data ss:Type="String">Produto</Data></Cell>
        <Cell><Data ss:Type="String">Fornecedor / Origem</Data></Cell>
        <Cell><Data ss:Type="String">Unidade</Data></Cell>
        <Cell><Data ss:Type="String">Quantidade</Data></Cell>
        <Cell><Data ss:Type="String">Preço Unit (R$)</Data></Cell>
        <Cell><Data ss:Type="String">Preço REIDI (R$)</Data></Cell>
        <Cell><Data ss:Type="String">Custo Total (R$)</Data></Cell>
        <Cell><Data ss:Type="String">Custo REIDI (R$)</Data></Cell>
      </Row>
  `;
  const insMap = [
    { key: "cimento", label: "Cimento", und: "ton" },
    { key: "areiaNat", label: "Areia Natural", und: "ton" },
    { key: "areiaArt", label: "Areia Artificial", und: "ton" },
    { key: "brita0", label: "Brita 0", und: "ton" },
    { key: "brita1", label: "Brita 1", und: "ton" },
    { key: "asp", label: "Superplastificante", und: "L" },
    { key: "ap", label: "Polifuncional", und: "L" },
    { key: "aditivoExtra", label: "Aditivo Extra", und: "L" },
    { key: "silica", label: "Sílica", und: "kg" },
    { key: "gelo", label: "Gelo", und: "kg" },
    { key: "agua", label: "Água", und: "L" }
  ];
  if (!state.detalhesInsumos) state.detalhesInsumos = {};

  insMap.forEach(item => {
    const data = calcResults.insumosConsolidados[item.key] || { qty: 0, cost: 0, costReidi: 0 };
    const price = state.precosInsumos[item.key] || 0;
    const red = REDUCOES_REIDI[item.key] || 0;
    const priceReidi = price * (1 - red);
    const details = state.detalhesInsumos[item.key] || { produto: "", fornecedor: "" };

    xml += `      <Row>
        <Cell><Data ss:Type="String">${item.label}</Data></Cell>
        <Cell><Data ss:Type="String">${details.produto || ""}</Data></Cell>
        <Cell><Data ss:Type="String">${details.fornecedor || ""}</Data></Cell>
        <Cell><Data ss:Type="String">${item.und}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${data.qty}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${price}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${priceReidi}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${data.cost}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${data.costReidi}</Data></Cell>
      </Row>
    `;
  });
  xml += `      <Row ss:StyleID="Bold">
        <Cell><Data ss:Type="String">Custo Total de Ingredientes</Data></Cell>
        <Cell></Cell><Cell></Cell><Cell></Cell><Cell></Cell>
        <Cell></Cell><Cell></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${calcResults.grandTotalMatCost}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${calcResults.grandTotalMatCostReidi}</Data></Cell>
      </Row>
    </Table>
  </Worksheet>
  `;

  // --- SHEET 5: PREMISSAS ---
  xml += `  <Worksheet ss:Name="Premissas">
    <Table>
      <Row ss:StyleID="Bold"><Cell><Data ss:Type="String">Salários de Mão de Obra</Data></Cell></Row>
  `;
  const moFields = [
    { key: "operadorCentral", label: "Operador de Central" },
    { key: "operadorBetoneira", label: "Operador de Betoneira" },
    { key: "operadorPa", label: "Operador de Pá Carregadeira" },
    { key: "operadorBomba", label: "Operador de Bomba" },
    { key: "ajudanteCentral", label: "Ajudante de Central" },
    { key: "ajudanteBomba", label: "Ajudante de Bomba" },
    { key: "encarregado", label: "Encarregado" },
    { key: "mochila", label: "Mochila" }
  ];
  moFields.forEach(mo => {
    xml += `      <Row>
        <Cell><Data ss:Type="String">${mo.label}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${state.salariosMO[mo.key]}</Data></Cell>
      </Row>
    `;
  });
  xml += `      <Row></Row>
      <Row ss:StyleID="Bold"><Cell><Data ss:Type="String">Mobilização e Desmobilização</Data></Cell></Row>
      <Row ss:StyleID="Header">
        <Cell><Data ss:Type="String">Equipamento</Data></Cell>
        <Cell><Data ss:Type="String">Origem</Data></Cell>
        <Cell><Data ss:Type="String">DMT (km)</Data></Cell>
        <Cell><Data ss:Type="String">Qtd</Data></Cell>
        <Cell><Data ss:Type="String">Tipo</Data></Cell>
        <Cell><Data ss:Type="String">Preço Unit</Data></Cell>
        <Cell><Data ss:Type="String">Total</Data></Cell>
      </Row>
  `;
  Object.keys(state.mobilizacao).forEach(key => {
    const mob = state.mobilizacao[key];
    const details = calcResults.mobCostsDetail[key] || { qty: 0, total: 0 };
    xml += `      <Row>
        <Cell><Data ss:Type="String">${key}</Data></Cell>
        <Cell><Data ss:Type="String">${mob.origem}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${mob.dmt}</Data></Cell>
        <Cell ss:StyleID="Integer"><Data ss:Type="Number">${details.qty}</Data></Cell>
        <Cell><Data ss:Type="String">${mob.tipo}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${mob.precoUnt}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${details.total}</Data></Cell>
      </Row>
    `;
  });
  xml += `    </Table>
  </Worksheet>
  `;

  // --- SHEET 6: COMPOSICAO CENTRAL ---
  xml += `  <Worksheet ss:Name="Composição Central">
    <Table>
      <Row ss:StyleID="Header">
        <Cell><Data ss:Type="String">Item</Data></Cell>
        <Cell><Data ss:Type="String">Descrição</Data></Cell>
        <Cell><Data ss:Type="String">Und</Data></Cell>
        <Cell><Data ss:Type="String">Quantidade</Data></Cell>
        <Cell><Data ss:Type="String">Valor Unit</Data></Cell>
        <Cell><Data ss:Type="String">Total Sem REIDI</Data></Cell>
        <Cell><Data ss:Type="String">Total Com REIDI</Data></Cell>
      </Row>
  `;
  calcResults.overheadItems.forEach(item => {
    xml += `      <Row>
        <Cell><Data ss:Type="String">${item.id}</Data></Cell>
        <Cell><Data ss:Type="String">${item.desc}</Data></Cell>
        <Cell><Data ss:Type="String">${item.und}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${item.qty}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${item.unit}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${item.total}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${item.totalReidi}</Data></Cell>
      </Row>
    `;
  });
  xml += `      <Row ss:StyleID="Bold">
        <Cell><Data ss:Type="String">TOTAL GERAL OPERACIONAL</Data></Cell>
        <Cell></Cell><Cell></Cell><Cell></Cell><Cell></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${calcResults.totalOverhead}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${calcResults.totalOverhead}</Data></Cell>
      </Row>
    </Table>
  </Worksheet>
  `;

  // --- SHEET 7: RESUMO FINAL ---
  xml += `  <Worksheet ss:Name="Resumo Final">
    <Table>
      <Row ss:StyleID="Header">
        <Cell><Data ss:Type="String">Item</Data></Cell>
        <Cell><Data ss:Type="String">Concreto</Data></Cell>
        <Cell><Data ss:Type="String">Volume (m³)</Data></Cell>
        <Cell><Data ss:Type="String">Unitário Sem REIDI</Data></Cell>
        <Cell><Data ss:Type="String">Unitário Com REIDI</Data></Cell>
        <Cell><Data ss:Type="String">Total Sem REIDI</Data></Cell>
        <Cell><Data ss:Type="String">Total Com REIDI</Data></Cell>
      </Row>
  `;
  state.traços.forEach((t, i) => {
    const itemData = calcResults.diluicaoTracoes[t.id] || { finalUnitCost: 0, finalUnitCostReidi: 0, finalTotalCost: 0, finalTotalCostReidi: 0 };
    xml += `      <Row>
        <Cell><Data ss:Type="Number">${i + 1}</Data></Cell>
        <Cell><Data ss:Type="String">${t.concreto}</Data></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${t.volume}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${itemData.finalUnitCost}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${itemData.finalUnitCostReidi}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${itemData.finalTotalCost}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${itemData.finalTotalCostReidi}</Data></Cell>
      </Row>
    `;
  });
  xml += `      <Row ss:StyleID="Bold">
        <Cell><Data ss:Type="String">TOTAIS PROJETO</Data></Cell>
        <Cell></Cell>
        <Cell ss:StyleID="Decimal"><Data ss:Type="Number">${calcResults.grandTotalConcreteVol}</Data></Cell>
        <Cell></Cell><Cell></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${calcResults.grandTotalCostNoReidi}</Data></Cell>
        <Cell ss:StyleID="Currency"><Data ss:Type="Number">${calcResults.grandTotalCostReidi}</Data></Cell>
      </Row>
    </Table>
  </Worksheet>
  `;

  xml += `</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Estudo_Central_Concreto_${state.projeto.nome.replace(/\s+/g, '_')}.xls`;
  a.click();
  URL.revokeObjectURL(url);
}

// ==========================================================================
// FUNÇÕES AUXILIARES PARA INTELIGÊNCIA ARTIFICIAL (GEMINI)
// ==========================================================================

function buildAIPrompt() {
  // 1. Demanda
  const tracosStr = state.traços.map(t => `- ${t.concreto} (FCK: ${t.fck} MPa, Tipo: ${t.tipo}, Vol: ${formatFloat(t.volume, 2)} m³)`).join("\n");

  // 2. Materiais
  const insumosMap = [
    { key: "cimento", label: "Cimento", unit: "ton" },
    { key: "areiaNat", label: "Areia Natural", unit: "ton" },
    { key: "areiaArt", label: "Areia Artificial", unit: "ton" },
    { key: "brita0", label: "Brita 0", unit: "ton" },
    { key: "brita1", label: "Brita 1", unit: "ton" },
    { key: "asp", label: "Superplastificante", unit: "L" },
    { key: "ap", label: "Polifuncional", unit: "L" },
    { key: "aditivoExtra", label: "Aditivo Extra", unit: "L" },
    { key: "silica", label: "Sílica", unit: "kg" },
    { key: "gelo", label: "Gelo", unit: "kg" },
    { key: "agua", label: "Água", unit: "L" }
  ];
  
  let materiaisStr = "";
  insumosMap.forEach(item => {
    const data = calcResults.insumosConsolidados[item.key] || { qty: 0, costReidi: 0 };
    const price = state.precosInsumos[item.key];
    const red = REDUCOES_REIDI[item.key] || 0;
    const priceReidi = price * (1 - red);
    const details = (state.detalhesInsumos && state.detalhesInsumos[item.key]) || { produto: "", fornecedor: "" };
    materiaisStr += `- ${item.label}: Qtd: ${formatFloat(data.qty, 2)} ${item.unit}, Preço Unit: ${formatBRL(price)}, Prod: "${details.produto || "N/A"}", Forn: "${details.fornecedor || "N/A"}", Total c/ REIDI: ${formatBRL(data.costReidi)}\n`;
  });

  // 3. Custos de Mobilização
  let mobStr = "";
  Object.keys(state.mobilizacao).forEach(key => {
    const mob = state.mobilizacao[key];
    const details = calcResults.mobCostsDetail[key] || { qty: 0, total: 0 };
    mobStr += `- ${key}: Origem: "${mob.origem || "Local"}", DMT: ${mob.dmt} km, Qtd: ${details.qty}, Preço Unit: ${formatBRL(mob.precoUnt)}, Total: ${formatBRL(details.total)}\n`;
  });

  // 4. Mão de Obra e Overhead
  const totalMO = calcResults.totalSalariesAndCharges || 0;
  const totalCentralOverhead = calcResults.totalOverhead || 0;

  // 5. Comparativo Diesel
  const dieselM1 = calcResults.dieselTotalCostM1 || 0;
  const dieselM2 = calcResults.dieselTotalCostM2 || 0;

  // 6. Resumo Final
  const avgCostNoReidi = calcResults.grandTotalCostNoReidi / (calcResults.grandTotalConcreteVol || 1);
  const avgCostReidi = calcResults.grandTotalCostReidi / (calcResults.grandTotalConcreteVol || 1);
  const savingReidi = calcResults.grandTotalCostNoReidi - calcResults.grandTotalCostReidi;
  const savingPercent = calcResults.grandTotalCostNoReidi > 0 ? (savingReidi / calcResults.grandTotalCostNoReidi) * 100 : 0;

  const prompt = `Você é um Consultor Sênior de Planejamento de Obras e Engenharia de Custos da construtora Andrade Gutierrez.
Analise os dados detalhados da simulação da Central de Concreto fornecidos abaixo e redija um parecer técnico e relatório de viabilidade econômica estruturado e altamente profissional.

DADOS DA SIMULAÇÃO DO PROJETO:
- Projeto: ${state.projeto.nome} (${state.projeto.cidade || "N/A"} / ${state.projeto.estado})
- Enquadramento REIDI (Tributação Especial): ${state.projeto.reidi ? "SIM" : "NÃO"}
- Volume Total de Concreto do Projeto: ${formatFloat(calcResults.grandTotalConcreteVol, 2)} m³

TRAÇOS E DEMANDAS DECLARADAS:
${tracosStr}

CONSOLIDAÇÃO DE MATERIAIS (INSUMOS):
${materiaisStr}
Custo Total Acumulado de Ingredientes (com REIDI): ${formatBRL(calcResults.grandTotalMatCostReidi)}

LOGÍSTICA E MOBILIZAÇÃO DE EQUIPAMENTOS:
${mobStr}
Custo Total de Mobilização/Desmobilização: ${formatBRL(calcResults.totalMobCost)}

ESTRUTURA DE CUSTOS E OPERAÇÃO (OVERHEAD):
- Custo Total de Mão de Obra e Encargos (Mês): ${formatBRL(totalMO)}
- Custo Geral de Composição Operacional da Central (Total): ${formatBRL(totalCentralOverhead)}

EFICIÊNCIA ENERGÉTICA E COMBUSTÍVEL (DIESEL):
- Custo Total Diesel Método 1 (Locação/Meses): ${formatBRL(dieselM1)}
- Custo Total Diesel Método 2 (Volume Real Produtivo): ${formatBRL(dieselM2)}
- Diferença / Potencial Economia de Diesel: ${formatBRL(Math.abs(dieselM1 - dieselM2))}

RESUMO ECONÔMICO E FINANCEIRO:
- Custo Médio Ponderado por m³ Sem Benefício REIDI: ${formatBRL(avgCostNoReidi)} / m³
- Custo Médio Ponderado por m³ Com Benefício REIDI: ${formatBRL(avgCostReidi)} / m³
- Economia Tributária Absoluta (REIDI): ${formatBRL(savingReidi)}
- Percentual de Redução de Custos com REIDI: ${formatFloat(savingPercent, 2)}%
- Custo Total Consolidado do Projeto (Com REIDI): ${formatBRL(calcResults.grandTotalCostReidi)}

INSTRUÇÕES PARA O PARECER (REDIGIR EM PORTUGUÊS):
1. Comece com um resumo executivo de 1 parágrafo com as conclusões principais.
2. Analise criticamente o custo médio do concreto com e sem REIDI. Comente sobre a viabilidade econômica proporcionada pelo enquadramento fiscal.
3. Analise o consumo de combustível e a eficiência energética comparando o consumo estimado (Método 1) e o consumo real de produção (Método 2). Dê recomendações ESG.
4. Faça uma avaliação logística de frota e central de concreto. Identifique possíveis gargalos com base no volume e DMT.
5. Liste de 3 a 5 recomendações operacionais e financeiras de alto nível para otimizar os custos ou a execução.
6. Mantenha um tom corporativo sênior, direto, técnico e alinhado aos padrões da Andrade Gutierrez.
Use marcações em Markdown (como ## para títulos e ** para destaques), mas evite formatações complexas.`;

  return prompt;
}

function parseMarkdown(md) {
  if (!md) return "";
  let html = md;

  // Escapes HTML tags to prevent XSS
  html = html
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

  // Headers (h3, h2, h1)
  html = html.replace(/^### (.*?)$/gm, "<h3>$1</h3>");
  html = html.replace(/^## (.*?)$/gm, "<h2>$1</h2>");
  html = html.replace(/^# (.*?)$/gm, "<h1>$1</h1>");

  // Blockquotes
  html = html.replace(/^&gt; (.*?)$/gm, "<blockquote><p>$1</p></blockquote>");

  // Lists
  html = html.replace(/^\- (.*?)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*?<\/li>)+/g, "<ul>$&</ul>");

  // Paragraphs (split by double newlines)
  const lines = html.split(/\n{2,}/);
  html = lines.map(line => {
    line = line.trim();
    if (!line) return "";
    if (/^<(h1|h2|h3|ul|li|blockquote)/.test(line)) {
      return line;
    }
    return `<p>${line.replace(/\n/g, "<br>")}</p>`;
  }).join("\n");

  return html;
}
