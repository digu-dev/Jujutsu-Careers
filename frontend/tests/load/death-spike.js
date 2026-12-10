/* global __VU */

import { authenticate, checkSave, saveCareer } from './lib/supabase.js'

export const options = {
  scenarios: {
    simultaneous_deaths: {
      executor: 'per-vu-iterations',
      vus: 500,
      iterations: 1,
      maxDuration: '2m',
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

  const result = saveCareer(token, 1, `death-${__VU}`, true)
  checkSave(result, 'simultaneous death')
}
