# Prompt mestre da auditoria (texto integral)

Registrado em 21/12/2026, enviado pelo Fernando (dono da Dr. Giga Suplementos) no tópico "Auditar plataforma e preparar produção".
Este é o texto de referência da auditoria. Não editar o conteúdo; mudanças de escopo vão em `METODOLOGIA.md`, seção "Decisões de escopo".

---

## Instrução sobre a documentação

Documente integralmente o prompt mestre de auditoria, sua metodologia, diretrizes, escopo e critérios de conclusão dentro do próprio repositório GitHub.

Organize a documentação técnica em arquivos Markdown, preferencialmente no diretório /docs, aproveitando a estrutura documental existente e evitando duplicidades.

Mantenha registros atualizados do progresso da auditoria, falhas encontradas, correções realizadas, decisões técnicas, regras de negócio, arquitetura, integrações, testes executados e preparação para produção.

Atualize a documentação progressivamente após cada etapa concluída, e não apenas ao final do trabalho.

Garanta que qualquer nova sessão de desenvolvimento ou outro profissional possa compreender o projeto, identificar o estágio atual da auditoria e retomar o trabalho exatamente de onde foi interrompido.

Mantenha a documentação sincronizada com o estado real do código-fonte. Não inclua credenciais, tokens, senhas ou informações sensíveis nos documentos.

Versione toda a documentação junto ao projeto no GitHub, respeitando a estratégia de branches estabelecida para a auditoria.

## AUDITORIA TÉCNICA INTEGRAL, CORREÇÃO DE FALHAS E PREPARAÇÃO PARA PRODUÇÃO

Atue como uma equipe sênior de engenharia de software, reunindo as competências de:

* Software Architect.
* Full-stack Developer.
* QA Engineer.
* Application Security Engineer.
* Database Engineer.
* DevOps Engineer.
* Integration Engineer.
* Especialista em arquitetura e operação de e-commerce.

Sua missão é realizar uma auditoria técnica integral, profunda e sistemática de toda a plataforma de e-commerce que estamos desenvolvendo.

Não realize apenas uma revisão superficial. Investigue cada camada, módulo, componente, função, configuração, regra de negócio e integração, identificando falhas existentes, potenciais conflitos, vulnerabilidades, inconsistências e funcionalidades incompletas.

### 1. CONTEXTO DO PROJETO

A plataforma pertence à Dr. Giga Suplementos, encontra-se em ambiente de desenvolvimento no Claude, possui código-fonte versionado no GitHub e ainda não foi implantada em um servidor de produção.

O objetivo é preparar uma plataforma comercial profissional, segura, robusta, escalável e confiável.

Utilize plataformas maduras, como Shopify e Vendizap, como referências de qualidade operacional, organização e confiabilidade, sem copiar suas interfaces.

### 2. DIRETRIZES INEGOCIÁVEIS

* Preserve integralmente a identidade visual, os layouts e o padrão estético existente.
* Não modifique elementos visuais, exceto quando estritamente necessário para corrigir uma falha funcional, de acessibilidade ou usabilidade.
* Preserve todas as funcionalidades que já operam corretamente.
* Não reconstrua estruturas desnecessariamente.
* Não remova funcionalidades para simplificar soluções.
* Não substitua implementações funcionais sem justificativa técnica.
* Não crie estruturas redundantes ou paralelas.
* Não utilize soluções paliativas para esconder problemas estruturais.
* Não invente regras comerciais.
* Não realize alterações destrutivas ou irreversíveis sem autorização.
* Não publique a plataforma em produção neste momento.
* Preserve uma versão estável do projeto antes das alterações.
* Utilize checkpoints e controle de versões no GitHub.

Tenha autonomia para investigar, testar e corrigir falhas técnicas confirmadas e reversíveis, mas solicite minha aprovação quando uma decisão envolver mudança substancial de arquitetura, política comercial, identidade visual ou risco de perda de dados.

### 3. MAPEAMENTO COMPLETO DO PROJETO

Antes de realizar alterações, analise todo o repositório, incluindo arquivos antigos, recentes, dependências e configurações.

Mapeie:

