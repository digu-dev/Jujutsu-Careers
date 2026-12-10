import type { Technique } from '../engine/types'

export const techniques: readonly Technique[] = [
  {
    id: 'blood-script',
    nameKey: 'techniques.bloodScript.name',
    descriptionKey: 'techniques.bloodScript.description',
    effects: [{ stat: { control: 2 } }],
  },
  {
    id: 'shadow-step',
    nameKey: 'techniques.shadowStep.name',
    descriptionKey: 'techniques.shadowStep.description',
    effects: [{ stat: { physicalStrength: 2 } }],
  },
  {
    id: 'echo-sight',
    nameKey: 'techniques.echoSight.name',
    descriptionKey: 'techniques.echoSight.description',
    effects: [{ stat: { intelligence: 2 } }],
  },
  {
    id: 'ratio-technique',
    nameKey: 'techniques.ratioTechnique.name',
    descriptionKey: 'techniques.ratioTechnique.description',
    strengthKey: 'techniques.ratioTechnique.strength',
    limitKey: 'techniques.ratioTechnique.limit',
    energyCost: 18,
    minimumRank: 3,
    effects: [{ stat: { physicalStrength: 1, control: 1 } }],
  },
  {
    id: 'boogie-woogie',
    nameKey: 'techniques.boogieWoogie.name',
    descriptionKey: 'techniques.boogieWoogie.description',
    strengthKey: 'techniques.boogieWoogie.strength',
    limitKey: 'techniques.boogieWoogie.limit',
    energyCost: 24,
    minimumRank: 2,
    effects: [{ stat: { charisma: 1, control: 1 } }],
  },
  {
    id: 'straw-doll',
    nameKey: 'techniques.strawDoll.name',
    descriptionKey: 'techniques.strawDoll.description',
    strengthKey: 'techniques.strawDoll.strength',
    limitKey: 'techniques.strawDoll.limit',
    energyCost: 20,
    effects: [{ stat: { intelligence: 1, cursedEnergy: 1 } }],
  },
]
