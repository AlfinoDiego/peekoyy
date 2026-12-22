import { cekAdmin, json } from './_lib.js'
export async function POST(request) {
  return (await cekAdmin(request)) || json({ ok: true })
}
