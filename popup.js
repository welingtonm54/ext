function refreshCount() {
  chrome.storage.local.get(['mp_customers'], (result) => {
    const store = result.mp_customers || {};
    document.getElementById('count').textContent = Object.keys(store).length;
  });
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

document.getElementById('export').addEventListener('click', () => {
  chrome.storage.local.get(['mp_customers'], (result) => {
    const store = result.mp_customers || {};
    const rows = [['Telefone', 'Nome', 'Endereco', 'CapturadoEm']];
    Object.keys(store).forEach((key) => {
      const item = store[key];
      rows.push([item.phone, item.name, item.address, item.capturedAt]);
    });
    const csvContent = rows.map(r => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clientes_multipedidos.csv';
    a.click();
    URL.revokeObjectURL(url);
  });
});

document.getElementById('clear').addEventListener('click', () => {
  if (confirm('Tem certeza que deseja apagar todos os clientes capturados?')) {
    chrome.storage.local.set({ mp_customers: {} }, refreshCount);
  }
});

refreshCount();
