// Captura o endereço de entrega sempre que um pedido é aberto no Anota AI

function extractOrder() {
  const headerEl = document.querySelector('order-dialog-header .title');
  if (!headerEl) return null;

  const match = headerEl.textContent.match(/Pedido #(\d+)/);
  if (!match) return null;
  const orderNumber = match[1];

  const titles = Array.from(document.querySelectorAll('.column-info .title'));
  const entregaTitle = titles.find(t => t.textContent.trim() === 'Entrega');

  if (!entregaTitle) {
    // Pedido sem entrega (retirada/balcão/consumo local)
    return { orderNumber, address: null, driver: null, type: 'sem_entrega' };
  }

  const columnInfo = entregaTitle.parentElement;
  const addressEl = columnInfo.querySelector('.text');
  const driverEl = columnInfo.querySelector('.deliveryman-name');

  return {
    orderNumber,
    address: addressEl ? addressEl.textContent.trim() : null,
    driver: driverEl ? driverEl.textContent.trim() : null,
    type: 'entrega'
  };
}

function showBadge(count, justCaptured) {
  let badge = document.getElementById('anota-capture-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'anota-capture-badge';
    document.body.appendChild(badge);
  }
  badge.textContent = `📍 Endereços capturados: ${count}`;
  if (justCaptured) {
    badge.classList.add('flash');
    setTimeout(() => badge.classList.remove('flash'), 400);
  }
}

let lastCapturedOrder = null;

function tryCapture() {
  const data = extractOrder();
  if (!data) return;
  if (data.orderNumber === lastCapturedOrder) return; // evita recaptura do mesmo pedido aberto

  chrome.storage.local.get(['anota_addresses'], (result) => {
    const store = result.anota_addresses || {};
    store[data.orderNumber] = {
      address: data.address,
      driver: data.driver,
      type: data.type,
      capturedAt: new Date().toISOString()
    };
    chrome.storage.local.set({ anota_addresses: store }, () => {
      lastCapturedOrder = data.orderNumber;
      showBadge(Object.keys(store).length, true);
    });
  });
}

// Observa mudanças no DOM (abertura/troca de pedidos no modal)
const observer = new MutationObserver(() => {
  clearTimeout(window.__anotaDebounce);
  window.__anotaDebounce = setTimeout(tryCapture, 300);
});
observer.observe(document.body, { childList: true, subtree: true });

// Mostra contador inicial
chrome.storage.local.get(['anota_addresses'], (result) => {
  const store = result.anota_addresses || {};
  showBadge(Object.keys(store).length, false);
});
