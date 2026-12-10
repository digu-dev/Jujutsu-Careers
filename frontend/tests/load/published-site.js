/* global __ENV */

import http from 'k6/http'
import { check } from 'k6'

const baseUrl = (__ENV.SITE_URL || '').replace(/\/+$/, '')
const translationPaths = (__ENV.TRANSLATION_PATHS ||
  '/src/i18n/pt/ui.json,/src/i18n/pt/events.json,/src/i18n/en/ui.json,/src/i18n/en/events.json')
  .split(',')
  .map((path) => path.trim())
  .filter(Boolean)

const scenarios = {
  peak: {
    executor: 'constant-vus',
    vus: 200,
    duration: '5m',
  },
  ramp: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '3m', target: 500 },
    ],
    gracefulRampDown: '30s',
  },
  endurance: {
    executor: 'constant-vus',
    vus: 50,
    duration: '30m',
  },
}

const selectedScenario = __ENV.SITE_SCENARIO || 'peak'

export const options = {
  scenarios: {
    [selectedScenario]: scenarios[selectedScenario] || scenarios.peak,
  },
  thresholds: {
    http_req_duration: ['p(95)<800'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
}

export default function () {
  const responses = http.batch([
    ['GET', `${baseUrl}/`],
    ...translationPaths.map((path) => ['GET', `${baseUrl}${path}`]),
  ])
  check(responses, {
    'site and translations responded successfully': (items) =>
      items.every((response) => response.status >= 200 && response.status < 400),
  })
}

export function handleSummary(data) {
  return {
    [`tests/load/reports/site-${selectedScenario}-summary.json`]: JSON.stringify(data, null, 2),
  }
}
