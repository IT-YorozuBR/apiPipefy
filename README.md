# API Pipefy - Relatorios de Manutencao

API + interface web para receber relatorios de manutencao enviados pelo **Pipefy**,
armazena-los e disponibiliza-los para consulta e download em CSV.

```
Pipefy  ->  API (POST)  ->  Banco SQLite  ->  Interface Web  ->  Usuario baixa CSV
```

## Stack

- **Node.js 20.6+** (sem frameworks pesados)
- **Express** (servidor HTTP e rotas)
- **Postgres (Neon)** via driver **`pg`** - banco em nuvem
- **HTML/CSS/JS puro** na interface web

## Como rodar

```bash
npm install
# crie o arquivo .env com a string de conexao (veja .env.example)
npm start
```

O servidor sobe em **http://localhost:3000** (defina outra porta com a variavel `PORT`).

- Interface web: http://localhost:3000
- Endpoint do Pipefy: `POST http://localhost:3000/api/reports`

### Configuracao do banco (.env)

A conexao e lida da variavel `DATABASE_URL` no arquivo `.env` (carregado via
`--env-file=.env`, ja configurado no `npm start`):

```env
DATABASE_URL=postgresql://usuario:senha@host/banco?sslmode=require
PORT=3000
```

> A tabela `reports` e criada automaticamente na primeira execucao (`initDb`).

## Endpoints da API

| Metodo | Rota                       | Descricao                                        |
| ------ | -------------------------- | ------------------------------------------------ |
| POST   | `/api/reports`             | **Endpoint que o Pipefy deve chamar.** Recebe e salva um relatorio. |
| GET    | `/api/reports`             | Lista todos os relatorios em JSON (usado pela interface). |
| GET    | `/api/reports/export.csv`  | Baixa todos os relatorios em CSV.                |

### Campos recebidos no POST

| Campo                | Obrigatorio | Tipo                          |
| -------------------- | ----------- | ----------------------------- |
| `tipo`               | sim         | texto                         |
| `qual_defeito`       | sim         | texto                         |
| `descricao_problema` | sim         | texto                         |
| `anexos`             | nao         | lista de links (ou link unico) |

O campo `anexos` aceita **varios links** (array). Tambem aceita um link unico como string.
Nenhum arquivo e enviado/armazenado - apenas as URLs vindas do Pipefy.

## Exemplo de requisicao (Pipefy / Postman / Insomnia / cURL)

```bash
curl -X POST http://localhost:3000/api/reports \
  -H "Content-Type: application/json" \
  -d '{
    "tipo": "Corretiva",
    "qual_defeito": "Vazamento de oleo",
    "descricao_problema": "Foi identificado vazamento proximo ao equipamento durante inspecao.",
    "anexos": [
      "https://link-da-imagem.com/imagem1.jpg",
      "https://link-do-video.com/video1.mp4"
    ]
  }'
```

No **Postman/Insomnia**:
1. Metodo: `POST`
2. URL: `http://localhost:3000/api/reports`
3. Body -> `raw` -> `JSON`
4. Cole o JSON acima.

Resposta de sucesso (`201`):

```json
{
  "message": "Relatorio de manutencao recebido com sucesso.",
  "report": {
    "id": 1,
    "tipo": "Corretiva",
    "qual_defeito": "Vazamento de oleo",
    "descricao_problema": "Foi identificado vazamento proximo ao equipamento durante inspecao.",
    "anexos": ["https://link-da-imagem.com/imagem1.jpg", "https://link-do-video.com/video1.mp4"],
    "created_at": "2026-06-26 18:32:28"
  }
}
```

Se faltar campo obrigatorio, a API responde `400` indicando o que faltou.

## Interface web

Acesse http://localhost:3000. A tela exibe uma tabela com:
`tipo`, `qual defeito`, `descricao do problema`, `anexos` (links clicaveis) e `data de criacao`.

- Botao **Atualizar**: recarrega a lista.
- Botao **Baixar CSV**: baixa todos os relatorios. Varios anexos ficam na mesma coluna,
  separados por `;`.

## Como configurar no Pipefy

No Pipefy, configure uma automacao/webhook do tipo "fazer requisicao HTTP" apontando para:

```
POST  https://SEU_DOMINIO/api/reports
Content-Type: application/json
```

Mapeando os campos do card para `tipo`, `qual_defeito`, `descricao_problema` e `anexos`
(a lista de URLs dos anexos).

## Estrutura do projeto

```
apiPipefy/
├── server.js                 # entrada: sobe o Express, API + interface
├── package.json
├── .env                      # DATABASE_URL e PORT (ignorado no git)
├── .env.example              # modelo de configuracao
├── src/
│   ├── db.js                 # conexao Postgres/Neon (criar tabela, inserir, listar)
│   ├── csv.js                # geracao do CSV
│   └── reports.routes.js     # rotas da API (POST/GET/CSV)
└── public/                   # interface web (estatica)
    ├── index.html
    ├── styles.css
    └── app.js
```
