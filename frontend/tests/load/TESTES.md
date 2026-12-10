# Testes de carga do `save_career`

## Cenários

| Arquivo | Objetivo | Carga padrão |
| --- | --- | --- |
| `save-career-500.js` | 500 jogadores simultâneos salvando payloads de 100 KB | ramp-up até 500 VUs |
| `death-spike.js` | Pico de mortes simultâneas | 500 VUs salvando carreiras encerradas |
| `retry-queue.js` | Reenvio de filas acumuladas com revisões sequenciais | 100 VUs, 3 revisões por jogador |
| `integrity-100k.js` | Gravar e validar 100.000 carreiras | 100.000 iterações, 100 VUs |

Todos os cenários chamam diretamente `POST /rest/v1/rpc/save_career`, usam
autenticação anônima por jogador e verificam a resposta e o marcador de
integridade retornado pelo banco.

## Critérios

- `http_req_duration{operation:save_career}`: percentil 95 menor que 500 ms.
- `http_req_failed{operation:save_career}`: taxa menor que 1%.
- `integrity_errors`: menor que 1% no cenário de 100.000 carreiras.

## Execução

Configure as variáveis antes de executar:

```powershell
$env:SUPABASE_URL = "https://seu-projeto.supabase.co"
$env:SUPABASE_ANON_KEY = "sua-chave-anon"
```

Comandos:

```powershell
npm run test:load:save
npm run test:load:death
npm run test:load:retry
npm run test:load:integrity
```

Parâmetros opcionais:

- `SAVE_SIZE_BYTES`: tamanho do payload, padrão `102400`.
- `QUEUE_DEPTH`, `QUEUE_VUS`, `RETRY_DELAY_SECONDS`: fila acumulada.
- `INTEGRITY_ITERATIONS`, `INTEGRITY_VUS`, `INTEGRITY_MAX_DURATION`: teste de integridade.

## Resultados e gargalos

Os resultados reais dependem do projeto Supabase, região, plano, conexão e
limites de autenticação. Este ambiente não possui o executável `k6`, portanto
nenhuma medição foi inventada ou marcada como aprovada.

Gargalos esperados:

1. A criação de sessões anônimas pode limitar o cenário antes da função
   `save_career`; monitore as métricas com `operation:anonymous_auth`.
2. Payloads JSON de 100 KB pressionam parsing, CPU, largura de banda e
   armazenamento do Postgres.
3. `save_career` bloqueia a linha de `players` para atualizar o rate limit;
   mortes simultâneas do mesmo jogador devem ser rejeitadas ou serializadas.
4. O limite de 5 segundos por jogador faz parte da regra do backend; o cenário
   de fila usa espera padrão de 5,1 segundos entre revisões.

Após executar os cenários, registre aqui data, região, plano, VUs, p95,
percentual de erros, throughput e mensagens de gargalo observadas.
## Galeria de finais

A galeria de finais usa apenas `localStorage` no cliente e não executa
operações de rede nem gravações no Supabase. Portanto, um cenário k6 não se
aplica a essa funcionalidade; os cenários de carga existentes continuam
medindo exclusivamente `save_career`.
