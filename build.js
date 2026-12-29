import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {Script} from 'node:vm'

// Only local builds and Vercel's sign-in-protected branch previews may use /.
const key = (process.env.REVIEW_PATH || '').trim()
const onVercel = process.argv.includes('--vercel') || process.env.VERCEL === '1' || !!process.env.VERCEL_ENV
const requirePath = onVercel && process.env.VERCEL_ENV !== 'preview'
if ((requirePath || key) && !/^[a-f0-9]{48}$/.test(key)) {
  throw new Error('A valid REVIEW_PATH is required to build the review site.')
}
if (key && existsSync('public') && readdirSync('public').some(name => name !== 'robots.txt' && name !== key)) {
  throw new Error('Unexpected files in public/. Build the review site in a clean directory.')
}

// Build the full reference Worker for local tests. Only public/ is served.
const text = file => readFileSync(file, 'utf8')
const assets = ['angela-black.jpg', 'cartier.png', 'saturn-road.png', 'weddings.svg',
  ...Array.from({length:85}, (_,i) => 'cards/'+(i-1)+'.webp')]
const data = {
  // Standalone builds accept same-origin inquiries only.
  reviewOrigin: null,
  homepage: text('content/index.html'),
  quietHomepage: text('content/quiet-gold.html'),
  satinCss: text('content/satin.css'),
  study: text('content/dividers.html'),
  orbits: text('content/orbits.html'),
  media: Object.fromEntries(['angela.jpg', ...assets].map(file =>
    [file, readFileSync('content/'+file).toString('base64')]))
}
const declarations = Object.entries(data).map(([name,value]) =>
  'const '+name+'='+JSON.stringify(value)).join('\n')
mkdirSync('dist/server', {recursive:true})
writeFileSync('dist/server/index.js', text('worker.js')+'\n'+declarations+'\n')
const {default:worker} = await import('./dist/server/index.js')

// Render via local GET requests without any external service or database.
const localKey = randomBytes(24).toString('hex')
async function get(folder,file) {
  const url = 'https://preview.invalid/'+localKey+'/'+folder+'/'+file
  const result = await worker.fetch(new Request(url), {PREVIEW_PATH: localKey})
  assert.equal(result.status, 200, 'Missing asset: '+folder+'/'+file)
  return result
}

// Both static previews keep the booking UI but have no submission endpoint.
function staticPage(html) {
  assert(html.includes('id="satin-gold"') && html.includes('angela-black.jpg?v=4'))
  function replaceOnce(oldText,newText) {
    assert.equal(html.split(oldText).length, 2, 'Check preview marker: '+oldText)
    html=html.replace(oldText,()=>newText)
  }
  replaceOnce('action="api/inquiries" method="post" data-inbox="preview"', 'method="post" data-inbox="demo"')
  replaceOnce('<small id="local-note" hidden>Private preview<br>Email is off</small>',
    '<small id="local-note">Design preview<br>Sending is off</small>')
  replaceOnce("const canSubmit=['preview','live'].includes(contact.dataset.inbox)&&location.protocol!=='file:'",
    'const canSubmit=false')
  replaceOnce("$('#local-note').hidden=contact.dataset.inbox!=='preview'", "$('#local-note').hidden=false")
  replaceOnce("$('#offline-note').hidden=canSubmit", "$('#offline-note').hidden=true")
  const start = html.indexOf("contact.addEventListener('submit',async e=>{")
  const end = html.indexOf('</script>', start)
  assert(start>0 && end>start && html.slice(start,end).trim().endsWith('})'))
  html=html.slice(0,start)+"contact.addEventListener('submit',e=>e.preventDefault())\n"+html.slice(end)
  assert.doesNotMatch(html,/\bfetch\s*\(|api\/inquiries|PREVIEW_PATH|XMLHttpRequest|sendBeacon\(/)
  assert(html.includes('type="submit" class="btn light" disabled'))
  for (const [,script] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) new Script(script)
  return html
}

// Preserve the original local entry point and keep both production pages under the review path.
const root = key ? 'public/'+key+'/' : 'public/'
for (const folder of ['gold','quiet-gold']) {
  const out = !key && folder==='gold' ? root : root+folder+'/'
  const html = staticPage(await (await get(folder,'')).text())
  mkdirSync(out+'cards', {recursive:true})
  for (const file of assets) {
    const bytes = Buffer.from(await (await get(folder,file)).arrayBuffer())
    assert(bytes.equals(readFileSync('content/'+file)), file+' differs from source')
    writeFileSync(out+file,bytes)
  }
  writeFileSync(out+'index.html',html)
}
writeFileSync('public/robots.txt', 'User-agent: *\nDisallow: /\n')
console.log('Built Satin Gold and Quiet Gold with '+assets.length+' media files each. Inquiry delivery is disabled.')
