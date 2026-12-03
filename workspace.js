import { aggregate, csvText, decimalCents, HORIZONTE_CSV, inspect, loadCSV, standardize } from "./analysis.js";

const $ = id => document.getElementById(id);
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numeric = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const money = amount => amount === null ? "Indisponível" : currency.format(decimalCents(amount));
const num = value => numeric.format(value);
const percent = value => value === null ? "Indisponível" : num(value) + "%";
const mappingFields = ["revenue", "cost", "extraCost", "date", "group", "key", "field"];
const moduleButtons = ["showBI", "showAutomation", "showQuality"];
const ruleIds = ["trimRule", "categoryRule", "dateRule", "moneyRule"];
let data, map, quality, view, processed, source, loadId = 0;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function status(message, error = false) {
  $("status").textContent = message;
  $("status").className = error ? "warn" : "good";
}

function resetOutput() {
  map = quality = view = processed = null;
  $("report").hidden = true;
  $("estimate").reset();
  for (const id of ["review", "preview", "quality", "kpis", "bars", "timeline", "insights", "estimateOutput"]) {
    $(id).replaceChildren();
  }
  for (const id of ["reportSource", "reportFilters", "estimateStatus", "processStatus", "biStatus", "mappingMsg"]) {
    $(id).textContent = "";
  }
}

function reset() {
  loadId++;
  data = null;
  source = "";
  $("mapping").hidden = true;
  $("file").value = "";
  resetOutput();
  status("Nenhuma base importada.");
}

function setData(raw, name, isDemo = false) {
  try {
    data = loadCSV(raw);
    source = name;
    for (const id of mappingFields) {
      $(id).replaceChildren(new Option("Não informado", "-1"));
      data.headers.forEach((header, index) => $(id).add(new Option(header, String(index))));
    }
    $("includeDup").checked = false;
    $("format").value = "br";
    $("fieldType").value = "text";
    $("fieldType").disabled = true;
    if (isDemo) {
      Object.entries({ key: 0, date: 1, group: 2, revenue: 3, cost: 4, extraCost: 5 })
        .forEach(([id, column]) => { $(id).value = column; });
    }
    ruleIds.forEach((id, i) => { $(id).checked = i === 0; });
    $("mapping").hidden = false;
    status(name + " · " + num(data.rows.length) + " registros · " + data.headers.length + " colunas. Confirme o mapeamento e analise.");
  } catch (error) {
    reset();
    status(error.message, true);
  }
}

