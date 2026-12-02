const MAX_ROWS = 50_000;
const MAX_COLUMNS = 100;
const DUPLICATE = "Registro repetido";

function parseCsv(text, separator) {
  const rows = [];
  let row = [], field = "", quoted = false, closed = false;
  const finishField = () => {
    row.push(field);
    field = "";
    closed = false;
    if (row.length > MAX_COLUMNS) throw Error("Limite de 100 colunas por registro.");
  };
  const finishRow = () => {
    finishField();
    if (row.some(value => value.trim())) rows.push(row);
    row = [];
    if (rows.length > MAX_ROWS + 1) throw Error("Limite de 50 mil registros.");
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (char === separator) {
      finishField();
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      finishRow();
    } else if (closed && (char === " " || char === "\t")) {
      continue;
    } else if (char === '"' && !field && !closed) {
      quoted = true;
    } else if (closed || char === '"') {
      throw Error("Aspas inválidas no CSV.");
    } else {
      field += char;
    }
  }
  if (quoted) throw Error("Campo entre aspas não foi fechado.");
  if (field || row.length || closed) finishRow();
  return rows;
}

export function loadCSV(text) {
  text = text.replace(/^\uFEFF/, "");
  if (text.includes("\0")) throw Error("CSV contém caracteres inválidos.");
  const candidates = [];
  let parseError;
  for (const separator of [";", ",", "\t"]) {
    try {
      const rows = parseCsv(text, separator);
      const width = rows[0]?.length ?? 0;
      if (width > 1) {
        const sample = rows.slice(1, 26);
        const matches = sample.filter(row => row.length === width).length;
        candidates.push({ rows, width, consistency: matches / (sample.length || 1) });
      }
    } catch (error) {
      parseError = error;
    }
  }
  candidates.sort((a, b) => b.consistency - a.consistency || b.width - a.width);
  const selected = candidates[0];
  if (!selected) throw parseError ?? Error("CSV inválido. Use duas ou mais colunas separadas por vírgula, ponto e vírgula ou tabulação.");
  const [header, ...rows] = selected.rows;
  const headers = header.map(value => value.trim());
  if (headers.some(value => !value) || new Set(headers.map(value => value.toLowerCase())).size !== headers.length) {
    throw Error("Cabeçalhos vazios ou repetidos. Corrija a primeira linha.");
  }
  if (!rows.length) throw Error("O arquivo não contém registros.");
  return { headers, rows };
}

function decimal(value, format, financial = false) {
  const text = String(value ?? "").trim();
  const clean = financial ? text.replace(/^R\$\s*/, "") : text;
  const pattern = format === "br"
    ? /^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/
    : /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/;
  if (!pattern.test(clean)) return null;
  return format === "br" ? clean.replace(/\./g, "").replace(",", ".") : clean.replace(/,/g, "");
}

export function cents(value, format) {
  const normalized = decimal(value, format, true);
  if (normalized === null) return null;
  const [whole, fraction = ""] = normalized.replace(/^[+-]/, "").split(".");
  if (fraction.replace(/0+$/, "").length > 2 || Number(whole) > 1e12) return null;
  const amount = BigInt(whole) * 100n + BigInt(fraction.slice(0, 2).padEnd(2, "0"));
  if (amount > 100_000_000_000_000n) return null;
  return normalized.startsWith("-") ? -amount : amount;
}

export function isoDate(value) {
  const text = (value ?? "").trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!iso && !br) return null;
  const normalized = iso ? text : [br[3], br[2], br[1]].join("-");
  const date = new Date(normalized + "T00:00:00Z");
  return normalized.slice(0, 4) !== "0000" && Number.isFinite(+date) && date.toISOString().slice(0, 10) === normalized
    ? normalized : null;
}

