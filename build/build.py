# -*- coding: utf-8 -*-
"""Gera o site estático do PescaDicas. Rode: python3 build.py"""
import os, re, json, shutil, html
from content import ARTICLES, FAQ, DATE

SITE = "https://pescadicas.com.br"      # troque pelo seu domínio
CONTACT_EMAIL = "contato@pescadicas.com.br"  # troque pelo seu e-mail
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = ROOT
PANEL_SRC = os.path.join(ROOT, "build", "painel-fonte.html")
E = html.escape
MONTHS = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"]
def br_date(d):
    y, m, dd = d.split("-"); return f"{int(dd)} de {MONTHS[int(m)-1]} de {y}"

# ---------- capas ilustradas (SVG) ----------
ROB = '<path d="M0,9 L6,6 Q14,1 26,0 Q44,-1 56,4 L62,7 L71,-1 L67,9 L71,19 L62,11 Q46,17 28,16 Q12,15 4,11Z"/><path d="M27,1 L31,-6 L37,0Z M41,0 L46,-5 L53,3Z M40,15 L44,21 L48,15Z"/>'
def cover(kind):
    defs = '<defs><filter id="g{k}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2"/></filter></defs>'.format(k=kind)
    waves = lambda y, c, o: f'<path d="M0 {y} Q40 {y-8} 80 {y} T160 {y} T240 {y} T320 {y} T400 {y} T480 {y} T560 {y} T640 {y} V360 H0Z" fill="{c}" opacity="{o}"/>'
    if kind == "tide":
        pts = " ".join(f"{x},{180-60*__import__('math').sin(x/640*2*3.14159*1.6)-14*__import__('math').sin(x/640*2*3.14159*3.2):.1f}" for x in range(0, 641, 8))
        body = f'<rect width="640" height="360" fill="#e9f3f4"/><circle cx="500" cy="90" r="48" fill="#e4572e"/>{waves(270,"#1f6f8b",1)}{waves(300,"#0c1d26",.85)}<polyline points="{pts}" fill="none" stroke="#0c1d26" stroke-width="5" stroke-linecap="round"/><circle cx="96" cy="129" r="9" fill="#0c1d26"/><circle cx="296" cy="231" r="9" fill="#0c1d26"/><text x="70" y="104" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="30" fill="#0c1d26">Alta</text><text x="268" y="270" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="30" fill="#e9f3f4">Baixa</text>'
    elif kind == "front":
        body = f'<rect width="640" height="360" fill="#203646"/><g fill="#8aa4b1" opacity=".9"><ellipse cx="170" cy="90" rx="120" ry="44"/><ellipse cx="260" cy="70" rx="90" ry="46"/><ellipse cx="420" cy="100" rx="140" ry="48"/></g><g stroke="#e8f1f2" stroke-width="6" stroke-linecap="round" fill="none"><path d="M120 190 H300 M270 172 L300 190 L270 208"/><path d="M200 230 H420 M390 212 L420 230 L390 248"/></g>{waves(280,"#1f6f8b",1)}<g fill="#0c1d26" transform="translate(410 300) rotate(-12) scale(2.2)"><path d="M0,8 Q20,-2 44,4 L52,0 L50,8 L52,16 L44,12 Q20,18 0,8Z"/></g><text x="40" y="330" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="34" fill="#e8f1f2">Vento sul</text>'
    elif kind == "ajing":
        body = f'<rect width="640" height="360" fill="#0c1d26"/><circle cx="560" cy="60" r="14" fill="#e8f1f2" opacity=".5"/><path d="M150 40 V300" stroke="#e8f1f2" stroke-width="8"/><path d="M150 44 H210" stroke="#e8f1f2" stroke-width="8"/><circle cx="212" cy="54" r="10" fill="#ffd25a"/><path d="M212 60 L120 300 H330Z" fill="#ffd25a" opacity=".16"/>{waves(270,"#1f6f8b",.9)}<g fill="#e8f1f2">' + "".join(f'<path transform="translate({x} {y}) scale(.9)" d="M0,5 Q10,0 22,3 L27,0 L26,5 L27,10 L22,7 Q10,10 0,5Z"/>' for x, y in [(200,300),(236,312),(176,322),(262,296),(220,330)]) + '</g><g transform="translate(430 170)"><circle r="9" fill="#e4572e"/><path d="M8 0 Q40 -4 70 6 Q40 14 8 4Z" fill="#ffd25a"/><path d="M-2 -6 Q-10 -40 10 -70" stroke="#e8f1f2" stroke-width="2" fill="none"/></g><text x="400" y="250" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="34" fill="#e8f1f2">1,5 g</text>'
    elif kind == "robalo":
        body = f'<rect width="640" height="360" fill="#f6d9c7"/><circle cx="470" cy="150" r="70" fill="#e4572e"/><path d="M0 360 V230 Q40 214 70 222 Q100 200 140 210 Q170 220 190 250 L220 360Z" fill="#0c1d26"/>{waves(262,"#1f6f8b",1)}<g fill="#0c1d26" transform="translate(300 250) rotate(-30) scale(3.4)">{ROB}</g><path d="M318 222 Q520 214 540 230" stroke="#f6d9c7" stroke-width="0" fill="none"/>'
    elif kind == "moon":
        import math
        phases = ""
        for i, k in enumerate([0.2, 0.55, 1, 0.55, 0.2]):
            cx = 120 + i * 100
            phases += f'<circle cx="{cx}" cy="150" r="34" fill="#21414f"/><circle cx="{cx - (1-k)*40}" cy="150" r="34" fill="#e8f1f2" opacity="{0.35+0.65*k}"/>'
        body = f'<rect width="640" height="360" fill="#0c1d26"/>{phases}<path d="M60 250 Q320 150 580 250" stroke="#e4572e" stroke-width="4" fill="none" stroke-dasharray="10 10"/>{waves(285,"#1f6f8b",1)}<text x="250" y="80" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="34" fill="#e8f1f2">Solunar</text>'
    else:  # safety
        body = f'<rect width="640" height="360" fill="#e9f3f4"/><path d="M0 360 V200 Q60 180 110 192 Q160 160 220 180 Q270 186 300 230 L340 360Z" fill="#0c1d26"/><path d="M280 300 Q360 120 520 150 Q600 170 640 240 V360 H260Z" fill="#1f6f8b"/><path d="M330 250 Q380 150 470 160 Q520 170 540 200" stroke="#e8f1f2" stroke-width="10" fill="none" stroke-linecap="round"/>' + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e8f1f2"/>' for x, y, r in [(330,170,7),(350,140,5),(300,200,6),(380,120,4)]) + '<g transform="translate(480 40)"><path d="M50 0 L100 88 H0Z" fill="#e4572e"/><rect x="45" y="26" width="10" height="36" rx="3" fill="#fff"/><circle cx="50" cy="74" r="6" fill="#fff"/></g>'
    return f'<svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">{defs}<g filter="url(#g{kind})">{body}</g></svg>'

