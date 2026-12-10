# Testes de carga

## Carga do motor

O runner `scripts/load-engine.ts` executa 100.000 carreiras completas com
seeds diferentes. A cada carreira ele valida vida, energia, atributos e
existência dos eventos; também mede o tempo de sorteio mensal, calcula o p95,
acompanha amostras de memória e registra a distribuição de finais.

```powershell
npm run test:load:engine
```

O comando exige p95 do sorteio mensal abaixo de 50 ms, zero erros e memória
estável. O relatório JSON é salvo em
`tests/load/reports/engine-100k.json`. O runner usa `--expose-gc` para tornar
as amostras de memória comparáveis.

## Carga do site publicado (k6)

O cenário é opcional e só executa quando `SITE_URL` estiver definido. Os
arquivos de tradução devem estar publicados nos caminhos indicados por
`TRANSLATION_PATHS`, separados por vírgula. O padrão aponta para os caminhos
servidos pelo Vite em desenvolvimento; em produção, ajuste-os para os URLs
reais dos arquivos.

```powershell
$env:SITE_URL = "https://seu-site.example"
$env:TRANSLATION_PATHS = "/locales/pt/ui.json,/locales/pt/events.json,/locales/en/ui.json,/locales/en/events.json"
npm run test:load:site:peak
npm run test:load:site:ramp
npm run test:load:site:endurance
```

Os cenários são:

| Cenário | Carga |
| --- | --- |
| `peak` | 200 VUs constantes por 5 minutos |
| `ramp` | 0 a 500 VUs em 3 minutos |
| `endurance` | 50 VUs constantes por 30 minutos |

Todos abrem a página inicial e carregam os quatro arquivos de tradução em
cada iteração. Os limites são p95 abaixo de 800 ms, erros abaixo de 1% e
checks acima de 99%. Cada execução salva
`tests/load/reports/site-<cenário>-summary.json`.

Para executar um cenário sem os aliases:

```powershell
$env:SITE_SCENARIO = "peak" # peak, ramp ou endurance
npm run test:load:site
```

Sem `SITE_URL`, `npm run test:load:site` termina com sucesso e informa que a
carga publicada foi ignorada.

## Carga do `save_career`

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
