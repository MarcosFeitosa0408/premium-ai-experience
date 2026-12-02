# Configuração e validação antes de publicar

A produção em main permanece inalterada. Use uma implantação de prévia da branch feat/business-analytics-real, com dados fictícios e banco separado. Não publique arquivos reais de clientes no GitHub.

1. No painel Cloudflare, abra Storage & databases > D1 SQL database, crie um banco de testes, por exemplo premium-ai-preview, e execute as instruções de schema.sql no console SQL.
2. Em Workers & Pages > premium-ai-experience > Settings > Bindings, adicione o banco D1 à configuração Preview com nome de variável DB.
3. Em Settings > Variables and Secrets, crie uma variável do tipo Secret chamada ADMIN_ACCESS_KEY. Use um gerenciador de senhas para gerar uma chave aleatória longa (32 caracteres ou mais). Nunca coloque a chave no GitHub, código HTML, logs, mensagens ou capturas de tela.
4. Confirme Settings > Runtime > Fail open / closed = Fail closed (bloquear acesso quando a função estiver indisponível). Mantenha a saída do Pages como "."; o _worker.js é o backend em modo avançado. Reimplante a prévia para aplicar bindings e segredo.
5. Abra o endereço de prévia real informado no Cloudflare, não o domínio de produção. Execute os testes abaixo antes de aprovar o PR.
6. Após aprovação, repita a configuração em Production com um banco e uma chave independentes. Mantenha Fail closed. Só então mescle o PR e valide o deploy de produção.
7. Limite o cadastro a dados necessários, defina política de retenção/exclusão e revise a proteção do portal de arquivos antes de receber clientes reais. Não envie planilhas automaticamente por WhatsApp. O cliente deve poder solicitar exclusão, correção e revogação. O painel permite revogar acesso e excluir cadastro. Não há garantia de conformidade legal integral; revisar aviso de privacidade, finalidade e medidas de proteção.

## Testes obrigatórios no ambiente real

- Sem login: /admin/workspace redireciona para login; /api/admin/leads responde 401; /client redireciona para cadastro; /api/client/status responde 401.
- /schema.sql e /_worker.js não são servidos como arquivos. Os simuladores públicos continuam operacionais.
- Cadastro com consentimento desmarcado é recusado. Cadastro válido gera protocolo e aparece automaticamente no painel. O link WhatsApp contém protocolo, não arquivo.
- Chave errada não autentica. Chave correta estabelece sessão e lista cadastros. Logout invalida sessão; verificar cookies e expiração.
- Administrador aprova cadastro; código errado ou expirado não abre /client. Código aprovado abre apenas avaliação preliminar. Revogação bloqueia novas requisições; código novo invalida o anterior. Verificar que a chave e os códigos não aparecem nos logs.
- Importar CSV fictício com duplicatas e vazios. Confirmar contagens, erros, limite de arquivo e que o arquivo não é enviado pela rede.
- Registrar e revogar compartilhamento; verificar horário e texto gravados em D1, inclusive consent_events. Confirme que o arquivo não é enviado automaticamente; a revogação remove a cópia ativa enviada.
- Acessar workspace com sessão válida, testar cálculo, filtros, exportações e impressão. Sem sessão, o servidor não entrega essa página. O código é público no repositório, não um mecanismo DRM; nenhum dado real está no código.
- Testar exclusão de cadastro e cascata do histórico. Verificar que sessões expiradas não retornam dados. Testar layout móvel e desktop.
- Se falhar qualquer teste, não divulgar. Revisar rate limiting e proteção antispam (p.ex. Turnstile) antes de tráfego significativo. A chave única inicial é para um único operador; MFA/SSO e gestão multiusuário são melhorias futuras.
- A versão atual não faz integração automática com WhatsApp, não envia e-mails, não possui cobrança, não oferece IA generativa.

## Referências oficiais

- https://developers.cloudflare.com/pages/functions/advanced-mode/
- https://developers.cloudflare.com/pages/functions/bindings/
- https://developers.cloudflare.com/pages/functions/routing/
- https://developers.cloudflare.com/pages/functions/pricing/

O plano gratuito tem limites; não contratar plano pago sem autorização.

## Recebimento privado de CSV (prévia)

Execute o novo CREATE TABLE received_files de schema.sql no banco premium-ai-preview (e posteriormente no banco separado de Production). Sem esta migração a listagem e operações de arquivos não funcionarão. Nenhum R2 é necessário nesta fase. Limite de envio: 256 KiB, um CSV UTF-8 por cadastro até exclusão; o diagnóstico local continua até 10 MB. Não há expiração automática de arquivos: excluir após a finalidade e atender pedidos de exclusão. Backups D1/Time Travel e cópias exportadas seguem suas próprias regras de retenção. Antes de dados reais, revisar política de privacidade, segurança, MFA, antispam, limites, retenção e remover/restringir previews antigos que compartilham bindings. Nunca use arquivos reais no banco de preview.

Teste integrado: cliente autorizado importa CSV fictício, tenta enviar sem consentimento (403), registra autorização e confirma envio (201), tenta repetir (409), administrador atualizado vê nome/tamanho/data, abre arquivo diretamente no workspace e confere análise. Teste acesso sem sessão (401), origem incorreta (403), código revogado/expirado (401), tamanho/nome/encoding inválidos (400), isolamento entre clientes, exclusão administrativa e revogação do compartilhamento (remove cópia ativa; novo consentimento não restaura arquivo). Verificar cascata ao excluir cadastro. Repetir em ambiente real antes de merge. Não enviar planilha automaticamente ou abrir publicamente.