export function inspect(data, map) {
  const seen = new Map(), items = [];
  const counts = { missing: 0, duplicates: 0, financial: 0, structural: 0, dates: 0, types: 0 };
  const finance = [["Receita", map.revenue], ["Custo", map.cost], ["Outros custos", map.extraCost]];
  data.rows.forEach((row, index) => {
    const values = row.map(value => value.trim());
    const reasons = [];
    if (row.length !== data.headers.length) {
      counts.structural++;
      reasons.push("Quantidade de colunas incorreta");
    }
    if (row.length < data.headers.length || values.some(value => !value)) counts.missing++;
    const amounts = finance.map(([label, column]) => {
      if (column < 0) return null;
      const amount = cents(values[column], map.format);
      if (amount === null) reasons.push(label + (values[column] ? " inválido(a)" : " ausente"));
      return amount;
    });
    if (finance.some(([, column], i) => column >= 0 && amounts[i] === null)) counts.financial++;
    const date = map.date >= 0 ? isoDate(values[map.date]) : null;
    if (map.date >= 0 && date === null) {
      counts.dates++;
      reasons.push("Data ausente ou inválida");
    }
    if (map.field >= 0) {
      const field = values[map.field];
      const number = field && decimal(field, map.format);
      const valid = field && (map.type === "text" || (map.type === "number"
        ? number !== null && Number.isFinite(Number(number)) : isoDate(field) !== null));
      if (!valid) {
        counts.types++;
        reasons.push("Campo obrigatório ausente ou fora do tipo selecionado");
      }
    }
    if (map.key >= 0 && !values[map.key]) reasons.push("Identificador do registro ausente");
    const item = {
      row, record: index + 1, amounts, date, category: map.group >= 0 ? values[map.group] || "(Sem categoria)" : "Todos", reasons
    };
    items.push(item);
    if (reasons.length) return;
    const signature = JSON.stringify(values);
    const key = map.key >= 0 ? values[map.key] : signature;
    const previous = seen.get(key);
    if (!previous) seen.set(key, { signature, items: [item], conflict: false });
    else {
      previous.items.push(item);
      previous.conflict ||= previous.signature !== signature;
    }
  });
  for (const group of seen.values()) {
    const repeats = group.conflict ? group.items : group.items.slice(1);
    counts.duplicates += repeats.length;
    for (const item of repeats) {
      if (group.conflict) item.reasons.push("Identificador repetido com valores divergentes");
      else if (!map.includeDup) item.reasons.push(DUPLICATE);
    }
  }
  return {
    ...counts,
    records: items.filter(item => !item.reasons.length),
    rejected: items.filter(item => item.reasons.length)
  };
}

function tally(map) {
  return { count: 0, amounts: [map.revenue, map.cost, map.extraCost].map(column => column < 0 ? null : 0n) };
}

function add(total, row) {
  total.count++;
  total.amounts = total.amounts.map((sum, i) => sum === null ? null : sum + row.amounts[i]);
}

export function aggregate(rows, map) {
  const total = tally(map), groups = new Map(), months = new Map();
  for (const row of rows) {
    add(total, row);
    const month = row.date?.slice(0, 7);
    for (const [bucket, key] of [[groups, row.category], [months, month]]) {
      if (!key) continue;
      if (!bucket.has(key)) bucket.set(key, tally(map));
      add(bucket.get(key), row);
    }
  }
  const [revenue] = total.amounts;
  const mappedCosts = total.amounts.slice(1).filter(value => value !== null);
  const cost = mappedCosts.length ? mappedCosts.reduce((sum, value) => sum + value, 0n) : null;
  const result = revenue !== null && cost !== null ? revenue - cost : null;
  const count = BigInt(total.count);
  const ticket = revenue === null || !count ? null
    : (revenue + (revenue < 0n ? -1n : 1n) * (count / 2n)) / count;
  return {
    ...total, revenue, cost, result, ticket, groups, months,
    margin: result !== null && revenue > 0n ? Number(result * 100n) / Number(revenue) : null
  };
}

export function standardize(data, rows, map, rules) {
  const financialColumns = [map.revenue, map.cost, map.extraCost];
  let changed = 0;
  const output = rows.map(item => item.row.map((value, column) => {
    let next = rules.trim ? value.trim() : value;
    if (rules.categories && column === map.group) {
      next = next.trim().replace(/\s+/g, " ").toLocaleUpperCase("pt-BR");
    }
    if (rules.dates && column === map.date) next = item.date;
    const financial = rules.money ? financialColumns.indexOf(column) : -1;
    if (financial >= 0) next = decimalCents(item.amounts[financial]).replace(".", ",");
    if (next !== value) changed++;
    return next;
  }));
  return { output: [data.headers, ...output], changed };
}

export function decimalCents(amount) {
  const positive = amount < 0n ? -amount : amount;
  return (amount < 0n ? "-" : "") + positive / 100n + "." + String(positive % 100n).padStart(2, "0");
}

export function csvText(rows) {
  return rows.map(row => row.map(value => {
    let text = String(value ?? "");
    // Preserve plain signed numbers without allowing spreadsheet expressions.
    const negativeNumber = /^-\d+(?:[,.]\d+)?$/.test(text);
    if (!negativeNumber && /^[\s\uFEFF]*[=+@＝＋＠－-]|^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }).join(";")).join("\r\n");
}

export const HORIZONTE_CSV = `Viagem;Data;Veículo;Receita;Combustível;Outros custos
H01;03/09/2026;Caminhão A;3000,00;1000,00;400,00
H02;22/09/2026;Caminhão B;3500,00;1100,00;450,00
H03;04/10/2026;Caminhão A;4000,00;1400,00;500,00
H04;17/10/2026;Caminhão B;3200,00;1000,00;300,00
H05;11/11/2026;Caminhão C;3800,00;1200,00;350,00
H03;04/10/2026;Caminhão A;4000,00;1400,00;500,00
H06;19/11/2026;Caminhão A;2500,00;;200,00
H07;31/11/2026;Caminhão B;5000,00;1500,00;250,00`;
