// Quando você abre o Claude ou o ChatGPT, pede uma atualização na hora.
try { chrome.runtime.sendMessage({ type: 'refresh' }); } catch (_) {}