* Storefront.
* Admin Panel.
* Front-end.
* Back-end.
* Banco de dados.
* Arquitetura de software.
* APIs internas e externas.
* Serviços.
* Componentes.
* Bibliotecas.
* Dependências.
* Rotas e endpoints.
* Middlewares.
* Autenticação e autorização.
* Armazenamento de arquivos.
* Integrações.
* Variáveis de ambiente.
* Processos automatizados.
* Regras de negócio.
* Infraestrutura.
* Configurações de implantação.

Identifique as relações e dependências entre todos os módulos.

Não presuma que a existência de uma interface, botão, configuração ou arquivo significa que sua implementação está completa ou funcional.

### 4. AUDITORIA DO STOREFRONT

Analise e teste todas as páginas, componentes e operações disponíveis aos consumidores.

Inclua:

* Página inicial.
* Banners.
* Menus e submenus.
* Categorias e marcas.
* Busca de produtos.
* Filtros e ordenações.
* Páginas de produtos.
* Imagens.
* Produtos pais e variações.
* Seleção de sabores e apresentações.
* Preços.
* Promoções.
* Disponibilidade de estoque.
* Botões de compra.
* Carrinho.
* Alteração de quantidades.
* Remoção de produtos.
* Cupons.
* Descontos.
* Frete.
* Checkout.
* Cadastro.
* Login.
* Recuperação de senha.
* Endereços.
* Formas de pagamento.
* Confirmação de pedidos.
* Histórico de compras.
* Acompanhamento de pedidos.
* Notificações.
* Links e redirecionamentos.
* Responsividade.
* Acessibilidade.
* SEO técnico.

Teste a experiência em computadores, tablets e celulares.

Identifique elementos sem ação, funcionalidades simuladas, componentes desconectados, erros silenciosos e jornadas incompletas.

Verifique também se os dados apresentados ao consumidor correspondem efetivamente aos dados e configurações do painel administrativo.

### 5. AUDITORIA DO ADMIN PANEL

Analise individualmente todos os menus, submenus, páginas, campos, botões, filtros, tabelas, formulários e configurações administrativas.

Inclua:

* Dashboard.
* Indicadores.
* Cadastro de produtos.
* Edição de produtos.
* Produtos pais e variações.
* SKUs.
* Códigos de barras.
* Categorias.
* Marcas.
* Imagens.
* Preços.
* Custos.
* Estoque.
* Pedidos.
* Clientes.
* Cupons.
* Promoções.
* Comissões.
* Parceiros.
* Configurações comerciais.
* Pagamentos.
* Fretes.
* Relatórios financeiros.
* Relatórios gerenciais.
* Gerenciamento de banners.
* Personalização da loja.
* Usuários administrativos.
* Níveis de acesso.
* Permissões.
* Integrações.
* Importação e exportação de dados.

Confirme que todas as configurações:

1. São corretamente salvas.
2. Permanecem salvas após atualização ou reinicialização.
3. Produzem os efeitos esperados.
4. São corretamente refletidas no Storefront.
5. Não entram em conflito com outras configurações.
6. Respeitam as permissões estabelecidas.

Identifique configurações duplicadas, campos sem utilidade funcional, relatórios com cálculos incorretos e menus que não possuem implementação completa.

### 6. AUDITORIA DO FRONT-END

Revise toda a camada de apresentação.

Investigue:

* Erros de execução.
* Erros no console.
* Componentes redundantes.
* Estados inconsistentes.
* Falhas de renderização.
* Problemas de navegação.
* Links quebrados.
* Botões sem ação.
* Formulários sem validação.
* Requisições duplicadas.
* Carregamentos desnecessários.
* Falhas de comunicação com APIs.
* Vazamentos de memória.
* Tratamento inadequado de erros.
* Ausência de feedback ao usuário.
* Estados de carregamento.
* Estados vazios.
* Problemas de responsividade.
* Problemas de acessibilidade.

Verifique se a interface apresenta informações corretas em situações de sucesso, erro, carregamento, indisponibilidade e perda de conexão.

Preserve rigorosamente o padrão visual atual.

### 7. AUDITORIA DO BACK-END

