const btn = document.getElementById("capture");
const statusEl = document.getElementById("status");

function setStatus(text, kind) {
  statusEl.textContent = text;
  statusEl.className = kind || "";
}

btn.addEventListener("click", async () => {
  const format = document.querySelector('input[name="format"]:checked').value;

  btn.disabled = true;
  setStatus("Capturando… a página vai rolar sozinha, aguarde alguns segundos.", "busy");

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.id) {
      throw new Error("Não achei a aba ativa.");
    }
    if (
      /^(chrome|edge|about|chrome-extension|devtools):/i.test(tab.url || "") ||
      (tab.url || "").startsWith("https://chromewebstore.google.com")
    ) {
      throw new Error("Esta página do navegador não pode ser capturada. Abra um site normal e tente de novo.");
    }

    const res = await chrome.runtime.sendMessage({
      type: "CAPTURE_FULL_PAGE",
      tabId: tab.id,
      windowId: tab.windowId,
      format,
      title: tab.title || "pagina",
    });

    if (res && res.ok) {
      const n = res.frames ? ` (${res.frames} trechos costurados)` : "";
      setStatus(`Pronto! O download começou.${n} ✅`, "ok");
    } else {
      throw new Error((res && res.error) || "Falha desconhecida na captura.");
    }
  } catch (err) {
    setStatus("Erro: " + err.message, "err");
  } finally {
    btn.disabled = false;
  }
});
