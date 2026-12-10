export {
  CURRENT_SAVE_VERSION,
  SAVE_SLOTS,
  createLocalStore as createLocalSavePersistence,
  migrateSave,
} from './localStore'
export type {
  LocalStore as SavePersistence,
  SaveEnvelope,
  SaveSlot,
  SyncStatus,
} from './localStore'
