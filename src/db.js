// Camada de acesso a dados (Postgres / Neon).
//
// A conexao vem da variavel de ambiente DATABASE_URL (ver .env).
// Se no futuro o projeto trocar de banco, basta reimplementar as funcoes
// exportadas abaixo mantendo a mesma assinatura.

import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL nao definida. Configure o arquivo .env (veja .env.example).'
  );
}

// Pool de conexoes. O Neon exige SSL.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

/**
 * Cria a tabela de relatorios caso ainda nao exista.
 * Deve ser chamada uma vez na inicializacao do servidor.
 */
export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reports (
      id                 SERIAL PRIMARY KEY,
      tipo               TEXT NOT NULL,
      qual_defeito       TEXT NOT NULL,
      descricao_problema TEXT NOT NULL,
      anexos             JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

/**
 * Insere um novo relatorio de manutencao.
 * @param {{tipo:string, qual_defeito:string, descricao_problema:string, anexos:string[]}} data
 * @returns {Promise<object>} o relatorio salvo (com id e created_at)
 */
export async function insertReport({ tipo, qual_defeito, descricao_problema, anexos }) {
  const { rows } = await pool.query(
    `INSERT INTO reports (tipo, qual_defeito, descricao_problema, anexos)
     VALUES ($1, $2, $3, $4::jsonb)
     RETURNING *`,
    [tipo, qual_defeito, descricao_problema, JSON.stringify(anexos ?? [])]
  );
  return normalize(rows[0]);
}

/**
 * Lista todos os relatorios, mais recentes primeiro.
 * @returns {Promise<object[]>}
 */
export async function listReports() {
  const { rows } = await pool.query('SELECT * FROM reports ORDER BY id DESC');
  return rows.map(normalize);
}

// O driver pg ja desserializa JSONB em array e TIMESTAMPTZ em Date.
// Aqui apenas garantimos os formatos esperados pela aplicacao.
function normalize(row) {
  return {
    ...row,
    anexos: Array.isArray(row.anexos) ? row.anexos : [],
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : row.created_at,
  };
}

export default pool;
