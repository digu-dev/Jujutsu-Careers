import { spawnSync } from 'node:child_process'

if (!process.env.SITE_URL) {
  console.log('SITE_URL não informado; carga do site publicado ignorada.')
  process.exit(0)
}

const scenario = process.argv[2] || process.env.SITE_SCENARIO || 'peak'
const result = spawnSync(
  process.platform === 'win32' ? 'k6.exe' : 'k6',
  ['run', 'tests/load/published-site.js'],
  { stdio: 'inherit', env: { ...process.env, SITE_SCENARIO: scenario } },
)

if (result.error) {
  console.error(`Não foi possível iniciar o k6: ${result.error.message}`)
  process.exit(1)
}
process.exit(result.status ?? 1)
