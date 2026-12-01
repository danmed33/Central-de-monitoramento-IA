// Ponte entre a página do Lovable e a extensão.
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data || e.data.__mci !== 'lovable') return;
  try { chrome.runtime.sendMessage({ type: 'lovable-capture', url: e.data.url, body: e.data.body }); } catch (_) {}
});
