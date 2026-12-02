import { loadCSV } from "./analysis.js";

// Cloudflare Pages Advanced Mode. All sensitive routes fail closed.
// Source code is public; credentials and customer data are never in the repository.
const WORKSPACE = String.raw`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Análise local de planilhas CSV, indicadores e qualidade de dados">
<title>Central Profissional | Premium AI Experience</title>
<style>
:root{color-scheme:dark;--bg:#080c20;--panel:#151c39;--cyan:#77eaff;--muted:#b9c5e5;--border:#465075}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at top right,#38216d,transparent 50%),var(--bg);color:#f3f5ff;font:15px/1.55 system-ui,sans-serif}main,header,footer{max-width:1200px;margin:auto;padding:24px}header{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center}a{color:var(--cyan)}h1{font-size:clamp(2rem,5vw,3.8rem);line-height:1.1;margin:12px 0}h2{margin-top:0}p,small{color:var(--muted)}.eyebrow{color:var(--cyan);letter-spacing:.16em;font-size:.78rem;font-weight:700}.panel{background:linear-gradient(135deg,#19274e,#1d1640);border:1px solid var(--border);border-radius:18px;padding:22px;margin:18px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}.kpi{background:#10182f;border:1px solid var(--border);border-radius:12px;padding:16px}.kpi b{display:block;color:var(--cyan);font-size:clamp(1rem,2.2vw,1.65rem);overflow-wrap:anywhere}label{display:block;font-weight:600}select,input,button{font:inherit}select,input[type=file]{display:block;width:100%;padding:10px;margin:6px 0;background:#11182d;color:white;border:1px solid var(--border);border-radius:8px}button{background:#75def7;color:#10152e;padding:10px 16px;border:0;border-radius:9px;cursor:pointer;font-weight:700;margin:5px 5px 5px 0}button.secondary{background:#303b64;color:white}button:disabled{opacity:.5;cursor:not-allowed}:focus-visible{outline:3px solid #c4a0ff;outline-offset:3px}.warn{color:#ffd18e}.good{color:#8ce7c7}.scroll{overflow:auto;max-height:360px}table{width:100%;border-collapse:collapse;font-size:.85rem}td,th{text-align:left;padding:9px;border-bottom:1px solid var(--border);white-space:nowrap}th{position:sticky;top:0;background:#17213d}.bar{height:12px;border-radius:9px;background:linear-gradient(90deg,#6cecff,#9c78ff);min-width:0}.barline{display:grid;grid-template-columns:minmax(90px,1fr) 2fr minmax(80px,auto);gap:12px;align-items:center;margin:12px 0}.barline span{overflow-wrap:anywhere}li{margin:8px 0}[hidden]{display:none!important}footer{color:var(--muted)}@media(max-width:550px){main,header,footer{padding:15px}.panel{padding:15px}.barline{grid-template-columns:1fr 1fr}.barline .track{grid-column:1/-1}}

.report-tools{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.report-tools button[aria-pressed="false"]{background:#303b64;color:white}
.filters{margin-bottom:16px}
#status,#reportSource{overflow-wrap:anywhere}
input[type=number]{display:block;width:100%;background:#11182d;color:white;border:1px solid var(--border);border-radius:8px;padding:10px;margin:6px 0}
fieldset{border:1px solid var(--border);border-radius:8px;margin:0 0 10px;padding:10px 14px}
fieldset label{margin:4px 0}
.barline button{text-align:left;margin:0;overflow-wrap:anywhere;min-width:0;background:#303b64;color:white;padding:6px 9px}
.chart-list{max-height:390px;overflow:auto;padding:4px}
.print-summary{display:none}
@media print{
 body{background:white;color:black;font:12pt system-ui}
 header,footer,button,nav,form,fieldset,.filters,#sourcePanel,#mapping,.report-tools{display:none!important}
 p,small,.kpi b{color:#111}
 .panel,.kpi{background:white;border-color:#888}
 .print-summary,#report:not([hidden]) .module[hidden]{display:block!important}
 .chart-list,.scroll{max-height:none;overflow:visible}
 .barline button{display:block!important;color:#111;background:white;padding:0}
 th{position:static;background:white}
 .grid{grid-template-columns:repeat(3,1fr)}
}
</style>
</head>
<body>
<header>
  <strong class="eyebrow">MF / PREMIUM AI EXPERIENCE</strong>
  <a href="/admin">← Painel administrativo</a>
</header>
<main>
  <h1>Central Profissional de Análise</h1>
  <section class="panel" id="sourcePanel" aria-labelledby="dataTitle">
    <h2 id="dataTitle">Fonte de dados</h2>
    <label for="file">Importar CSV ou TSV UTF-8 até 10 MB</label>
    <input id="file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values">
    <p>Use planilhas autorizadas com cabeçalhos na primeira linha. O processamento é feito no navegador.</p>
    <button id="demo">Abrir exemplo fictício</button>
    <button id="template" class="secondary">Baixar CSV de exemplo</button>
    <button id="clear" class="secondary">Limpar dados</button>
    <p id="status" role="status">Nenhuma base importada.</p>
  </section>
  <section id="mapping" class="panel" aria-labelledby="mappingTitle" hidden>
    <h2 id="mappingTitle">Mapeamento de colunas</h2>
    <p>Selecione os campos disponíveis e use valores por registro. Confirme se o custo principal já inclui outros custos antes de mapear os dois.</p>
    <div class="grid">
      <label>Receita<select id="revenue"></select></label>
      <label>Custo principal<select id="cost"></select></label>
      <label>Outros custos<select id="extraCost"></select></label>
      <label>Data<select id="date"></select></label>
      <label>Agrupar por<select id="group"></select></label>
      <label>Identificador único<select id="key"></select></label>
      <label>Campo obrigatório<select id="field"></select></label>
      <label>Tipo do campo obrigatório<select id="fieldType"><option value="text">Texto</option><option value="number">Número</option><option value="date">Data</option></select></label>
      <label>Formato numérico<select id="format"><option value="br">Brasil · 1.234,56</option><option value="intl">Internacional · 1,234.56</option></select></label>
    </div>
    <p>Datas aceitas em DD/MM/AAAA ou AAAA-MM-DD. Sem identificador, a qualidade compara a linha inteira.</p>
    <label><input id="includeDup" type="checkbox"> Incluir cópias idênticas confirmadas como legítimas</label>
    <button id="run">Analisar dados</button>
    <p id="mappingMsg" role="status"></p>
  </section>
  <section id="report" hidden>
    <div class="panel report-tools">
      <nav aria-label="Módulos da Central">
        <button id="showBI" aria-pressed="true" aria-controls="bi">Business Intelligence</button>
        <button id="showAutomation" aria-pressed="false" aria-controls="automation">Automação Inteligente</button>
        <button id="showQuality" aria-pressed="false" aria-controls="qualityPanel">Qualidade de Dados</button>
      </nav>
      <button id="print" class="secondary">Imprimir / salvar PDF</button>
    </div>
    <div class="panel print-summary">
      <h2>Relatório de análise</h2>
      <p id="reportSource"></p>
      <p id="reportFilters"></p>
    </div>
    <section class="panel module" id="bi" aria-labelledby="biTitle">
      <h2 id="biTitle">Business Intelligence</h2>
      <div class="grid filters">
        <label>Categoria<select id="filter"></select></label>
        <label>Mês<select id="monthFilter"></select></label>
      </div>
      <p id="biStatus" role="status"></p>
      <div class="grid" id="kpis"></div>
      <p>Resultado simplificado = receita − custos mapeados. O cálculo cobre as colunas informadas. Valores em reais.</p>
      <h3>Comparativo por categoria</h3>
      <div id="bars"></div>
      <h3>Evolução mensal</h3>
      <div id="timeline"></div>
      <p id="chartNote"></p>
    </section>
    <section class="panel module" id="automation" aria-labelledby="automationTitle" hidden>
      <h2 id="automationTitle">Automação Inteligente</h2>
      <h3>Recomendações da análise</h3>
      <ul id="insights"></ul>
      <h3>Tratamento configurável</h3>
      <p>As regras geram uma nova cópia dos registros aceitos. A fonte e os indicadores continuam a usar os dados importados.</p>
      <fieldset>
        <legend>Regras para a cópia</legend>
        <label><input id="trimRule" type="checkbox" checked> Remover espaços no início e no fim</label>
        <label><input id="categoryRule" type="checkbox"> Uniformizar categoria em maiúsculas e espaços simples</label>
        <label><input id="dateRule" type="checkbox"> Padronizar datas mapeadas em AAAA-MM-DD</label>
        <label><input id="moneyRule" type="checkbox"> Padronizar valores financeiros mapeados com vírgula decimal</label>
      </fieldset>
      <button id="process">Aplicar regras à cópia</button>
      <button id="exportProcessed" class="secondary" disabled>Exportar cópia tratada</button>
      <button id="exportSummary" class="secondary" disabled>Exportar consolidação por categoria</button>
      <p id="processStatus" role="status"></p>
      <h3>Estimativa operacional</h3>
      <p>Simulação mensal com as premissas informadas. O valor estima o tempo recuperado.</p>
      <form id="estimate">
        <div class="grid">
          <label>Minutos manuais por execução<input id="manual" type="number" min="0" max="100000" step="any" required></label>
          <label>Minutos após automação<input id="after" type="number" min="0" max="100000" step="any" required></label>
          <label>Execuções por mês<input id="frequency" type="number" min="1" max="1000000" step="1" required></label>
          <label>Valor por hora (R$)<input id="hourly" type="number" min="0" max="1000000" step="0.01" required></label>
        </div>
        <button>Calcular estimativa</button>
      </form>
      <p id="estimateStatus" role="status"></p>
      <div class="grid" id="estimateOutput"></div>
    </section>
    <section class="panel module" id="qualityPanel" aria-labelledby="qualityTitle" hidden>
      <h2 id="qualityTitle">Análise e Qualidade de Dados</h2>
      <div class="grid" id="quality"></div>
      <p>Os apontamentos podem se sobrepor. Campos opcionais vazios são sinalizados e preservados. Esta visão considera a base inteira.</p>
      <button id="exportValid">Exportar registros aceitos</button>
      <button id="exportBad" class="secondary">Exportar registros para revisão</button>
      <h3>Registros para revisão</h3>
      <div class="scroll" id="review" tabindex="0" role="region" aria-label="Registros para revisão"></div>
      <h3>Amostra de registros aceitos</h3>
      <p>Até 50 registros por tabela. As exportações incluem todos os registros de cada conjunto.</p>
      <div class="scroll" id="preview" tabindex="0" role="region" aria-label="Registros aceitos"></div>
    </section>
  </section>
</main>
<footer>Premium AI Experience · Ambiente privado</footer>
<script type="module" src="/workspace.js"></script>
</body>
</html>
`;
const ADMIN="<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Portal profissional | Premium AI Experience</title><style>:root{color-scheme:dark;--cyan:#79eaff;--muted:#c0cae8}*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,sans-serif;color:#f5f6ff;background:radial-gradient(ellipse at top right,#362265,transparent 65%),#080c20}main{max-width:1000px;margin:auto;padding:28px}a{color:var(--cyan)}h1{font-size:clamp(1.9rem,5vw,3.5rem);line-height:1.1}h2{line-height:1.25}p,small{color:var(--muted)}.panel{background:#192342;border:1px solid #46567f;padding:22px;border-radius:18px;margin:18px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}label{display:block;margin:12px 0}input:not([type=checkbox]),textarea{display:block;width:100%;padding:11px;border:1px solid #657399;border-radius:8px;background:#10182f;color:white;font:inherit}button,.btn{display:inline-block;padding:11px 16px;border:0;border-radius:9px;background:#7be5ff;color:#12172d;font:inherit;font-weight:700;text-decoration:none;cursor:pointer;margin:5px 5px 5px 0}button.secondary{background:#35416a;color:white}button:disabled{opacity:.5;cursor:not-allowed}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #c5a8ff;outline-offset:2px}.warn{color:#ffc48e}.good{color:#8ce7c7}.kpi{border:1px solid #46567f;padding:12px;border-radius:10px}.kpi b{display:block;font-size:1.4rem;color:var(--cyan)}[hidden]{display:none!important}code{overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere}@media(max-width:550px){main{padding:16px}.panel{padding:15px}}</style></head><body><main><a href=\"/\">← Soluções empresariais</a><p>PREMIUM AI EXPERIENCE PRO</p><h1>Portal profissional</h1><section id=\"loginPanel\" class=\"panel\"><h2>Acesso do administrador</h2><form id=\"login\"><label>Chave de acesso privada<input type=\"password\" name=\"key\" required autocomplete=\"current-password\" maxlength=\"256\"></label><button>Entrar</button></form><p id=\"loginStatus\" role=\"status\"></p></section><section id=\"privatePanel\" hidden><div class=\"panel\"><h2>Central de trabalho</h2><a class=\"btn\" href=\"/admin/workspace\">Abrir análise profissional de planilhas</a><button id=\"reload\" class=\"secondary\">Atualizar cadastros</button><button id=\"logout\" class=\"secondary\">Sair</button><p>Autorize somente após conversar com o responsável. O código é válido por sete dias e pode ser revogado. Envie-o ao cliente pelo canal de contato confirmado. Os arquivos enviados expressamente pelo cliente aparecem abaixo do respectivo cadastro.</p><p id=\"adminStatus\" role=\"status\"></p></div><div id=\"leads\"></div></section></main><script>const $=id=>document.getElementById(id);async function api(url,body){const r=await fetch(url,{method:body===undefined?\"GET\":\"POST\",headers:body===undefined?{}:{\"Content-Type\":\"application/json\"},body:body===undefined?undefined:JSON.stringify(body),credentials:\"same-origin\",cache:\"no-store\"});const v=await r.json();if(!r.ok)throw Error(v.error||\"Operação indisponível.\");return v}function msg(id,s){$(id).textContent=s}function wa(id,text){return \"https://wa.me/5511952247141?text=\"+encodeURIComponent(text+\" Protocolo: \"+id)}function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}function addButton(container,label,fn){const b=el(\"button\",label);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){msg(\"adminStatus\",e.message)}finally{b.disabled=false}};container.append(b)}function date(n){return n?new Date(n*1000).toLocaleString(\"pt-BR\"):\"Não concedida\"}async function load(){const v=await api(\"/api/admin/leads\");$(\"loginPanel\").hidden=true;$(\"privatePanel\").hidden=false;$(\"leads\").replaceChildren();if(!v.leads.length)$(\"leads\").append(el(\"p\",\"Nenhum cadastro.\"));for(const l of v.leads){const c=el(\"section\");c.className=\"panel\";c.append(el(\"h2\",l.company+\" — \"+l.contact),el(\"p\",\"Protocolo: \"+l.id+\" | \"+l.status),el(\"p\",\"WhatsApp: \"+l.phone+\" | E-mail: \"+(l.email||\"Não informado\")),el(\"p\",\"Necessidade: \"+l.need),el(\"p\",\"Cadastro autorizado: \"+date(l.contact_consent_at)),el(\"p\",\"Compartilhamento de planilha autorizado: \"+date(l.share_consent_at)),el(\"p\",\"Validade do acesso: \"+date(l.access_expires)));addButton(c,\"Autorizar / gerar novo código\",async()=>{const r=await api(\"/api/admin/approve\",{id:l.id});const box=el(\"p\",\"Código: \"+r.code+\" — envie ao cliente. Não será exibido novamente.\");c.append(box);const copy=el(\"button\",\"Copiar código\");copy.onclick=()=>navigator.clipboard.writeText(r.code).catch(()=>msg(\"adminStatus\",\"Copie o código manualmente.\"));c.append(copy);msg(\"adminStatus\",\"Acesso autorizado. Copie o código antes de atualizar a lista.\")});addButton(c,\"Revogar acesso\",async()=>{await api(\"/api/admin/revoke\",{id:l.id});await load()});addButton(c,\"Excluir cadastro\",async()=>{if(!confirm(\"Excluir este cadastro, consentimentos e arquivo recebido?\"))return;await api(\"/api/admin/delete\",{id:l.id});await load()});const files=el(\"div\");files.append(el(\"h3\",\"Arquivos recebidos\"));if(l.file_name){files.append(el(\"p\",l.file_name+\" · \"+l.file_size+\" bytes · recebido em \"+date(l.file_received_at)));if(l.file_available){const open=el(\"a\",\"Abrir planilha recebida para análise\");open.className=\"btn\";open.href=\"/admin/workspace?lead=\"+encodeURIComponent(l.id);files.append(open)}else files.append(el(\"p\",\"Acesso ao arquivo bloqueado: autorização indisponível.\"));addButton(files,\"Excluir arquivo recebido\",async()=>{if(!confirm(\"Excluir a cópia ativa da planilha?\"))return;await api(\"/api/admin/file/delete\",{id:l.id});await load()})}else files.append(el(\"p\",\"Nenhuma planilha recebida.\"));c.append(files);$(\"leads\").append(c)}}$(\"login\").onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;try{await api(\"/api/admin/login\",{key:form.elements.key.value});form.reset();await load()}catch(err){msg(\"loginStatus\",err.message)}};$(\"reload\").onclick=()=>load().catch(e=>msg(\"adminStatus\",e.message));$(\"logout\").onclick=async()=>{try{await api(\"/api/admin/logout\",{});location.reload()}catch(e){msg(\"adminStatus\",e.message)}};load().catch(()=>{});</script></body></html>";
const CLIENT="<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Avaliação preliminar | Premium AI Experience</title><style>:root{color-scheme:dark;--cyan:#79eaff;--muted:#c0cae8}*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,sans-serif;color:#f5f6ff;background:radial-gradient(ellipse at top right,#362265,transparent 65%),#080c20}main{max-width:1000px;margin:auto;padding:28px}a{color:var(--cyan)}h1{font-size:clamp(1.9rem,5vw,3.5rem);line-height:1.1}h2{line-height:1.25}p,small{color:var(--muted)}.panel{background:#192342;border:1px solid #46567f;padding:22px;border-radius:18px;margin:18px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}label{display:block;margin:12px 0}input:not([type=checkbox]),textarea{display:block;width:100%;padding:11px;border:1px solid #657399;border-radius:8px;background:#10182f;color:white;font:inherit}button,.btn{display:inline-block;padding:11px 16px;border:0;border-radius:9px;background:#7be5ff;color:#12172d;font:inherit;font-weight:700;text-decoration:none;cursor:pointer;margin:5px 5px 5px 0}button.secondary{background:#35416a;color:white}button:disabled{opacity:.5;cursor:not-allowed}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #c5a8ff;outline-offset:2px}.warn{color:#ffc48e}.good{color:#8ce7c7}.kpi{border:1px solid #46567f;padding:12px;border-radius:10px}.kpi b{display:block;font-size:1.4rem;color:var(--cyan)}[hidden]{display:none!important}code{overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere}@media(max-width:550px){main{padding:16px}.panel{padding:15px}}</style></head><body><main><a href=\"/\">← Soluções empresariais</a><p>PREMIUM AI EXPERIENCE · AVALIAÇÃO AUTORIZADA</p><h1>Diagnóstico preliminar gratuito</h1><p>Seu código foi aprovado pelo administrador. Esta avaliação ocorre no navegador: o arquivo não é enviado automaticamente. Você decide se deseja enviá-lo ao analista após a avaliação.</p><section class=\"panel\"><h2>1. Importar arquivo CSV UTF-8</h2><p>Se estiver no Excel, salve como CSV UTF-8. Limite: 10 MB, 50 mil registros e 100 colunas. A primeira linha deve ser o cabeçalho. Não utilize dados pessoais ou confidenciais desnecessários.</p><input id=\"file\" type=\"file\" accept=\".csv,.tsv\"><button id=\"clear\" class=\"secondary\">Limpar avaliação</button><p id=\"status\" role=\"status\">Selecione uma planilha.</p><div id=\"summary\" class=\"grid\"></div></section><section class=\"panel\"><h2>2. Solicitar resultado profissional</h2><p>O relatório completo, os dados tratados, os indicadores financeiros personalizados e as recomendações dependem do atendimento contratado. Converse com o Analista de Dados BI Marcos Feitosa.</p><p>Se desejar compartilhar sua planilha, você precisa autorizar expressamente o uso do arquivo para avaliar a necessidade e elaborar a proposta ou executar o serviço acordado. A autorização não envia arquivo algum por si só. Após registrá-la, use o botão de envio para armazenar uma cópia CSV no portal privado do analista. Envie apenas os dados necessários e não inclua senhas, dados sensíveis ou informações de terceiros sem autorização. Um arquivo de até 256 KB por cadastro nesta fase. Combine um canal seguro e confirme que possui autorização da empresa e dos titulares quando aplicável.</p><label><input id=\"share\" type=\"checkbox\"> Autorizo expressamente o compartilhamento voluntário da planilha com Marcos Feitosa para a finalidade informada, e confirmo que tenho autorização para disponibilizar esses dados. Posso revogar esta autorização antes de compartilhar o arquivo ou solicitar a exclusão dos dados.</label><button id=\"consent\">Registrar autorização de compartilhamento</button><button id=\"withdraw\" class=\"secondary\">Revogar autorização de compartilhamento</button><p id=\"shareStatus\" role=\"status\"></p><h3>Enviar planilha ao analista</h3><p>O arquivo selecionado acima será enviado somente se você clicar abaixo. O envio não contrata nenhum serviço. A revogação do compartilhamento remove a cópia ativa do portal; cópias já exportadas e backups podem exigir tratamento separado.</p><button id=\"sendFile\">Enviar planilha autorizada</button><p id=\"fileStatus\" role=\"status\"></p><a id=\"contact\" class=\"btn\" target=\"_blank\" rel=\"noopener noreferrer\">Solicitar orçamento pelo WhatsApp</a></section><button id=\"exit\" class=\"secondary\">Encerrar acesso</button></main><script>const $=id=>document.getElementById(id);async function api(url,body){const r=await fetch(url,{method:body===undefined?\"GET\":\"POST\",headers:body===undefined?{}:{\"Content-Type\":\"application/json\"},body:body===undefined?undefined:JSON.stringify(body),credentials:\"same-origin\",cache:\"no-store\"});const v=await r.json();if(!r.ok)throw Error(v.error||\"Operação indisponível.\");return v}function msg(id,s){$(id).textContent=s}function wa(id,text){return \"https://wa.me/5511952247141?text=\"+encodeURIComponent(text+\" Protocolo: \"+id)}function parseCSV(text,sep){\n text=text.replace(/^\\uFEFF/,\"\");let rows=[],row=[],s=\"\",quoted=false,closed=false;\n for(let i=0;i<text.length;i++){let c=text[i];if(quoted){if(c==='\"'){if(text[i+1]==='\"'){s+='\"';i++}else{quoted=false;closed=true}}else s+=c;continue}\n if(c===sep){row.push(s.trim());s=\"\";closed=false}\n else if(c===\"\\n\"||c===\"\\r\"){if(c===\"\\r\"&&text[i+1]===\"\\n\")i++;row.push(s.trim());rows.push(row);row=[];s=\"\";closed=false}\n else if(c==='\"'&&!s&&!closed)quoted=true;\n else if(closed&&c!==\" \"&&c!==\"\\t\"||c==='\"')throw Error(\"Aspas inválidas no CSV.\");\n else if(!closed)s+=c;\n }if(quoted)throw Error(\"Campo entre aspas não foi fechado.\");if(s||row.length||closed){row.push(s.trim());rows.push(row)}\n return rows.filter(r=>r.some(c=>c!==\"\"));\n}\nfunction loadCSV(text){\n let choices=[];for(const sep of [\";\",\",\",\"\\t\"]){try{let rows=parseCSV(text,sep);if(rows.length&&rows[0].length>1)choices.push(rows)}catch(e){}}\n if(!choices.length)throw Error(\"CSV inválido: use cabeçalho e pelo menos duas colunas separadas por vírgula, ponto e vírgula ou tabulação.\");\n choices.sort((a,b)=>b[0].length-a[0].length);let rows=choices[0], headers=rows.shift();if(headers.some(h=>!h)||new Set(headers.map(h=>h.toLowerCase())).size!==headers.length)throw Error(\"Cabeçalhos vazios ou repetidos. Corrija a primeira linha.\");\n if(!rows.length)throw Error(\"O arquivo não contém registros.\");if(rows.length>50000||headers.length>100)throw Error(\"Limite desta versão: 50 mil registros e 100 colunas.\");return {headers,rows};\n}\nlet generation=0;function clear(){generation++;$(\"file\").value=\"\";$(\"summary\").replaceChildren();msg(\"status\",\"Selecione uma planilha.\")}function card(label,value){const c=document.createElement(\"div\");c.className=\"kpi\";const s=document.createElement(\"span\"),b=document.createElement(\"b\");s.textContent=label;b.textContent=value.toLocaleString(\"pt-BR\");c.append(s,b);$(\"summary\").append(c)}$(\"clear\").onclick=clear;$(\"file\").onchange=async e=>{const f=e.target.files[0];const g=++generation;$(\"summary\").replaceChildren();if(!f)return;try{if(f.size>10*1024*1024)throw Error(\"Arquivo acima de 10 MB.\");const raw=new TextDecoder(\"utf-8\",{fatal:true}).decode(await f.arrayBuffer());if(g!==generation)return;const d=loadCSV(raw),seen=new Set();let repeats=0,missing=0,structure=0;for(const r of d.rows){const k=JSON.stringify(r);if(seen.has(k))repeats++;seen.add(k);if(r.length<d.headers.length||r.some(x=>!x))missing++;if(r.length!==d.headers.length)structure++}card(\"Registros\",d.rows.length);card(\"Colunas\",d.headers.length);card(\"Linhas idênticas repetidas\",repeats);card(\"Linhas com campos ausentes\",missing);card(\"Estrutura incorreta\",structure);msg(\"status\",\"Avaliação preliminar concluída. Ocorrências podem se sobrepor; linhas repetidas não são necessariamente erros.\")}catch(err){if(g===generation)msg(\"status\",err.message)}};async function state(){const v=await api(\"/api/client/status\");$(\"share\").checked=!!v.share_consent_at;$(\"contact\").href=wa(v.id,\"Olá! Gostaria de conversar sobre a análise profissional da minha empresa.\");msg(\"shareStatus\",v.share_consent_at?\"Autorização registrada. O envio do arquivo é uma ação separada.\":\"Nenhuma autorização de compartilhamento registrada.\");msg(\"fileStatus\",v.file?\"Planilha recebida pelo portal: \"+v.file.name:\"Nenhum arquivo enviado com a autorização atual.\")}$(\"consent\").onclick=async()=>{if(!$(\"share\").checked){msg(\"shareStatus\",\"Marque a autorização expressa primeiro.\");return}try{await api(\"/api/client/consent\",{consent:true});await state()}catch(e){msg(\"shareStatus\",e.message)}};$(\"withdraw\").onclick=async()=>{try{await api(\"/api/client/consent\",{consent:false});msg(\"fileStatus\",\"Compartilhamento revogado. A cópia ativa foi removida.\");await state()}catch(e){msg(\"shareStatus\",e.message)}};$(\"sendFile\").onclick=async()=>{const b=$(\"sendFile\"),f=$(\"file\").files[0];if(!f){msg(\"fileStatus\",\"Selecione seu CSV primeiro.\");return}if(!f.name.toLowerCase().endsWith(\".csv\")||!f.size||f.size>262144){msg(\"fileStatus\",\"Envie um CSV UTF-8 de até 256 KB.\");return}if(!$(\"share\").checked){msg(\"fileStatus\",\"Registre a autorização antes de enviar.\");return}if(!confirm(\"Enviar uma cópia desta planilha ao portal privado do analista?\"))return;b.disabled=true;try{const r=await fetch(\"/api/client/upload\",{method:\"POST\",headers:{\"Content-Type\":\"text/csv\",\"X-File-Name\":encodeURIComponent(f.name)},body:f,credentials:\"same-origin\",cache:\"no-store\"});const v=await r.json();if(!r.ok)throw Error(v.error||\"Falha no envio.\");msg(\"fileStatus\",\"Planilha recebida pelo portal: \"+v.name);}catch(e){msg(\"fileStatus\",e.message)}finally{b.disabled=false}};$(\"exit\").onclick=async()=>{try{await api(\"/api/client/logout\",{});location.href=\"/analytics.html\"}catch(e){msg(\"shareStatus\",e.message)}};state().catch(e=>msg(\"shareStatus\",e.message));</script></body></html>";
const CONTACT_CONSENT="v1: Autorizo expressamente o registro dos dados deste cadastro e o contato pelo Analista de Dados BI Marcos Feitosa para atendimento da minha solicitação.";
const SHARE_CONSENT="v1: Autorizo expressamente o compartilhamento voluntário da planilha com Marcos Feitosa para a finalidade informada, e confirmo que tenho autorização para disponibilizar esses dados. Posso revogar esta autorização antes de compartilhar o arquivo ou solicitar a exclusão dos dados.";
const now=()=>Math.floor(Date.now()/1000);
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
function constantEqual(a,b){if(a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0}
const headers={"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'","Permissions-Policy":"camera=(), microphone=(), geolocation=()"};
const json=(v,status=200,extra={})=>new Response(JSON.stringify(v),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8",...extra}});
const html=s=>new Response(s,{headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
const redirect=p=>new Response(null,{status:303,headers:{...headers,Location:p}});
const fail=(message,status=400)=>json({error:message},status);
const cookie=(name,value,age)=>name+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+age;
function getCookie(req,name){const s=(req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));return s?s.slice(name.length+1):""}
function validToken(s){return typeof s==="string"&&/^[a-f0-9]{64}$/.test(s)}
function validId(s){return typeof s==="string"&&/^[a-f0-9-]{36}$/.test(s)}
async function body(req){if(!req.headers.get("Content-Type")?.toLowerCase().startsWith("application/json"))throw Error("Formato inválido.");const reader=req.body?.getReader();if(!reader)throw Error("Conteúdo vazio.");let total=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>8192){await reader.cancel();throw Error("Solicitação muito grande.")}parts.push(value)}const b=new Uint8Array(total);let off=0;for(const p of parts){b.set(p,off);off+=p.length}const v=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(b));if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Formato inválido.");return v}
function validateLead(v){const trim=(k,max,required=true)=>{if(typeof v[k]!=="string"&&required)throw Error("Preencha os campos obrigatórios.");const s=typeof v[k]==="string"?v[k].trim():"";if(s.length>max||(required&&!s))throw Error("Confira os campos do cadastro.");return s};const company=trim("company",120),contact=trim("contact",120),phone=trim("phone",25).replace(/\D/g,""),email=trim("email",160,false),need=trim("need",600);if(!/^\d{10,15}$/.test(phone))throw Error("Informe WhatsApp com DDD.");if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error("E-mail inválido.");if(v.consent!==true)throw Error("A autorização expressa é obrigatória.");return {company,contact,phone,email,need}}
async function limited(env,req,kind,max){const ip=req.headers.get("CF-Connecting-IP")||"unknown",bucket=kind+":"+await hash(env.ADMIN_ACCESS_KEY+"|"+ip)+"|"+Math.floor(now()/900),expires=(Math.floor(now()/900)+1)*900;const row=await env.DB.prepare("INSERT INTO rate_limits(bucket,hits,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits").bind(bucket,expires).first();return row.hits>max}
async function admin(req,env){const t=getCookie(req,"mf_admin");return validToken(t)&&!!(await env.DB.prepare("SELECT 1 AS ok FROM admin_sessions WHERE token_hash=? AND expires>?").bind(await hash(t),now()).first())}
async function client(req,env){const t=getCookie(req,"mf_client");if(!validToken(t))return null;return env.DB.prepare("SELECT id,share_consent_at,(SELECT MAX(rowid) FROM consent_events WHERE lead_id=leads.id) AS share_revision FROM leads WHERE access_hash=? AND status='approved' AND access_expires>?").bind(await hash(t),now()).first()}
const MAX_UPLOAD=262144;
const UPLOAD_NOTICE="v1: Envio voluntário de cópia CSV ao portal privado para avaliar a necessidade e elaborar proposta ou executar serviço acordado.";
async function readCsvUpload(req){
 if((req.headers.get("Content-Type")||"").split(";")[0].trim().toLowerCase()!=="text/csv")throw Error("Envie um arquivo CSV.");
 let name;try{name=decodeURIComponent(req.headers.get("X-File-Name")||"")}catch{throw Error("Nome de arquivo inválido.")}
 if(!name||name.length>180||!name.toLowerCase().endsWith(".csv")||/[\\/\x00-\x1f\x7f]/.test(name))throw Error("Nome de arquivo inválido.");
 const reader=req.body?.getReader();if(!reader)throw Error("Arquivo vazio.");
 let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_UPLOAD){await reader.cancel();throw Error("Arquivo acima de 256 KB.")}parts.push(value)}
 if(!size)throw Error("Arquivo vazio.");const bytes=new Uint8Array(size);let off=0;for(const part of parts){bytes.set(part,off);off+=part.length}
 let csv;try{csv=new TextDecoder("utf-8",{fatal:true}).decode(bytes)}catch{throw Error("CSV deve estar em UTF-8.")}
 try { loadCSV(csv); } catch { throw Error("CSV inválido."); }
 return {name,size,csv};
}
async function route(req,env){
 const u=new URL(req.url),p=u.pathname,m=req.method;
 const workspaceAsset = (m === "GET" || m === "HEAD") && ["/workspace.js", "/analysis.js"].includes(p);
 // Explicit asset allowlist prevents direct access to code, migrations or workspace.
 if((m==="GET"||m==="HEAD")&&["/","/index.html","/analytics","/analytics.html","/favicon.ico","/robots.txt","/sitemap.xml"].includes(p))return env.ASSETS.fetch(req);
 if(!workspaceAsset&&!p.startsWith("/api/")&&!["/admin","/admin/workspace","/client"].includes(p))return fail("Não encontrado.",404);
 if(!env.DB||typeof env.ADMIN_ACCESS_KEY!=="string"||env.ADMIN_ACCESS_KEY.length<32)return fail("Atendimento ainda não configurado. Use os simuladores ou fale com o analista.",503);
 if (workspaceAsset) {
  if (!(await admin(req, env))) return fail("Acesso administrativo necessário.", 401);
  const asset = await env.ASSETS.fetch(req);
  const response = new Response(asset.body, asset);
  response.headers.set("Cache-Control", "no-store, private");
  return response;
 }
 if(m==="POST"&&req.headers.get("Origin")!==u.origin)return fail("Origem não autorizada.",403);
 if(m==="GET"&&p==="/admin")return html(ADMIN);
 if(m==="GET"&&p==="/admin/workspace")return await admin(req,env)?html(WORKSPACE):redirect("/admin");
 if(m==="GET"&&p==="/client")return await client(req,env)?html(CLIENT):redirect("/analytics");
 if(m==="POST"&&p==="/api/register"){
  if(await limited(env,req,"register",8))return fail("Limite temporário. Tente mais tarde.",429);
  const v=validateLead(await body(req)),id=crypto.randomUUID(),t=now();
  await env.DB.prepare("INSERT INTO leads(id,company,contact,phone,email,need,created_at,contact_consent_at,contact_consent_text) VALUES(?,?,?,?,?,?,?,?,?)").bind(id,v.company,v.contact,v.phone,v.email,v.need,t,t,CONTACT_CONSENT).run();
  return json({id},201);
 }
 if(m==="POST"&&p==="/api/admin/login"){
  if(await limited(env,req,"login",5))return fail("Limite temporário. Tente mais tarde.",429);
  const v=await body(req);if(typeof v.key!=="string"||v.key.length>256||!constantEqual(await hash(v.key),await hash(env.ADMIN_ACCESS_KEY)))return fail("Acesso negado.",401);
  const t=token();await env.DB.prepare("INSERT INTO admin_sessions(token_hash,expires) VALUES(?,?)").bind(await hash(t),now()+28800).run();
  await env.DB.batch([env.DB.prepare("DELETE FROM admin_sessions WHERE expires<=?").bind(now()),env.DB.prepare("DELETE FROM rate_limits WHERE expires<=?").bind(now())]);
  return json({ok:true},200,{"Set-Cookie":cookie("mf_admin",t,28800)});
 }
 if(p.startsWith("/api/admin/")){
  if(!await admin(req,env))return fail("Acesso administrativo necessário.",401);
  if(m==="GET"&&p==="/api/admin/leads"){const r=await env.DB.prepare("SELECT l.id,l.company,l.contact,l.phone,l.email,l.need,l.created_at,l.contact_consent_at,l.share_consent_at,l.status,l.access_expires,f.name AS file_name,f.size AS file_size,f.received_at AS file_received_at,CASE WHEN l.status='approved' AND l.share_consent_at=f.consent_at THEN 1 ELSE 0 END AS file_available FROM leads l LEFT JOIN received_files f ON f.lead_id=l.id ORDER BY l.created_at DESC LIMIT 200").all();return json({leads:r.results})}
  if(m==="GET"&&p==="/api/admin/file"){const id=u.searchParams.get("id");if(!validId(id))return fail("Protocolo inválido.");const f=await env.DB.prepare("SELECT f.name,f.csv,l.company FROM received_files f JOIN leads l ON l.id=f.lead_id WHERE f.lead_id=? AND l.status='approved' AND l.share_consent_at=f.consent_at").bind(id).first();return f?json(f):fail("Arquivo indisponível ou autorização revogada.",404)}
  if(m==="POST"&&p==="/api/admin/file/delete"){const {id}=await body(req);if(!validId(id))return fail("Protocolo inválido.");await env.DB.prepare("DELETE FROM received_files WHERE lead_id=?").bind(id).run();return json({ok:true})}
  if(m==="POST"&&p==="/api/admin/logout"){await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await hash(getCookie(req,"mf_admin"))).run();return json({ok:true},200,{"Set-Cookie":cookie("mf_admin","",0)})}
  if(m==="POST"&&["/api/admin/approve","/api/admin/revoke","/api/admin/delete"].includes(p)){
   const {id}=await body(req);if(!validId(id))return fail("Protocolo inválido.");
   if(p.endsWith("/approve")){const code=token();const r=await env.DB.prepare("UPDATE leads SET status='approved',access_hash=?,access_expires=? WHERE id=?").bind(await hash(code),now()+604800,id).run();if(!r.meta.changes)return fail("Cadastro não encontrado.",404);return json({code})}
   const r=p.endsWith("/revoke")?await env.DB.prepare("UPDATE leads SET status='revoked',access_hash=NULL,access_expires=NULL WHERE id=?").bind(id).run():await env.DB.prepare("DELETE FROM leads WHERE id=?").bind(id).run();
   return r.meta.changes?json({ok:true}):fail("Cadastro não encontrado.",404);
  }
 }
 if(m==="POST"&&p==="/api/redeem"){
  if(await limited(env,req,"redeem",10))return fail("Limite temporário. Tente mais tarde.",429);
  const {code}=await body(req);if(!validToken(code))return fail("Código inválido, expirado ou revogado.",401);
  const l=await env.DB.prepare("SELECT access_expires FROM leads WHERE access_hash=? AND status='approved' AND access_expires>?").bind(await hash(code),now()).first();
  if(!l)return fail("Código inválido, expirado ou revogado.",401);
  return json({ok:true},200,{"Set-Cookie":cookie("mf_client",code,Math.max(1,l.access_expires-now()))});
 }
 if(p.startsWith("/api/client/")){
  if(m==="POST"&&p==="/api/client/logout")return json({ok:true},200,{"Set-Cookie":cookie("mf_client","",0)});
  const l=await client(req,env);if(!l)return fail("Autorização necessária.",401);
  if(m==="GET"&&p==="/api/client/status"){const f=await env.DB.prepare("SELECT name,received_at FROM received_files WHERE lead_id=? AND consent_at=?").bind(l.id,l.share_consent_at).first();return json({id:l.id,share_consent_at:l.share_consent_at,file:f||null})}
  if(m==="POST"&&p==="/api/client/upload"){
   if(!l.share_consent_at)return fail("Registre a autorização de compartilhamento primeiro.",403);
   if(await limited(env,req,"upload",6))return fail("Limite temporário de envios.",429);
   const f=await readCsvUpload(req),digest=await hash(getCookie(req,"mf_client")),stamp=now();
   const r=await env.DB.prepare("INSERT INTO received_files(lead_id,name,size,csv,received_at,consent_at,notice) SELECT id,?,?,?,?,share_consent_at,? FROM leads WHERE id=? AND access_hash=? AND status='approved' AND access_expires>? AND share_consent_at=? AND (SELECT MAX(rowid) FROM consent_events WHERE lead_id=leads.id) IS ? ON CONFLICT(lead_id) DO NOTHING").bind(f.name,f.size,f.csv,stamp,UPLOAD_NOTICE,l.id,digest,stamp,l.share_consent_at,l.share_revision).run();
   if(!r.meta.changes)return fail("Envio não realizado: já existe um arquivo ou a autorização mudou. Converse com o analista.",409);
   return json({name:f.name},201)
  }
  if(m==="POST"&&p==="/api/client/consent"){const v=await body(req);if(typeof v.consent!=="boolean")return fail("Escolha inválida.");const t=getCookie(req,"mf_client");const digest=await hash(t),stamp=now();const queries=[env.DB.prepare("INSERT INTO consent_events(event_id,lead_id,action,recorded_at,notice) SELECT ?,id,?,?,? FROM leads WHERE id=? AND access_hash=? AND status='approved' AND access_expires>?").bind(crypto.randomUUID(),v.consent?"grant":"withdraw",stamp,SHARE_CONSENT,l.id,digest,stamp),env.DB.prepare("UPDATE leads SET share_consent_at=CASE WHEN ? IS NULL THEN NULL ELSE COALESCE(share_consent_at,?) END,share_consent_text=? WHERE id=? AND access_hash=? AND status='approved' AND access_expires>?").bind(v.consent?stamp:null,stamp,v.consent?SHARE_CONSENT:null,l.id,digest,stamp)];if(!v.consent)queries.push(env.DB.prepare("DELETE FROM received_files WHERE lead_id=? AND EXISTS (SELECT 1 FROM leads WHERE id=? AND access_hash=? AND status=\'approved\' AND access_expires>? AND share_consent_at IS NULL)").bind(l.id,l.id,digest,stamp));const result=await env.DB.batch(queries);return result[1].meta.changes?json({ok:true}):fail("Autorização expirada ou revogada.",401)}
 }
 return fail("Não encontrado.",404);
}
export default {async fetch(req,env){try{return await route(req,env)}catch(e){if(e instanceof SyntaxError||e instanceof TypeError)return fail("Solicitação inválida.");if(e.message&&["Preencha os campos obrigatórios.","Confira os campos do cadastro.","Informe WhatsApp com DDD.","E-mail inválido.","A autorização expressa é obrigatória.","Formato inválido.","Conteúdo vazio.","Solicitação muito grande.","Envie um arquivo CSV.","Nome de arquivo inválido.","Arquivo vazio.","Arquivo acima de 256 KB.","CSV deve estar em UTF-8.","CSV inválido."].includes(e.message))return fail(e.message);return fail("Serviço temporariamente indisponível. Contate o analista.",503)}}};
