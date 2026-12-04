# PescaDicas

Site de condições e dicas de pesca para a Barra Sul e a Barra Norte de Balneário Camboriú (SC).

- **Painel ao vivo** (`condicoes.html`): índice de pesca por tipo de pescaria, maré calculada a partir das previsões oficiais da Marinha para o Porto de Itajaí, vento, ondas, água, mapa e câmeras ao vivo.
- **Blog** (`blog/`), **dúvidas** (`faq.html`), páginas institucionais e legais.
- **Área de patrocinadores** abaixo do menu e espaços para anúncios do Google AdSense.

## Estrutura

| Pasta / arquivo | O que é |
|---|---|
| `index.html`, `condicoes.html`, `blog/`, ... | Site pronto para publicar (estático) |
| `assets/` | CSS, scripts, logo e ícones usados pelo site |
| `build/` | Gerador das páginas: `content.py` (artigos e FAQ), `build.py` (templates), `painel-fonte.html` (painel) |
| `marca/` | Kit do logo: SVG, PNG, favicon, imagens para redes sociais e manual de marca |

## Publicar no GitHub Pages

1. **Settings → Pages → Build and deployment**: Source *Deploy from a branch*, branch `main`, pasta `/ (root)`.
2. O site fica em `https://filipipipi-sketch.github.io/Pesca-BC/`.
3. Com domínio próprio, configure em **Settings → Pages → Custom domain**.

## Editar

- **Pontos de pesca:** edite `data/pontos.json` e rode `python3 build/build.py`. Cada ponto tem `situacao`: `publicado` (aparece como oficial e entra no Google) ou `a-confirmar` (aparece tracejado e não é indexado). As espécies usam os `id` de `data/especies.json` (ex.: `"especies": ["robalo", "bagre", "espada"]`).
- **Espécies:** `data/especies.json` (nome, nome científico, cor no mapa, resumo e artigo ligado).
- **Artigos e FAQ:** edite `build/content.py` e rode `python3 build/build.py`.
- **Banners:** `PD_BANNERS` em `assets/site.js`.
- **AdSense:** `ADSENSE_CLIENT` e `AD_SLOTS` em `assets/site.js`, e o arquivo `ads.txt`.
- **Domínio e e-mail:** `SITE` e `CONTACT_EMAIL` em `build/build.py` (depois rode o build).

Mais detalhes em `LEIA-ME.txt`.