function download(name, body) {
  const link = element("a");
  const url = URL.createObjectURL(new Blob(["\uFEFF" + body], { type: "text/csv;charset=utf-8" }));
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function table(container, headers, rows, emptyMessage) {
  if (!rows.length) {
    container.replaceChildren(element("p", emptyMessage));
    return;
  }
  const table = element("table"), head = table.createTHead(), body = table.createTBody();
  const headerRow = head.insertRow();
  for (const name of headers) {
    const cell = element("th", name);
    cell.scope = "col";
    headerRow.append(cell);
  }
  for (const row of rows) {
    const line = body.insertRow();
    for (const value of row) line.insertCell().textContent = value;
  }
  container.replaceChildren(table);
}

function cards(container, items) {
  container.replaceChildren();
  for (const [name, value] of items) {
    const box = element("div");
    box.className = "kpi";
    box.append(element("small", name), element("b", value));
    container.append(box);
  }
}

function populateFilter(id, all, values) {
  const select = $(id);
  select.replaceChildren(new Option(all, ""));
  values.forEach((name, index) => select.add(new Option(name, String(index + 1))));
  select.disabled = !values.length;
}

function selectModule(active) {
  for (const id of moduleButtons) {
    const button = $(id);
    button.setAttribute("aria-pressed", String(id === active));
    $(button.getAttribute("aria-controls")).hidden = id !== active;
  }
}

function renderQuality() {
  const { records, rejected } = quality;
  const items = [
    ["Registros recebidos", data.rows.length], ["Duplicidades ou conflitos", quality.duplicates],
    ["Registros com campos ausentes", quality.missing], ["Financeiros ausentes ou inválidos", quality.financial],
    ["Datas ausentes ou inválidas", quality.dates], ["Campo obrigatório fora da regra", quality.types],
    ["Estrutura incorreta", quality.structural], ["Aceitos", records.length], ["Para revisão", rejected.length]
  ];
  cards($("quality"), [...items.map(([label, value]) => [label, num(value)]),
    ["Taxa de aceitação", percent(100 * records.length / data.rows.length)]]);
  table($("review"), ["Registro", "Motivo", "Conteúdo original"], rejected.slice(0, 50)
    .map(item => [item.record, item.reasons.join("; "), item.row.join(" | ")]), "Nenhum registro separado para revisão.");
  table($("preview"), data.headers, records.slice(0, 50).map(item => item.row), "Nenhum registro aceito.");
  $("exportBad").disabled = !rejected.length;
  $("exportValid").disabled = !records.length;
}

function run() {
  if (!data) return;
  const selected = Object.fromEntries(mappingFields.map(id => [id, Number($(id).value)]));
  const financial = [selected.revenue, selected.cost, selected.extraCost].filter(column => column >= 0);
  if (new Set(financial).size !== financial.length) {
    resetOutput();
    $("mappingMsg").textContent = "Selecione colunas diferentes para receita e cada tipo de custo.";
    return;
  }
  map = { ...selected, format: $("format").value, type: $("fieldType").value, includeDup: $("includeDup").checked };
  quality = inspect(data, map);
  const records = quality.records;
  const categories = [...new Set(records.map(item => item.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const months = [...new Set(records.map(item => item.date?.slice(0, 7)).filter(Boolean))].sort();
  populateFilter("filter", "Todas as categorias", map.group >= 0 ? categories : []);
  populateFilter("monthFilter", "Todos os meses", months);
  $("chartNote").textContent = (map.revenue >= 0 ? "Gráficos em receita. " : "Gráficos em número de registros. ") +
    "Use os rótulos das barras para filtrar. O comprimento indica a magnitude do valor.";
  $("mappingMsg").textContent = num(records.length) + " registros aceitos de " + num(data.rows.length) + ".";
  $("reportSource").textContent = "Fonte · " + source;
  for (const [id, column] of [["categoryRule", map.group], ["dateRule", map.date], ["moneyRule", financial[0] ?? -1]]) {
    $(id).disabled = column < 0;
    if ($(id).disabled) $(id).checked = false;
  }
  renderQuality();
  selectModule("showBI");
  $("report").hidden = false;
  render();
}

function selectedLabel(id) {
  const current = $(id);
  return current.value ? current.selectedOptions[0].text : null;
}

function applyChartFilter(id, label) {
  const select = $(id);
  select.value = selectedLabel(id) === label ? "" : [...select.options].find(option => option.value && option.text === label).value;
  render();
  select.focus({ preventScroll: true });
}

function renderChart(id, buckets, filterId, unavailable, categoryChart = false) {
  const root = $(id);
  root.replaceChildren();
  if (unavailable || !buckets.size) {
    root.append(element("p", unavailable || "Sem registros neste recorte."));
    return;
  }
  const financial = map.revenue >= 0;
  const values = [...buckets].map(([label, entry]) => [label, financial ? entry.amounts[0] : BigInt(entry.count)]);
  const magnitude = value => value < 0n ? -value : value;
  if (categoryChart) values.sort((a, b) => a[1] === b[1] ? a[0].localeCompare(b[0], "pt-BR") : a[1] > b[1] ? -1 : 1);
  const max = values.reduce((max, [, value]) => magnitude(value) > max ? magnitude(value) : max, 1n);
  const list = element("div");
  list.className = "chart-list";
  const selected = selectedLabel(filterId);
  for (const [label, amount] of values.slice(0, categoryChart ? 15 : 120)) {
    const line = element("div"), track = element("div"), bar = element("div");
    const button = element("button", label);
    const formatted = financial ? money(amount) : num(amount);
    button.setAttribute("aria-label", label + " · " + formatted);
    button.setAttribute("aria-pressed", String(selected === label));
    button.onclick = () => applyChartFilter(filterId, label);
    line.className = "barline";
    track.className = "track";
    track.setAttribute("aria-hidden", "true");
    bar.className = "bar";
    bar.style.width = 100 * Number(magnitude(amount)) / Number(max) + "%";
    track.append(bar);
    line.append(button, track, element("span", formatted));
    list.append(line);
  }
  root.append(list);
  if (values.length > (categoryChart ? 15 : 120)) {
    root.append(element("p", "Use o filtro para consultar as demais opções."));
  }
}

function invalidateProcessed(message = "") {
  processed = null;
  $("exportProcessed").disabled = $("exportSummary").disabled = true;
  $("processStatus").textContent = message;
}

function render() {
  const category = selectedLabel("filter"), month = selectedLabel("monthFilter");
  const byCategory = quality.records.filter(item => category === null || item.category === category);
  const byMonth = quality.records.filter(item => month === null || item.date?.startsWith(month));
  view = byCategory.filter(item => month === null || item.date?.startsWith(month));
  const total = aggregate(view, map);
  const mainCost = map.cost >= 0 ? data.headers[map.cost] : null;
  const extraCost = map.extraCost >= 0 ? data.headers[map.extraCost] : null;
  const available = value => total.count ? money(value) : "Indisponível";
  const items = [["Registros analisados", num(total.count)], ["Receita", available(total.revenue)]];
  if (mainCost && extraCost) {
    items.push(["Custo principal · " + mainCost, available(total.amounts[1])],
      ["Outros custos · " + extraCost, available(total.amounts[2])]);
  }
  items.push(["Custo total", available(total.cost)], ["Resultado simplificado", available(total.result)],
    ["Margem", percent(total.margin)], ["Ticket médio", available(total.ticket)]);
  cards($("kpis"), items);
  $("biStatus").textContent = !total.count ? "Nenhum registro aceito para os filtros selecionados." : "";
  $("reportFilters").textContent = "Categoria · " + (category ?? "Todas") + " | Mês · " + (month ?? "Todos");
  renderChart("bars", aggregate(byMonth, map).groups, "filter", map.group < 0 ? "Mapeie uma coluna para comparar categorias." : "", true);
  renderChart("timeline", aggregate(byCategory, map).months, "monthFilter", map.date < 0 ? "Mapeie uma data para visualizar a evolução mensal." : "");

  const tips = [];
  if (quality.rejected.length) tips.push("Revise os " + num(quality.rejected.length) + " registros separados antes de entregar a análise.");
  if (quality.missing) tips.push("Revise campos críticos na origem e configure uma coluna obrigatória quando necessário.");
  if (quality.duplicates) tips.push("Use o identificador único para revisar repetições antes de consolidar novas planilhas.");
  if (map.date >= 0 && quality.dates) tips.push("Padronize o formato das datas na origem para simplificar as próximas importações.");
  if (map.group >= 0) tips.push("Considere padronizar rótulos de categoria e exportar a consolidação para reduzir agrupamentos manuais.");
  if (total.result !== null && total.result < 0n) tips.push("Investigue custos, preços e devoluções neste recorte.");
  if (!tips.length) tips.push("Nenhuma regra sinalizou uma tarefa recorrente nesta base.");
  $("insights").replaceChildren(...tips.map(tip => element("li", tip)));
  $("process").disabled = !view.length;
  invalidateProcessed(view.length ? num(view.length) + " registros aceitos no recorte atual." : "Nenhum registro aceito para tratar.");
}

$("file").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  reset();
  const id = loadId;
  if (file.size > 10 * 1024 * 1024) {
    status("Arquivo acima de 10 MB.", true);
    return;
  }
  status("Lendo planilha…");
  try {
    const bytes = await file.arrayBuffer();
    if (id !== loadId) return;
    setData(new TextDecoder("utf-8", { fatal: true }).decode(bytes), file.name);
  } catch {
    if (id === loadId) status("Não foi possível ler o CSV. Salve novamente como CSV UTF-8.", true);
  }
};

$("demo").onclick = () => {
  reset();
  setData(HORIZONTE_CSV, "Exemplo fictício · Transportadora Horizonte", true);
};
$("template").onclick = () => download("transportadora-horizonte.csv", HORIZONTE_CSV);
$("clear").onclick = reset;
$("run").onclick = run;
$("filter").onchange = $("monthFilter").onchange = render;
for (const id of moduleButtons) $(id).onclick = () => selectModule(id);
for (const id of [...mappingFields, "fieldType", "format", "includeDup"]) {
  $(id).onchange = () => {
    resetOutput();
    $("fieldType").disabled = $("field").value === "-1";
    $("mappingMsg").textContent = "Configuração alterada. Clique em Analisar dados.";
  };
}
for (const id of ruleIds) $(id).onchange = () => invalidateProcessed("Regras alteradas. Aplique-as para gerar a cópia.");
$("process").onclick = () => {
  const rules = {
    trim: $("trimRule").checked, categories: $("categoryRule").checked,
    dates: $("dateRule").checked, money: $("moneyRule").checked
  };
  processed = standardize(data, view, map, rules);
  $("exportProcessed").disabled = false;
  $("exportSummary").disabled = map.group < 0;
  $("processStatus").textContent = "Cópia de " + num(view.length) + " registros gerada. " +
    num(processed.changed) + " campos padronizados.";
};
$("exportProcessed").onclick = () => download("registros-tratados.csv", csvText(processed.output));
$("exportSummary").onclick = () => {
  const [, ...output] = processed.output;
  const rows = output.map((row, i) => ({ ...view[i], category: row[map.group].trim() || "(Sem categoria)" }));
  const groups = aggregate(rows, map).groups;
  const financial = [map.revenue, map.cost, map.extraCost];
  const labels = ["Receita", "Custo principal", "Outros custos"]
    .map((label, i) => financial[i] >= 0 ? label + " · " + data.headers[financial[i]] : null).filter(Boolean);
  const summary = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, "pt-BR")).map(([category, total]) => [
    category, total.count, ...total.amounts.filter(amount => amount !== null).map(amount => decimalCents(amount).replace(".", ","))
  ]);
  download("consolidacao-por-categoria.csv", csvText([["Categoria · " + data.headers[map.group], "Registros", ...labels], ...summary]));
};
$("estimate").oninput = () => {
  $("estimateOutput").replaceChildren();
  $("estimateStatus").textContent = "";
};
$("estimate").onsubmit = event => {
  event.preventDefault();
  const [before, after, frequency, hourly] = ["manual", "after", "frequency", "hourly"].map(id => $(id).valueAsNumber);
  if (after > before) {
    $("estimateStatus").textContent = "Informe um tempo após automação menor ou igual ao tempo manual.";
    return;
  }
  const hours = (before - after) * frequency / 60;
  cards($("estimateOutput"), [["Horas recuperadas por mês", num(hours) + " h"],
    ["Redução do tempo por execução", percent(before > 0 ? 100 * (before - after) / before : null)],
    ["Valor mensal estimado", currency.format(hours * hourly)]]);
};
$("exportValid").onclick = () => download("registros-aceitos.csv", csvText([data.headers, ...quality.records.map(item => item.row)]));
$("exportBad").onclick = () => download("registros-revisao.csv", csvText([
  ["Registro", "Motivo", "Conteúdo original"],
  ...quality.rejected.map(item => [item.record, item.reasons.join("; "), JSON.stringify(item.row)])
]));
$("print").onclick = () => window.print();

const receivedLead = new URLSearchParams(location.search).get("lead");
if (receivedLead) {
  const id = ++loadId;
  status("Carregando planilha recebida…");
  try {
    const response = await fetch("/api/admin/file?id=" + encodeURIComponent(receivedLead), { cache: "no-store" });
    const file = await response.json();
    if (!response.ok) throw Error(file.error || "Arquivo indisponível.");
    if (id === loadId) setData(file.csv, [file.company, file.name].filter(Boolean).join(" · "));
  } catch (error) {
    if (id === loadId) status(error.message, true);
  }
}
