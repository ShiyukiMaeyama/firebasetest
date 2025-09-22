import { Award } from '../types/award'

export function getVoteCountFromAward(award: Award): number {
  switch (award) {
    case 'bronze':
    case 'other':
      return 10
    case 'silver':
      return 20
    case 'gold':
      return 30
  }
}
