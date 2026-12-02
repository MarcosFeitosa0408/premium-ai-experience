import assert from "node:assert/strict";
import test from "node:test";
import { aggregate, cents, csvText, decimalCents, HORIZONTE_CSV, inspect, isoDate, loadCSV, standardize } from "../analysis.js";

const map = { key: 0, date: 1, group: 2, revenue: 3, cost: 4, extraCost: 5, field: -1, type: "text", format: "br", includeDup: false };

test("Horizonte: cinco registros únicos e válidos compõem os indicadores financeiros", () => {
  const source = loadCSV(HORIZONTE_CSV);
  const quality = inspect(source, map);
  const total = aggregate(quality.records, map);
  assert.equal(total.count, 5);
  assert.deepEqual(total.amounts, [1_750_000n, 570_000n, 200_000n]);
  assert.equal(total.cost, 770_000n);
  assert.equal(total.result, 980_000n);
  assert.equal(total.margin, 56);
  assert.equal(total.ticket, 350_000n);
  assert.equal(quality.duplicates, 1);
  assert.equal(quality.missing, 1);
  assert.equal(quality.financial, 1);
  assert.equal(quality.dates, 1);
  assert.deepEqual(quality.rejected.map(item => item.record), [6, 7, 8]);
  assert.equal(total.months.size, 3);
  assert.equal(total.groups.get("Caminhão A").amounts[0], 700_000n);
});

test("Leitura preserva campos, aspas e largura divergente; recusa CSV ausente ou inválido", () => {
  const csv = loadCSV('\uFEFFNome;Valor\r\n"  linha ""A""\nB  ";1,25\r\nCurta\r\n');
  assert.deepEqual(csv.rows, [['  linha "A"\nB  ', "1,25"], ["Curta"]]);
  assert.deepEqual(loadCSV("a\tb\n1\t2").rows, [["1", "2"]]);
  assert.deepEqual(loadCSV('a,b\n1,"dois"').rows, [["1", "dois"]]);
  assert.equal(inspect(csv, { ...map, revenue: -1, cost: -1, extraCost: -1, key: -1, date: -1 }).structural, 1);
  for (const invalid of ["", "a;b", 'a;b\n1;"aberto', "a;A\n1;2", "a;\n1;2", "a;b\n1;\0"]) {
    assert.throws(() => loadCSV(invalid));
  }
});

test("Valores monetários exatos e calendários válidos", () => {
  assert.equal(cents("R$ 1.234,50", "br"), 123450n);
  assert.equal(cents("-1,234.50", "intl"), -123450n);
  assert.equal(cents("0,0100", "br"), 1n);
  for (const invalid of ["", "0,001", "1,2,3", "1e5", "Infinity", "1.000.000.000.000,01"]) {
    assert.equal(cents(invalid, "br"), null);
  }
  assert.equal(decimalCents(-1n), "-0.01");
  assert.equal(isoDate("29/02/2024"), "2024-02-29");
  assert.equal(isoDate("2025-02-29"), null);
  assert.equal(isoDate("31/04/2026"), null);
  assert.equal(isoDate("2026-00-15"), null);
});

test("Identificadores em conflito e validação de campo independente", () => {
  const source = loadCSV("id;valor;quantidade\n1;10;3\n1;20;3\n2;30;inválido\n3;40;4\n3;40;4");
  const options = { ...map, revenue: 1, cost: -1, extraCost: -1, date: -1, group: -1, field: 2, type: "number" };
  const quality = inspect(source, options);
  assert.deepEqual(quality.records.map(item => item.record), [4]);
  assert.equal(quality.types, 1);
  assert.equal(quality.duplicates, 3);
  assert.equal(inspect(source, { ...options, includeDup: true }).records.length, 2);
  const total = aggregate(quality.records, options);
  assert.equal(total.cost, null);
  assert.equal(total.result, null);
  assert.equal(total.margin, null);
  assert.equal(total.ticket, 4000n);
});

test("Tratamento gera cópia e exportação neutraliza expressões de planilha", () => {
  const data = loadCSV("id;data;grupo;receita;custo;outros\n1;01/12/2026; Grupo  a ;1.200,00;-2,40;0");
  const original = structuredClone(data);
  const { records } = inspect(data, map);
  const processed = standardize(data, records, map, { trim: true, categories: true, dates: true, money: true });
  assert.deepEqual(processed.output[1], ["1", "2026-12-01", "GRUPO A", "1200,00", "-2,40", "0,00"]);
  assert.equal(processed.changed, 4);
  assert.deepEqual(data, original);
  assert.equal(csvText([['=1+1', ' -1+2', '+A1', '\ttexto', '＠SUM(1)', '-2,40', 'campo"']]),
    `"'=1+1";"' -1+2";"'+A1";"'\ttexto";"'＠SUM(1)";"-2,40";"campo"""`);
});
