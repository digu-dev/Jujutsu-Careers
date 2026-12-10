/* global __ENV, __VU, __ITER */

import { Rate } from 'k6/metrics'
import { authenticate, saveCareer } from './lib/supabase.js'

const integrityErrors = new Rate('integrity_errors')

export const options = {
  scenarios: {
    one_hundred_thousand_careers: {
      executor: 'shared-iterations',
      vus: Number(__ENV.INTEGRITY_VUS || 100),
      iterations: Number(__ENV.INTEGRITY_ITERATIONS || 100000),
      maxDuration: __ENV.INTEGRITY_MAX_DURATION || '2h',
    },
  },
  thresholds: {
    'http_req_duration{operation:save_career}': ['p(95)<500'],
    'http_req_failed{operation:save_career}': ['rate<0.01'],
    integrity_errors: ['rate<0.01'],
  },
}

export default function () {
  const token = authenticate()
  if (!token) {
    integrityErrors.add(1)
    return
  }

  const marker = `career-${__VU}-${__ITER}`
  const result = saveCareer(token, 1, marker, false)
  const valid = result.response.status >= 200 &&
    result.body &&
    result.body.career &&
    result.body.career.state &&
    result.body.career.state.marker === marker
  integrityErrors.add(!valid)
}
