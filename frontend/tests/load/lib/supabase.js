/* global __ENV, __VU, __ITER */

import http from 'k6/http'
import { check } from 'k6'

export const supabaseUrl = (__ENV.SUPABASE_URL || '').replace(/\/$/, '')
export const anonKey = __ENV.SUPABASE_ANON_KEY || ''
export const payloadSize = Number(__ENV.SAVE_SIZE_BYTES || 100 * 1024)

const headers = {
  apikey: anonKey,
  'Content-Type': 'application/json',
}

export function authenticate() {
  if (!supabaseUrl || !anonKey) {
    return null
  }

  const response = http.post(
    `${supabaseUrl}/auth/v1/signup`,
    '{}',
    { headers, tags: { operation: 'anonymous_auth' } },
  )
  const body = response.json()
  const valid = check(response, {
    'anonymous auth succeeds': (result) => result.status >= 200 && result.status < 300,
    'anonymous auth returns a token': () => Boolean(body && body.access_token),
  })
  return valid ? body.access_token : null
}

export function saveCareer(token, revision, marker, closed = false) {
  const state = {
    seed: `load-${marker}`,
    month: revision,
    eventIndex: 0,
    status: closed ? 'dead' : 'active',
    marker,
    payload: 'x'.repeat(payloadSize),
    character: {
      rank: 4,
      vitals: {
        health: closed ? 0 : 100,
        maximumHealth: 100,
        isDead: closed,
      },
    },
  }
  const response = http.post(
    `${supabaseUrl}/rest/v1/rpc/save_career`,
    JSON.stringify({
      p_slot: 1,
      p_revision: revision,
      p_device_id: `k6-${__VU}-${__ITER}`,
      p_updated_at: new Date().toISOString(),
      p_state: state,
      p_closed: closed,
      p_ending_id: closed ? 'load-test-ending' : null,
    }),
    {
      headers: {
        ...headers,
        Authorization: `Bearer ${token}`,
      },
      tags: { operation: 'save_career' },
    },
  )
  return { response, state, body: response.json() }
}

export function checkSave(result, label) {
  return check(result.response, {
    [`${label} returns success`]: (response) =>
      response.status >= 200 && response.status < 300,
  })
}
