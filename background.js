// Service worker: captura a página inteira via Chrome DevTools Protocol (CDP).
// Estratégia: anexa o debugger na aba, mede o tamanho real do documento e faz
// UMA captura com captureBeyondViewport (renderiza tudo além da viewport).

const DEBUGGER_VERSION = "1.3";
// Limite prático de altura de renderização do Chrome. Acima disso a captura
// pode ser cortada; avisamos o usuário em vez de falhar em silêncio.
const MAX_HEIGHT = 16384;

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "CAPTURE_FULL_PAGE") {
    captureFullPage(msg.tabId, msg.format, msg.title)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // resposta assíncrona
  }
});

async function captureFullPage(tabId, format, title) {
  const target = { tabId };
  let attached = false;

  try {
    await chrome.debugger.attach(target, DEBUGGER_VERSION);
    attached = true;

    // 1. Mede o documento inteiro (em pixels CSS).
    const metrics = await chrome.debugger.sendCommand(target, "Page.getLayoutMetrics");
    const size = metrics.cssContentSize || metrics.contentSize;
    const width = Math.ceil(size.width);
    let height = Math.ceil(size.height);

    let truncated = false;
    if (height > MAX_HEIGHT) {
      height = MAX_HEIGHT;
      truncated = true;
    }

    // 2. Força o "viewport do dispositivo" a ter a altura da página inteira.
    //    Sem isso, o captureBeyondViewport sozinho NÃO renderiza além do
    //    viewport em páginas com elementos position:fixed (o resultado fica
    //    branco ou com o mesmo trecho repetido). Ao esticar o viewport, o
    //    Chrome diagrama e pinta a página toda antes da captura.
    await chrome.debugger.sendCommand(target, "Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Dá um respiro para o reflow/repaint (e para conteúdo lazy entrar em cena).
    await sleep(300);

    // 3. Captura a página toda numa imagem só.
    const params = {
      format, // "png" | "jpeg"
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    };
    if (format === "jpeg") {
      params.quality = 92;
    }

    let result;
    try {
      result = await chrome.debugger.sendCommand(target, "Page.captureScreenshot", params);
    } finally {
      // Desfaz o override sempre, senão a página fica com o layout esticado.
      try {
        await chrome.debugger.sendCommand(target, "Emulation.clearDeviceMetricsOverride");
      } catch (_) {
        /* ignora */
      }
    }

    // 3. Monta o data URL e dispara o download.
    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const ext = format === "jpeg" ? "jpg" : "png";
    const dataUrl = `data:${mime};base64,${result.data}`;
    const filename = buildFilename(title, ext);

    await chrome.downloads.download({
      url: dataUrl,
      filename,
      saveAs: false,
    });

    if (truncated) {
      // Não é erro fatal — a imagem saiu, mas foi cortada no limite do Chrome.
      throw new Error(
        `A imagem foi salva, mas a página é muito longa e foi cortada em ${MAX_HEIGHT}px (limite do Chrome).`
      );
    }
  } finally {
    // Sempre desanexa, senão a aba fica presa em modo depuração.
    if (attached) {
      try {
        await chrome.debugger.detach(target);
      } catch (_) {
        /* ignora: a aba pode já ter sido fechada */
      }
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildFilename(title, ext) {
  const slug = (title || "pagina")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove acentos
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "pagina";

  const d = new Date();
  const stamp =
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0") +
    "_" +
    String(d.getHours()).padStart(2, "0") +
    String(d.getMinutes()).padStart(2, "0") +
    String(d.getSeconds()).padStart(2, "0");

  return `print-${slug}-${stamp}.${ext}`;
}
