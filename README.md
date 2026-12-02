# Premium AI Experience — Soluções Empresariais

Plataforma comercial e de análise empresarial responsiva de Marcos Feitosa para serviços de Business Intelligence, automação inteligente e análise e qualidade de dados.

- [Acessar a plataforma](https://premium-ai-experience.pages.dev/)
- [Experimentar os simuladores](https://premium-ai-experience.pages.dev/#simuladores)
- [Portfólio profissional](https://marcosfeitosa-dev.com.br/)

## Business Analytics — análise de dados reais

- Acesse `analytics.html` para importar CSV UTF-8 de até 10 MB, com cabeçalhos e até 50 mil registros / 100 colunas. Arquivos Excel precisam ser salvos como CSV UTF-8 primeiro.
- Confirme manualmente as colunas de receita, custo, agrupamento e formato numérico. O resultado simplificado não é lucro contábil. Não há inferência de colunas financeiras sem confirmação.
- Qualidade de dados: linhas idênticas, campos ausentes, estrutura incorreta e valores financeiros inválidos. Registros separados são revisáveis; linhas idênticas legítimas podem ser incluídas explicitamente.
- Dashboard calculado a partir dos dados aceitos, filtro por categoria, recomendações determinísticas, exportação CSV e impressão/PDF pelo navegador.
- Processamento inteiramente local, sem APIs externas, sem armazenamento persistente e sem IA generativa. A base de exemplo é fictícia; nenhum arquivo de cliente deve ser versionado no GitHub.
- Testes de lógica executados durante a implementação: 15 verificações incluindo CSV com aspas e quebras, formatos numéricos, duplicidade, rejeição, agregação, filtro e proteção contra fórmulas na exportação. A validação visual em navegador e deploy ainda precisa ser realizada.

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

HTML, CSS, JavaScript e SVG. Abra `index.html` em um navegador moderno. Não requer instalação, APIs externas ou modelos de IA em execução.

## Publicação

Cloudflare Pages integrado ao GitHub: branch `main`, framework None, comando `exit 0`, diretório de saída `.`. A página comercial fica no Cloudflare, e o portfólio profissional no GitHub Pages aponta para ela.

## Verificação

- BI / Lojas comerciais: receita R$ 85.000, custos R$ 54.000, resultado R$ 31.000, margem 36,5%, 425 pedidos e ticket R$ 200.
- Automação: 60 min antes, 15 min depois, 22 dias e R$ 30/h resultam em 16,5 horas recuperadas/mês, redução de 75%, valor estimado de R$ 495/mês.
- Qualidade: sete registros fictícios; quatro válidos e três separados para revisão.
- Conferir alternância dos segmentos, controles de automação, reinicialização, registros rejeitados, seleção de orçamento, mensagem WhatsApp e layout móvel.

A apresentação em vídeo com avatar é um material de divulgação planejado, ainda não concluído.
