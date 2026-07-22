// Captura telefone, nome e endereço sempre que o modal de detalhes
// de um cliente é aberto no painel do Multipedidos.

function val(el) {
  return el && el.value ? el.value.trim() : '';
}

function getByPlaceholder(placeholder) {
  return document.querySelector(`input[placeholder="${placeholder}"]`);
}

function extractCustomer() {
  const phoneEl = getByPlaceholder('Telefone');
  const nameEl = getByPlaceholder('Nome');

  // Se os campos principais não existem, o modal não está aberto.
  if (!phoneEl || !nameEl) return null;

  const phone = val(phoneEl);
  const name = val(nameEl);

  // Sem telefone e sem nome não há o que capturar.
  if (!phone && !name) return null;

  // Campos de endereço
  const street = val(getByPlaceholder('Rua'));
  const number = val(getByPlaceholder('Nº'));
  const complement = val(getByPlaceholder('Complemento'));
  const reference = val(getByPlaceholder('Ponto de referência'));

  // Bairro é um <select>: pega o texto da opção selecionada
  let neighborhood = '';
  const bairroSelect = document.querySelector('select');
  if (bairroSelect && bairroSelect.selectedOptions.length) {
    const txt = bairroSelect.selectedOptions[0].textContent.trim();
    if (txt && txt !== 'Selecione o bairro') neighborhood = txt;
  }

  // Monta o endereço completo em uma string
  const parts = [];
  if (street) parts.push(number ? `${street}, ${number}` : street);
  if (neighborhood) parts.push(neighborhood);
  if (complement) parts.push(complement);
  if (reference) parts.push(`Ref: ${reference}`);
  const address = parts.join(' - ');

  // ID do cliente (aparece no texto do modal como "ID do Cliente: 12345")
  let customerId = null;
  const idMatch = document.body.textContent.match(/ID do Cliente:\s*(\d+)/);
  if (idMatch) customerId = idMatch[1];

  // Chave de identificação: prioriza o ID; senão usa telefone; senão nome
  const key = customerId || phone || name;

  return {
    key,
    customerId,
    phone,
    name,
    street,
    number,
    neighborhood,
    complement,
    reference,
    address
  };
}

function showBadge(count, justCaptured) {
  let badge = document.getElementById('mp-capture-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'mp-capture-badge';
    document.body.appendChild(badge);
  }
  badge.textContent = `📍 Clientes capturados: ${count}`;
  if (justCaptured) {
    badge.classList.add('flash');
    setTimeout(() => badge.classList.remove('flash'), 400);
  }
}

let lastCapturedKey = null;

function tryCapture() {
  const data = extractCustomer();
  if (!data) return;
  if (data.key === lastCapturedKey) return; // evita recaptura do mesmo cliente aberto

  chrome.storage.local.get(['mp_customers'], (result) => {
    const store = result.mp_customers || {};
    store[data.key] = {
      customerId: data.customerId,
      phone: data.phone,
      name: data.name,
      street: data.street,
      number: data.number,
      neighborhood: data.neighborhood,
      complement: data.complement,
      reference: data.reference,
      address: data.address,
      capturedAt: new Date().toISOString()
    };
    chrome.storage.local.set({ mp_customers: store }, () => {
      lastCapturedKey = data.key;
      showBadge(Object.keys(store).length, true);
    });
  });
}

// Observa mudanças no DOM (abertura/troca do modal de cliente)
const observer = new MutationObserver(() => {
  clearTimeout(window.__mpDebounce);
  window.__mpDebounce = setTimeout(tryCapture, 400);
});
observer.observe(document.body, { childList: true, subtree: true });

// Mostra contador inicial
chrome.storage.local.get(['mp_customers'], (result) => {
  const store = result.mp_customers || {};
  showBadge(Object.keys(store).length, false);
});
