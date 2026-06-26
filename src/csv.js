// Geracao de CSV a partir dos relatorios de manutencao.

// Escapa um valor para uso seguro em uma celula CSV (RFC 4180):
// envolve em aspas e duplica aspas internas quando necessario.
function escapeCell(value) {
  const str = String(value ?? '');
  if (/[",;\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converte uma lista de relatorios em uma string CSV.
 * Varios anexos sao colocados na mesma coluna, separados por "; ".
 *
 * @param {object[]} reports
 * @returns {string} conteudo CSV (com BOM UTF-8 para abrir corretamente no Excel)
 */
export function reportsToCsv(reports) {
  const header = [
    'id',
    'tipo',
    'qual_defeito',
    'descricao_problema',
    'anexos',
    'created_at',
  ];

  const lines = [header.join(',')];

  for (const r of reports) {
    const anexos = Array.isArray(r.anexos) ? r.anexos.join('; ') : '';
    const row = [
      r.id,
      r.tipo,
      r.qual_defeito,
      r.descricao_problema,
      anexos,
      r.created_at,
    ].map(escapeCell);
    lines.push(row.join(','));
  }

  // BOM (﻿) garante acentuacao correta ao abrir no Excel.
  return '﻿' + lines.join('\r\n');
}
