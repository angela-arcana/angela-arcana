import assert from 'node:assert/strict'
import app from './dist/server/index.js'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_inquiries.sql','utf8'))
const env={PREVIEW_PATH:randomBytes(24).toString('hex'),DB:{prepare(sql){return {bind(...args){return {first:()=>db.prepare(sql).get(...args)}}}}}}
const base='https://review.example', url='/'+env.PREVIEW_PATH+'/'
const visit=(path,options={},settings=env)=>app.fetch(new Request(base+path,options),settings)
const variants=[
 {folder:'green',title:'Deep Emerald',color:'002019',id:'b'},
 {folder:'black',title:'Soft Black',color:'231d1d',id:'c',portrait:'angela-black.jpg?v=4'},
 {folder:'gold',title:'Satin Gold',color:'231d1d',id:'d',portrait:'angela-black.jpg?v=4',satin:true},
 {folder:'quiet-gold',title:'Quiet Gold',color:'231d1d',id:'e',portrait:'angela-black.jpg?v=4',satin:true}
]
const marks={'cartier.png':'image/png','saturn-road.png':'image/png','weddings.svg':'image/svg+xml'}
const guardedPaths=variants.flatMap(({folder})=>[
 '/'+folder+'/dividers','/'+folder+'/orbits',
 ...Object.keys(marks).map(name=>'/'+folder+'/'+name),
 '/'+folder,'/'+folder+'/','/'+folder+'/cards/17.webp','/'+folder+'/api/inquiries','/'+folder+'/angela-black.jpg',
 url+folder+'/inbox',url+folder+'/'+folder+'/'
])
for(const path of [...guardedPaths,'/','/inbox','/cards/17.webp','/angela.jpg','/api/inquiries','/'+('0'.repeat(48))+'/','/seals',url+'inbox',url+'../private/inquiries.sqlite3']){
 const r=await visit(path)
 assert.equal(r.status,404)
 assert.doesNotMatch(await r.text(),/Angela|arcana|PREVIEW/)
}
assert.equal((await visit(url,{},{})).status,404)
assert.equal((await visit(url.slice(0,-1))).status,302)
const opened=await visit(url), body=await opened.text()
assert.equal(opened.status,200)
assert.match(opened.headers.get('x-robots-tag'),/noindex/)
assert.equal(body,readFileSync('content/index.html','utf8'))
assert.equal((await visit('/dividers')).status,404)
assert.equal((await visit('/orbits')).status,404)
assert.doesNotMatch(body,/class="orbit-pin"|name="orbit" value=/)
assert.doesNotMatch(body,/class="study-bar"|Divider study/)
assert.match(body,/<\/div><\/div>\s*<p class="clients"><span>Past readings for<\/span>/)
for(const prefix of [url,...variants.map(({folder})=>url+folder+'/')]){
 const demo=await visit(prefix+'orbits')
 assert.equal(demo.status,200)
 assert.match(demo.headers.get('x-robots-tag'),/noindex/)
 const page=await demo.text()
 assert.match(page,/<title>Orbit study · Angela Arcana<\/title>/)
 assert.equal(page.match(/name="orbit" value=/g)?.length,3)
 assert.equal(page.match(/data-session="[345]" class="event"/g)?.length,3)
 assert.equal(page.match(/class="client-/g)?.length,3)
 assert.doesNotMatch(page,/<!--EVENTS-->/)
 for(const [,code] of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(code)
 const study=await visit(prefix+'dividers')
 assert.equal(study.status,200)
 assert.match(study.headers.get('x-robots-tag'),/noindex/)
 const sample=await study.text()
 assert.match(sample,/<title>Divider study · Angela Arcana<\/title>/)
 assert.equal(sample.match(/name="divider"/g).length,4)
 assert.equal(sample.match(/id="marks"/g).length,1)
 assert.equal(sample.match(/class="client-/g).length,3)
 assert.equal(sample.match(/<img src="cards\//g).length,3)
 assert.doesNotMatch(sample,/<script|<form|<!--EVENTS-->/)
}
assert.match(body,/--deep:#0e192d;/)
assert.equal((await visit('/angela-black.jpg')).status,404)
for(const name of Object.keys(marks)){
 assert.equal((await visit('/'+name)).status,404)
 assert.ok(body.includes('url('+name+')'))
}
for(const name of ['Cartier','Saturn Road','Weddings'])assert.ok(body.includes('role="img" aria-label="'+name+'"'))
const satinCss=readFileSync('content/satin.css','utf8')
assert.match(satinCss,/linear-gradient\(/)
const satinStyle='<style id="satin-gold">'+satinCss+'</style>'
const basePortrait='src="angela.jpg?v=2"'
const stripColors=html=>html.replace(/<title>[^<]+<\/title>/,'').replace(/(#|%23)[0-9a-f]{6}/g,'$1')
for(const {folder,color,title,portrait,satin=false} of variants){
 const path=url+folder+'/'
 const redirect=await visit(url+folder+'?motion=off')
 assert.equal(redirect.status,302)
 assert.equal(redirect.headers.get('location'),path+'?motion=off')
 const response=await visit(path)
 assert.equal(response.status,200)
 assert.match(response.headers.get('x-robots-tag'),/noindex/)
 const html=await response.text()
 assert.ok(html.includes('--deep:#'+color+';'))
 assert.ok(html.includes('<title>'+title+' · Angela Arcana</title>'))
 assert.ok(html.includes('name="theme-color" content="#'+color+'"'))
 assert.ok(html.includes("fill='%23"+color+"'"))
 assert.match(html,/--gold:#f0d098;/)
 assert.match(html,/--paper:#fbf5e9;/)
 assert.doesNotMatch(html,/(?:#|%23)(?:0e192d|101c34|111d33|223950|070f21|070c1d|03091c|050818)/)
 if(color==='231d1d')assert.doesNotMatch(html,/(?:#|%23)(?:002019|042a22|0a3c31)/)
 assert.equal(html.includes(satinStyle),satin)
 const src=portrait?'src="'+portrait+'"':basePortrait
 assert.ok(html.includes(src))
 const photoUrl=portrait||'angela.jpg?v=2'
 const photo=await visit(path+photoUrl)
 assert.equal(photo.headers.get('content-type'),'image/jpeg')
 assert.deepEqual(Buffer.from(await photo.arrayBuffer()),readFileSync('content/'+photoUrl.split('?')[0]))
 const normalized=html.replace(satinStyle,'').replace(src,basePortrait)
 const layout=folder==='quiet-gold'?readFileSync('content/quiet-gold.html','utf8'):body
 assert.ok(stripColors(layout)===stripColors(normalized),folder+' must match its source layout')
 assert.ok(normalized.slice(normalized.indexOf('<main>'))===layout.slice(layout.indexOf('<main>')))
}
assert.equal(await (await visit(url)).text(),body)
console.log('All themes preserve their source layout, scripts and portrait.')

// Check the actual static pages independently of the reference Worker.
const reviewPath=process.env.REVIEW_PATH?.trim()
const root=reviewPath?'public/'+reviewPath+'/':'public/'
const satin=readFileSync(root+(reviewPath?'gold/':'')+'index.html','utf8')
const quiet=readFileSync(root+'quiet-gold/index.html','utf8')
assert.match(satin,/<title>Satin Gold · Angela Arcana<\/title>/)
assert.match(satin,/class="emblem"/)
assert.match(quiet,/<title>Quiet Gold · Angela Arcana<\/title>/)
assert.doesNotMatch(quiet,/class="emblem"|class="eyebrow"|class="rail"|booking-star|Browse all (?:tarot )?cards/)
for(const page of [satin,quiet]){
 assert.match(page,/id="redeal"/)
 assert.match(page,/id="library"/)
 assert.match(page,/data-inbox="demo"/)
 assert.match(page,/const canSubmit=false/)
 assert.doesNotMatch(page,/api\/inquiries|data-inbox="(?:preview|live)"/)
 assert.equal(JSON.parse(page.match(/const cards=(\[.*\]);\n/)[1]).length,84)
}
console.log('Separate Satin Gold and Quiet Gold previews passed with both static forms disabled.')
assert.match(body,/Book a reading with Angela/)
assert.match(body,/<nav id="nav"[^>]*>.*<a href="#deck">The Deck<\/a>/)
assert.match(body,/<span class="desktop-label">Browse all tarot cards<\/span>/)
assert.match(body,/<span class="mobile-label">Browse all cards<\/span>/)
assert.doesNotMatch(body,/Browse all 84 cards|Cups and Swords illustrated|\.filters button span/)
const heroDeckURL=body.match(/href="([^"]+)"[^>]*>Tarot Deck by Uusi/)[1]
const credit=body.match(/<p class="credits"><a href="([^"]+)"[^>]*><em>Pagan Otherworlds<\/em> by Uusi<\/a><\/p>/)
assert.equal(credit?.[1],heroDeckURL)
assert.match(body,/cards\/-1\.webp\?v=gold1/)
const cards=JSON.parse(body.match(/const cards=(\[.*\]);\n/)[1])
assert.equal(cards.length,84)
assert.equal(new Set(cards.map(c=>c.name)).size,84)
assert.equal(new Set(cards.map(c=>c.q)).size,84)
for(const [index,c] of cards.entries()){
 assert.equal(c.id,index)
 assert.equal(c.src,'cards/'+index+'.webp?v=gold1')
 assert.ok(c.key && c.text && c.q)
}
for(const [group,count] of Object.entries({'Major Arcana':23,Wands:14,Cups:14,Swords:14,Pentacles:14,'Moon phases':5})){
 assert.equal(cards.filter(c=>c.group===group).length,count)
}
console.log('84 named cards in six groups with a unique question per reading.')
assert.match(body,/data-inbox="preview"/)
assert.doesNotMatch(body,/localhost|127\.0\.0\.1|@gmail.com|formsubmit\.co|\/inbox|id="motion"|arrival-seal|<iframe/i)
const script=body.split('<script>')[1].split('</script>')[0]
new vm.Script(script)
const init=script.slice(script.indexOf('const narrow='),script.indexOf('const spring='))
for(const systemReduced of [true,false]){
 for(const search of ['','?motion=off']){
  const page={documentElement:{dataset:{}}}
  const sandbox={location:{search},document:page,URLSearchParams,Element:{prototype:{animate(){}}},matchMedia:()=>({matches:systemReduced})}
  vm.runInNewContext(init,sandbox)
  assert.equal(page.documentElement.dataset.motion,search?'off':'on')
 }
}
for(const feature of ['openOrbits()','handles.forEach(settle)','top.animate(topReveal()', '...topReveal(start/duration,180)','riffle(true)','riffle(false)','turnAndTravel(start,id)','zoomFromSpread(start,id)','dealFan()','burst(area,13)'])assert.ok(script.includes(feature),feature)
console.log('All opening, shuffle and draw effects present. Motion on by default with either device preference.')
const part=(from,to)=>{
 const a=script.indexOf(from),b=script.indexOf(to,a+1)
 assert.ok(a>=0&&b>a,from)
 return script.slice(a,b)
}
// Delayed stars must never paint at full size over the newly turned card.
{
 const tracks=[]
 const make=()=>({style:{},animate(frames,timing){tracks.push({frames,timing});return {}}})
 const burst=vm.runInNewContext(part('function burst(','const handles=')+'\nburst',{motion:()=>true,make,spark:''})
 burst({clientWidth:600,clientHeight:480,append(){}},13)
 assert.equal(tracks.length,13)
 assert.ok(tracks.some(({timing})=>timing.delay>0))
 for(const {frames,timing} of tracks){
  assert.equal(timing.fill,'both','hide the star during its delay and until cleanup')
  assert.equal(frames[0].opacity,0)
  assert.ok(frames[1].offset>0&&frames[1].opacity===0,'stay invisible while leaving the center')
  assert.ok(frames.some(frame=>frame.opacity>0),'keep the outward shimmer')
  assert.equal(frames.at(-1).opacity,0)
 }
}
// Phone toolbars can repeatedly resize the viewport without changing
// either spread. A later rotation must still settle the deal exactly once.
{
 const window=new EventTarget(),document=Object.assign(new EventTarget(),{hidden:false})
 const watch=vm.runInNewContext(part('function watchDeal','async function riffle')+'\nwatchDeal',{window,document})
 const area={clientWidth:333}
 let finishes=0
 const animations=[{finish(){finishes++}}]
 const stop=watch(area,333.4,animations)
 for(const height of [790,814,844,823,790]){
  window.innerHeight=height
  window.dispatchEvent(new Event('resize'))
 }
 document.dispatchEvent(new Event('visibilitychange'))
 assert.equal(finishes,0,'toolbar movement must not finish a shuffle')
 area.clientWidth=500
 window.dispatchEvent(new Event('resize'))
 window.dispatchEvent(new Event('resize'))
 assert.equal(finishes,1,'a real layout change still settles once')
 stop()
 const cleanup=watch(area,500,animations)
 cleanup()
 document.hidden=true
 document.dispatchEvent(new Event('visibilitychange'))
 assert.equal(finishes,1,'completed deals release their listeners')
 watch(area,500,animations)
 document.dispatchEvent(new Event('visibilitychange'))
 assert.equal(finishes,2,'leaving the page settles an active deal')
}
console.log('Mobile toolbar resizes, later rotation, hidden page and shuffle cleanup passed.')
// Run the real shuffle against independently controlled artwork and animation clocks.
{
 const timers=new Set(),animations=[],placed=[],errors=[],busy=new Set()
 const make=()=>({
  classList:{add(){},remove(){}},style:{removeProperty(){}},append(){},remove(){},
  getBoundingClientRect:()=>({width:600,height:480}),getAnimations:()=>[],querySelector:make,
  setAttribute:key=>busy.add(key),removeAttribute:key=>busy.delete(key),
  animate(frames,{duration}){
   const {promise,resolve}=Promise.withResolvers()
   const track={duration,finished:promise,finish:resolve,cancel:resolve}
   animations.push(track)
   return track
  }
 })
 const ctx={
  document:new EventTarget(),window:new EventTarget(),library:{},readingBox:{},pendingDraw:null,
  make,$:()=>make(),$$:()=>[],handles:[make(),make(),make()],getComputedStyle:()=>({width:'200px',getPropertyValue:()=>0}),
  display:[1,2,3],cards,dealing:false,motion:()=>true,endOpening(){},say(){},burst(){},rememberWelcome(){},
  loadArt:id=>({id,ready:false,promise:new Promise(()=>{})}),
  put(el,id,face){assert.ok(face.ready);assert.equal(face.id,id);placed.push(id)},
  cardError:()=>errors.push('retry'),
  setTimeout(fn){timers.add(fn);return fn},clearTimeout:fn=>timers.delete(fn)
 }
 const deal=vm.runInNewContext(
  part('const spring=','const byId=')+part('const welcomePool=','function lastWelcome')
  +part('let upcoming=null','function takeArt(')+part('const turnTime=','function settle(')
  +part('const glide=','function endOpening(')+part('function faces(',"$('#redeal').onclick")
  +'\n({riffle,primeWelcome})',ctx)
 const tick=()=>new Promise(resolve=>setImmediate(resolve))
 const first=deal.primeWelcome()
 first[0].ready=first[2].ready=true
 let spare
 ctx.loadArt=id=>(spare={id,ready:true,promise:Promise.resolve(true)})
 const attempt=deal.riffle(true)
 assert.ok(animations.length,'motion must start while the center image is still pending')
 const tracks=animations.length,chosen=spare.id
 await deal.riffle(true)
 assert.equal(animations.length,tracks,'a second click must not start another packet')
 assert.deepEqual(placed,[])
 const backs=animations.at(-1)
 assert.ok(backs.duration>435&&backs.duration<1928)
 backs.finish()
 await tick()
 assert.deepEqual(new Set(placed),new Set([first[0].id,chosen,first[2].id]))
 assert.equal(new Set([...placed,1,2,3]).size,6)
 first[1].ready=true
 animations.splice(0).forEach(track=>track.finish())
 await attempt
 assert.equal(placed.length,3,'a late face must not overwrite the revealed cards')
 assert.equal(busy.size+timers.size,0)
 // Failed artwork leaves the existing spread intact. Lost finish events still release the button.
 ctx.loadArt=id=>({id,ready:false,failed:true,promise:Promise.resolve(false)})
 for(const face of deal.primeWelcome()){face.ready=false;face.failed=true}
 const failed=deal.riffle(true)
 animations.splice(0).forEach(track=>track.finish())
 await failed
 assert.deepEqual(errors,['retry'])
 assert.equal(placed.length,3)
 ctx.loadArt=id=>({id,ready:true,promise:Promise.resolve(true)})
 ctx.handles.forEach(el=>el.querySelector=selector=>selector==='img'?{naturalWidth:600}:make())
 const retry=deal.riffle(true)
 assert.ok(busy.has('aria-busy'))
 ctx.loadArt=id=>({id,ready:false,promise:new Promise(()=>{})})
 for(let i=0;i<2;i++){
  for(const expire of timers)expire()
  await tick()
 }
 await retry
 assert.equal(placed.length,6)
 assert.equal(ctx.dealing,false)
 assert.equal(busy.size+timers.size,0)
 // A second click just after the reveal can beat all three network responses.
 const rapid=deal.riffle(true)
 animations.splice(0).forEach(track=>track.finish())
 await rapid
 assert.equal(placed.length,9)
 assert.equal(new Set(placed.slice(3)).size,6,'each repeated shuffle still shows three different cards')
 assert.deepEqual(errors,['retry'])
}
console.log('Immediate shuffles, slow replacement, late images, duplicate clicks, failure, retry and animation deadlines passed.')
// Check each real in-page destination, including the separate deck dialog.
const anchors=[...body.matchAll(/<a [^>]*href="#([^"]+)"/g)].map(m=>m[1])
for(const id of new Set(anchors)){
 const kind=id==='library'?'dialog':'section'
 assert.equal(body.match(new RegExp('<'+kind+' [^>]*id="'+id+'"','g'))?.length,1,id)
}
assert.match(body,/\.voice a::after\{content:none\}/)
assert.match(body,/html\[data-motion=off\]\{scroll-behavior:auto\}/)
{
 let next,progress=0,finished=0
 const classes=new Set()
 const root={scrollHeight:5000,clientHeight:900,classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},style:{setProperty(){},removeProperty(){}}}
 const viewport=Object.assign(new EventTarget(),{scrollY:0,scrollTo({top}){this.scrollY=top}})
 const section={getBoundingClientRect:()=>({top:4400-viewport.scrollY}),scrollIntoView(){finished++;viewport.scrollY=4100}}
 const glide=vm.runInNewContext(part('let stopGlide',"document.addEventListener('click'")+'\nglideTo',{
  document:{documentElement:root},window:viewport,AbortController,performance:{now:()=>0},
  requestAnimationFrame:fn=>{next=fn},cancelAnimationFrame:()=>{next=null},
  getComputedStyle:()=>({animationName:'anchor-glide',getPropertyValue:()=>String(progress)})
 })
 glide(section)
 progress=.5;next(400)
 assert.equal(viewport.scrollY,2050)
 viewport.dispatchEvent(new Event('wheel'))
 assert.equal(next,null)
 assert.equal(finished,0)
 assert.equal(classes.size,0)
 glide(section)
 progress=1;next(800)
 assert.equal(finished,1)
 assert.equal(viewport.scrollY,4100)
 assert.equal(classes.size,0)
 glide(section)
 assert.equal(next,null)
}
console.log('Anchor targets, single preparation rule, scroll limits, interruption and cleanup passed.')
const welcome=vm.runInNewContext(
 part('const spring=','const byId=')+part('const welcomePool=','function lastWelcome')
 +part('function topReveal','function settle')+'\n({welcomeTrio,topReveal})')
let previous=[]
for(let i=0;i<250;i++){
 const next=welcome.welcomeTrio(previous)
 assert.equal(new Set(next).size,3)
 assert.ok(next.every(id=>cards[id]&&!previous.includes(id)&&![12,13,15,16].includes(id)))
 previous=next
}
for(const [start,back] of [[0,-180],[.8,180]]){
 const frames=welcome.topReveal(start,back)
 assert.equal(frames[0].offset,start)
 assert.equal(frames.at(-1).offset,1)
 assert.ok(frames.every((f,i)=>!i||f.offset>frames[i-1].offset))
 assert.ok(frames[0].transform.endsWith('rotateY('+back+'deg)'))
 assert.ok(frames.at(-1).transform.endsWith('rotateY('+(back+180)+'deg)'))
}
// Resolve requests out of order, including after a close, a new pick and a retry.
const plateUpdates=[],errors=[],waiting=[]
const button={setAttribute(){this.busy=true},removeAttribute(){this.busy=false},closest(){return null}}
const envView={
 library:{open:true,querySelector:()=>null},readingBox:{open:true},isViewing:true,
 filtered:[0,1,2,3],now:0,dealing:false,flight:null,redraw:null,bag:[],
 $:()=>button,$$:()=>[],window:{addEventListener(){}},document:{addEventListener(){}},
 reading:id=>plateUpdates.push(id),cardError:()=>errors.push('error'),primeDraw(){},draw:()=>7,
 warm(id){
  const entry={ready:false}
  entry.promise=new Promise(resolve=>waiting.push(ok=>{entry.ready=ok;resolve(ok)}))
  return entry
 }
}
const actions=vm.runInNewContext(part('let pendingView=',"$('#next').onclick")
 +part('let pendingDraw=','function primeDraw')+part('async function drawReady',"$('#another').onclick")
 +'\n({step,cancelView,drawReady,cancelDraw})',envView)
const first=actions.step(1),second=actions.step(1)
assert.deepEqual(plateUpdates,[])
waiting.pop()(true);await second
waiting.pop()(true);await first
assert.deepEqual(plateUpdates,[2])
const closed=actions.step(-1)
actions.cancelView()
waiting.pop()(true);await closed
assert.deepEqual(plateUpdates,[2])
envView.library.open=envView.readingBox.open=false
const pending=actions.drawReady(button)
await actions.drawReady(button)
assert.equal(waiting.length,1)
actions.cancelDraw()
assert.equal(button.busy,false)
waiting.pop()(false);await pending
assert.deepEqual(errors,[])
const slot={dataset:{card:'29'},classList:{contains:()=>false}}
const failed=actions.drawReady(button,slot)
waiting.pop()(false);await failed
assert.equal(errors.length,1)
const retry=actions.drawReady(button,slot)
waiting.pop()(true);await retry
assert.deepEqual(plateUpdates,[2,29])
assert.equal(button.busy,false)
console.log('Hero rotations, flip endpoints, rapid paging, interrupted and duplicate draws, image failure and retry passed.')
// Exercise the actual layout functions in the shipped page, including a tab refresh.
const layoutScript=script.slice(script.indexOf('const pile='),script.indexOf('const byId='))
 +script.slice(script.indexOf('const spreadKey='),script.indexOf('let fanned='))
 +`\n({spreadAt,reseedFan})`
const storage=new Map(), slots=Array.from({length:13},()=>({dataset:{}}))
const loadLayout=(sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)})=>
 vm.runInNewContext(layoutScript,{all:Array.from({length:84},(_,i)=>i),sessionStorage,fan:{querySelectorAll:()=>slots}})
const readHand=(layout,n=13)=>Array.from({length:n},(_,i)=>layout.spreadAt(i,n))
const layout=loadLayout()
for(let i=0;i<100;i++){
 const original=readHand(layout)
 assert.equal(new Set(original).size,13)
 assert.deepEqual(readHand(layout,7),original.filter((_,k)=>k%2===0))
 assert.deepEqual(readHand(loadLayout()),original)
 layout.reseedFan()
 assert.ok(original.every((id,k)=>slots[k].dataset.card!==id))
 assert.deepEqual(slots.map(s=>s.dataset.card),readHand(layout))
}
const privateTab=loadLayout({getItem(){throw Error()},setItem(){throw Error()}})
const fixed=readHand(privateTab)
assert.deepEqual(readHand(privateTab),fixed)
privateTab.reseedFan()
assert.notDeepEqual(readHand(privateTab),fixed)
console.log('Spread stays fixed on redraw, resize and reload. All positions change on shuffle.')
assert.doesNotMatch(body,/--roses|spray-top|spray-foot|sessions\.webp|data-spread=|data-session-card|class="moons"|--gilt:|--cloth:/)
const sessions=Array.from(body.matchAll(/<article class="service">([\s\S]*?)<\/article>/g),m=>m[1])
assert.equal(sessions.length,3)
for(const [i,session] of sessions.entries()){
 assert.doesNotMatch(session,/<img\b/)
 const [,type,name]=session.match(/<h3 class="lettering (ink-\w+)">([^<]+)<\/h3>/)
 assert.equal(name,['Pathfinding Tarot','Birth Chart Insights','TarotScope'][i])
 assert.ok(body.includes('.'+type+'{'),name)
 assert.ok(session.includes('datetime="PT'+[45,45,60][i]+'M"'))
 assert.ok(session.includes('href="#booking" class="bare" data-session="'+i+'"'))
}
const {eventAtScroll,eventOrbit}=vm.runInNewContext(part('function eventAtScroll','let frontEvent=')+'\n({eventAtScroll,eventOrbit})')
// Exercise the live scroll handler across successive frames, including
// reversals before the entrance has finished and jumps past the section.
function scrollCarousel(viewport,inset,height){
 let top,position
 const sync=vm.runInNewContext(part('let eventMinTop=','function queueEventArt')+'\nsyncEventArt',{
  innerHeight:viewport,events:[],eventFrame:0,hoverEvent:-1,orbitDemo:null,motion:()=>true,
  eventSection:{getBoundingClientRect:()=>({top,bottom:top+inset+height+360})},
  eventStage:{getBoundingClientRect:()=>({top:top+inset,bottom:top+inset+height})},
  eventAtScroll,eventArt:value=>{position=value}
 })
 return y=>{top=y;sync(0);return position}
}
for(const [viewport,inset,height] of [[900,204,444],[720,190,396],[1024,182,256],[844,111,222],[568,105,169],[638,157,332],[390,124,260]]){
 const span=Math.max(200,viewport*.44)
 const frame=top=>eventAtScroll(top,viewport,{top:top+inset,bottom:top+inset+height})
 const enter=viewport-inset,exit=-inset-height
 const start=Math.min(viewport/2,enter*.6)
 assert.equal(frame(enter),0)
 assert.equal(frame(start),0)
 assert.ok(frame(start-1)>0&&frame(start-1)<.0001,'ease gently from rest')
 let last=0
 for(let top=Math.ceil(start)-1;top>=exit;top--){
  const current=frame(top)
  assert.ok(current>last&&current-last<2/span,'smooth downward travel')
  if(top<=0)assert.ok(Math.abs(current-(1-top/span))<1e-8,'preserve exit speed')
  last=current
 }
 assert.ok(Math.abs(frame(-1)-frame(0)-(frame(0)-frame(1)))<.0001,'match speed at the anchor')
 assert.ok(frame(exit)>frame(exit+1),'still turning with one pixel left')
 assert.equal(frame(exit-100),frame(exit))
 assert.equal(frame(enter+100),frame(enter))
 for(const top of [-.5,0,.5])assert.equal(frame(top),1)
 const scroll=scrollCarousel(viewport,inset,height)
 for(let top=enter;top>=exit;top--)assert.equal(scroll(top),frame(top),'downward timing stays intact')
 for(let top=exit;top<enter;top++)assert.ok(Math.abs(scroll(top)-(1-top/span))<1e-8,'turn through the final pixel going up')
 assert.equal(scroll(enter),0,'reset only after leaving the screen')
 for(const pivot of [(start+enter)/2,start*.4]){
  const pose=scroll(pivot)
  assert.equal(pose,frame(pivot))
  const back=scroll(pivot+17)
  assert.ok(Math.abs(back-pose+17/span)<1e-8,'turn back from the current pose')
  const edge=scroll(enter-1)
  assert.ok(edge<back,'even a partial return keeps turning until the edge')
  assert.equal(scroll(enter-1),edge,'stationary scroll is stable')
  assert.equal(scroll(pivot+17),back,'same return path on direction change')
  assert.equal(scroll(pivot),pose)
  assert.equal(scroll(pivot-1),frame(pivot-1),'rejoin entrance without a jump')
  scroll(viewport+1)
  assert.equal(scroll(enter-1),0,'fresh entrance after jumping above the section')
 }
 scroll(exit-500)
 assert.ok(scroll(enter-1)<0,'scrolling up from below the section skips the pause')
}
// With very little vertical room the first turn can finish past the anchor.
{
 const frame=top=>eventAtScroll(top,320,{top:top+245,bottom:top+745})
 assert.equal(frame(60),0)
 assert.ok(frame(0)>0&&frame(0)<1)
 for(let top=45;top>-745;top--)assert.ok(frame(top-1)>frame(top)&&frame(top-1)-frame(top)<.01)
}
console.log('Events ease in on the way down and rotate through both exits, including partial reversals.')
assert.match(body,/\.e-stack img\{grid-area:.*scale\(var\(--scale,1\)\)/)
// Sample the whole path in either direction. Layers may trade places only
// when the two rotated card silhouettes no longer overlap horizontally.
const radius=angle=>50*Math.cos(angle*Math.PI/180)+85*Math.abs(Math.sin(angle*Math.PI/180))
const orbitStudy=readFileSync('content/orbits.html','utf8')
const curves=vm.runInNewContext(orbitStudy.slice(orbitStudy.indexOf('const curves='),orbitStudy.indexOf('controls.orbit='))+'\ncurves')
for(const path of ['carousel','halo','eight']){
 let previous
 for(let n=0;n<=3000;n++){
  const cards=eventOrbit(n/1000,curves[path])
  assert.ok(cards.flat().every(Number.isFinite))
  if(n%1000===0)assert.equal(cards[n/1000%3][3],2000)
  cards.forEach(([x,y,a,z,s],k)=>{
   if(previous)assert.ok(Math.hypot(x-previous[k][0],y-previous[k][1])<.2)
   for(let j=0;j<k;j++){
    const [otherX,,otherAngle,otherZ,scale]=cards[j]
    if(z===otherZ||previous&&(z-otherZ)*(previous[k][3]-previous[j][3])<0){
     assert.ok(Math.abs(otherX-x)>radius(a)*s+radius(otherAngle)*scale,path+' layer change')
    }
   }
  })
  previous=cards
 }
}
console.log('The carousel and both study alternatives swap layers only when clear.')
// Exercise real hover and release frames. Interpolating card coordinates
// independently would pull them off the ellipse or change their size.
for(const animated of [true,false]){
 const events=Array.from({length:3},()=>({classList:{toggle(){}}}))
 const stack={children:events.map(()=>({style:{}}))}
 const frame=vm.runInNewContext(part('function eventAtScroll','let eventMinTop=')+
  '\n(...args)=>{eventArt(...args);return {phase,frontEvent,displayedOrbit}}',
  {events,stack,$:()=>null,motion:()=>animated,queueEventArt(){}})
 const sample=(position,index,time)=>{
  const {phase,frontEvent,displayedOrbit}=frame(position,index,time)
  assert.equal(frontEvent,index<0?(Math.round(position)%3+3)%3:index)
  displayedOrbit.forEach(([x,y,angle,depth,s],k)=>{
   const theta=(k-phase)*2*Math.PI/3
   const expected=[69*Math.sin(theta),12*Math.cos(theta)-3,9*Math.sin(theta),Math.round(1000*(1+Math.cos(theta))),.835+.155*Math.cos(theta)]
   assert.ok([x,y,angle,depth,s].every((v,j)=>Math.abs(v-expected[j])<1e-8))
   assert.ok(stack.children[k].style.cssText.includes('--scale:'+s))
  })
  return phase
 }
 const delta=(from,to)=>to-from-3*Math.round((to-from)/3)
 let last=sample(0,-1,0)
 for(let t=0;t<=3000;t+=10){
  const index=t<200?-1:t<1000?2:t<1240?1:t<1440?0:t<2200?1:-1
  const position=t<2200?0:(t-2200)/800*1.8
  const phase=sample(position,index,t)
  if(animated){
   assert.ok(Math.abs(delta(last,phase))<.06,'continuous even during rapid retargeting')
   if(t>200&&t<900)assert.ok(delta(last,phase)<=1e-8,'short way from Group classes to Weddings')
  }else assert.equal(phase,index<0?position:index)
  if(t===950)assert.equal(phase,2)
  if(t===2190)assert.equal(phase,1)
  last=phase
 }
 assert.equal(last,1.8)
 assert.equal(sample(.3,-1,3100),.3)
 sample(-.9,-1,3200)
 sample(3.2,-1,3300)
}
console.log('Full visible scroll range, shortest hover arcs, interrupted turns, release during scroll and motion off passed.')
for(const file of ['angela.jpg',...Object.keys(marks),...Array.from({length:85},(_,i)=>'cards/'+(i-1)+'.webp')]){
 const original=readFileSync('content/'+file)
 for(const prefix of [url,...variants.map(({folder})=>url+folder+'/')]){
  const asset=await visit(prefix+file)
  assert.equal(asset.status,200)
  if(marks[file])assert.equal(asset.headers.get('content-type'),marks[file])
  assert.deepEqual(Buffer.from(await asset.arrayBuffer()),original)
 }
}
const data={requestId:'a'.repeat(32),name:'QA',email:'local@example.invalid',interest:'Wedding or party',message:'Local test'}
const submit=(msg,settings)=>visit(url+'api/inquiries',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(msg)},settings)
assert.equal((await submit(data)).status,201)
assert.equal((await submit(data)).status,201)
assert.equal((await submit({...data,message:'new'})).status,422)
assert.equal((await submit({...data,name:''})).status,422)
assert.equal((await submit(data,{...env,DB:null})).status,503)
assert.equal(db.prepare("SELECT count(*) AS n from preview_inquiries WHERE delivery='preview'").get().n,1)
for(const {folder,id} of variants){
 const booking=await visit(url+folder+'/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({...data,requestId:id.repeat(32)})})
 assert.equal(booking.status,201)
 assert.equal((await booking.json()).preview,true)
}
assert.equal(db.prepare("SELECT count(*) AS n from preview_inquiries WHERE delivery='preview'").get().n,1+variants.length)
console.log('Access, link normalization, 90 assets, session titles and booking links, script, noindex, DB save, duplicates and offline mode passed.')
