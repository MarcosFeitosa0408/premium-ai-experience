const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const test = require("node:test");
const { chromium } = require("playwright");

const baseURL = process.env.TEST_BASE_URL || "http://localhost:3012";
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(new URL(baseURL).hostname));

async function expectText(page, target, text) {
  await page.locator(target).filter({ hasText: text }).waitFor();
}

async function downloadText(page, id, expectedName) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator(id).click()]);
  assert.equal(download.suggestedFilename(), expectedName);
  return readFile(await download.path(), "utf8");
}

test("Navegação da vitrine à Central, exportações, impressão e layout móvel", { timeout: 60_000 }, async () => {
  const { HORIZONTE_CSV } = await import("../analysis.js");
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const options = { baseURL, acceptDownloads: true };
  const clientContext = await browser.newContext(options);
  const adminContext = await browser.newContext(options);
  let id;
  try {
    const client = await clientContext.newPage();
    const admin = await adminContext.newPage();
    client.setDefaultTimeout(10_000);
    admin.setDefaultTimeout(10_000);
    const errors = [];
    for (const page of [client, admin]) page.on("pageerror", error => errors.push(error.message));
    await client.goto("/");
    for (const panel of ["#sim-bi", "#sim-auto", "#sim-quality"]) {
      const simulator = client.locator('[aria-controls="' + panel.slice(1) + '"]');
      await simulator.click();
      await client.locator(panel).waitFor();
    }
    await client.locator("#q-run").click();
    await client.locator("#q-reject").waitFor();
    await client.locator("#service").selectOption("1");
    assert.match(decodeURIComponent(await client.locator("#quote").getAttribute("href")), /Automação Inteligente/);
    await client.locator("#request-service").click();
    assert.equal(await client.locator('[name="service"]').inputValue(), "1");
    for (const [name, value] of Object.entries({ company: "Transportadora Horizonte", contact: "Pessoa Fictícia",
      phone: "11900000000", need: "Consolidação de viagens (base fictícia)" })) {
      await client.locator('[name="' + name + '"]').fill(value);
    }
    await client.locator('[name="consent"]').check();
    const registered = client.waitForResponse(response => response.url().endsWith("/api/register"));
    await client.getByRole("button", { name: "Registrar e solicitar atendimento" }).click();
    id = (await (await registered).json()).id;
    assert.match(decodeURIComponent(await client.locator("#wa").getAttribute("href")), new RegExp(id));
    await admin.goto("/admin");
    await admin.locator('[name="key"]').fill("local-fixture-key-not-a-cloud-credential");
    await admin.getByRole("button", { name: "Entrar", exact: true }).click();
    const lead = admin.locator("#leads section").filter({ hasText: id });
    await expectText(admin, "#leads", /Serviço selecionado.*Automação Inteligente/s);
    await lead.getByRole("button", { name: "Autorizar / gerar novo código" }).click();
    const codeLabel = lead.getByText(/^Código: [a-f0-9]{64}/);
    const [, code] = (await codeLabel.innerText()).match(/^Código: ([a-f0-9]{64})/);
    await client.locator('[name="code"]').fill(code);
    await client.getByRole("button", { name: "Liberar avaliação preliminar" }).click();
    await client.waitForURL("**/client");
    await client.locator("#file").setInputFiles({ name: "horizonte.csv", mimeType: "text/csv", buffer: Buffer.from(HORIZONTE_CSV) });
    await client.locator("#share").check();
    await client.locator("#consent").click();
    await expectText(client, "#shareStatus", /Autorização registrada/);
    client.once("dialog", dialog => dialog.accept());
    const sent = client.waitForResponse(response => response.url().endsWith("/api/client/upload"));
    await client.locator("#sendFile").click();
    assert.equal((await sent).status(), 201);
    await client.reload();
    await expectText(client, "#fileStatus", /horizonte\.csv/);
    await admin.locator("#reload").click();
    await lead.getByRole("link", { name: "Abrir planilha recebida para análise" }).click();
    await expectText(admin, "#status", /Transportadora Horizonte.*horizonte\.csv/);
    for (const [field, column] of Object.entries({ key: 0, date: 1, group: 2, revenue: 3, cost: 4, extraCost: 5 })) {
      await admin.locator("#" + field).selectOption(String(column));
    }
    await admin.locator("#run").click();
    for (const amount of ["17.500,00", "5.700,00", "2.000,00", "7.700,00", "9.800,00", "3.500,00", "56%"]) {
      await expectText(admin, "#kpis", amount);
    }
    await admin.locator("#bars button").filter({ hasText: "Caminhão A" }).click();
    await expectText(admin, "#kpis", "7.000,00");
    await admin.locator("#timeline button").filter({ hasText: "2026-09" }).click();
    await expectText(admin, "#kpis", "3.000,00");
    await admin.locator("#monthFilter").selectOption("");
    await admin.locator("#filter").selectOption("");
    await admin.locator("#showAutomation").click();
    await admin.locator("#categoryRule").check();
    await admin.locator("#dateRule").check();
    await admin.locator("#moneyRule").check();
    await admin.locator("#process").click();
    await expectText(admin, "#processStatus", "Cópia de 5 registros");
    assert.match(await downloadText(admin, "#exportProcessed", "registros-tratados.csv"), /"2026-09-03";"CAMINHÃO A"/);
    assert.match(await downloadText(admin, "#exportSummary", "consolidacao-por-categoria.csv"), /"CAMINHÃO A";"2";"7000,00"/);
    for (const [field, value] of Object.entries({ manual: 60, after: 15, frequency: 22, hourly: 30 })) {
      await admin.locator("#" + field).fill(String(value));
    }
    await admin.locator("#estimate button").click();
    await expectText(admin, "#estimateOutput", "495,00");
    await admin.locator("#showQuality").click();
    await expectText(admin, "#quality", "62,5%");
    assert.match(await downloadText(admin, "#exportValid", "registros-aceitos.csv"), /"H05";"11\/11\/2026"/);
    const rejected = await downloadText(admin, "#exportBad", "registros-revisao.csv");
    assert.match(rejected, /Combustível|Custo ausente/);
    assert.match(rejected, /Data ausente ou inválida/);

    await admin.setViewportSize({ width: 390, height: 844 });
    for (const module of ["#showBI", "#showAutomation", "#showQuality"]) {
      await admin.locator(module).click();
      assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await admin.emulateMedia({ media: "print" });
    for (const part of ["#bi", "#automation", "#qualityPanel", ".print-summary"]) {
      await admin.locator(part).waitFor();
    }
    assert.ok((await admin.pdf({ format: "A4" })).length > 1000);
    await admin.emulateMedia({ media: "screen" });
    await admin.locator("#file").setInputFiles({ name: "invalido.csv", mimeType: "text/csv", buffer: Buffer.from('A;B\n1;"aberto') });
    await expectText(admin, "#status", /CSV|Aspas|aspas/);
    assert.equal(await admin.locator("#report").isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    if (id) {
      await adminContext.request.post("/api/admin/delete", {
        headers: { Origin: new URL(baseURL).origin }, data: { id }
      });
    }
    await browser.close();
  }
});
