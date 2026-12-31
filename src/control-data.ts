import { available, branches, day, id, money, movement, round, stockFor, type Data } from './operations-data'
import { activeRecall, financeTotals, type ModuleData, type Recall, type Sale } from './store-modules-data'

export const controlPages=['analytics','assistant','branches','settings'] as const
export type ControlPage=typeof controlPages[number]
export const controlLabels=['Analytics','AI assistant','Branches','Settings']
export const periodOptions=['Today','Last 7 days','Last 30 days']
export const periodLengths=[1,7,30]
export const periodFor=(i:number)=>({from:day(1-periodLengths[i]),to:day(),length:periodLengths[i]})
export type Period=ReturnType<typeof periodFor>
export const controlRole=(role:number)=>['Cashier','Store manager','Owner'][role]
export const stockSnapshot=(d:Data,b:number)=>d.products.reduce((a,p)=>{
  const s=stockFor(d,b,p.id)
  return {on:round(a.on+s.on),reserved:round(a.reserved+s.reserved),ready:round(a.ready+available(s)),damaged:round(a.damaged+s.damaged)}
},{on:0,reserved:0,ready:0,damaged:0})
export const salesProduct=(line:Sale['lines'][number],d:Data)=>d.products.find(p=>p.id===line.product)??d.products.find(p=>p.en===line.name)
export function stockCandidates(d:Data,sales:Sale[],branch:number) {
  if(!sales.length)return []
  const sold=new Set(sales.flatMap(s=>s.lines.map(l=>salesProduct(l,d)?.id)))
  return d.products.filter(p=>p.active&&!sold.has(p.id)).map(p=>({p,...stockFor(d,branch,p.id)})).filter(p=>p.on>0).sort((a,b)=>b.on-a.on||a.p.en.localeCompare(b.p.en))
}
export function trend(d:ModuleData,b:number,length:number) {
  const buckets=Math.min(length,4)
  return Array.from({length:buckets},(_,i)=>{
    const start=-length+1+Math.floor(i*length/buckets),end=-length+Math.floor((i+1)*length/buckets)
    const from=day(start),to=day(end),now=financeTotals(d,b,from,to),prior=financeTotals(d,b,day(start-length),day(end-length))
    return {label:`${from.slice(5)}${from===to?'':`–${to.slice(5)}`}`,detail:`${from} to ${to}`,current:now.gross,previous:prior.gross,net:now.net,margin:now.margin}
  })
}
export function forecast(d:ModuleData,b:number,p:Period) {
  const {sales,gross}=financeTotals(d,b,p.from,p.to)
  const days=new Set(sales.map(s=>s.day)).size
  return {supported:days>=3,days,receipts:sales.length,gross,daily:round(gross/p.length),next:round(gross*7/p.length),confidence:days>=7?'Moderate':'Low'}
}
export const exampleQuestions=['How were sales and margin?','Which products might be dead stock?','What is the next 7-day sales forecast?']
export type Answer={title:string;detail:string;source:string;confidence:string;recommendation?:string}
export function answerQuestion(question:string,d:ModuleData,ops:Data,b:number,p:Period):Answer {
  const q=question.toLowerCase(), sales=financeTotals(d,b,p.from,p.to), picks=stockCandidates(ops,sales.sales,b), f=forecast(d,b,p)
  const unknown=(detail:string,source='POS sales and Finance ledger'):Answer=>({title:'Not enough data',detail,source,confidence:'Insufficient'})
  if(/\b(forecast|predict|projection|next week)\b/.test(q)){
    if(!f.supported)return unknown(`The period has receipts on ${f.days} distinct days. The demo forecast needs at least 3.`)
    return {title:`Next 7 days: ${money(f.next)} projected gross sales`,detail:`Uses the average over all ${p.length} calendar days, including days with zero receipts. It does not model seasonality.`,source:`Finance · ${money(f.gross)} gross across ${f.receipts} confirmed receipts on ${f.days} active days`,confidence:f.confidence,recommendation:'Review the forecast alongside the next store order before changing purchasing.'}
  }
  if(/\b(dead stock|slow moving|unsold|stock candidates)\b/.test(q)){
    if(!sales.sales.length)return unknown('No confirmed receipts in this period. A lack of observations is not evidence of dead stock.','POS receipts and live Inventory')
    if(!picks.length)return {title:'No dead-stock candidates',detail:'Every active item with on-hand stock has a recorded sale in this period.',source:`Inventory snapshot compared with ${sales.sales.length} POS receipts`,confidence:'Limited to recorded receipts'}
    const top=picks[0]
    return {title:`${picks.length} products to review`,detail:`${top.p.en} has ${top.on} packs on hand and no receipt line in this period. This is a review candidate, not confirmed dead stock.`,source:`Live Inventory · ${top.p.sku} · ${top.on} on hand · ${sales.sales.length} POS receipts checked`,confidence:'Low · sample coverage',recommendation:`Review ${top.p.en} (${top.p.sku}) at the next stock count.`}
  }
  if(/\b(sales|margin|revenue|discounts|refunds)\b/.test(q)){
    if(!sales.sales.length&&!sales.refunds.length)return unknown('No confirmed receipts or recorded refunds fall within this branch and period.')
    return {title:`${money(sales.net)} net sales · ${money(sales.margin)} estimated margin`,detail:'Excludes GST. Estimated margin is net sales less demo product costs.',source:`Finance · ${sales.sales.length} receipts · Gross ${money(sales.gross)} · Discounts ${money(sales.discounts)} · Refunds ${money(sales.refundNet)} · Cost ${money(sales.costs)}`,confidence:'High for ledger totals; estimated costs',recommendation:'Review the period totals with the team before closing the branch report.'}
  }
  return unknown('The demo only answers questions about sales, margin, dead stock and short-term sales forecasts. Try one of the examples.','Available sources: POS, Finance and Inventory')
}

