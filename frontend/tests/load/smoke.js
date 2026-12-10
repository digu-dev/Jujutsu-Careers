import http from 'k6/http'
import { check } from 'k6'

export const options = {
  vus: 1,
  iterations: 1,
}

export default function () {
  const response = http.get('http://127.0.0.1:4173')
  check(response, {
    'homepage responds successfully': (result) => result.status === 200,
  })
}
