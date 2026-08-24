// Service worker: captura a página inteira via SCROLL-AND-STITCH.
//
// Por que scroll-and-stitch (e não "captura de uma vez só"):
// captureBeyondViewport falha em páginas com position:fixed (trecho branco/
// repetido) e em apps SPA onde quem rola é um container interno, não o
// documento (captura só uma tela). Rolar de verdade + costurar funciona em
// QUALQUER página. Cabeçalhos fixos são escondidos a partir do 2º quadro para
// não se repetir.
//
// Fluxo:
//   1. chrome.scripting detecta o elemento que realmente rola e mede tudo.
//   2. Rola em passos do tamanho da área visível.
//   3. chrome.tabs.captureVisibleTab tira um print de cada trecho (sem debugger,
//      logo sem a faixa amarela).
//   4. OffscreenCanvas costura os recortes numa imagem só.
//   5. chrome.downloads baixa o resultado.

const MAX_DIM = 32000; // limite prático de dimensão do canvas do Chrome

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "CAPTURE_FULL_PAGE") {
    captureFullPage(msg.tabId, msg.windowId, msg.format, msg.title)
      .then((info) => sendResponse({ ok: true, ...info }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // resposta assíncrona
  }
});

async function captureFullPage(tabId, windowId, format, title) {
  try {
    // 1. Detecta o que rola e mede a página inteira.
    const info = await exec(tabId, pageDetectTarget);
    if (!info) throw new Error("Não consegui analisar a página.");

    const { rect, scrollHeight, dpr } = info;
    const scale = dpr || 1;
    const step = Math.max(1, Math.floor(rect.height));

    let total = scrollHeight;
    let truncated = false;
    if (total * scale > MAX_DIM) {
      total = Math.floor(MAX_DIM / scale);
      truncated = true;
    }

    const canvasW = Math.round(rect.width * scale);
    const canvasH = Math.round(total * scale);
    const canvas = new OffscreenCanvas(canvasW, canvasH);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasW, canvasH);

    // 2 + 3. Rola, captura cada trecho e desenha no canvas.
    const seen = new Set();
    let y = 0;
    let frame = 0;
    try {
      while (y < total) {
        const real = await exec(tabId, pageScrollTo, [y]);
        if (frame > 0 && seen.has(real)) break; // não avança mais => chegou ao fim
        seen.add(real);

        if (frame === 1) await exec(tabId, pageSetFixedHidden, [true]); // esconde barras fixas

        await sleep(600); // deixa renderizar + respeita o limite do captureVisibleTab

        const dataUrl = await captureVisible(windowId);
        const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());

        const cropLeft = Math.max(0, Math.round(rect.x * scale));
        const cropTop = Math.max(0, Math.round(rect.y * scale));
        const cropW = Math.min(canvasW, bmp.width - cropLeft);
        const cropH = Math.min(Math.round(rect.height * scale), bmp.height - cropTop);
        if (cropW > 0 && cropH > 0) {
          ctx.drawImage(bmp, cropLeft, cropTop, cropW, cropH, 0, Math.round(real * scale), cropW, cropH);
        }
        bmp.close();

        frame++;
        if (real + step >= total) break;
        y = real + step;
      }
    } finally {
      // Restaura a página: mostra as barras de novo e volta ao topo.
      await exec(tabId, pageSetFixedHidden, [false]).catch(() => {});
      await exec(tabId, pageScrollTo, [0]).catch(() => {});
    }

    // 4. Exporta e baixa.
    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const ext = format === "jpeg" ? "jpg" : "png";
    const blob = await canvas.convertToBlob(
      format === "jpeg" ? { type: mime, quality: 0.92 } : { type: mime }
    );
    const outUrl = await blobToDataURL(blob);
    await chrome.downloads.download({ url: outUrl, filename: buildFilename(title, ext), saveAs: false });

    if (truncated) {
      throw new Error(
        `A imagem foi salva, mas a página é muito longa e foi cortada em ${MAX_DIM}px (limite do Chrome).`
      );
    }
    return { frames: frame };
  } catch (err) {
    throw err;
  }
}

// captureVisibleTab tem limite de ~2 chamadas/seg; se estourar, espera e tenta de novo.
async function captureVisible(windowId, attempt = 0) {
  try {
    return await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
  } catch (err) {
    if (attempt < 4 && /MAX_CAPTURE|quota|rate/i.test(err.message || "")) {
      await sleep(700);
      return captureVisible(windowId, attempt + 1);
    }
    throw err;
  }
}

async function exec(tabId, func, args = []) {
  const res = await chrome.scripting.executeScript({ target: { tabId }, func, args });
  return res && res[0] ? res[0].result : null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function blobToDataURL(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return `data:${blob.type};base64,${btoa(bin)}`;
}

function buildFilename(title, ext) {
  const slug =
    (title || "pagina")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "") // remove acentos
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "pagina";

  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  const stamp =
    d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
    "_" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());

  return `print-${slug}-${stamp}.${ext}`;
}

/* ==========================================================================
 * Funções injetadas na página (rodam no mundo isolado do content script).
 * Precisam ser AUTOCONTIDAS — não podem referenciar nada de fora.
 * ======================================================================== */

// Detecta qual elemento realmente rola (documento ou container interno de SPA)
// e devolve as medidas necessárias. Guarda a referência em window.__sc_target.
function pageDetectTarget() {
  const docEl = document.scrollingElement || document.documentElement;
  const docScrolls = docEl.scrollHeight > docEl.clientHeight + 20;

  let target = docEl;
  if (!docScrolls) {
    let max = 0;
    const all = document.querySelectorAll("*");
    for (const el of all) {
      const s = getComputedStyle(el);
      const scrollable = /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 20;
      if (scrollable && el.scrollHeight > max) {
        max = el.scrollHeight;
        target = el;
      }
    }
  }

  window.__sc_target = target;

  const isDoc = target === docEl;
  let rect;
  if (isDoc) {
    rect = { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
  } else {
    const r = target.getBoundingClientRect();
    rect = { x: r.x, y: r.y, width: r.width, height: r.height };
  }

  return {
    rect,
    scrollHeight: Math.max(target.scrollHeight, rect.height),
    dpr: window.devicePixelRatio || 1,
  };
}

// Rola o alvo até y (o navegador trava no máximo possível) e devolve o valor real.
function pageScrollTo(y) {
  const t = window.__sc_target || document.scrollingElement || document.documentElement;
  t.scrollTop = y;
  return t.scrollTop;
}

// Esconde/mostra barras fixas (position:fixed|sticky) menores que meia tela,
// para não se repetirem em cada quadro. Preserva fundos/overlays grandes.
function pageSetFixedHidden(hidden) {
  if (hidden) {
    window.__sc_hidden = [];
    const vh = window.innerHeight;
    const all = document.querySelectorAll("*");
    for (const el of all) {
      const s = getComputedStyle(el);
      if (s.position === "fixed" || s.position === "sticky") {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.height < vh * 0.5) {
          window.__sc_hidden.push([el, el.style.visibility]);
          el.style.visibility = "hidden";
        }
      }
    }
  } else if (window.__sc_hidden) {
    for (const [el, v] of window.__sc_hidden) el.style.visibility = v;
    window.__sc_hidden = null;
  }
  return true;
}
