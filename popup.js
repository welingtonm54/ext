function refreshCount() {
  chrome.storage.local.get(['anota_addresses'], (result) => {
    const store = result.anota_addresses || {};
    document.getElementById('count').textContent = Object.keys(store).length;
  });
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

document.getElementById('export').addEventListener('click', () => {
  chrome.storage.local.get(['anota_addresses'], (result) => {
    const store = result.anota_addresses || {};
    const rows = [['Pedido', 'Endereco', 'Entregador', 'Tipo', 'CapturadoEm']];
    Object.keys(store).forEach((orderNumber) => {
      const item = store[orderNumber];
      rows.push([orderNumber, item.address, item.driver, item.type, item.capturedAt]);
    });
    const csvContent = rows.map(r => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'enderecos_anota_ai.csv';
    a.click();
    URL.revokeObjectURL(url);
  });
});

document.getElementById('clear').addEventListener('click', () => {
  if (confirm('Tem certeza que deseja apagar todos os endereços capturados?')) {
    chrome.storage.local.set({ anota_addresses: {} }, refreshCount);
  }
});

refreshCount();
