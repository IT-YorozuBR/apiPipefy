// Logica da interface web: busca os relatorios na API e monta a tabela.

const tbody = document.getElementById('reports-body');
const countEl = document.getElementById('count');
const emptyEl = document.getElementById('empty');
const tableWrapper = document.querySelector('.table-wrapper');
const refreshBtn = document.getElementById('refresh-btn');

// Escapa texto para evitar injecao de HTML ao montar a tabela.
function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value ?? '';
  return div.innerHTML;
}

// Formata a data (vinda como "YYYY-MM-DD HH:MM:SS" em UTC) para o formato local.
function formatDate(value) {
  if (!value) return '';
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  if (isNaN(d)) return escapeHtml(value);
  return d.toLocaleString('pt-BR');
}

// Monta a celula de anexos com links clicaveis.
function renderAnexos(anexos) {
  if (!Array.isArray(anexos) || anexos.length === 0) {
    return '<span class="no-anexos">-</span>';
  }
  const items = anexos
    .map((url) => {
      const safe = escapeHtml(url);
      return `<li><a href="${safe}" target="_blank" rel="noopener noreferrer">${safe}</a></li>`;
    })
    .join('');
  return `<ul class="anexos-list">${items}</ul>`;
}

function renderRows(reports) {
  tbody.innerHTML = reports
    .map(
      (r) => `
      <tr>
        <td>${r.id}</td>
        <td><span class="badge">${escapeHtml(r.tipo)}</span></td>
        <td>${escapeHtml(r.qual_defeito)}</td>
        <td>${escapeHtml(r.descricao_problema)}</td>
        <td>${renderAnexos(r.anexos)}</td>
        <td>${formatDate(r.created_at)}</td>
      </tr>`
    )
    .join('');
}

async function loadReports() {
  try {
    const res = await fetch('/api/reports');
    if (!res.ok) throw new Error('Falha ao carregar relatorios');
    const { reports } = await res.json();

    if (!reports || reports.length === 0) {
      tableWrapper.hidden = true;
      emptyEl.hidden = false;
      countEl.textContent = '';
      return;
    }

    tableWrapper.hidden = false;
    emptyEl.hidden = true;
    countEl.textContent = `${reports.length} relatorio(s) recebido(s)`;
    renderRows(reports);
  } catch (err) {
    countEl.textContent = 'Erro ao carregar relatorios.';
    console.error(err);
  }
}

refreshBtn.addEventListener('click', loadReports);
loadReports();
