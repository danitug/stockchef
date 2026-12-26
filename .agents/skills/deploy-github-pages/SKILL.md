---
name: deploy-github-pages
description: >-
  Use this skill to validate, commit, and deploy changes in this repository to
  GitHub Pages via the main branch workflow.
---

# Deploy para GitHub Pages

Este repositório publica automaticamente no GitHub Pages através de
`.github/workflows/deploy-pages.yml` sempre que há `push` na branch `main`.

## Passos

1. **Validar TypeScript e bundle de produção**:
   Executar `npm run build` (`tsc -b && vite build`) e confirmar código de saída `0`.
2. **Confirmar ficheiros alterados**:
   Executar `git status -s` para garantir que não entram ficheiros temporários nem `.env.local`.
3. **Criar commit na branch `main`**:
   Fazer `git add` apenas dos ficheiros relevantes e `git commit -m "<resumo curto em PT>"`.
4. **Fazer push para `origin main`**:
   Executar `git push origin main`.
5. **Confirmar ao utilizador**:
   Reportar o hash do commit enviado e o link de acompanhamento do workflow:
   `https://github.com/danitug/stockchef/actions`.
