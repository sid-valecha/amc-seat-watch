import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
const base='https://api.amctheatres.com'
async function get(path){
  const url=new URL(path,base)
  if(url.origin!==base) throw Error('Unexpected AMC pagination origin')
  const res=await fetch(url,{headers:{'X-AMC-Vendor-Key':process.env.AMC_VENDOR_KEY},redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!res.ok) throw Error('AMC returned HTTP '+res.status)
  return res.json()
}
async function list(path,type){
  const rows=[], seen=new Set()
  while(path){
    if(seen.has(path)||seen.size>=100) throw Error('Invalid pagination')
    seen.add(path)
    const data=await get(path)
    const items=data._embedded?.[type]
    if(!Array.isArray(items)) throw Error('Unexpected AMC response for '+type)
    rows.push(...items)
    path=data._links?.next?.href
  }
  return rows
}
export function matches(s,now=Date.now()){
  const title=s.movieName||s.sortableTitleName||s.movieTitle||''
  const labels=[title,...(s.attributes||[]).map(a=>a.name||a)].join(' ')
  return /\bdune\s*[:–-]?\s*(?:part\s*)?(?:three|3|iii)\b/i.test(title)
    && /70\s*mm/i.test(labels) && /imax/i.test(labels)
    && Date.parse(s.showDateTimeUtc)>now && s.isSoldOut===false
    && !s.isCanceled && s.isOnSale!==false && s.isAvailableForPurchase!==false
    && /^https:\/\/(?:www\.)?amctheatres\.com\//i.test(s.purchaseUrl||s.mobilePurchaseUrl||'')
}
export function changes(rows,previous,now){
  const open=rows.filter(s=>matches(s,now)).map(s=>({
    time:new Date(s.showDateTimeUtc).toLocaleString('en-US',{timeZone:'America/Los_Angeles'}),
    url:s.purchaseUrl||s.mobilePurchaseUrl
  }))
  return {open,alerts:open.filter(s=>!previous.includes(s.url))}
}
async function run(){
  if(existsSync('.env')) process.loadEnvFile('.env')
  if(!process.env.AMC_VENDOR_KEY) throw Error('AMC_VENDOR_KEY missing. Use public listings.')
  const theatre=(await list('/v2/theatres?page-size=100','theatres')).find(t=>/\bmetreon 16\b/i.test(t.name))
  if(!theatre?.id) throw Error('Metreon not found')
  const rows=[]
  const date=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',month:'2-digit',day:'2-digit',year:'numeric'})
  for(let i=0;i<7;i++){
    const day=date.format(Date.now()+86400000*i).replaceAll('/','-')
    rows.push(...await list('/v2/theatres/'+theatre.id+'/showtimes/'+day+'?page-size=100','showtimes'))
  }
  const state='.open.json'
  const result=changes(rows,existsSync(state)?JSON.parse(readFileSync(state,'utf8')):[])
  writeFileSync(state+'.tmp',JSON.stringify(result.open.map(s=>s.url)))
  renameSync(state+'.tmp',state)
  console.log(JSON.stringify({checked:rows.length,...result},null,2))
}
if(import.meta.main) run().catch(e=>{console.error(e.message);process.exitCode=1})
