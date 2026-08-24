# 📸 Print da Página Inteira

Extensão do Chrome (Manifest V3) que captura a **página inteira** — rolando até o fim — e entrega uma imagem **PNG** ou **JPG** para download com um clique.

Diferente de um print comum, ela não captura só a parte visível: **rola a página de verdade em passos**, tira um print de cada trecho e **costura tudo** numa imagem só. Por isso funciona em qualquer página — sites normais, páginas com cabeçalho fixo e até apps SPA (Angular/React) onde quem rola é um container interno, não o documento.

## ✨ Recursos

- Captura da página completa em uma única imagem
- Funciona em **sites normais, páginas com cabeçalho fixo e apps SPA com scroll interno**
- Escolha entre **PNG** (sem perda) e **JPG** (arquivo menor)
- Sem faixa amarela de depuração (não usa a API `debugger`)
- Nome de arquivo automático: `print-titulo-da-pagina-AAAA-MM-DD_HHMMSS.png`
- Download automático (sem diálogo de "salvar como")
- Mensagens de erro claras quando a página não pode ser capturada

## 🚀 Como instalar (modo desenvolvedor)

1. Baixe/clone este repositório.
2. Abra o Chrome em `chrome://extensions`.
3. Ative o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação** e selecione a pasta `screenshot-chrome`.
5. Fixe o ícone da câmera na barra de ferramentas (opcional).

## 🖱️ Como usar

1. Abra a página que quer capturar.
2. Clique no ícone da extensão.
3. Escolha **PNG** ou **JPG** e clique em **Capturar página inteira**.
4. A página rola sozinha por alguns segundos (é o processo de captura). Não mexa nela.
5. A imagem é baixada automaticamente.

## ⚙️ Como funciona

O service worker (`background.js`) usa **scroll-and-stitch**:

1. `chrome.scripting` detecta qual elemento realmente rola (o documento ou um container interno de SPA) e mede a altura total.
2. Rola em passos do tamanho da área visível.
3. `chrome.tabs.captureVisibleTab` tira um print de cada trecho (sem `debugger`, logo sem faixa amarela).
4. A partir do 2º trecho, esconde barras `position:fixed`/`sticky` para não se repetirem.
5. `OffscreenCanvas` costura os recortes numa imagem só.
6. `chrome.downloads` baixa o resultado; no fim, a página é restaurada (barras de volta, rolagem ao topo).

Essa é a mesma estratégia de extensões consagradas (GoFullPage/Fireshot) — a única que funciona de forma confiável em **qualquer** página.

## ⚠️ Limitações

- **Páginas do navegador** (`chrome://`, Chrome Web Store, etc.) não podem ser capturadas — é uma restrição do próprio Chrome.
- **Páginas muito longas**: o canvas do Chrome tem limite de ~32.000px de altura. Acima disso a imagem é cortada nesse limite e a extensão avisa.
- **Fundos `position:fixed` de tela cheia** (raro): como cada trecho é capturado separadamente, um fundo fixo em gradiente pode mostrar uma leve emenda entre os trechos. O conteúdo em si sai completo.
- Enquanto captura, **não role nem troque de aba** — a página está sendo rolada automaticamente.

## 📂 Estrutura

```
screenshot-chrome/
├── manifest.json      # Configuração da extensão (MV3)
├── popup.html         # Interface do popup
├── popup.js           # Lógica do popup (validação + mensagens)
├── background.js      # Service worker (scroll-and-stitch + costura)
└── icons/             # Ícones 16/48/128
```

## 📝 Licença

MIT
