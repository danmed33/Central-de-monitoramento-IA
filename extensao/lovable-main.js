// Roda dentro da página do Lovable. Não lê nenhum login: só observa as respostas
// de créditos que a própria página já pede ao servidor e repassa para a extensão.
(() => {
  const WANT = /\/workspaces\/[^/]+\/(credit-balance|user-monthly-usage)(\?|$)/;
  const send = (url, body) => window.postMessage({ __mci: 'lovable', url, body }, location.origin);

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      if (WANT.test(url) && res.ok) res.clone().json().then((b) => send(url, b)).catch(() => {});
    } catch (_) {}
    return res;
  };

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__mciUrl = String(url || '');
    return origOpen.call(this, method, url, ...rest);
  };
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (...a) {
    if (WANT.test(this.__mciUrl || '')) {
      this.addEventListener('load', () => {
        try { if (this.status >= 200 && this.status < 300) send(this.__mciUrl, JSON.parse(this.responseText)); } catch (_) {}
      });
    }
    return origSend.apply(this, a);
  };
})();
