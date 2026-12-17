// Disposable demo. Run only on loopback. No production credentials or outbound email.
import './build.mjs'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {readFileSync, readdirSync} from 'node:fs'
import {Readable} from 'node:stream'
const worker = (await import('../worker/index.js')).default
const db = new DatabaseSync(':memory:')
for (const name of readdirSync('drizzle').filter(n => n.endsWith('.sql')).sort()) {
  db.exec(readFileSync('drizzle/' + name, 'utf8'))
}

const DB = {
  prepare(query) {
    const statement = db.prepare(query)
    let args = []
    return {
      bind(...values) { args = values; return this },
      first: () => statement.get(...args),
      run: () => statement.run(...args),
      all: () => ({results: statement.all(...args)})
    }
  },
  batch: statements => Promise.all(statements.map(s => s.run()))
}

const media = new Map()
const BUCKET = {
  async put(id, stream) {
    media.set(id, new Uint8Array(await new Response(stream).arrayBuffer()))
  },
  delete: id => media.delete(id),
  get(id, {range} = {}) {
    const bytes = media.get(id)
    if (!bytes) return null
    const size = bytes.length
    const match = /^bytes=(\d+)-(\d*)$/.exec(range?.get?.('range') || '')
    const offset = match ? Number(match[1]) : range?.offset ?? 0
    const end = match?.[2] ? Number(match[2]) + 1 : offset + (range?.length ?? size)
    const body = bytes.slice(offset, end)
    return {body, size, arrayBuffer: () => body.buffer,
      range: match ? {offset, length: body.length} : undefined}
  }
}

const env = {DB, BUCKET, STUDIO_ADMIN: randomBytes(20).toString('hex')}
const host = 'localhost:3000'
createServer(async (req, res) => {
  try {
    if (req.headers.host !== host) { res.writeHead(403).end(); return }
    const init = {method: req.method, headers: req.headers}
    if (req.method === 'POST') Object.assign(init, {body: req, duplex: 'half'})
    const request = new Request('http://' + host + req.url, init)
    const result = await worker.fetch(request, env, {waitUntil: p => Promise.resolve(p).catch(console.error)})
    res.writeHead(result.status, Object.fromEntries(result.headers))
    if (result.body) Readable.fromWeb(result.body).pipe(res)
    else res.end()
  } catch { res.writeHead(500).end() }
}).listen(3000, '127.0.0.1', () => {
  console.log('Demo http://localhost:3000  |  Admin http://localhost:3000/admin')
  console.log('Temporary local admin password', env.STUDIO_ADMIN)
})
