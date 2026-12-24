============================================================
StockChef Mc — Deploy GitHub Pages + Supabase
============================================================

1. BASE DE DADOS NO SUPABASE
   - Cria (ou usa) um projeto em https://supabase.com
   - Numa instalação nova, abre "SQL Editor" -> "New query",
     cola e executa o conteúdo de `supabase_schema.sql`.
   - O campo `payload` (jsonb) já guarda todos os módulos:
     `stockchef`, `lv`, `formacoes` e `planta` (polígonos e imagem).
   - Vai a "Project Settings" -> "API" e copia:
     * Project URL (VITE_SUPABASE_URL)
     * anon / public key (VITE_SUPABASE_ANON_KEY)

2. DESENVOLVIMENTO LOCAL
   - Copia `.env.example` para `.env.local` e preenche as variáveis.
   - Nunca faças commit do `.env` ou `.env.local`.
   - Sem `.env.local`, a app faz fallback seguro para `localStorage`.

3. PUBLICAÇÃO NO GITHUB PAGES (AUTOMÁTICA)
   - No repositório GitHub, vai a:
     Settings -> Secrets and variables -> Actions -> New repository secret
   - Adiciona os secrets:
     * VITE_SUPABASE_URL
     * VITE_SUPABASE_ANON_KEY
     * VITE_SUPABASE_LOJA_KEY (opcional, default: "default")
   - Em Settings -> Pages, define Source = "GitHub Actions".
   - Cada `git push` para `main` executa `.github/workflows/deploy-pages.yml`
     e publica a pasta `dist/` no GitHub Pages.

4. BACKUP MANUAL
   - Os botões "Backup" e "Importar" no topo da app exportam/importam
     o ficheiro `dados_loja.json` com todos os 4 módulos.

5. SEGURANÇA
   - As políticas RLS em `supabase_schema.sql` permitem leitura/escrita
     com a anon key para arranque rápido. Em produção com vários utilizadores,
     ativa Supabase Auth e restringe as políticas por utilizador/loja.