# ---------- partes comuns ----------
ICO = {
 "condicoes": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/></svg>',
 "mapa": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
 "dicas": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
 "mais": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
}
NAV = [("Condições","condicoes.html","condicoes"),("Mapa","mapa.html","mapa"),("Dicas","blog/index.html","dicas")]
NAV_ALIAS = {"cameras":"condicoes","blog":"dicas","faq":"dicas"}
_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
PONTOS = json.load(open(os.path.join(_DATA, "pontos.json"), encoding="utf-8"))
ESPECIES = json.load(open(os.path.join(_DATA, "especies.json"), encoding="utf-8"))
TIPO_NOME = {"molhe": "Molhe", "costao": "Costão", "praia": "Praia", "pier": "Píer", "embarcado": "Embarcado"}
def head(title, desc, path, base, extra="", og="website", jsonld=None, noindex=False):
    full = title if "PescaDicas" in title else f"{title} | PescaDicas"
    ld = "".join(f'<script type="application/ld+json">{json.dumps(j, ensure_ascii=False)}</script>' for j in (jsonld or []))
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(full)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{SITE}/{path}">
{'<meta name="robots" content="noindex">' if noindex else ''}
<meta property="og:type" content="{og}"><meta property="og:title" content="{E(full)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{SITE}/{path}"><meta property="og:image" content="{SITE}/assets/og.png"><meta property="og:locale" content="pt_BR"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1f6f8b">
<link rel="icon" href="{base}assets/favicon.ico" sizes="any"><link rel="icon" href="{base}assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{base}assets/apple-touch-icon.png">
<link rel="manifest" href="{base}manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=Inter:wght@400;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{base}assets/site.css">
{extra}{ld}
<script>window.PD_BASE="{base}";</script>
</head>
<body>
<a class="skip" href="#conteudo">Ir para o conteúdo</a>
'''
def header(base, cur):
    cur = NAV_ALIAS.get(cur, cur)
    cur_attr = lambda k: ' aria-current="page"' if k == cur else ""
    links = "".join(f'<a href="{base}{h}"{cur_attr(k)}>{n}</a>' for n, h, k in NAV)
    tabs = "".join(f'<a href="{base}{h}"{cur_attr(k)}>{ICO[k]}<span>{n}</span></a>' for n, h, k in NAV[:2])
    tabs += f'<a class="tb-cta" href="{base}mapa.html#registrar" data-captura>{ICO["mais"]}<span>Captura</span></a>'
    tabs += "".join(f'<a href="{base}{h}"{cur_attr(k)}>{ICO[k]}<span>{n}</span></a>' for n, h, k in NAV[2:])
    return f'''<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="site-header"><div class="wrap hdr">
<a class="brand" href="{base}index.html" aria-label="PescaDicas, página inicial"><img src="{base}assets/logo-horizontal.svg" alt="PescaDicas" height="38"></a>
<nav class="nav" aria-label="Principal">{links}</nav>
<div class="hdr-acts"><a class="pd-btn pri hdr-cta" href="{base}mapa.html#registrar" data-captura>{ICO["mais"]}Registrar captura</a><div class="hdr-conta" id="hdrConta"></div></div>
</div></header>
<nav class="tabbar" aria-label="Atalhos">{tabs}</nav>
<div class="wrap bannerzone" id="bannerzone" aria-label="Patrocinadores"></div>
'''
def footer(base, scripts=""):
    return f'''<footer class="site-footer"><div class="wrap">
<div class="ft">
<div><a class="brand" href="{base}index.html"><img src="{base}assets/logo-horizontal-negativo.svg" alt="PescaDicas" height="38"></a>
<p style="margin:12px 0 0;max-width:36ch">Maré, vento, ondas, câmeras e dicas para pescar nas barras de Balneário Camboriú.</p></div>
<div><h4>Ferramentas</h4><ul><li><a href="{base}condicoes.html">Condições agora</a></li><li><a href="{base}condicoes.html#semana">Próximos 7 dias</a></li><li><a href="{base}mapa.html">Mapa de pontos</a></li><li><a href="{base}mapa.html#registrar">Registrar captura</a></li><li><a href="{base}condicoes.html#cameras">Câmeras ao vivo</a></li></ul></div>
<div><h4>Dicas</h4><ul><li><a href="{base}blog/index.html">Artigos</a></li><li><a href="{base}faq.html">Dúvidas frequentes</a></li></ul></div>
<div><h4>PescaDicas</h4><ul><li><a href="{base}index.html">Início</a></li><li><a href="{base}sobre.html">Sobre</a></li><li><a href="{base}contato.html">Contato</a></li><li><a href="{base}contato.html#anuncie">Anuncie</a></li><li><a href="{base}mapa-do-site.html">Mapa do site</a></li></ul></div>
<div><h4>Legal</h4><ul><li><a href="{base}privacidade.html">Privacidade</a></li><li><a href="{base}termos.html">Termos de uso</a></li><li><a href="{base}cookies.html">Cookies</a></li><li><a href="#" data-open-cookies>Preferências de cookies</a></li></ul></div>
</div>
<div class="ft-bottom"><span>© <span data-year>2026</span> PescaDicas</span><span>Dados: Marinha do Brasil · Open-Meteo · Iowa Environmental Mesonet · NASA GIBS · câmeras BNU.tv</span></div>
</div></footer>
<div class="cookie" id="cookie" role="dialog" aria-label="Cookies"><p>Usamos cookies para medir o uso do site e exibir anúncios, inclusive do Google. Você escolhe se os anúncios podem ser personalizados. <a href="{base}cookies.html">Saiba mais</a>.</p><div class="row"><button class="ok" type="button" data-c="all">Aceitar todos</button><button type="button" data-c="essential">Só essenciais</button></div></div>
<script src="{base}assets/site.js"></script>
<script src="{base}assets/auth.js"></script>
<script>window.PD_PONTOS_MIN={PONTOS_MIN};window.PD_ESPECIES_MIN={ESPECIES_MIN};</script>
<script src="{base}assets/registrar.js"></script>
<script src="{base}assets/anuncios.js"></script>
{scripts}
</body>
</html>
'''
def ad(key, cls=""): return f'<div class="adslot {cls}" data-slot="{key}"></div>'
def post_card(a, base):
    return f'''<a class="post" href="{base}blog/{a["slug"]}.html" data-cat="{E(a["cat"])}"><span class="cover">{cover(a["cover"])}</span><span class="pb"><span class="cat">{E(a["cat"])}</span><h3>{E(a["title"])}</h3><p>{E(a["desc"])}</p><span class="meta">{br_date(DATE)} · {a["read"]} min de leitura</span></span></a>'''
ICON = {
 "tide":'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 22c4-6 8-6 12 0s8 6 12 0 6-4 8-2"/><path d="M4 30c4-4 8-4 12 0s8 4 12 0 6-3 8-1"/><circle cx="28" cy="10" r="4"/></svg>',
 "auto":'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M32 14a13 13 0 1 0 2 9"/><path d="M33 6v8h-8"/><path d="M20 13v8l5 3"/></svg>',
 "phone":'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="11" y="4" width="18" height="32" rx="4"/><path d="M17 30h6"/><path d="M15 16c2-2 4-2 5 0s3 2 5 0"/></svg>',
}
TOOLS = [("Condições agora","Índice de pesca, motivos, vento, maré, ondas e água das duas barras.","condicoes.html","#1f6f8b"),
 ("Próximos 7 dias","Grade hora a hora e a melhor janela de cada dia da semana.","condicoes.html#semana","#2a9d8f"),
 ("Mapa da comunidade","Pontos de pesca de Penha a Bombinhas, com as espécies que saem em cada um.","mapa.html","#e4572e"),
 ("Câmeras ao vivo","Barra Sul e Barra Norte ao vivo, com leitura da cor da água.","condicoes.html#cameras","#0c1d26")]
def tool_icon(i, c):
    shapes = ['<path d="M6 30c5-7 9-7 14 0s9 7 14 0" /><path d="M22 6v14"/><path d="M16 12l6-6 6 6"/>',
              '<rect x="6" y="9" width="32" height="27" rx="4"/><path d="M6 17h32M14 5v8M30 5v8"/><path d="M13 25h4M21 25h4M29 25h4M13 30h4"/>',
              '<path d="M22 38s12-11 12-21a12 12 0 0 0-24 0c0 10 12 21 12 21Z"/><circle cx="22" cy="17" r="4"/>',
              '<rect x="5" y="11" width="24" height="20" rx="4"/><path d="M29 18l10-5v16l-10-5"/><circle cx="12" cy="17" r="2" fill="currentColor"/>']
    return f'<svg viewBox="0 0 44 44" fill="none" stroke="{c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{shapes[i]}</svg>'

def write(path, s):
    p = os.path.join(OUT, path); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(s)

# ---------- home ----------
def build_home():
    b = ""
    latest = ARTICLES[:3]
    faq4 = FAQ[:4]
    ld = [{"@context":"https://schema.org","@type":"WebSite","name":"PescaDicas","url":SITE+"/","inLanguage":"pt-BR"},
          {"@context":"https://schema.org","@type":"Organization","name":"PescaDicas","url":SITE+"/","logo":SITE+"/assets/icon-512.png"}]
    s = head("PescaDicas — Maré, vento e câmeras para pescar em Balneário Camboriú",
             "Maré da tábua oficial, vento, ondas, água e câmeras ao vivo da Barra Sul e Barra Norte de Balneário Camboriú, com a melhor janela de pesca do dia.", "", b, jsonld=ld)
    s += header(b, "inicio")
    s += f'''<main id="conteudo">
