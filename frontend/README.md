# Jujutsu Career

Simulador de carreira textual mobile-first, construído com React, Vite e
TypeScript.

## Desenvolvimento

```powershell
npm ci
npm run dev
```

Variáveis públicas do frontend ficam em `.env`:

```powershell
Copy-Item .env.example .env
```

O `VITE_SUPABASE_URL` e o `VITE_SUPABASE_ANON_KEY` são públicos por definição
e podem ser embutidos no bundle. Nunca use uma chave `service_role` ou outra
chave secreta no frontend ou na imagem.

## Docker

A imagem usa Node 22 Alpine apenas no build e nginx Alpine sem privilégios no
runtime. Ela serve a aplicação em `http://localhost:8080`.

Os arquivos de container ficam em `../infraestrutura`: `Dockerfile`,
`docker-compose.yml`, `nginx.conf` e os smoke tests.

```powershell
$env:VITE_SUPABASE_URL = "https://seu-projeto.supabase.co"
$env:VITE_SUPABASE_ANON_KEY = "sua-chave-publica"
npm run docker:build
npm run docker:run
```

O smoke test valida startup abaixo de 5 segundos, `/saude`, a página inicial,
fallback de SPA, headers de segurança, usuário não-root e imagem abaixo de
60 MB:

```powershell
npm run docker:test
```

Perfis do Compose:

```powershell
docker compose -f ../infraestrutura/docker-compose.yml --profile dev up       # Vite com código montado
docker compose -f ../infraestrutura/docker-compose.yml --profile app up --build
docker compose -f ../infraestrutura/docker-compose.yml --profile test run --rm test
docker compose -f ../infraestrutura/docker-compose.yml --profile e2e up --build --abort-on-container-exit --exit-code-from e2e
docker compose -f ../infraestrutura/docker-compose.yml --profile load up --build --abort-on-container-exit --exit-code-from load
```

O perfil `e2e` executa Playwright contra o serviço `app`; o perfil `load`
executa k6 contra o mesmo serviço. Para selecionar o cenário de carga:

```powershell
$env:SITE_SCENARIO = "peak" # peak, ramp ou endurance
docker compose -f ../infraestrutura/docker-compose.yml --profile load up --build --abort-on-container-exit --exit-code-from load
```

O Supabase local continua sendo iniciado pela CLI, fora do Compose:

```powershell
supabase start
supabase status
```

Use os valores exibidos pela CLI em `.env` antes de iniciar o perfil `dev` ou
reconstruir a imagem. O Compose não inicia o banco local.

## Qualidade e segurança

```powershell
npm run lint
npm run test:all
npm run test:load
```

O workflow do GitHub Actions também constrói a imagem, executa Trivy e publica
no GHCR apenas em `main`, `master` e tags semânticas. O fluxo de versionamento
é: criar uma versão nova, criar a tag correspondente e publicar a imagem
correspondente. Tags publicadas incluem `latest`, `v1.2.3` e o hash curto do

## Publicação estática

O projeto está preparado para Vercel. Na pasta `frontend`, configure
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_FEEDBACK_URL` como
variáveis públicas de build e publique com:

```powershell
npm ci
npm run build
npx vercel --prod
```

O build gera `dist`, inclui metadados, favicon e uma página `404.html`.
Para usar as métricas anônimas, aplique também a migration
`backend/supabase/migrations/20261210140000_create_anonymous_metrics.sql` no
Supabase local ou hospedado. As métricas guardam somente contadores agregados
de carreiras iniciadas e finais alcançados; nenhum identificador pessoal é
armazenado. Tags publicadas incluem `latest`, `v1.2.3` e o hash curto do
commit.
