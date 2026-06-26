// Ponto de entrada da aplicacao.
// Sobe um servidor Express que expoe a API e serve a interface web.
//
// Fluxo: Pipefy -> API (POST /api/reports) -> SQLite -> Interface Web -> CSV

import express from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import reportsRouter from './src/reports.routes.js';
import { initDb } from './src/db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const app = express();

// Aceita JSON no corpo das requisicoes (o Pipefy envia JSON).
app.use(express.json());

// Rotas da API.
app.use('/api', reportsRouter);

// Interface web (arquivos estaticos da pasta /public).
app.use(express.static(join(__dirname, 'public')));

// Garante que a tabela exista antes de aceitar requisicoes.
initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
      console.log(`Interface web:        http://localhost:${PORT}`);
      console.log(`Endpoint do Pipefy:   POST http://localhost:${PORT}/api/reports`);
    });
  })
  .catch((err) => {
    console.error('Falha ao conectar/inicializar o banco de dados:', err);
    process.exit(1);
  });