<section class="hero"><div class="wrap hero-in">
<div><span class="eyebrow">Maré · Vento · Ondas · Câmeras ao vivo</span>
<h1>Vai pescar em BC? <em>Veja como está o mar antes de sair.</em></h1>
<p class="pd-lead">Maré da tábua oficial, vento, ondas, água e câmeras das barras de Balneário Camboriú num só lugar, com a melhor janela de pesca para cada tipo de pescaria.</p>
<div class="ctas"><a class="pd-btn pri" href="condicoes.html">Ver condições agora</a><a class="pd-btn" href="blog/index.html">Ler as dicas</a></div></div>
<div class="live" id="live" aria-live="polite"><div class="live-head"><b>Agora nas barras</b><span class="live-dot">ao vivo</span></div>
<div class="live-body"><div class="live-spot"><h3>Barra Sul</h3><p class="pd-lead" style="font-size:15px">Carregando…</p></div><div class="live-spot"><h3>Barra Norte</h3></div></div>
<div class="live-foot"><span class="live-time">Atualiza a cada 30 min</span><a href="condicoes.html">Painel completo →</a></div></div>
</div></section>

<section class="sec"><div class="wrap">
<div class="sechead"><div><h2 class="pd-h2">Feito para decidir na hora de sair</h2><p class="pd-lead">Sem abrir dez sites: o que importa para a pescaria nas barras, num lugar só.</p></div></div>
<div class="three">
<div class="cardx feat">{ICON["tide"]}<h3>Maré da tábua oficial</h3><p>Calculada a partir das previsões da Marinha para o Porto de Itajaí, com horários de alta e baixa.</p></div>
<div class="cardx feat">{ICON["auto"]}<h3>Atualiza sozinho</h3><p>Previsão renovada a cada 30 minutos e conferida com o vento medido em Navegantes.</p></div>
<div class="cardx feat">{ICON["phone"]}<h3>No bolso</h3><p>Instale no celular como app. Sem sinal no costão, ele mostra os últimos dados guardados.</p></div>
</div></div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
<div class="sechead"><div><h2 class="pd-h2">Por onde começar</h2><p class="pd-lead">Quatro jeitos de olhar o mar das barras.</p></div><a class="pd-btn" href="condicoes.html">Abrir o painel</a></div>
<div class="four">{"".join(f'<a class="cardx tool" href="{h}">{tool_icon(i,c)}<h3>{n}</h3><p>{d}</p><span class="go">Abrir →</span></a>' for i,(n,d,h,c) in enumerate(TOOLS))}</div>
</div></section>

<div class="wrap">{ad("home-1")}</div>

<section class="sec band-deep"><div class="wrap">
<div class="sechead"><div><h2 class="pd-h2">Da previsão ao peixe</h2><p class="pd-lead">Como usar o PescaDicas antes de cada saída.</p></div></div>
<div class="four">
<div class="step"><span class="n">1</span><h3>Escolha a barra e a pescaria</h3><p style="color:#a9c1c9">Barra Sul ou Norte; geral, ajing, robalo ou anchova.</p></div>
<div class="step"><span class="n">2</span><h3>Leia a nota e os motivos</h3><p style="color:#a9c1c9">Cada ponto do índice vem explicado: vento, maré, lua, ondas.</p></div>
<div class="step"><span class="n">3</span><h3>Confira maré e câmera</h3><p style="color:#a9c1c9">Veja a curva de maré e a água ao vivo antes de pegar a estrada.</p></div>
<div class="step"><span class="n">4</span><h3>Vá na melhor janela</h3><p style="color:#a9c1c9">As melhores horas das próximas 48 h e da semana, com avisos de mar perigoso.</p></div>
</div></div></section>

<section class="sec"><div class="wrap">
<div class="sechead"><div><h2 class="pd-h2">Dicas para a próxima pescaria</h2><p class="pd-lead">Maré, técnicas, espécies e segurança no litoral de BC.</p></div><a class="pd-btn" href="blog/index.html">Ver todos os artigos</a></div>
<div class="posts">{"".join(post_card(a, b) for a in latest)}</div>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
<div class="sechead"><div><h2 class="pd-h2">Dúvidas frequentes</h2></div><a class="pd-btn" href="faq.html">Ver todas</a></div>
<div class="faq">{"".join(f'<details><summary>{E(q)}</summary><div class="ans">{a}</div></details>' for q,a in faq4)}</div>
</div></section>

<div class="wrap">{ad("home-2")}</div>