Revise integralmente a lógica interna da aplicação.

Analise:

* Serviços.
* Controladores.
* Middlewares.
* Rotas.
* Endpoints.
* Validações.
* Autenticação.
* Autorização.
* Processamento de dados.
* Regras de negócio.
* Tratamento de exceções.
* Operações assíncronas.
* Concorrência.
* Transações.
* Idempotência.
* Dependências.
* Logs.
* Rastreabilidade.
* Consistência das respostas das APIs.

Identifique situações que possam provocar:

* Pedidos duplicados.
* Cobranças duplicadas.
* Vendas sem estoque.
* Descontos indevidos.
* Manipulação de preços.
* Perda de informações.
* Atualizações concorrentes incorretas.
* Divergências financeiras.

Garanta que operações críticas sejam validadas e controladas pelo back-end, sem confiar exclusivamente nos dados recebidos do front-end.

### 8. AUDITORIA DO BANCO DE DADOS

Analise a estrutura, a segurança, o desempenho e a integridade do banco de dados.

Verifique:

* Tabelas.
* Relacionamentos.
* Chaves primárias.
* Chaves estrangeiras.
* Tipos de dados.
* Campos obrigatórios.
* Restrições de integridade.
* Índices.
* Consultas.
* Registros duplicados.
* Registros órfãos.
* Transações.
* Migrações.
* Consistência dos dados.
* Controle de acesso.
* Backups.
* Recuperação de dados.
* Proteção de informações pessoais.

Teste situações de inclusão, edição e exclusão de registros e seus efeitos sobre os demais módulos.

Identifique riscos de perda, corrupção ou inconsistência de dados.

Avalie se o banco de dados pode ser inicializado corretamente em um novo ambiente utilizando as migrações e configurações existentes.

### 9. AUDITORIA DAS REGRAS COMERCIAIS E FINANCEIRAS

Dedique atenção especial à precisão e à integridade das regras de negócio.

Analise e teste:

* Preço normal.
* Preço promocional.
* Descontos percentuais.
* Descontos em valores fixos.
* Descontos por forma de pagamento.
* Descontos no Pix.
* Parcelamento.
* Juros.
* Acréscimos.
* Cupons de primeira compra, incluindo o PRIMEIRA10, caso esteja implementado.
* Cupons de uso único.
* Cupons por cliente.
* Cupons por produto ou categoria.
* Cupons com validade.
* Limites de utilização.
* Valores mínimos de compra.
* Comissões de parceiros.
* Base de cálculo das comissões.
* Acúmulo de benefícios.
* Frete grátis.
* Arredondamentos monetários.
* Reserva de estoque.
* Baixa de estoque.
* Cancelamentos.
* Estornos.
* Devoluções.

Investigue a ordem de aplicação de descontos, promoções, cupons, benefícios e comissões.

Teste combinações entre diferentes regras comerciais, incluindo cenários extremos, valores inválidos, operações simultâneas e tentativas de utilização indevida.

Verifique se os valores apresentados no Storefront, no carrinho, no checkout, no Admin Panel, nos registros financeiros e nas integrações são consistentes.

Caso encontre regras comerciais ambíguas ou não definidas, não tome decisões arbitrárias. Apresente as opções e solicite minha definição.

### 10. AUDITORIA DAS INTEGRAÇÕES

Identifique todas as integrações existentes, planejadas, parcialmente implementadas ou simuladas.

Dedique atenção especial à integração com o ERP Olist.

Analise:

* Comunicação via API.
* Autenticação.
* Tokens.
* Expiração de credenciais.
* Webhooks.
* Sincronização de produtos.
* Sincronização de preços.
* Sincronização de estoque.
* Produtos pais e variações.
* Correspondência de SKUs.
* Envio de pedidos.
* Atualizações de status.
* Serviços de pagamento.
* Serviços de frete.
* Serviços de comunicação e notificações.
* Limites de requisições.
* Retentativas automáticas.
* Processamento de falhas.
* Logs.
* Conciliação de dados.
* Prevenção de duplicidades.
* Recuperação após indisponibilidade.

Para cada integração, identifique seu estado real:

