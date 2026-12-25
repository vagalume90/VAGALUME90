# VG90 Academy — Migração para módulo nativo do Core

## Estado
- Branch de trabalho: `feature/academy-native-integration`
- Base: commit `46964e0072804f5097d2db44b12f43b1b699eb22` da branch `main`
- Produção: não alterada.
- Este documento é o plano de execução; não representa migração concluída.

## Objetivo arquitetural
A VG90 Academy passa a ser um módulo nativo do backend Node.js/Express do VAGALUME90 Core. O Core mantém a única identidade, autenticação, sessão e base de dados operacional. A interface da Academy é servida pelo mesmo domínio e backend. Não haverá um segundo servidor FastAPI na arquitetura final.

## Regras de segurança e preservação
1. Não apagar nem arquivar o repositório antigo durante a migração.
2. Não alterar a branch `main`, serviços Render ou variáveis de produção nesta fase.
3. Não eliminar dados PostgreSQL/SQLite nem assumir que todos os alunos já têm conta VG90.
4. Não associar automaticamente registos por nome. A ligação de aluno a uma identidade VG90 exige UID verificado ou processo explícito de associação.
5. XP de aprendizagem deve ficar separado do XP de combate/arena até existir uma regra de negócio aprovada; nunca atualizar `User.combate.xp` por efeito colateral.
6. O agente Professor deve usar uma interface interna do Persy, sem expor chaves de serviço ao navegador.
7. Rotas de progresso, inscrição e avaliação exigem autenticação e autorização no servidor. Dados enviados pelo cliente nunca determinam XP ou respostas corretas.
8. Toda a migração de dados deve ser idempotente, auditável, com contagens e reconciliação antes de qualquer corte.

## Inventário confirmado na origem
- API FastAPI em `main.py`.
- Currículo em `app/curriculum.py`: seis módulos e 21 aulas descritos no cabeçalho do módulo.
- Registo em `app/student_registry.py`.
- Progresso em `app/progress_store.py`.
- Interface em `web/index.html`, `web/app.js`, `web/styles.css`.
- Persistência configurada para PostgreSQL via `DATABASE_URL`, ou SQLite via `VG90_STUDENT_DB_PATH`.
- O frontend contém estado em `localStorage`; esse estado não pode ser tratado como fonte autoritativa.

## Inventário confirmado no Core
- Backend principal Express/Node.js, entrypoint `server.js`.
- MongoDB/Mongoose e sessão central `vg90.sid`.
- Identidade central no modelo `User`, com UID VG90.
- Middleware `exigirLogin`, `verificarServicoVG90` e autorização Persy existentes.
- API Persy do Core exposta em rotas `/api/persy/*`; a Academy antiga usa contratos `/api/v1/*` que não correspondem diretamente.

## Modelo de destino proposto
- `core/academy/`: catálogo, regras de desbloqueio, serviço de progresso, validação de respostas, modelos e rotas.
- Coleções próprias da Academy no MongoDB (por exemplo, `academy_enrollments`, `academy_progress`, `academy_events`), com `user_id` e `uid` VG90 como referências à identidade central.
- A pontuação de aprendizagem é independente da pontuação de combate.
- Rotas Express sob `/api/academy/*`; compatibilidade temporária com rotas antigas só se necessária e documentada.
- Interface estática sob uma rota/pasta própria, servida pelo Core sem segundo processo.

## Fases e critérios de saída
### Fase 0 — Baseline e salvaguarda
- Confirmar branch, commit-base, árvore e testes existentes.
- Registar ficheiros e contratos da origem.
- Não fazer alterações de produção.

### Fase 1 — Portabilidade do domínio
- Converter currículo Python para dados JavaScript/JSON preservando conteúdo, IDs, opções e respostas.
- Criar validação automática do currículo: IDs únicos, respostas dentro dos limites, módulos válidos, aulas completas.
- Testar paridade de contagens e amostras.

### Fase 2 — Persistência e identidade
- Criar modelos Academy separados das estruturas de combate.
- Definir associação segura de antigos alunos às contas VG90.
- Implementar migração de alunos/progresso com modo dry-run, idempotência e relatório de reconciliação.
- Não executar migração real até obter backup e acesso controlado à base antiga.

### Fase 3 — Serviços e rotas
- Implementar catálogo, inscrição/associação, aulas, quiz, progresso e Professor.
- Proteger rotas com sessão central e validação de propriedade.
- Aplicar rate limit persistente ou distribuído à conversa com Professor.

### Fase 4 — Interface
- Migrar a interface para o domínio Core.
- Remover a autoridade de localStorage para XP/progresso; manter apenas preferências não sensíveis.
- Garantir compatibilidade móvel e modo de baixo consumo de dados.

### Fase 5 — Testes e aceitação
- Testes unitários, integração e regressão.
- Testes de autenticação, isolamento entre alunos, respostas inválidas, repetição de pedidos e indisponibilidade do Persy.
- Comparação de currículo e reconciliação de dados.
- Verificação de build/start e health checks.

### Fase 6 — Entrada em produção
- Só após aprovação explícita, backup verificado, migração ensaiada e plano de rollback.
- Atualizar Render para um único serviço Core.
- Manter o serviço antigo e a base de origem intactos durante o período de validação.

## Riscos já identificados
- A base de alunos da Academy é separada da identidade VG90; não existe correspondência automática segura.
- O frontend antigo mantém dados em localStorage e tem fluxos offline que precisam de revisão.
- A API antiga encaminha pedidos para caminhos de Persy incompatíveis com os caminhos atuais do Core.
- A data de abertura e as regras de desbloqueio do currículo são regras de negócio e não devem ser removidas por acidente.
- O volume e o formato real da base PostgreSQL/SQLite ainda não foram inspecionados; a migração de dados está bloqueada até essa verificação.

## Definição de concluído
A migração só é considerada concluída quando a Academy funciona sob o mesmo backend/domínio/sessão do Core, todos os testes passam, os dados são reconciliados e não há dependência de FastAPI nem de um serviço Academy separado.