<section class="sec cta-final"><div class="wrap">
<h2 class="pd-h2">O mar mudou? O PescaDicas avisa.</h2>
<p class="pd-lead" style="margin:0 auto">Mar perigoso, frente fria chegando e janela ótima aparecem no topo do painel, e também como notificação, se você ativar.</p>
<div class="ctas"><a class="pd-btn pri" href="condicoes.html">Ver condições agora</a><a class="pd-btn" href="faq.html">Como funciona</a></div>
</div></section>
</main>
'''
    s += footer(b, f'<script src="{b}assets/mare.js"></script><script src="{b}assets/home.js"></script>')
    write("index.html", s)

# ---------- painel (condições) ----------
def build_panel():
    src = open(PANEL_SRC, encoding="utf-8").read()
    head_style = re.search(r"<style>([\s\S]*?)</style>\s*</head>", src).group(1)
    body = src.split("<body>", 1)[1]
    body = re.sub(r"<style>\s*\.ad\{[\s\S]*?</aside>\s*", "", body, count=1)
    scripts = body[body.index('<script src="https://cdnjs.cloudflare.com/ajax/libs/suncalc'):body.rindex("</body>")]
    main = body[:body.index('<script src="https://cdnjs.cloudflare.com/ajax/libs/suncalc')]
    scripts = scripts.replace("if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});", "")
    main = main.replace('<section class="band">\n  <div class="card">\n    <div class="headrow"><h2>Maré', '<div class="wrap">' + ad("painel") + '</div>\n<section class="band">\n  <div class="card">\n    <div class="headrow"><h2>Maré', 1)
    main = main.replace('<footer class="band small mute">', '<section class="band small mute" aria-label="Fontes do painel">').replace("</footer>", "</section>")
    extra = '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">\n<style>' + head_style + '</style>'
    s = head("Condições de pesca agora — Barra Sul e Barra Norte",
             "Painel ao vivo com índice de pesca, maré, vento, ondas, temperatura da água, mapa e câmeras da Barra Sul e Barra Norte de Balneário Camboriú.",
             "condicoes.html", "", extra=extra)
    s += header("", "condicoes")
    s += '<main id="conteudo">\n' + main + '\n</main>\n'
    s += footer("", scripts)
    write("condicoes.html", s)

# ---------- blog ----------
def build_blog():
    b = "../"
    cats = []
    for a in ARTICLES:
        if a["cat"] not in cats: cats.append(a["cat"])
    s = head("Artigos de pesca em Balneário Camboriú", "Dicas de maré, técnicas, espécies e segurança para pescar nas barras e costões de Balneário Camboriú e região.", "blog/", b)
    s += header(b, "blog")
    s += f'''<main id="conteudo"><div class="wrap">
<div class="page-head"><span class="eyebrow">Dicas</span><h1>Dicas de pesca</h1><p class="pd-lead">Maré, técnicas, espécies e segurança, escritos para quem pesca nas barras de BC.</p></div>
<a class="dica-faq" href="../faq.html"><b>Dúvidas frequentes</b><span>De onde vêm os dados, como ler o índice de pesca e como usar o site no celular.</span><i aria-hidden="true">→</i></a>
<div class="filters" role="group" aria-label="Filtrar por categoria"><button type="button" aria-pressed="true" data-f="">Todos</button>{"".join(f'<button type="button" aria-pressed="false" data-f="{E(c)}">{E(c)}</button>' for c in cats)}</div>
<div class="posts" id="posts">{"".join(post_card(a, b) for a in ARTICLES)}</div>
{ad("lista")}
</div></main>
'''
    s += footer(b, '''<script>{const fs=document.querySelectorAll('.filters button');fs.forEach(x=>x.addEventListener('click',()=>{fs.forEach(y=>y.setAttribute('aria-pressed',y===x));const f=x.dataset.f;document.querySelectorAll('#posts .post').forEach(p=>p.hidden=!!f&&p.dataset.cat!==f);}));}</script>''')
    write("blog/index.html", s)
    for i, a in enumerate(ARTICLES):
        body = a["body"].strip()
        parts = body.split("<h2>")
        first = parts[0]; rest = ["<h2>" + p for p in parts[1:]]
        mid = len(rest) // 2
        new = first + ad("artigo-topo") + "".join(rest[:mid]) + ad("artigo-meio") + "".join(rest[mid:])
        related = [x for x in ARTICLES if x is not a][:3]
        ld = [{"@context":"https://schema.org","@type":"Article","headline":a["title"],"description":a["desc"],"datePublished":DATE,"dateModified":DATE,"inLanguage":"pt-BR",
               "author":{"@type":"Organization","name":"PescaDicas"},"publisher":{"@type":"Organization","name":"PescaDicas","logo":{"@type":"ImageObject","url":SITE+"/assets/icon-512.png"}},"mainEntityOfPage":f"{SITE}/blog/{a['slug']}.html"},
              {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Início","item":SITE+"/"},{"@type":"ListItem","position":2,"name":"Dicas","item":SITE+"/blog/"},{"@type":"ListItem","position":3,"name":a["title"]}]}]
        s = head(a["title"], a["desc"], f"blog/{a['slug']}.html", b, og="article", jsonld=ld)
        s += header(b, "blog")
        s += f'''<main id="conteudo"><div class="wrap">
<nav class="crumbs" aria-label="Você está em"><a href="../index.html">Início</a> › <a href="index.html">Dicas</a> › {E(a["cat"])}</nav>
<header class="art-head"><span class="cat">{E(a["cat"])}</span><h1>{E(a["title"])}</h1><p class="sub">{E(a["desc"])}</p><p class="meta">Por Equipe PescaDicas · {br_date(DATE)} · {a["read"]} min de leitura</p></header>
<div class="art-cover">{cover(a["cover"])}</div>
<div class="art-grid">
<article class="prose">{new}
<div class="art-cta"><div><b>Veja como está o mar agora</b><span>Índice de pesca, maré, vento e câmeras das barras de BC.</span></div><a class="pd-btn pri" href="../condicoes.html">Abrir o painel</a></div>
{ad("artigo-fim")}
</article>
<aside class="art-side">
<div class="cardx side-card"><h3>Agora nas barras</h3><p style="margin:0 0 12px;color:var(--mute);font-size:15px">Maré, vento, ondas e a melhor janela de hoje.</p><a class="pd-btn pri" href="../condicoes.html" style="width:100%">Ver condições</a></div>
<div class="pd-anuncio" data-espaco="artigo"></div>
{ad("lateral","side")}
<div class="cardx side-card"><h3>Mais artigos</h3><ul>{"".join(f'<li><a href="{x["slug"]}.html">{E(x["title"])}</a></li>' for x in related)}</ul></div>
</aside></div>
<section class="sec" style="padding-top:20px"><h2 class="pd-h2">Continue lendo</h2><div class="posts">{"".join(post_card(x, b) for x in related)}</div></section>
</div></main>
'''
        s += footer(b)
        write(f"blog/{a['slug']}.html", s)

# ---------- FAQ ----------
def build_faq():
    ld = [{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":re.sub("<[^>]+>","",a)}} for q,a in FAQ]}]
    s = head("Dúvidas frequentes", "Como funcionam a maré, o índice de pesca, a turbidez, as câmeras e o app do PescaDicas.", "faq.html", "", jsonld=ld)
    s += header("", "faq")
    s += f'''<main id="conteudo"><div class="wrap">