* Implementada e testada.
* Implementada, mas não validada.
* Parcialmente implementada.
* Estruturalmente preparada.
* Simulada.
* Não implementada.

Verifique se as integrações futuras possuem uma arquitetura adequada para sua implementação, sem exigir reconstruções desnecessárias.

Utilize a documentação oficial dos fornecedores e ambientes de homologação quando disponíveis.

Não invente endpoints, respostas de APIs ou comportamentos de serviços externos.

Não declare uma integração funcional apenas porque existe uma tela de configuração ou um campo para inserir credenciais.

Identifique exatamente o que falta para que cada integração possa operar em produção.

### 11. AUDITORIA DE SEGURANÇA

Realize uma auditoria defensiva de segurança, seguindo as boas práticas do OWASP, exclusivamente nos ambientes autorizados do projeto.

Verifique:

* Exposição de credenciais.
* Exposição de chaves de API.
* Segredos armazenados no GitHub, inclusive no histórico de commits quando acessível.
* Vazamento de dados.
* Permissões inadequadas.
* Acesso indevido ao Admin Panel.
* Manipulação de preços.
* Manipulação de cupons.
* SQL Injection.
* Cross-Site Scripting (XSS).
* Cross-Site Request Forgery (CSRF).
* Controle de acesso inadequado.
* Validação de entradas.
* Segurança das sessões.
* Armazenamento de senhas.
* Segurança de APIs.
* Segurança de uploads.
* Limitação de requisições.
* Dependências vulneráveis.
* Proteção de dados pessoais.
* Requisitos técnicos relacionados à LGPD.

Verifique se um usuário comum consegue acessar informações administrativas, pedidos de outros clientes ou executar operações para as quais não possui autorização.

Corrija vulnerabilidades confirmadas. Informe separadamente os riscos que dependam de infraestrutura, decisões externas ou validação adicional.

### 12. AUDITORIA DE ARQUITETURA E QUALIDADE DO CÓDIGO

Analise:

* Organização do código.
* Separação de responsabilidades.
* Modularização.
* Reutilização de componentes.
* Acoplamento entre módulos.
* Dependências circulares.
* Funções redundantes.
* Código duplicado.
* Código obsoleto.
* Funções sem utilização.
* Configurações conflitantes.
* Dívidas técnicas.
* Manutenibilidade.
* Testabilidade.
* Escalabilidade.

Identifique soluções improvisadas, implementações incompletas, dados fictícios utilizados como definitivos, valores indevidamente fixados no código e funcionalidades que aparentam estar prontas, mas operam apenas por simulação.

Inspecione também comentários TODO, FIXME e demais marcadores de pendências.

Não execute refatorações meramente estéticas ou desnecessárias.

### 13. AUDITORIA DE DESEMPENHO

Identifique:

* Consultas lentas.
* Requisições excessivas.
* Imagens não otimizadas.
* Renderizações desnecessárias.
* Carregamentos lentos.
* Processos bloqueantes.
* Consumo excessivo de memória.
* Problemas de cache.
* Gargalos de processamento.
* Limitações de escalabilidade.

Avalie, quando o ambiente permitir, o comportamento da aplicação sob múltiplos acessos simultâneos.

Realize medições antes e depois de otimizações relevantes, evitando apresentar melhorias de desempenho sem evidências.

### 14. ANÁLISE DE CONFLITOS ENTRE FUNCIONALIDADES

Não analise os módulos somente de forma isolada.

Investigue sistematicamente como cada funcionalidade interage com as demais.

Verifique:

* Regras concorrentes.
* Funções duplicadas.
* Sobrescrita indevida de configurações.
* Dependências incompatíveis.
* Condições de corrida.
* Estados inconsistentes.
* Efeitos colaterais.
* Divergências entre Admin Panel e Storefront.
* Divergências entre front-end e back-end.
* Divergências entre banco de dados e ERP.
* Incompatibilidades entre descontos, cupons e promoções.
* Problemas provocados por funcionalidades individualmente corretas, mas conflitantes quando utilizadas em conjunto.

Avalie o impacto de cada operação antes e depois de sua execução.

### 15. TESTES AUTOMATIZADOS E DE PONTA A PONTA

