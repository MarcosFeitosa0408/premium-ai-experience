# Validação da prévia do Cloudflare Pages

O projeto existente é `premium-ai-experience`, conectado a `MarcosFeitosa0408/premium-ai-experience`. A revisão usa a branch `feat/business-analytics-real` e o D1 de testes existente `premium-ai-preview`.

1. Em **Workers & Pages → premium-ai-experience → Settings → Build**, confira o repositório conectado, a branch de produção e os controles de **Preview deployments**. O código usa Pages Functions em modo avançado com `_worker.js` e saída `.`.
2. Em **Settings → Bindings**, selecione **Preview** e confirme que `DB` aponta para `premium-ai-preview`. Confira a presença de `ADMIN_ACCESS_KEY` em **Variables and Secrets** e **Fail closed** em **Runtime**, consultando apenas os nomes e o estado das configurações existentes.
3. Em **Storage & databases → D1 SQL database → premium-ai-preview → Console**, confira as tabelas com as consultas de leitura abaixo. O esquema versionado está em `schema.sql`. Esta atualização dispensa migração.
4. Em **Deployments**, abra o deploy da branch marcado **Preview** e confira o SHA e **View build log**. Use o endereço associado a esse deploy para rodar os testes. Se um build de preview desse mesmo SHA falhou, examine o log antes de usar **Retry deployment**. Antes de aplicar ajustes de integração, verifique se eles afetam apenas o Preview.

```sql
SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name;
PRAGMA table_info(received_files);
PRAGMA foreign_key_list(received_files);
```

## Verificação funcional em Preview

- Abra `/` e confira os três simuladores, seleção de serviço e links de orçamento e WhatsApp. Abra `/analytics` e confirme o serviço selecionado. Em sessão anônima, `/admin/workspace` deve redirecionar para `/admin`, `/client` para `/analytics`, as APIs privadas devem retornar 401 e `/schema.sql` deve retornar 404.
- Em `/admin`, entre com a chave já configurada. Abra a Central e use **Baixar CSV de exemplo** para obter a planilha fictícia da Transportadora Horizonte.
- Em uma janela privativa, registre a empresa fictícia em `/analytics` com consentimento de contato e anote o protocolo. No painel, autorize esse cadastro, gere o código e use-o na janela privativa. Use dados fictícios e deixe a conversa WhatsApp sem envio.
- No portal do cliente, selecione o CSV, registre o consentimento de compartilhamento e confirme o envio. Reabra o portal e confira o comprovante. No painel, atualize a lista e abra a planilha recebida pela Central.
- Mapeie Viagem como identificador único, Data como data, Veículo para agrupar, Receita como receita, Combustível como custo principal e Outros custos como custos adicionais. Rode a análise em formato Brasil. Confirme cinco aceitos e três para revisão, receita R$ 17.500,00, combustível R$ 5.700,00, outros custos R$ 2.000,00, custo total R$ 7.700,00, resultado simplificado R$ 9.800,00, margem 56% e ticket médio R$ 3.500,00.
- Teste os filtros e os rótulos dos gráficos. Na Automação, aplique as regras e confira a cópia e a consolidação. Na Qualidade, exporte aceitos e revisão. Confira o relatório impresso e o layout móvel. Revogue o compartilhamento e confirme que o arquivo deixa de abrir. Exclua o cadastro fictício pelo painel e encerre as sessões.

O envio ao portal aceita um CSV UTF-8 por cadastro, com até 256 KiB. A avaliação local importa até 10 MB, 50 mil registros e 100 colunas. A revogação de compartilhamento remove a cópia ativa. Arquivos exportados e backups seguem processos de retenção próprios. A entrega atual usa a exportação CSV e a impressão em PDF pelo analista.

## Testes locais reproduzíveis

Use Node.js 22 ou mais recente, Wrangler e Playwright. Num ambiente descartável, crie um arquivo de configuração local fora do repositório. Use um identificador fictício, como este:

```toml
name = "premium-ai-local"
compatibility_date = "2026-11-01"
[[d1_databases]]
binding = "DB"
database_name = "premium-ai-local"
database_id = "00000000-0000-4000-8000-000000000001"
```

Da raiz do repositório, execute:

```sh
wrangler d1 execute DB --local --config /caminho/local-d1.toml \
  --persist-to /tmp/premium-ai-local --file schema.sql
wrangler pages dev . --port 3012 --compatibility-date 2026-11-01 \
  --d1 DB=00000000-0000-4000-8000-000000000001 \
  --persist-to /tmp/premium-ai-local \
  -b ADMIN_ACCESS_KEY=local-fixture-key-not-a-cloud-credential
```

Em outro terminal, rode:

```sh
node --test tests/analysis.test.mjs tests/portal.test.mjs
NODE_PATH=/caminho/das/dependencias/node_modules node --test tests/navigation.test.cjs
```

O teste de navegador aceita `CHROMIUM_PATH` quando se usa um Chromium do sistema. Os testes do portal e de navegação usam o D1 local, gravam cadastros fictícios e os excluem ao final. Se a repetição atingir o limite por IP, use outro diretório de persistência local e reaplique o esquema da fixture.

- [Modo avançado do Cloudflare Pages](https://developers.cloudflare.com/pages/functions/advanced-mode/)
- [Integração com Git](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)