<nav class="crumbs" aria-label="Você está em"><a href="index.html">Início</a> › <a href="blog/index.html">Dicas</a> › Dúvidas</nav>
<div class="page-head"><span class="eyebrow">Dicas</span><h1>Perguntas frequentes</h1><p class="pd-lead">De onde vêm os dados, como ler o índice e como usar o PescaDicas no celular.</p></div>
<div class="faq" style="max-width:860px">{"".join(f'<details><summary>{E(q)}</summary><div class="ans">{a}</div></details>' for q,a in FAQ)}</div>
{ad("lista")}
<div class="art-cta" style="max-width:860px"><div><b>Não achou sua dúvida?</b><span>Mande uma mensagem que a gente responde.</span></div><a class="pd-btn pri" href="contato.html">Falar com a gente</a></div>
</div></main>
'''
    s += footer("")
    write("faq.html", s)

# ---------- páginas simples ----------
def simple(path, cur, title, desc, eyebrow, h1, lead, inner, noindex=False):
    s = head(title, desc, path, "", noindex=noindex)
    s += header("", cur)
    s += f'<main id="conteudo"><div class="wrap"><div class="page-head"><span class="eyebrow">{eyebrow}</span><h1>{h1}</h1><p class="pd-lead">{lead}</p></div>{inner}</div></main>\n'
    s += footer("")
    write(path, s)

def build_pages():
    simple("sobre.html","sobre","Sobre o PescaDicas","O que é o PescaDicas, de onde vêm os dados e como o site é mantido.","Sobre","Feito por quem pesca nas barras de BC",
      "O PescaDicas reúne num só lugar o que um pescador confere antes de sair de casa.",
      f'''<div class="legal">
<p>O PescaDicas começou como um painel pessoal para responder uma pergunta simples: <b>vale a pena ir pescar agora?</b> Para isso, juntamos a maré, o vento, as ondas, a temperatura da água, as câmeras ao vivo e um índice que explica, ponto por ponto, por que a condição está boa ou ruim.</p>
<h2>O que você encontra aqui</h2>
<ul><li><b>Condições ao vivo</b> da Barra Sul e da Barra Norte de Balneário Camboriú, atualizadas a cada 30 minutos.</li><li><b>Maré</b> calculada a partir das previsões oficiais da Marinha do Brasil para o Porto de Itajaí.</li><li><b>Índice de pesca</b> com regras para pescaria geral, ajing noturno, robalo na barra e anchova no molhe.</li><li><b>Mapa de pontos</b> de Penha a Bombinhas, com vento, maré e cor da água por satélite.</li><li><b>Câmeras ao vivo</b> das barras.</li><li><b>Comunidade</b>: pescadores marcam o que já pegaram e registram capturas com foto.</li><li><b>Dicas</b> sobre maré, técnicas, espécies e segurança.</li></ul>
<h2>De onde vêm os dados</h2>
<p>Marinha do Brasil (maré), <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (tempo e mar), <a href="https://mesonet.agron.iastate.edu/" target="_blank" rel="noopener">Iowa Environmental Mesonet</a> (estação de Navegantes), NASA GIBS (imagens de satélite) e <a href="https://bnu.tv/" target="_blank" rel="noopener">BNU.tv</a> (câmeras). O PescaDicas não é ligado a nenhuma dessas instituições.</p>
<h2>Um guia, não uma garantia</h2>
<p>Previsões erram e o mar muda rápido. Use o PescaDicas para planejar e confirme as condições no local. Em caso de dúvida sobre segurança, não vá. Veja o <a href="blog/seguranca-no-molhe-e-no-costao.html">guia de segurança no costão</a>.</p>
<h2>Como o site é mantido</h2>
<p>O PescaDicas é gratuito e mantido por anúncios: os do Google e os da área de patrocinadores abaixo do menu. Conteúdo patrocinado, quando houver, será identificado.</p>
</div>''')
    simple("contato.html","contato","Contato e anúncios","Fale com o PescaDicas ou anuncie para quem pesca em Balneário Camboriú e região.","Contato","Fale com a gente",
      "Sugestões, correções, parcerias ou anúncios: escreva para a gente.",
      f'''<div class="contact-grid">
<form class="form cardx" id="cform"><label for="cn">Nome</label><input id="cn" name="nome" autocomplete="name" required>
<label for="ct">Assunto</label><select id="ct" name="assunto"><option>Sugestão ou correção</option><option>Quero anunciar</option><option>Parceria</option><option>Outro</option></select>
<label for="cm">Mensagem</label><textarea id="cm" name="mensagem" required></textarea>
<button type="submit">Abrir no meu e-mail</button>
<p class="pd-lead" style="font-size:14px">O botão abre seu aplicativo de e-mail com a mensagem pronta para <b>{CONTACT_EMAIL}</b>. Se não abrir, copie o endereço e escreva direto.</p></form>
<div><div class="cardx" id="anuncie"><h2 class="pd-h2" style="font-size:30px">Anuncie no PescaDicas</h2>
<p>Fale com quem planeja pescar em Balneário Camboriú e região: lojas de pesca, marinas, guias, passeios de barco, pousadas e restaurantes.</p>
<ul><li><b>Área de patrocinadores</b> logo abaixo do menu, em todas as páginas.</li><li><b>Artigo patrocinado</b>, sempre identificado como tal.</li></ul>
<p>Escreva para <b>{CONTACT_EMAIL}</b> com o assunto “Quero anunciar”.</p></div></div>
</div>''')
    pol = f'''<div class="legal">