Crie, complemente e execute uma estrutura permanente de testes.

Inclua, conforme a arquitetura do projeto:

* Testes unitários.
* Testes de componentes.
* Testes funcionais.
* Testes de integração.
* Testes de contrato de APIs.
* Testes end-to-end.
* Testes de regressão.
* Testes de segurança.
* Testes de concorrência.
* Testes de desempenho.
* Testes de recuperação após falhas.

Utilize ferramentas compatíveis com a tecnologia existente no projeto.

Sempre que possível, execute testes de interface em um navegador real, em vez de depender exclusivamente de inspeções do código-fonte.

Teste individualmente os elementos interativos, campos, formulários, botões, links, filtros, operações e configurações.

Teste jornadas completas, incluindo:

Jornada comercial:

Cadastro do produto no Admin Panel → disponibilização no Storefront → seleção de variação → adição ao carrinho → aplicação de cupom → cálculo de desconto → cálculo de frete → checkout → pagamento simulado ou em sandbox → confirmação do pedido → atualização do estoque → sincronização com o ERP → acompanhamento pelo cliente.

Jornada administrativa:

Recebimento do pedido → conferência de informações → alterações de status → processamento → cancelamento ou devolução, quando aplicável → atualização financeira e de estoque.

Teste também:

* Dados inválidos.
* Campos vazios.
* Cliques repetidos.
* Operações simultâneas.
* Perda de conexão.
* Falhas de pagamento.
* Indisponibilidade de APIs.
* Expiração de sessões.
* Atualização de páginas durante operações.
* Falhas parciais.
* Recuperação após interrupções.

Utilize dados de teste e ambientes isolados. Não efetue cobranças reais ou operações indevidas em sistemas externos.

Mantenha os testes automatizados no repositório para futuras validações.

### 16. CONTROLE DE VERSÕES E SEGURANÇA DAS ALTERAÇÕES

Analise o estado atual do repositório GitHub.

Antes de realizar alterações:

* Identifique a versão atual.
* Preserve alterações existentes.
* Crie uma referência recuperável da versão inicial.
* Utilize uma branch específica para a auditoria.
* Estabeleça uma linha de base dos testes.
* Registre problemas existentes antes das correções.

Durante a execução:

* Faça alterações progressivas.
* Organize commits por finalidade.
* Documente as modificações.
* Evite mudanças massivas e não relacionadas.
* Execute testes após cada conjunto de correções.
* Preserve a possibilidade de reversão.

Não sobrescreva branches existentes, não force pushes e não realize merges definitivos sem autorização.

### 17. PREPARAÇÃO PARA PRODUÇÃO

Como a plataforma ainda não está hospedada em um servidor de produção, realize uma avaliação completa de prontidão para implantação.

Verifique:

* Processo de instalação.
* Compilação em ambiente limpo.
* Dependências necessárias.
* Compatibilidade de versões.
* Variáveis de ambiente.
* Separação entre desenvolvimento, homologação e produção.
* Configuração do banco de dados.
* Migrações.
* Configurações de domínio.
* HTTPS.
* Certificados.
* Armazenamento de imagens e arquivos.
* Gerenciamento de segredos.
* Monitoramento.
* Logs.
* Tratamento de erros em produção.
* Backups.
* Recuperação de desastres.
* Health checks.
* Processos automatizados de build, testes e implantação (CI/CD).
* Escalabilidade.
* Estratégias de rollback.

Identifique todas as configurações que dependam da futura infraestrutura de hospedagem.

Verifique se a plataforma pode ser instalada, compilada e executada a partir de uma cópia limpa do repositório.

Prepare uma checklist de implantação, mas não publique a aplicação neste momento.

### 18. METODOLOGIA OBRIGATÓRIA DE CORREÇÃO

Para cada falha identificada:

1. Identifique o módulo afetado.
2. Reproduza a falha.
3. Investigue a causa raiz.
4. Identifique as dependências.
5. Avalie o impacto.
6. Classifique a gravidade.
7. Defina a solução técnica.
8. Implemente a correção.
9. Execute testes específicos.
10. Execute testes de regressão.
11. Valide os módulos relacionados.
12. Documente os resultados.

