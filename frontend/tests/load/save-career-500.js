/* global __VU, __ITER */

import { sleep } from 'k6'
import { checkSave, authenticate, saveCareer } from './lib/supabase.js'

export const options = {
  scenarios: {
    concurrent_players: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { target: 500, duration: '30s' },
        { target: 500, duration: '2m' },
        { target: 0, duration: '30s' },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    'http_req_duration{operation:save_career}': ['p(95)<500'],
    'http_req_failed{operation:save_career}': ['rate<0.01'],
  },
}

let token

export default function () {
  token = token || authenticate()
  if (!token) {
    return
  }

  const result = saveCareer(token, __ITER + 1, `player-${__VU}`, false)
  checkSave(result, 'concurrent save')
  sleep(5.1)
}