<p>Última atualização: {br_date(DATE)}.</p>
<h2>Quem somos</h2><p>Este site, PescaDicas ({SITE}), oferece informações de condições de pesca e conteúdos sobre pesca. Contato: {CONTACT_EMAIL}.</p>
<h2>Dados que coletamos</h2><p>Para ver as condições e os artigos, não pedimos cadastro. Guardamos no seu próprio navegador (localStorage) suas preferências, como barra escolhida, tipo de pescaria, unidade do vento, pontos das câmeras e os últimos dados carregados, para o site funcionar sem internet. Esses dados não são enviados para nós.</p>
<h2>Conta na comunidade</h2><p>Se você decidir entrar, usamos seu e-mail para enviar o link de acesso e identificar sua conta. Guardamos o apelido e a cidade que você informar, as espécies que você marcar como "já peguei" e, quando você registrar, as capturas com foto. O apelido e as marcações aparecem para outros visitantes. A posição exata de uma captura só aparece se você escolher deixá-la pública. As fotos têm os dados de localização (GPS) apagados antes do envio. Esses dados ficam guardados no Supabase, serviço de banco de dados que usamos, e você pode pedir a exclusão da sua conta a qualquer momento.</p>
<p>Se você nos escrever por e-mail, usamos seu endereço e mensagem só para responder.</p>
<h2>Serviços de terceiros</h2><p>Para mostrar as condições, o site consulta serviços externos (Open-Meteo, Iowa Environmental Mesonet, NASA GIBS, Esri, OpenStreetMap, BNU.tv, Google Fonts, cdnjs, jsDelivr e Supabase). Ao fazer isso, seu navegador envia a esses serviços dados técnicos como endereço IP e tipo de navegador.</p>
<h2>Publicidade e cookies do Google</h2><p>Usamos o Google AdSense para exibir anúncios. Fornecedores terceiros, incluindo o Google, usam cookies para exibir anúncios com base em visitas anteriores a este e a outros sites. Com o cookie de publicidade, o Google e seus parceiros podem exibir anúncios com base nas suas visitas. Você pode desativar a publicidade personalizada nas <a href="https://adssettings.google.com/" target="_blank" rel="noopener">Configurações de anúncios do Google</a> e saber mais em <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">Como o Google usa dados de sites parceiros</a>.</p>
<p>Ao entrar no site, você escolhe entre aceitar todos os cookies ou só os essenciais. Com “só essenciais”, os anúncios do Google, se exibidos, não são personalizados. Você pode mudar a escolha a qualquer momento em “Preferências de cookies”, no rodapé.</p>
<h2>Seus direitos (LGPD)</h2><p>Você pode pedir informações, correção ou exclusão de dados pessoais que tenhamos, escrevendo para {CONTACT_EMAIL}. Dados guardados no seu navegador podem ser apagados limpando os dados do site nas configurações dele.</p>
</div>'''
    simple("privacidade.html","","Política de privacidade","Como o PescaDicas trata dados, cookies e publicidade.","Legal","Política de privacidade","Transparência sobre dados, cookies e anúncios.",pol)
    simple("cookies.html","","Política de cookies","Quais cookies e dados locais o PescaDicas usa e como mudar suas preferências.","Legal","Cookies","O que fica guardado no seu navegador e por quê.",
      f'''<div class="legal"><h2>Essenciais</h2><p>Dados locais (localStorage) com suas preferências e sua escolha sobre cookies. Não identificam você e não saem do seu navegador.</p>
<h2>Publicidade</h2><p>Se você aceitar, o Google AdSense pode usar cookies para personalizar anúncios. Com “só essenciais”, pedimos ao Google anúncios não personalizados. Saiba mais na <a href="privacidade.html">política de privacidade</a>.</p>
<p><a class="pd-btn pri" href="#" data-open-cookies>Mudar minhas preferências</a></p></div>''')
    simple("termos.html","","Termos de uso","Condições de uso do PescaDicas.","Legal","Termos de uso","Regras simples para usar o site.",
      f'''<div class="legal"><p>Última atualização: {br_date(DATE)}.</p>
