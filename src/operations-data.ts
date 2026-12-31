export type Product = {id:string; en:string; ta:string; sku:string; barcode:string; category:string; unit:string; pack:string; brand:string; hsn:string; mrp:number; price:number; gst:number; art?:number; image?:string; active:boolean; group:string; history:{at:number; mrp:number; price:number}[]}
export type Stock = {on:number; reserved:number; damaged:number; updated:number}
export type Batch = {id:string; product:string; branch:number; code:string; expiry:string; qty:number}
export type Movement = {id:string; product:string; branch:number; kind:string; delta:number; reason:string; at:number; actor:string}
export type Line = {product:string; qty:number; cost:number; tax:number}
export type SupplierUpdate={status:'Acknowledged'|'Packing'|'Dispatched'|'Declined';at:number;note:string;reference?:string}
export type Order = {id:string; branch:number; supplier:string; lines:Line[]; stage:'Requisition'|'Converted'|'Pending approval'|'Approved'|'Part received'|'Received'|'Cancelled'; at:number; due:string; notes:string; freight:number; discount:number; source?:string; convertedTo?:string; supplierReleased?:boolean; supplierUpdate?:SupplierUpdate; supplierInvoice?:{ref:string;amount:number}}
export type Arrival = {product:string; received:number; damage:number; batch:string; expiry:string}
export type Receipt = {id:string; order:string; lines:Arrival[]; expected:Line[]; final:boolean; stage:'Manager review'|'Posted'; at:number; note:string; invoice?:{ref:string; amount:number; matched:boolean}}
export type Return = {id:string; order:string; product:string; qty:number; note:string; amount:number; at:number}
export type Data = {products:Product[]; stock:Record<string,Stock>; batches:Batch[]; moves:Movement[]; orders:Order[]; receipts:Receipt[]; returns:Return[]}
export const branches = ['T. Nagar, Chennai','Anna Nagar, Chennai','RS Puram, Coimbatore']
export const categories = ['Grocery','Dairy','Produce','Snacks','Beverages','Household']
export const suppliers = [
  {id:'SR-101',name:'Kaveri Agro Traders',mark:'KA',place:'Thanjavur',contact:'R. Sivakumar',phone:'+91 44246 01021',email:'orders@kaveri.example',terms:'Net 30',lead:3,onTime:96,quality:98,cats:['Grocery','Snacks'],factor:.78,docs:['GST registration','FSSAI licence']},
  {id:'SR-102',name:'Aavin Chennai Distribution',mark:'AC',place:'Ambattur, Chennai',contact:'P. Janani',phone:'+91 44246 01022',email:'orders@aavin.example',terms:'Net 15',lead:1,onTime:98,quality:99,cats:['Dairy','Beverages'],factor:.82,docs:['GST registration','Cold-chain declaration']},
  {id:'SR-103',name:'Koyambedu Fresh Co-op',mark:'KF',place:'Koyambedu, Chennai',contact:'S. Selvam',phone:'+91 44246 01023',email:'orders@koyambedu.example',terms:'Net 7',lead:2,onTime:91,quality:94,cats:['Produce','Beverages'],factor:.72,docs:['GST registration']},
  {id:'SR-104',name:'Southern Retail Distributors',mark:'SD',place:'Coimbatore',contact:'N. Priya',phone:'+91 42246 01024',email:'orders@southern.example',terms:'Net 45',lead:5,onTime:94,quality:97,cats:categories,factor:.81,docs:['GST registration','Trade licence']},
]
export const supplierById = (id:string) => suppliers.find(s=>s.id===id)!
export const id = (prefix:string) => `${prefix}-${crypto.randomUUID().slice(0,8).toUpperCase()}`
export const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100
export const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n)
export const date=(n:number)=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium'}).format(n)
export const timestamp=(n:number)=>n?new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short'}).format(n):'No activity yet'
export function day(offset=0) {const d=new Date(); d.setDate(d.getDate()+offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
export const stockKey=(branch:number, product:string)=>`${branch}:${product}`
export const stockFor=(d:Data,b:number,p:string)=>d.stock[stockKey(b,p)]??{on:0,reserved:0,damaged:0,updated:0}
export const available=(s:Stock)=>round(s.on-s.reserved)
export const productFor=(d:Data,id:string)=>d.products.find(p=>p.id===id)!
export const goodsValue=(lines:Line[])=>round(lines.reduce((n,l)=>n+l.qty*l.cost*(1+l.tax/100),0))
export const orderTotal=(o:Order)=>round(goodsValue(o.lines)+o.freight-o.discount)
export const outstanding=(d:Data,o:Order,p:string)=>round(Math.max(0,(o.lines.find(l=>l.product===p)?.qty??0)-d.receipts.filter(r=>r.order===o.id&&r.stage==='Posted').reduce((n,r)=>n+(r.lines.find(l=>l.product===p)?.received??0),0)))
export const inTransit=(d:Data,b:number,p:string)=>round(d.orders.filter(o=>o.branch===b&&['Approved','Part received'].includes(o.stage)&&o.supplierUpdate?.status!=='Declined').reduce((n,o)=>n+outstanding(d,o,p),0))
export const quotePrice=(p:Product,supplier:string)=>round(p.price*supplierById(supplier).factor)
export const rates=(p:Product)=>p.category==='Dairy'?10:p.category==='Produce'?8:4
export function reorder(d:Data,b:number,p:Product) {
  const suppliersFor=suppliers.filter(s=>s.cats.includes(p.category))
  const lead=Math.min(...suppliersFor.map(s=>s.lead)), rate=rates(p), safety=8
  const ready=available(stockFor(d,b,p.id)), inbound=inTransit(d,b,p.id)
  return {lead,rate,safety,ready,inbound,threshold:lead*rate+safety,qty:Math.max(0,Math.ceil((lead+5)*rate+safety-ready-inbound))}
}
export const changes=(l:Arrival,expected:number)=>({short:round(Math.max(0,expected-l.received)),excess:round(Math.max(0,l.received-expected)),good:round(l.received-l.damage)})
export function receiptAmount(r:Receipt,o:Order) {
  const lines=r.lines.map(l=>{const original=o.lines.find(p=>p.product===l.product)!;return {...original,qty:changes(l,0).good}})
  const accepted=goodsValue(lines)
  const full=goodsValue(o.lines)
  const discount=full>0?round(o.discount*Math.min(1,accepted/full)):0
  return round(Math.max(0,accepted-discount+(r.final?o.freight:0)))
}
export function movement(d:Data,b:number,p:string,kind:string,delta:number,damage:number,reason:string,actor:string):Data {
  const at=Date.now(), s=stockFor(d,b,p)
  return {...d,stock:{...d.stock,[stockKey(b,p)]:{...s,on:round(s.on+delta),damaged:round(s.damaged+damage),updated:at}},moves:[{id:id('MV'),product:p,branch:b,kind,delta,reason,at,actor},...d.moves]}
}
export function consumeBatches(d:Data,b:number,p:string,qty:number) {
  let left=qty
  const eligible=d.batches.filter(x=>x.branch===b&&x.product===p).sort((a,z)=>(a.expiry||'9999').localeCompare(z.expiry||'9999'))
  const quantities=new Map(eligible.map(x=>{const take=Math.min(left,x.qty);left=round(left-take);return [x.id,round(x.qty-take)]}))
  return d.batches.map(x=>quantities.has(x.id)?{...x,qty:quantities.get(x.id)!}:x)
}
export function postReceipt(d:Data,r:Receipt,actor:string):Data {
  const o=d.orders.find(o=>o.id===r.order)!
  let next=d
  for(const l of r.lines) {
    const good=changes(l,0).good
    if(l.received===0)continue
    next=movement(next,o.branch,l.product,'Goods received',good,l.damage,`${r.id} · ${l.batch}${l.damage?` · ${l.damage} quarantined`:''}`,actor)
    if(good>0)next={...next,batches:[...next.batches,{id:id('BT'),product:l.product,branch:o.branch,code:l.batch,expiry:l.expiry,qty:good}]}
  }
  const posted:Receipt={...r,stage:'Posted'}
  next={...next,receipts:[posted,...next.receipts.filter(x=>x.id!==r.id)]}
  const done=r.final||o.lines.every(l=>outstanding(next,o,l.product)===0)
  return {...next,orders:next.orders.map(x=>x.id===o.id?{...x,stage:done?'Received':'Part received'}:x)}
}

export function seed(base:Omit<Product,'active'|'group'|'history'>[]):Data {
  const products=base.map(p=>({...p,active:true,group:p.id,history:[{at:Date.now()-12*86400000,mrp:p.mrp,price:p.price}]}))
  let d:Data={products,stock:{},batches:[],moves:[],orders:[],receipts:[],returns:[]}
  branches.forEach((_,b)=>products.forEach((p,i)=>{
    const on=[12,15,48,64,86,52,19,37,68][i%9]+b*4, reserved=i%3+2, damaged=i===1?2:0
    d=movement(d,b,p.id,'Opening balance',on,damaged,'Demo opening balance','System')
    d.stock[stockKey(b,p.id)]={on,reserved,damaged,updated:Date.now()-(i+2)*60000}
    d.batches.push({id:`BT-${b}-${i}`,product:p.id,branch:b,code:`OPEN-${100+i}`,expiry:day(i===1?3:i===7?6:60+i),qty:on})
  }))
  if(products[3]&&products[4]){
    d.orders.push({id:'PO-1042',branch:0,supplier:'SR-101',lines:[products[3],products[4]].map((p,i)=>({product:p.id,qty:i?18:24,cost:quotePrice(p,'SR-101'),tax:p.gst})),stage:'Approved',supplierReleased:true,at:Date.now()-86400000,due:day(1),notes:'Morning delivery to receiving bay.',freight:0,discount:0})
  }
  return d
}