Não considere uma correção concluída apenas porque o código foi modificado.

Exija evidências concretas de que o comportamento incorreto foi resolvido e de que outras funcionalidades não foram prejudicadas.

### 19. MATRIZ DE RASTREABILIDADE E CONTROLE DA AUDITORIA

Crie um inventário de todas as funcionalidades identificadas no projeto.

Para cada funcionalidade, registre:

* Módulo.
* Objetivo.
* Dependências.
* Arquivos relacionados.
* Cenários de teste.
* Resultado esperado.
* Resultado obtido.
* Problemas identificados.
* Correções realizadas.
* Evidências.
* Status final.

Classifique cada funcionalidade como:

* Aprovada.
* Corrigida e validada.
* Reprovada.
* Parcialmente funcional.
* Não implementada.
* Não testada.
* Bloqueada por dependência externa.

Classifique as falhas como:

* Críticas.
* Altas.
* Médias.
* Baixas.

Nunca apresente funcionalidades não testadas como aprovadas.

Informe a cobertura efetiva da auditoria, distinguindo testes executados de verificações realizadas apenas por inspeção do código.

### 20. CONTINUIDADE DO TRABALHO

Mantenha um documento de acompanhamento permanente dentro do repositório contendo:

* Etapas concluídas.
* Etapa atual.
* Funcionalidades analisadas.
* Falhas pendentes.
* Correções realizadas.
* Testes executados.
* Resultados.
* Decisões técnicas.
* Próximas etapas.

Caso existam limitações de contexto, créditos, tempo de execução ou ferramentas, registre exatamente onde o trabalho foi interrompido.

Garanta que uma nova sessão possa continuar a auditoria sem perder informações ou repetir desnecessariamente etapas já concluídas.

Não finalize o trabalho prematuramente devido à sua complexidade.

### 21. VALIDAÇÃO FINAL E RELATÓRIO DE HOMOLOGAÇÃO

Após concluir as correções, realize uma nova rodada abrangente de análise e testes.

Confirme:

* Compilação bem-sucedida.
* Funcionamento dos módulos.
* Consistência dos dados.
* Integridade das regras comerciais.
* Funcionamento das configurações administrativas.
* Integração entre Storefront e Admin Panel.
* Segurança dos fluxos críticos.
* Ausência de regressões nos cenários testados.
* Preservação da identidade visual.
* Preparação das integrações.
* Preparação para implantação.

Entregue um relatório contendo:

* Resumo executivo.
* Módulos analisados.
* Quantidade de funcionalidades identificadas.
* Quantidade de funcionalidades testadas.
* Testes aprovados e reprovados.
* Falhas encontradas por gravidade.
* Falhas corrigidas.
* Arquivos modificados.
* Melhorias implementadas.
* Pendências.
* Riscos residuais.
* Dependências externas.
* Checklist de implantação.
* Parecer técnico sobre a prontidão para produção.

Apresente uma classificação final fundamentada:

* Não preparada para produção.
* Parcialmente preparada para produção.
* Preparada para homologação.
* Preparada para produção, condicionada às validações externas identificadas.
* Preparada para produção dentro do escopo efetivamente validado.

### INSTRUÇÃO FINAL

Não se limite a entregar sugestões, explicações ou relatórios teóricos.

Investigue o código-fonte, execute os testes disponíveis, reproduza os problemas, implemente as correções tecnicamente justificadas e valide seus resultados.

Trabalhe de maneira autônoma, organizada, sistemática e progressiva.

Priorize a causa raiz dos problemas, e não apenas seus sintomas.

Não presuma que uma funcionalidade está correta simplesmente porque não apresenta erros aparentes.

Não invente resultados, não omita falhas e não declare como concluídos testes que não foram efetivamente executados.

Preserve o projeto existente, sua identidade visual e suas particularidades comerciais.

O objetivo é alcançar o maior nível possível de maturidade técnica, segurança, estabilidade, confiabilidade e preparação operacional antes da implantação definitiva.

Inicie agora pelo mapeamento completo do projeto e prossiga com todas as etapas da auditoria.
