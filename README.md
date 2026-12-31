# home

Site pessoal de Gustavo Reis: sites, sistemas, aplicativos e bots.

No ar em https://guzsysdev.github.io/home/ (GitHub Pages, branch `prod`).

HTML, CSS e JavaScript puros, sem build. As ilustrações são desenhadas em canvas pelo `js/cenas.js` (não há imagens para baixar).

## Rodar local

```
python -m http.server 8000
```

e abrir http://localhost:8000.

## Estrutura

| Caminho | O quê |
|---|---|
| `index.html` | página inicial |
| `bots.html` | página do serviço de bots |
| `en/` | versão em inglês das duas páginas (mesmos estilos e scripts; o idioma vem do `lang` do html) |
| `css/inicio.css` | estilos da página inicial |
| `css/estilo.css` | estilos da página de bots |
| `js/cenas.js` | ilustrações animadas (só desenham o que está na tela e param com a aba oculta ou com "reduzir movimento") |
| `js/pagina.js` | rolagem por seção, ajuste de cada seção à tela, Discord, formulário de contato e exemplo de conversa |
| `assets/icones/` | ícones das tecnologias (Simple Icons, CC0; Firebird do Devicon, MIT) |

## Pendente

- Formulário de contato: hoje abre o e-mail da pessoa já preenchido. Para enviar direto, depende da hospedagem (ex.: Netlify Forms) ou de um serviço de formulários.
- Páginas de Sites, Sistemas e Aplicativos.
- Versão em inglês.
