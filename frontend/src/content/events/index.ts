export { firstTenEvents } from './firstTen'
export { remainingEvents } from './remaining'
export { firstTenEvents as initialEvents } from './firstTen'
import { firstTenEvents } from './firstTen'
import { remainingEvents } from './remaining'

export const allEvents = [...firstTenEvents, ...remainingEvents]
