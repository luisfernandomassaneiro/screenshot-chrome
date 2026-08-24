# 📸 Print da Página Inteira

Extensão do Chrome (Manifest V3) que captura a **página inteira** — rolando até o fim — e entrega uma imagem **PNG** ou **JPG** para download com um clique.

Diferente de um print comum, ela não captura só a parte visível: usa o Chrome DevTools Protocol (`captureBeyondViewport`) para renderizar toda a altura do documento numa imagem só, sem emendas e sem cabeçalhos fixos repetidos.

## ✨ Recursos

- Captura da página completa em uma única imagem
- Escolha entre **PNG** (sem perda) e **JPG** (arquivo menor)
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
4. Uma faixa amarela de "depuração" aparece por 1–2 segundos (é normal) e some ao final.
5. A imagem é baixada automaticamente.

## ⚙️ Como funciona

O service worker (`background.js`):

1. Anexa o `chrome.debugger` à aba ativa.
2. Mede o documento inteiro com `Page.getLayoutMetrics`.
3. Estica o viewport para a altura total com `Emulation.setDeviceMetricsOverride` — passo essencial: sem ele, páginas com elementos `position:fixed` saem brancas ou com o mesmo trecho repetido.
4. Captura tudo com `Page.captureScreenshot({ captureBeyondViewport: true })` e restaura o viewport.
5. Dispara o download via `chrome.downloads`.
6. Desanexa o debugger no `finally` (mesmo se der erro).

## ⚠️ Limitações

- **Páginas do navegador** (`chrome://`, Chrome Web Store, etc.) não podem ser capturadas — é uma restrição do próprio Chrome.
- **Páginas muito longas** (feeds infinitos): o Chrome tem um limite de renderização de ~16.384px de altura. Acima disso a imagem é cortada nesse limite e a extensão avisa.
- A faixa amarela de depuração é exigida pelo Chrome ao usar a API `debugger` — ela some sozinha ao final da captura.

## 📂 Estrutura

```
screenshot-chrome/
├── manifest.json      # Configuração da extensão (MV3)
├── popup.html         # Interface do popup
├── popup.js           # Lógica do popup (validação + mensagens)
├── background.js      # Service worker (captura via CDP)
└── icons/             # Ícones 16/48/128
```

## 📝 Licença

MIT
