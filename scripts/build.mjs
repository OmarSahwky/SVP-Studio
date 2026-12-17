import {readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const assets = {}
function visit(dir, prefix = '') {
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
    const path = join(dir, entry.name)
    const url = prefix + '/' + entry.name
    if (entry.isDirectory()) visit(path, url)
    else if (/\.(html|js|css|json|woff2|txt)$/.test(url)) assets[url] = readFileSync(path, 'base64')
  }
}
visit('public')
writeFileSync('worker/assets.generated.js', 'export default ' + JSON.stringify(assets))