<h2>Informação, não garantia</h2><p>As condições, previsões e o índice de pesca são estimativas a partir de dados públicos e podem conter erros ou atrasos. Não substituem a observação no local, os avisos oficiais da Marinha e da Defesa Civil nem o bom senso. Você é responsável pela própria segurança.</p>
<h2>Regras de pesca</h2><p>O PescaDicas não informa regras de captura. Consulte a legislação vigente (tamanhos mínimos, cotas, defesos) e as regras de cada local.</p>
<h2>Conteúdo</h2><p>Os textos e ilustrações do PescaDicas são protegidos. Você pode citar trechos com link para a fonte. As transmissões das câmeras pertencem à BNU.tv; as marcas citadas pertencem aos seus donos.</p>
<h2>Anúncios</h2><p>Anunciantes são responsáveis pelo conteúdo dos seus anúncios. Conteúdo patrocinado é identificado.</p>
<h2>Contato</h2><p>{CONTACT_EMAIL}</p></div>''')
    pages = [("Início","index.html"),("Condições agora","condicoes.html"),("Próximos 7 dias","condicoes.html#semana"),("Mapa de pontos","mapa.html"),("Registrar captura","mapa.html#registrar"),("Câmeras ao vivo","condicoes.html#cameras"),("Artigos","blog/index.html")]+[(a["title"],f"blog/{a['slug']}.html") for a in ARTICLES]+[("Dúvidas","faq.html"),("Sobre","sobre.html"),("Contato","contato.html"),("Privacidade","privacidade.html"),("Cookies","cookies.html"),("Termos de uso","termos.html")]
    simple("mapa-do-site.html","","Mapa do site","Todas as páginas do PescaDicas.","Mapa do site","Todas as páginas","",f'<div class="sitemap legal"><ul>{"".join(f"<li><a href={chr(34)}{h}{chr(34)}>{E(n)}</a></li>" for n,h in pages)}</ul></div>')
    simple("404.html","","Página não encontrada","Página não encontrada.","Erro 404","Essa página não existe","Talvez o link tenha mudado. Que tal ver como está o mar?",'<p><a class="pd-btn pri" href="index.html">Voltar ao início</a> <a class="pd-btn" href="condicoes.html">Ver condições</a></p>',noindex=True)

# ---------- contato: script do formulário ----------
def patch_contact():
    p = os.path.join(OUT, "contato.html"); s = open(p, encoding="utf-8").read()
    js = f'''<script>{{const f=document.getElementById('cform');f.addEventListener('submit',e=>{{e.preventDefault();const n=f.nome.value.trim(),a=f.assunto.value,m=f.mensagem.value.trim();location.href='mailto:{CONTACT_EMAIL}?subject='+encodeURIComponent('[PescaDicas] '+a)+'&body='+encodeURIComponent(m+'\\n\\n— '+n);}});}}</script>'''
    s = s.replace("</body>", js + "\n</body>"); open(p, "w", encoding="utf-8").write(s)

# ---------- arquivos de apoio ----------
def build_support():
    os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
    K = os.path.join(ROOT, "marca")
    for f, t in [("svg/pescadicas-simbolo-cor.svg","logo-icon.svg"),("svg/pescadicas-horizontal-cor.svg","logo-horizontal.svg"),("svg/pescadicas-horizontal-negativo.svg","logo-horizontal-negativo.svg"),
                 ("favicon/favicon.svg","favicon.svg"),("favicon/favicon.ico","favicon.ico"),("favicon/icon-192.png","icon-192.png"),("favicon/icon-512.png","icon-512.png"),("favicon/icon-maskable-512.png","icon-maskable-512.png"),
                 ("favicon/apple-touch-icon.png","apple-touch-icon.png"),("social/compartilhamento-1200x630.png","og.png")]:
        shutil.copy(os.path.join(K, f), os.path.join(OUT, "assets", t))
    urls = ["", "mapa.html"] + [f"pontos/{x['id']}.html" for x in PONTOS if x["situacao"] == "publicado"] + ["condicoes.html", "blog/", "faq.html", "sobre.html", "contato.html", "privacidade.html", "cookies.html", "termos.html", "mapa-do-site.html"] + [f"blog/{a['slug']}.html" for a in ARTICLES]
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{SITE}/{u}</loc><lastmod>{DATE}</lastmod></url>\n" for u in urls) + "</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
    write("ads.txt", "# Troque pub-0000000000000000 pelo seu ID de editor do AdSense e remova o # da linha abaixo\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n")
    write("manifest.webmanifest", json.dumps({"name":"PescaDicas","short_name":"PescaDicas","start_url":"./condicoes.html","display":"standalone","background_color":"#0c1d26","theme_color":"#0c1d26","lang":"pt-BR","icons":[{"src":"assets/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"assets/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"assets/icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}, ensure_ascii=False))
    write("sw.js", """const C='pescadicas-v2';
const CORE=['./','index.html','condicoes.html','faq.html','blog/index.html','assets/site.css','assets/site.js','assets/mare.js','assets/home.js','assets/logo-icon.svg','assets/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).catch(()=>{}));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||/\\.(m3u8|ts)$/.test(u.pathname)||/googlesyndication|doubleclick|google\\.com/.test(u.host))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||/cdnjs|jsdelivr|fonts\\./.test(u.host))){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;}).catch(()=>caches.match(e.request)));});
""")
    write("LEIA-ME.txt", f"""PescaDicas — site estático

PUBLICAR (grátis)
- GitHub Pages, Netlify ou Cloudflare Pages: envie todos os arquivos desta pasta.
- Aponte seu domínio. Se ele não for {SITE}, troque o endereço em build/build.py (SITE) e rode: python3 build/build.py
  (ou use localizar e substituir em todos os arquivos).

GOOGLE ADSENSE
1. Crie a conta em https://adsense.google.com e adicione o seu domínio.
2. Em assets/site.js, preencha ADSENSE_CLIENT com o seu ID (ca-pub-...).
3. Crie blocos de anúncio "display" responsivos e cole cada ID em AD_SLOTS (home-1, home-2, artigo-topo, artigo-meio, artigo-fim, lateral, lista, painel).
4. Em ads.txt, troque o ID e remova o # da linha do google.com.
5. Para a verificação do site, o AdSense pode pedir um código no <head>. Cole-o nos templates em build/build.py (função head) e rode o build.
Os anúncios só carregam depois que o visitante escolhe a opção de cookies (LGPD).
Enquanto ADSENSE_CLIENT estiver vazio, aparecem caixas tracejadas "Espaço para anúncio" mostrando as posições.
Para esconder as caixas sem ativar anúncios: SHOW_AD_PLACEHOLDERS:false.

BANNERS (área abaixo do menu)
- Edite PD_BANNERS em assets/site.js. Cada banner é um bloco de HTML. Com mais de um, eles alternam sozinhos.

BLOG
- Os artigos ficam em build/content.py. Para publicar um novo, copie um bloco, escreva o texto e rode: python3 build/build.py

CONTATO
- Troque o e-mail em build/build.py (CONTACT_EMAIL) e rode o build.
""")

# ---------- mapa da comunidade ----------
LEAFLET = '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">'

PONTOS_MIN = json.dumps([{k: x[k] for k in ("id", "nome", "cidade", "lat", "lon", "situacao", "especies")} for x in PONTOS], ensure_ascii=False)
ESPECIES_MIN = json.dumps([{"id": e["id"], "nome": e["nome"]} for e in ESPECIES], ensure_ascii=False)
def data_script(extra=""):
    return f'<script>window.PD_PONTOS={json.dumps(PONTOS, ensure_ascii=False)};window.PD_ESPECIES={json.dumps(ESPECIES, ensure_ascii=False)};{extra}</script>'

def build_mapa():
    pub = [x for x in PONTOS if x["situacao"] == "publicado"]
    s = head("Mapa da comunidade — pontos de pesca de Penha a Bombinhas",
             "Mapa dos pontos de pesca de Penha a Bombinhas: molhes, costões e píeres, com as espécies que saem em cada um e as condições ao vivo.",
             "mapa.html", "", extra=LEAFLET)
    s += header("", "mapa")
    s += f"""<main id="conteudo"><div class="wrap">
<div class="page-head mc-head"><span class="eyebrow">Mapa</span><h1>Onde pescar de Penha a Bombinhas</h1>
<p class="pd-lead">{len(pub)} pontos oficiais e outros a confirmar. Toque num ponto para ver as espécies que saem ali, as condições agora e como chegar.</p></div>
<div class="mc-grid">
<aside class="mc-side" aria-label="Filtros e lista de pontos">
<label class="mc-lbl" for="mcQ">Buscar ponto</label><input id="mcQ" class="mc-in" type="search" placeholder="Nome ou cidade" autocomplete="off">
<div class="mc-lbl">Espécie</div><div class="mc-esp" id="mcEsp" role="group" aria-label="Filtrar por espécie"></div>
<div class="mc-row"><select id="mcTipo" class="mc-in" aria-label="Tipo de ponto"></select><select id="mcCidade" class="mc-in" aria-label="Cidade"></select></div>
<label class="mc-chk"><input type="checkbox" id="mcRasc"> Mostrar pontos a confirmar</label>
<div class="mc-count" id="mcCount" aria-live="polite"></div>
<ul class="mc-list" id="mcList"></ul>
<div class="mc-suggest"><b>Conhece um ponto que não está aqui?</b><span>Sugira o ponto com a localização e os peixes que saem. Depois de conferido, ele aparece no mapa.</span><button type="button" class="pd-btn pri" data-sugerir>Sugerir um ponto</button></div>
</aside>
<div class="mc-mapwrap"><div id="mapa" class="mc-map" role="region" aria-label="Mapa dos pontos de pesca"></div><div class="mc-legend" id="mcLegend"></div></div>
</div>
<div class="pd-anuncio pd-anuncio-largo" data-espaco="mapa"></div>
{ad("lista")}
</div></main>
"""
    s += footer("", data_script() + '<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script><script src="assets/mare.js"></script><script src="assets/mapa.js"></script><script src="assets/mapa-camadas.js"></script><script src="assets/sugerir.js"></script>')
    write("mapa.html", s)

COPY_JS = """<script>{const b=document.getElementById('ptCopy');b&&b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(document.getElementById('ptCoord').textContent);b.textContent='Copiado';}catch(e){b.textContent='Selecione e copie';}setTimeout(()=>b.textContent='Copiar coordenadas',2500);});}</script>"""

def build_pontos():
    b = "../"
    esp = {e["id"]: e for e in ESPECIES}
    for p in PONTOS:
        conf = p["situacao"] != "publicado"
        tipo = TIPO_NOME.get(p["tipo"], p["tipo"])
        es = [esp[i] for i in p["especies"] if i in esp]
        cards = ""
        for e in es:
            link = f'<a href="{b}{e["artigo"]}">Dicas de pesca →</a>' if e["artigo"] else ""
            cards += (f'<div class="pt-esp" style="--c:{e["cor"]}"><div><b>{E(e["nome"])}</b><i>{E(e["cientifico"])}</i></div>'
                      f'<p>{E(e["resumo"])}</p><div class="pt-esp-act"><button type="button" class="pd-btn jp" data-esp="{e["id"]}" aria-pressed="false">Já peguei aqui</button>{link}</div><span class="jp-n meta" data-esp="{e["id"]}"></span></div>')
        if not cards:
            cards = '<p class="pt-none">As espécies deste ponto ainda vão ser definidas.</p>'
        dicas = "".join(f"<li>{E(d)}</li>" for d in p["dicas"])
        coords = f'{p["lat"]:.6f}, {p["lon"]:.6f}'
        desc = f'{p["nome"]} ({tipo}, {p["cidade"]}): ' + (("espécies que saem: " + ", ".join(e["nome"] for e in es) + ". ") if es else "") + "Condições ao vivo, acesso e dicas."
        warn = '<div class="pt-warn"><b>Ponto a confirmar.</b> A posição é aproximada e as informações ainda vão ser checadas pelo PescaDicas.</div>' if conf else ""
        cam = f' · <a href="../{p["camera"]}">Câmera ao vivo</a>' if p.get("camera") else ""
        sec_dicas = f'<section class="pt-sec"><h2 class="pd-h2">Dicas do ponto</h2><ul class="pt-dicas">{dicas}</ul></section>' if dicas else ""
        sec_acesso = f'<section class="pt-sec"><h2 class="pd-h2">Acesso</h2><p>{E(p["acesso"])}</p></section>' if p["acesso"] else ""
        s = head(f'{p["nome"]} — ponto de pesca em {p["cidade"]}', desc, f'pontos/{p["id"]}.html', b, extra=LEAFLET, noindex=conf)
        s += header(b, "mapa")
        s += f"""<main id="conteudo"><div class="wrap">
<nav class="crumbs" aria-label="Você está em"><a href="../index.html">Início</a> › <a href="../mapa.html">Mapa</a> › {E(p["nome"])}</nav>
<header class="art-head"><span class="cat">{tipo} · {E(p["cidade"])}</span><h1>{E(p["nome"])}</h1><p class="sub">{E(p["descricao"])}</p></header>
{warn}
<div class="art-grid pt-grid">
<div>
<section class="pt-sec"><h2 class="pd-h2">Espécies que saem aqui</h2><div class="pt-esps">{cards}</div></section>
<section class="pt-sec"><h2 class="pd-h2">Como é o ponto</h2><div id="avaliacao" class="av"><p class="meta">Carregando avaliações…</p></div></section>
<section class="pt-sec"><div class="sechead" style="margin-bottom:12px"><h2 class="pd-h2" style="margin:0">Condições agora</h2><span class="meta" id="pcondTime"></span></div>
<div class="pc" id="pcond"><p>Carregando…</p></div>
<p class="meta">Maré calculada pela tábua do Porto de Itajaí. <a href="../condicoes.html">Painel completo com índice de pesca e 7 dias</a>{cam}</p></section>
{sec_dicas}
{sec_acesso}
<section class="pt-sec"><h2 class="pd-h2">Capturas da comunidade</h2><div id="capturas"><p class="meta">Carregando capturas…</p></div></section>
<div class="pt-safe"><b>Segurança:</b> com ondas acima de 2 m ou rajadas fortes, evite pedras e a ponta de molhes. <a href="../blog/seguranca-no-molhe-e-no-costao.html">Guia de segurança no costão</a></div>
</div>
<aside class="pt-side">
<div class="cardx"><div id="pmap" class="pt-map" role="img" aria-label="Mapa do ponto {E(p["nome"])}"></div>
<div class="pt-coord"><span>Coordenadas</span><b id="ptCoord">{coords}</b></div>
<div class="pt-act"><a class="pd-btn pri" href="https://www.google.com/maps/dir/?api=1&amp;destination={p["lat"]},{p["lon"]}" target="_blank" rel="noopener">Como chegar</a><button type="button" class="pd-btn" id="ptCopy">Copiar coordenadas</button></div></div>
<div class="pd-anuncio" data-espaco="ponto"></div>
{ad("lateral", "side")}
<a class="pd-btn" href="../mapa.html#{E(p["id"])}" style="width:100%">← Voltar ao mapa</a>
</aside></div>
</div></main>
"""
        extra_js = (f'<script>window.PD_PONTO={json.dumps({"id": p["id"], "nome": p["nome"], "lat": p["lat"], "lon": p["lon"]}, ensure_ascii=False)};window.PD_ESPECIES_PONTO={json.dumps([{"id": e["id"], "nome": e["nome"]} for e in es], ensure_ascii=False)};window.PD_TODAS_ESPECIES={json.dumps([{"id": e["id"], "nome": e["nome"]} for e in ESPECIES], ensure_ascii=False)};</script>'
                    f'<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>'
                    f'<script src="{b}assets/mare.js"></script><script src="{b}assets/ponto.js"></script><script src="{b}assets/japeguei.js"></script><script src="{b}assets/capturas.js"></script><script src="{b}assets/avaliacoes.js"></script>' + COPY_JS)
        s += footer(b, extra_js)
        write(f'pontos/{p["id"]}.html', s)

def build_moderar():
    dados = f'<script>window.PD_TODAS_ESPECIES={json.dumps([{"id": e["id"], "nome": e["nome"]} for e in ESPECIES], ensure_ascii=False)};window.PD_PONTOS={json.dumps([{"id": x["id"], "nome": x["nome"]} for x in PONTOS], ensure_ascii=False)};</script>'
    s = head("Painel", "Painel do PescaDicas.", "painel.html", "", noindex=True)
    s += header("", "")
    s += """<main id="conteudo"><div class="wrap pn">
<header class="art-head"><span class="cat">Só para a equipe</span><h1>Painel</h1></header>
<div id="pnAcesso"><p class="meta">Carregando…</p></div>
<div id="pnApp" hidden>
<div class="pn-resumo" id="pnResumo"></div>
<nav class="tabs pn-tabs" aria-label="Seções do painel"><a href="#aprovacoes" data-pn="aprovacoes">Aprovações</a><a href="#banners" data-pn="banners" data-dono>Banners</a><a href="#usuarios" data-pn="usuarios" data-dono>Usuários</a></nav>
<section id="pn-aprovacoes" class="pn-sec"><div id="mod"></div></section>
<section id="pn-banners" class="pn-sec" hidden></section>
<section id="pn-usuarios" class="pn-sec" hidden></section>
</div></div></main>
"""
    s += footer("", dados + '<script src="assets/moderar.js"></script><script src="assets/painel.js"></script>')
    write("painel.html", s)
    r = head("Painel", "Painel do PescaDicas.", "moderar.html", "", noindex=True) + '<meta http-equiv="refresh" content="0;url=painel.html"><p><a href="painel.html">Ir para o painel</a></p>'
    write("moderar.html", r)

if __name__ == "__main__":
    build_home(); build_panel(); build_blog(); build_faq(); build_pages(); patch_contact(); build_mapa(); build_pontos(); build_moderar(); build_support()
    print("ok")
