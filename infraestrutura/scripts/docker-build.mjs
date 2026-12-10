import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const image = process.env.IMAGE_NAME || 'jujutsu-career:local'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const args = ['build', '-t', image]

for (const name of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']) {
  if (process.env[name]) {
    args.push('--build-arg', `${name}=${process.env[name]}`)
  }
}

args.push('-f', resolve(root, 'infraestrutura/Dockerfile'), root)
const result = spawnSync('docker', args, { stdio: 'inherit' })
process.exit(result.status ?? 1)