export type Decision={id:string;branch:number;day:string;period:string;question:string;note:string;status:'Approved'|'Dismissed'}
export type ControlState={decisions:Decision[];scanner:string;notifications:{inventory:boolean;orders:boolean;summary:boolean};tenders:string[];invoiceFooter:string}
export const tenderSettings=['Cash','UPI','Card','Split','Credit']
export const initialControl=():ControlState=>({decisions:[],scanner:'Keyboard wedge',notifications:{inventory:true,orders:true,summary:false},tenders:tenderSettings,invoiceFooter:''})

export function transferLimit(d:Data,recalls:Recall[],lotId:string,to:number) {
  const lot=d.batches.find(x=>x.id===lotId)
  if(!lot||!branches[to]||lot.branch===to||!d.products.some(p=>p.active&&p.id===lot.product)||lot.expiry&&lot.expiry<day())return 0
  if(activeRecall(recalls,lot.branch,lot.product,lot.code)||activeRecall(recalls,to,lot.product,lot.code))return 0
  return Math.max(0,Math.min(lot.qty,available(stockFor(d,lot.branch,lot.product))))
}
export function moveLot(d:Data,recalls:Recall[],lotId:string,to:number,qty:number,reason:string,actor:string):Data|null {
  const lot=d.batches.find(x=>x.id===lotId)
  if(!lot||!Number.isFinite(qty)||qty<=0||qty>transferLimit(d,recalls,lotId,to)||!reason.trim())return null
  const ref=`${id('TR')} · ${branches[lot.branch]} → ${branches[to]} · ${lot.code} · ${reason.trim()}`
  const next=movement(movement(d,lot.branch,lot.product,'Transfer stock',-qty,0,ref,actor),to,lot.product,'Transfer in',qty,0,ref,actor)
  return {...next,batches:[...next.batches.map(x=>x.id===lotId?{...x,qty:round(x.qty-qty)}:x),{...lot,id:id('BT'),branch:to,qty}]}
}
