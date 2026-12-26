---
description: Regras permanentes do projeto StockChef / Centro de Operações (arquitetura, convenções de domínio e fluxo de build/deploy automático).
---

# Centro de Operações (StockChef / LV / Formações / Planta)

Regras carregadas automaticamente em todas as conversas neste repositório.

## Idioma e Estilo
- Responder sempre em **Português (PT-PT)**, de forma direta e concisa.
- Usar Tailwind CSS + Lucide icons seguindo o padrão visual existente (modo claro/escuro `dark:`).

## Arquitetura dos Módulos
O estado global da loja vive em `src/types.ts` (`LojaDatabase`), gerido por `src/hooks/useStoreProfiles.ts`, normalizado em `src/storage/normalize.ts` e persistido em Supabase (`src/storage/supabaseAdapter.ts`, chaves `${lojaKey}:<moduleKey>`).

0. **Hoje na Loja** (`src/components/HojeDashboardModule.tsx`): resumo executivo de 10 segundos ao abrir a aplicação (notas de passagem e críticos LV, avarias abertas, lavagem de mãos HACCP 1-clique, cofre, pausas, formação inicial urgente e alertas de arcas do StockChef).
1. **StockChef** (`src/components/StockChefModule.tsx`): recipientes, pistolas, arcas e regressão linear das folhas OCR.
2. **LV — Volta de Gerente** (`src/components/lv/`): radar de verificação por recência, passagem de turno e objetivos semanais.
3. **Formações** (`src/components/formacoes/`):
   - Níveis de competência (`SkillLevel` 0..3): `0 · Sem formação`, `1 · Em formação`, `2 · Autónomo`, `3 · Confiança`.
   - **Regra importante de nomenclatura e treinadores**:
     - Na matriz de competências (`LEVEL_META[3]`) e na Planta (`Postos · Confiança`), o nível 3 chama-se **Confiança**.
     - No **Plano de Turno de Hoje** (`ShiftPlanTab.tsx`) e no modal de registo (`FormacoesModule.tsx`), os **Treinadores** oficiais (únicos que podem treinar e recebem a tag *Treinador*, via `member.treinador` / `isStaffTrainer`) são apenas: **Armindo Faria**, **Ana Pereira**, **Andreia Costa**, **Diana Fernandes**, **Filipa Massa** e **Carlos Freitas**.
4. **Planta da Loja** (`src/components/planta/`):
   - Tem três separadores:
     - **Mapa LV**: integrado **apenas com LV** (ignorar StockChef e Formações no mapa de zonas). Ao verificar um ponto no drawer (`PlantaZoneDrawer.tsx`), o botão passa a mostrar **Verificado** (com opção *Desfazer* no turno ativo). O hover funciona tanto nos polígonos como nos pins/nomes.
     - **Postos · Confiança** (`PlantaStationsView.tsx`): mostra todos os postos e a percentagem da equipa em nível 3 (*Confiança*), com vista **Cartões** e vista **Ver no Mapa** (bolinhas arrastáveis guardadas em `plantaState.stationPins`).
     - **Posicionar Turno** (`PlantaShiftPositioningView.tsx`): posicionamento dos colaboradores presentes por posto no pico (Almoço/Jantar, guardado em `plantaState.shiftAssignments`), com auto-posicionamento, alerta de formando nível `0/1` sem treinador oficial ao lado e cópia para WhatsApp.
5. **Operações & Escala (McEscala)** (`src/components/operacoes/`, módulo `operacoes`):
   - **Manutenção & Avarias** (`MaintenanceTab.tsx`): equipamentos parados/limitados, foto comprimida, nº de chamado técnico e estados (*Por abrir → Chamado aberto → Resolvido*).
   - **Cofre** (`SafeCountTab.tsx`): contagem de notas, moedas e rolos/gavetas com semáforo automático de diferença (OK ≤ 0,50€, Aviso ≤ 5,00€).
   - **HACCP & Lavagem de Mãos** (`HaccpHandwashTab.tsx`): temporizador 30/60 min de lavagem de mãos + registo de temperaturas críticas McDonald's e checklists rápidas.
   - **Picagens, Pausas & Simulador de Faltas** (`TimeClockAbsenceTab.tsx`): controlo de entradas/pausas do turno e simulador inteligente de faltas (Opções A/B/C cruzadas com a matriz de competências e treinadores oficiais).
   - **Vendas/SPMH & Entre Lojas** (`SalesInterStoreTab.tsx`): previsão de vendas com etiquetas de eventos McEscala, cálculo de SPMH e % Mão de Obra (com botão 1-clique para atualizar `V_pico` do StockChef) e pedidos de trocos/pessoal entre restaurantes.
6. **Assistente IA** (`src/components/AiAssistantModal.tsx`): além do chat contextual, suporta importação estruturada por Foto/PDF (com cartão de confirmação) de horários diários para `presentStaffIds` e de folhas *Abastecimento 24/2 e Ambientação* para `importOcrSheet`.

## Fluxo de Trabalho e Deploy Automático
- Sempre que fizeres alterações ao código:
  1. Verifica com `npm run build` (`tsc -b && vite build`) e garante que termina sem erros.
  2. Faz **automaticamente** `git add`, `git commit` (mensagem curta em PT) e `git push origin main` para disparar o deploy no GitHub Pages (`.github/workflows/deploy-pages.yml`), **a menos que o utilizador peça explicitamente para não fazer deploy**.
  3. Inclui na resposta o hash do commit e o link das GitHub Actions: `https://github.com/danitug/stockchef/actions`.
- Ao adicionar novos campos ao estado persistido (`LojaDatabase`), atualiza sempre `src/types.ts` e `src/storage/normalize.ts` de forma retrocompatível com dados já guardados no Supabase.
