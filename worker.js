// Private review. No mail provider, admin route, public file server or external requests.
const common={
 'Cache-Control':'private, no-store',
 'Referrer-Policy':'no-referrer',
 'X-Robots-Tag':'noindex, nofollow, noarchive, noimageindex, nosnippet',
 'X-Content-Type-Options':'nosniff',
 'Cross-Origin-Resource-Policy':'same-origin',
 'Content-Security-Policy':"default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
}
function answer(payload,status=200,mime='text/plain; charset=utf-8',headers={}){
 return new Response(payload,{status,headers:{...common,'Content-Type':mime,...headers}})
}
const missing=()=>answer('Not found',404)
function json(obj,status=200){return answer(JSON.stringify(obj),status,'application/json; charset=utf-8')}
// Keep the deck, copy, and interactions identical across color previews.
const emeraldPalette={
 '0e192d':'002019', '101c34':'002019', '111d33':'042a22', '223950':'0a3c31',
 '070f21':'001410', '070c1d':'00130e', '03091c':'000e0b', '050818':'000f0c',
 '290af3':'0a3c31', '12045e':'001a14', '0b0928':'001511', '100820':'01120e', '0d0929':'001310'
}
const blackPalette={
 '0e192d':'231d1d', '101c34':'231d1d', '111d33':'231d1d', '223950':'231d1d',
 '070f21':'140f0f', '070c1d':'140e0e', '03091c':'0f0a0a', '050818':'100b0b',
 '290af3':'231d1d', '12045e':'191313', '0b0928':'161010', '100820':'130d0d', '0d0929':'140e0e'
}
const softBlack={palette:blackPalette,portrait:'angela-black.jpg?v=4'}
const themes=new Map([
 ['green',{title:'Deep Emerald',palette:emeraldPalette}],
 ['black',{...softBlack,title:'Soft Black'}],
 ['gold',{...softBlack,title:'Satin Gold',satin:true}],
 ['quiet-gold',{...softBlack,title:'Quiet Gold',satin:true,quiet:true}]
])
function themedPage(theme){
 if(!theme)return homepage
 if(!theme.page){
  const {title,palette,portrait,satin}=theme
  const source=theme.quiet?quietHomepage:homepage
  const start=source.indexOf('<main>')
  const header=source.slice(0,start)
   .replace(/(#|%23)([0-9a-f]{6})(?=(?:[0-9a-f]{2})?\b)/g,
     (match,prefix,hex)=>Object.hasOwn(palette,hex)?prefix+palette[hex]:match)
   .replace(/<title>[^<]*<\/title>/,'<title>'+title+' · Angela Arcana</title>')
  const head=satin?header.replace('</head>',()=>'<style id="satin-gold">'+satinCss+'</style></head>'):header
  const body=source.slice(start)
  theme.page=head+(portrait?body.replace('src="angela.jpg?v=2"','src="'+portrait+'"'):body)
 }
 return theme.page
}
// Embed the study around the real event links so the booking flow is unchanged.
function orbitPage(theme){
 const page=themedPage(theme)
 const section='<section class="dark block" id="events">'
 const start=page.indexOf(section)+section.length
 const end=page.indexOf('</section>',start)
 const demo=orbits.replace('<!--EVENTS-->',()=>page.slice(start,end))
 return page.slice(0,start).replace(/<title>[^<]*<\/title>/,'<title>Orbit study · Angela Arcana</title>')+demo+page.slice(end)
}
// Isolate the four options from the regular preview. Keep the same scene in
// each option so the divider can be compared without the cards moving.
function dividerStudy(theme){
 const page=themedPage(theme)
 const header=page.slice(0,page.indexOf('<a href="#sessions" class="skip">'))
  .replace(/<title>[^<]*<\/title>/,'<title>Divider study · Angela Arcana</title>')
 const start=page.indexOf('<section class="dark block" id="events">')
 const cards=[[3,-27,10,-19],[33,31,3,15],[6,0,-2,-4]].map(([id,x,y,angle])=>
  `<img src="cards/${id}.webp?v=gold1" alt="" width="600" height="1020" style="--x:${x}%;--y:${y}%;--a:${angle}deg">`).join('')
 const events=page.slice(start,page.indexOf('</section>',start)+10)
  .replace('<div class="e-stack"></div>','<div class="e-stack">'+cards+'</div>')
  .replace('<p class="clients">','<p id="marks" class="clients">')
  .replace('<div class="events-list">','<div class="events-list" inert>')
 return header+study.replace('<!--EVENTS-->',()=>events)
}
const topics=new Set(['Pathfinding Tarot Session','Birth Chart Insights','TarotScope Session','Group class','Corporate event','Wedding or party','General inquiry'])
async function record(req,env){
 if(req.method!=='POST')return missing()
 const origin=req.headers.get('Origin')
 if(req.headers.get('Sec-Fetch-Site')==='cross-site'||(origin&&origin!==new URL(req.url).origin&&origin!==reviewOrigin))return missing()
 if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return missing()
 const length=Number(req.headers.get('content-length'))
 if(length>32768||!req.body)return json({error:'Please check the length of your message.'},413)
 const fields=['name','email','interest','message','requestId']
 let body
 try{
  const reader=req.body.getReader()
  let size=0,parts=[]
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.byteLength
   if(size>32768){await reader.cancel();return json({error:'Message is too long.'},413)}
   parts.push(value)
  }
  const bytes=new Uint8Array(size)
  let at=0
  for(const p of parts){bytes.set(p,at);at+=p.byteLength}
  body=JSON.parse(new TextDecoder().decode(bytes))
 }catch{return json({error:'Please check your message.'},400)}
 if(fields.some(k=>typeof body?.[k]!=='string'))return json({error:'Complete each field.'},422)
 const [name,email,interest,message,id]=fields.map(k=>body[k].trim())
 if(!name||name.length>100||/[\x00-\x1f\x7f]/.test(name)||!topics.has(interest)||!/^[0-9a-f]{32}$/.test(id)||!message||message.length>4000||message.includes('\0'))return json({error:'Check your name, service and message.'},422)
 if(email.length>254||!/^[^@<>\s\x00-\x1f]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/.test(email))return json({error:'Please check your email address.'},422)
 try{
  // A retry is accepted only if the original record contains this exact message.
  const result=await env.DB.prepare('INSERT INTO preview_inquiries (id,name,email,interest,message) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET id=excluded.id WHERE name=excluded.name AND email=excluded.email AND interest=excluded.interest AND message=excluded.message RETURNING id').bind(id,name,email,interest,message).first()
  if(!result||result.id!==id)return json({error:'Please try again.'},422)
  return json({saved:true,reference:id,preview:true},201)
 }catch{return json({error:'We couldn’t save your inquiry. Please retry.'},503)}
}
export default {
 async fetch(request,env){
  const {pathname,search}=new URL(request.url)
  const get=request.method==='GET'||request.method==='HEAD'
  if(get&&pathname==='/robots.txt')return answer('User-agent: *\nDisallow: /\n')
  const key=env.PREVIEW_PATH
  if(typeof key!=='string'||!/^[0-9a-f]{48}$/.test(key))return missing()
  const prefix='/'+key+'/'
  if(get&&pathname===prefix.slice(0,-1))return answer(null,302,'text/plain',{Location:prefix})
  if(!pathname.startsWith(prefix))return missing()
  const route=pathname.slice(prefix.length)
  const [folder]=route.split('/',1)
  const theme=themes.get(folder)
  if(get&&theme&&route===folder)return answer(null,302,'text/plain',{Location:prefix+folder+'/'+search})
  const resource=theme?route.slice(folder.length+1):route
  if(resource==='api/inquiries')return record(request,env)
  if(!get)return missing()
  const head=request.method==='HEAD'
  if(resource==='')return answer(head?null:themedPage(theme),200,'text/html; charset=utf-8')
  if(resource==='orbits')return answer(head?null:orbitPage(theme),200,'text/html; charset=utf-8')
  if(resource==='dividers')return answer(head?null:dividerStudy(theme),200,'text/html; charset=utf-8')
  if(!Object.hasOwn(media,resource))return missing()
  const url=media[resource]
  const data=head?null:typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(url):Uint8Array.from(atob(url),c=>c.charCodeAt(0))
  const formats={jpg:'image/jpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml'}
  return answer(data,200,formats[resource.split('.').pop()],{'Cache-Control':'private, max-age=3600'})
 }
}
