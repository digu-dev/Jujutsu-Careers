import type { Npc } from '../engine/types'

export const npcs: readonly Npc[] = [
  {
    id: 'nanami',
    nameKey: 'npcs.nanami.name',
    roleKey: 'npcs.nanami.role',
    initialAffinity: 10,
    milestones: [30, 60, 90],
    traits: ['pragmatic', 'protective'],
  },
  {
    id: 'maki',
    nameKey: 'npcs.maki.name',
    roleKey: 'npcs.maki.role',
    initialAffinity: 4,
    milestones: [30, 60, 90],
    traits: ['disciplined', 'direct'],
  },
  {
    id: 'panda',
    nameKey: 'npcs.panda.name',
    roleKey: 'npcs.panda.role',
    initialAffinity: 8,
    milestones: [30, 60, 90],
    traits: ['empathetic', 'unpredictable'],
  },
  {
    id: 'noritoshi',
    nameKey: 'npcs.noritoshi.name',
    roleKey: 'npcs.noritoshi.role',
    initialAffinity: -10,
    milestones: [30, 60, 90],
    traits: ['ambitious', 'competitive'],
  },
  {
    id: 'shoko',
    nameKey: 'npcs.shoko.name',
    roleKey: 'npcs.shoko.role',
    initialAffinity: 18,
    milestones: [30, 60, 90],
    traits: ['steady', 'observant'],
  },
  {
    id: 'mei-mei',
    nameKey: 'npcs.meiMei.name',
    roleKey: 'npcs.meiMei.role',
    initialAffinity: -2,
    milestones: [30, 60, 90],
    traits: ['transactional', 'informed'],
  },
]
