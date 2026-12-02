# Premium AI Experience — Soluções Empresariais

Plataforma comercial e de análise empresarial responsiva de Marcos Feitosa para serviços de Business Intelligence, automação inteligente e análise e qualidade de dados.

- [Acessar a plataforma](https://premium-ai-experience.pages.dev/)
- [Experimentar os simuladores](https://premium-ai-experience.pages.dev/#simuladores)
- [Portfólio profissional](https://marcosfeitosa-dev.com.br/)

## Business Analytics 2.0 — jornada comercial e ambiente profissional

A página pública mantém os simuladores fictícios. Para analisar uma planilha própria, o visitante registra empresa, responsável, WhatsApp, e-mail opcional e necessidade, aceitando expressamente o cadastro para atendimento. O servidor D1 grava o protocolo e a autorização, e o cliente entra em contato pelo WhatsApp. O administrador confirma o contato, aprova o cadastro e envia um código aleatório válido por sete dias. O código pode ser revogado.

O ambiente autorizado permite importar CSV UTF-8 (até 10 MB, 50 mil registros e 100 colunas) e ver apenas quantidades, linhas repetidas, campos ausentes e inconsistências estruturais. O processamento do arquivo acontece no navegador. O cliente pode registrar separadamente a autorização expressa para compartilhar sua planilha, ou revogá-la; o histórico é registrado. O cliente pode enviar voluntariamente um CSV UTF-8 de até 256 KiB por cadastro, após consentimento específico. O D1 guarda a cópia ativa para abertura pelo administrador. Revogar o compartilhamento remove essa cópia.

O portal profissional em /admin exige uma chave de acesso privada configurada no Cloudflare. O backend valida a credencial, cria sessão HttpOnly, Secure, SameSite=Strict e armazena somente o hash da sessão. As rotas de listagem, aprovação, revogação, exclusão e /admin/workspace verificam a sessão no servidor. A Central Profissional reúne três módulos com a mesma planilha e identificação do cliente. O BI usa colunas mapeadas para somar receita e custos, calcular margem e ticket médio e filtrar recortes por categoria e mês. A Automação aplica regras a uma cópia dos dados aceitos, exporta consolidações e apresenta estimativas com as premissas informadas. A Qualidade revisa duplicidades, estrutura, campos ausentes, tipos e datas, com exportações separadas de aceitos e revisão. O relatório pode ser salvo em PDF pela função de impressão do navegador.

## Recursos demonstrativos

- Interface azul e roxa, animações CSS, gráfico SVG ilustrativo e controle de movimento.
- Dashboard demonstrativo com quatro segmentos, receita, custos, resultado simplificado, margem, pedidos, ticket médio e gráfico mensal.
- Simulador de automação com tempo manual e automatizado, dias trabalhados, custo por hora, horas recuperadas e valor estimado do tempo.
- Simulador de qualidade de dados com identificação de duplicidades, valores ausentes e inválidos; separação de registros para revisão e reinicialização da demonstração.
- Solicitação de orçamento personalizada por serviço via WhatsApp.

| Serviço | Valor inicial de referência |
| --- | ---: |
| Business Intelligence | R$ 497 |
| Automação Inteligente | R$ 297 |
| Análise e Qualidade de Dados | R$ 197 |

Os dados dos simuladores são fictícios. As estimativas não garantem economia financeira. O resultado simplificado não equivale ao lucro líquido contábil. Os preços são referências iniciais e dependem do escopo; não há pagamento na página.

## Tecnologias e execução

HTML, CSS, JavaScript, SVG, Cloudflare Pages Functions em modo avançado (`_worker.js`) e banco Cloudflare D1. A página demonstrativa pode ser aberta localmente; os recursos de cadastro, autorização e administração requerem o backend configurado.

## Publicação

Cloudflare Pages integrado ao GitHub: branch `main`, framework None, comando `exit 0`, diretório de saída `.`. A página comercial fica no Cloudflare, e o portfólio profissional no GitHub Pages aponta para ela. **Não mesclar nem divulgar o novo portal antes da configuração e validação descritas em DEPLOY.md.**

## Verificação

- BI / Lojas comerciais: receita R$ 85.000, custos R$ 54.000, resultado R$ 31.000, margem 36,5%, 425 pedidos e ticket R$ 200.
- Automação: 60 min antes, 15 min depois, 22 dias e R$ 30/h resultam em 16,5 horas recuperadas/mês, redução de 75%, valor estimado de R$ 495/mês.
- Qualidade: sete registros fictícios; quatro válidos e três separados para revisão.
- Conferir alternância dos segmentos, controles de automação, reinicialização, registros rejeitados, seleção de orçamento, mensagem WhatsApp e layout móvel.

A apresentação em vídeo com avatar é um material de divulgação planejado, ainda não concluído.

## Validação da Central

O exemplo da Transportadora Horizonte inclui oito registros. Os cinco registros únicos, com datas e valores financeiros válidos, somam receita de R$ 17.500,00 e custos de R$ 7.700,00, com resultado simplificado de R$ 9.800,00, margem de 56% e ticket médio de R$ 3.500,00. As instruções de teste unitário, D1 local, Chromium e navegação na prévia estão em [DEPLOY.md](DEPLOY.md).
