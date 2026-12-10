/* global __ENV, __VU */

import { sleep } from 'k6'
import { authenticate, checkSave, saveCareer } from './lib/supabase.js'

const queueDepth = Number(__ENV.QUEUE_DEPTH || 3)
const retryDelaySeconds = Number(__ENV.RETRY_DELAY_SECONDS || 5.1)

export const options = {
  scenarios: {
    accumulated_queue: {
      executor: 'constant-vus',
      vus: Number(__ENV.QUEUE_VUS || 100),
      duration: `${queueDepth * retryDelaySeconds + 10}s`,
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

  for (let revision = 1; revision <= queueDepth; revision += 1) {
    const result = saveCareer(
      token,
      revision,
      `queued-${__VU}`,
      revision === queueDepth,
    )
    checkSave(result, `queue revision ${revision}`)
    if (revision < queueDepth) {
      sleep(retryDelaySeconds)
    }
  }
}
