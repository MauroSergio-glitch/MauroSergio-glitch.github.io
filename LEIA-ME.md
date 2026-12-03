# Foco na Prevenção — Versão Web (PWA)

Mesmas telas e regras do app Android: Registro, Painel KPIs (Power BI e Resumo), Central de Alertas, Fluxo CAPA (6M, PDCA, Matriz de Ações), Funcionários, Histórico, Backup, Sobre.

## Publicar no GitHub Pages
1. Crie um repositório (ex.: `foco-na-prevencao`) e envie TODOS os arquivos desta pasta para a raiz.
2. Settings > Pages > Source: "Deploy from a branch" > Branch `main` / pasta `/ (root)` > Save.
3. Em 1–2 minutos o app fica em `https://SEU-USUARIO.github.io/foco-na-prevencao/`.

## Instalar no celular
- Android (Chrome): menu ⋮ > Instalar aplicativo.
- iPhone (Safari): Compartilhar > Adicionar à Tela de Início.

## Importante
- Os registros ficam no navegador de cada aparelho (como no app Android). Faça backup (CSV/JSON) regularmente.
- CSV: 30 colunas, separador `;`, UTF-8 com BOM. As colunas 18 a 25 foram reconstruídas; confira com um CSV do app Android (constante `CSV_COLUMNS` em `js/engine.js`).
