import { useTranslation } from 'react-i18next'
import type { SyncStatus } from '../../persistence/localStore'

const statusKey: Record<SyncStatus, string> = {
  sincronizado: 'ui.sync.synchronized',
  pendente: 'ui.sync.pending',
  enviando: 'ui.sync.sending',
  offline: 'ui.sync.offline',
  conflito: 'ui.sync.conflict',
}

const statusColor: Record<SyncStatus, string> = {
  sincronizado: 'bg-emerald-500',
  pendente: 'bg-amber-400',
  enviando: 'bg-sky-400',
  offline: 'bg-zinc-500',
  conflito: 'bg-blood',
}

export function SyncStatusIcon({ status }: { status: SyncStatus }) {
  const { t } = useTranslation()
  const label = t(statusKey[status])

  return (
    <span
      aria-label={label}
      className="inline-flex items-center gap-2 text-xs text-zinc-400"
      title={label}
    >
      <span className={`h-2 w-2 rounded-full ${statusColor[status]}`} />
      <span className="sr-only">{label}</span>
    </span>
  )
}
