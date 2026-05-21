const categories = {
  electronics: {
    name: "Електроніка",
    baseDemand: 1240,
    stock: 980,
    season: 1.12,
    history: [780, 820, 910, 870, 960, 1020, 990, 1110, 1190, 1160, 1240, 1320],
  },
  food: {
    name: "Продукти харчування",
    baseDemand: 2200,
    stock: 2480,
    season: 0.96,
    history: [2100, 2160, 2190, 2240, 2210, 2260, 2300, 2280, 2320, 2290, 2350, 2380],
  },
  clothes: {
    name: "Одяг",
    baseDemand: 850,
    stock: 640,
    season: 1.22,
    history: [540, 580, 610, 690, 720, 680, 760, 820, 790, 850, 900, 930],
  },
  pharma: {
    name: "Аптечні товари",
    baseDemand: 1580,
    stock: 1410,
    season: 1.08,
    history: [1350, 1380, 1420, 1490, 1510, 1540, 1520, 1600, 1620, 1640, 1680, 1710],
  },
};

const categorySelect = document.getElementById("categorySelect");
const volatilityRange = document.getElementById("volatilityRange");
const volatilityValue = document.getElementById("volatilityValue");
const runForecast = document.getElementById("runForecast");

const forecastDemand = document.getElementById("forecastDemand");
const currentStock = document.getElementById("currentStock");
const shortageRisk = document.getElementById("shortageRisk");
const recommendedOrder = document.getElementById("recommendedOrder");
const recommendationList = document.getElementById("recommendationList");
const accuracy = document.getElementById("accuracy");
const riskLevel = document.getElementById("riskLevel");
const updateTime = document.getElementById("updateTime");

const canvas = document.getElementById("forecastChart");
const ctx = canvas.getContext("2d");

function randomFactor(seed) {
  return Math.sin(seed * 12.9898) * 43758.5453 % 1;
}

function calculateForecast() {
  const category = categories[categorySelect.value];
  const volatility = Number(volatilityRange.value);

  const volatilityCoef = 1 + (volatility - 5) * 0.035;
  const externalShock = volatility > 7 ? 1.08 : volatility < 3 ? 0.96 : 1.0;

  const demand = Math.round(category.baseDemand * category.season * volatilityCoef * externalShock);
  const stock = category.stock;
  const gap = demand - stock;

  const risk = Math.min(95, Math.max(3, Math.round((gap / demand) * 100 + volatility * 4)));
  const order = Math.max(0, Math.round(gap + demand * 0.16 + volatility * 18));
  const acc = Math.max(78, Math.round((94 - volatility * 0.8) * 10) / 10);

  return { category, volatility, demand, stock, gap, risk, order, acc };
}

function drawChart(result) {
  const { category, volatility, demand } = result;
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const padding = 56;
  const chartW = width - padding * 2;
  const chartH = height - padding * 2;

  const actual = category.history;
  const forecast = [
    actual[actual.length - 1],
    Math.round(demand * 0.98),
    demand,
    Math.round(demand * (1 + volatility * 0.012)),
  ];

  const all = [...actual, ...forecast];
  const max = Math.max(...all) * 1.15;
  const min = Math.min(...all) * 0.78;

  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 1;

  for (let i = 0; i <= 5; i++) {
    const y = padding + (chartH / 5) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  function point(index, value, total) {
    const x = padding + (chartW / (total - 1)) * index;
    const y = padding + chartH - ((value - min) / (max - min)) * chartH;
    return { x, y };
  }

  function drawLine(data, offset, color, dashed = false) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.setLineDash(dashed ? [12, 10] : []);
    ctx.beginPath();

    data.forEach((v, i) => {
      const p = point(i + offset, v, actual.length + forecast.length - 1);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });

    ctx.stroke();
    ctx.setLineDash([]);

    data.forEach((v, i) => {
      const p = point(i + offset, v, actual.length + forecast.length - 1);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawLine(actual, 0, "#38d5ff", false);
  drawLine(forecast, actual.length - 1, "#53d769", true);

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "24px Segoe UI";
  ctx.fillText("Історичний попит", padding, 34);
  ctx.fillStyle = "#53d769";
  ctx.fillText("Прогноз", width - 190, 34);

  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = "16px Segoe UI";
  ctx.fillText("Періоди спостереження та прогнозування", padding, height - 12);
}

function updateRecommendations(result) {
  const { demand, stock, risk, order, volatility, category } = result;

  let riskText = risk > 55 ? "Високий" : risk > 25 ? "Середній" : "Низький";
  riskLevel.textContent = riskText;

  const recs = [];

  if (demand > stock) {
    recs.push(`Попит перевищує поточний запас на ${demand - stock} од. Доцільно сформувати додаткове замовлення.`);
  } else {
    recs.push(`Поточний запас покриває прогнозований попит. Рекомендується контролювати надлишкові залишки.`);
  }

  recs.push(`Рекомендований обсяг закупівлі для категорії "${category.name}" становить ${order} од.`);

  if (volatility >= 7) {
    recs.push("Через високу волатильність попиту варто збільшити страховий запас та частіше оновлювати прогноз.");
  } else if (volatility <= 3) {
    recs.push("Попит стабільний, можна зменшити страховий запас і оптимізувати витрати на зберігання.");
  } else {
    recs.push("Рівень волатильності помірний. Рекомендується стандартний цикл поповнення запасів.");
  }

  if (risk > 55) {
    recs.push("Система виявила високий ризик дефіциту. Варто пріоритезувати закупівлю цієї категорії.");
  } else {
    recs.push("Критичних ризиків не виявлено. Достатньо регулярного моніторингу залишків.");
  }

  recommendationList.innerHTML = recs.map((r) => `<li>${r}</li>`).join("");
}

function updateUI() {
  volatilityValue.textContent = volatilityRange.value;
  const result = calculateForecast();

  forecastDemand.textContent = `${result.demand} од.`;
  currentStock.textContent = `${result.stock} од.`;
  shortageRisk.textContent = `${result.risk}%`;
  recommendedOrder.textContent = `${result.order} од.`;
  accuracy.textContent = `${result.acc}%`;

  const now = new Date();
  updateTime.textContent = now.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });

  drawChart(result);
  updateRecommendations(result);
}

categorySelect.addEventListener("change", updateUI);
volatilityRange.addEventListener("input", updateUI);
runForecast.addEventListener("click", updateUI);

updateUI();
