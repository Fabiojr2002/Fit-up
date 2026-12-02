# Fit Up Academia — Site Oficial, Agendamento & Painel da Equipe

Site institucional da **Fit Up Academia** (Cidade São Mateus — São Paulo, SP), acompanhado da página interativa de **Agendamento de Aula Experimental** (com fluxo guiado por abas no mobile e resumo flutuante no desktop) e do **Painel de Controle da Equipe**.

## Páginas

- **Site Oficial:** `index.html`
- **Agendamento de Aula Experimental:** `agendamento.html`
- **Painel Administrativo da Equipe:** `painel.html`

## Deploy (GitHub Pages)

- Site: `https://fabiojr2002.github.io/Fit-up/`
- Agendamento: `https://fabiojr2002.github.io/Fit-up/agendamento.html`
- Painel da Equipe: `https://fabiojr2002.github.io/Fit-up/painel.html`

## Execução Local

```bash
node server.js
```

Acesse `http://localhost:3030` (inclui sincronização local via `/api/agendamentos` e `/api/usuarios`, com fallback automático para `localStorage` em hospedagem estática como GitHub Pages).
