// Rotas da API de relatorios de manutencao.
//
// ENDPOINT QUE O PIPEFY DEVE CHAMAR:
//   POST /api/reports
//
// Demais endpoints:
//   GET  /api/reports             -> lista os relatorios (JSON)
//   GET  /api/reports/export.csv  -> baixa todos os relatorios em CSV

import { Router } from 'express';
import { insertReport, listReports } from './db.js';
import { reportsToCsv } from './csv.js';

const router = Router();

// Campos obrigatorios esperados no corpo da requisicao.
const REQUIRED_FIELDS = ['tipo', 'qual_defeito', 'descricao_problema'];

/**
 * Normaliza o campo `anexos`, aceitando:
 *  - array de strings:  ["http://a", "http://b"]
 *  - string unica:      "http://a"
 *  - ausencia:          [] (campo opcional)
 * Retorna { anexos, error }.
 */
function normalizeAnexos(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { anexos: [] };
  }

  let list;
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    list = [raw];
  } else {
    return { error: 'O campo "anexos" deve ser uma lista de links ou um link unico.' };
  }

  const anexos = [];
  for (const item of list) {
    if (typeof item !== 'string' || item.trim() === '') {
      return { error: 'Cada anexo deve ser um link (URL) em formato de texto.' };
    }
    anexos.push(item.trim());
  }
  return { anexos };
}

// -------------------------------------------------------------------------
// POST /api/reports  (chamado pelo Pipefy)
// -------------------------------------------------------------------------
router.post('/reports', async (req, res) => {
  const body = req.body ?? {};

  // 1) Valida campos obrigatorios.
  const missing = REQUIRED_FIELDS.filter(
    (f) => typeof body[f] !== 'string' || body[f].trim() === ''
  );
  if (missing.length > 0) {
    return res.status(400).json({
      error: 'Campos obrigatorios ausentes ou invalidos.',
      campos_obrigatorios: REQUIRED_FIELDS,
      faltando: missing,
    });
  }

  // 2) Normaliza/valida anexos (aceita varios links).
  const { anexos, error } = normalizeAnexos(body.anexos);
  if (error) {
    return res.status(400).json({ error });
  }

  // 3) Salva no banco.
  try {
    const report = await insertReport({
      tipo: body.tipo.trim(),
      qual_defeito: body.qual_defeito.trim(),
      descricao_problema: body.descricao_problema.trim(),
      anexos,
    });

    return res.status(201).json({
      message: 'Relatorio de manutencao recebido com sucesso.',
      report,
    });
  } catch (err) {
    console.error('Erro ao salvar relatorio:', err);
    return res.status(500).json({ error: 'Erro interno ao salvar o relatorio.' });
  }
});

// -------------------------------------------------------------------------
// GET /api/reports  (usado pela interface web)
// -------------------------------------------------------------------------
router.get('/reports', async (req, res) => {
  try {
    res.json({ reports: await listReports() });
  } catch (err) {
    console.error('Erro ao listar relatorios:', err);
    res.status(500).json({ error: 'Erro interno ao listar os relatorios.' });
  }
});

// -------------------------------------------------------------------------
// GET /api/reports/export.csv  (botao "Baixar CSV")
// -------------------------------------------------------------------------
router.get('/reports/export.csv', async (req, res) => {
  try {
    const csv = reportsToCsv(await listReports());
    const filename = `relatorios-manutencao-${new Date().toISOString().slice(0, 10)}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    console.error('Erro ao exportar CSV:', err);
    res.status(500).json({ error: 'Erro interno ao exportar o CSV.' });
  }
});

export default router;
