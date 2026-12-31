import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button, Card, Dropdown, Input, Modal, MotionList, Page, Segments, Skeleton, Textarea, Toast, inset, softTile } from './UI'
import { type Arrival, type Data, type Line, type Order, type Product, type Receipt, available, branches, categories, changes, consumeBatches, date, day, id, inTransit, money, movement, orderTotal, outstanding, postReceipt, productFor, quotePrice, receiptAmount, reorder, round, stockFor, supplierById, suppliers, timestamp } from './operations-data'
import { activeRecall, type Recall } from './store-modules-data'
import { supplierAccountId, type QuoteRequest } from './portal-data'

export const operationPages = ['products','inventory','purchasing','receiving','suppliers'] as const
export type OperationPage = typeof operationPages[number]
export const operationLabels = ['Products','Inventory','Purchasing','Goods receiving','Suppliers']
const tamilLabels=['பொருட்கள்','சரக்கு','கொள்முதல்','சரக்கு பெறுதல்','வழங்குநர்கள்']
const sections = {
  products:['01','Catalogue management','Manage product records, barcodes, pack variants and selling prices.'],
  inventory:['02','Stock control','Track availability, batches and every stock movement at this branch.'],
  purchasing:['03','Procurement','Turn low-stock recommendations into approved purchase orders.'],
  receiving:['04','Inbound stock','Scan deliveries, resolve discrepancies and match supplier invoices.'],
  suppliers:['05','Supplier management','Review supplier terms, product coverage and outstanding balances.'],
}
const glyphs:Record<string,string> = {
  box:'m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Zm-9 4.5 9 4.5 9-4.5M12 12v9M7.5 5.25l9 4.5', search:'M21 21l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  alert:'M12 8v5m0 3h.01M12 3 2 21h20L12 3Z', check:'m5 12 4 4L19 6', plus:'M12 5v14M5 12h14',
  arrow:'M4 12h16m-6-6 6 6-6 6', scan:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5h5v-5M7 8v8m3-8v8m4-8v8m3-8v8',
  lock:'M6 10h12v11H6V10Zm2 0V7a4 4 0 0 1 8 0v3m-4 4v3',
  truck:'M2 5h12v12H2V5Zm12 5h4l4 4v3h-8m-5 1a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm10 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  doc:'M5 3h10l4 4v14H5V3Zm9 0v5h5M8 12h8m-8 4h8', users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8',
}
function Icon({name,size=18}:{name:string;size?:number}) {return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={glyphs[name]??glyphs.box}/></svg>}
function Pill({children,tone='info'}:{children:ReactNode;tone?:'info'|'warning'|'good'|'error'}) {return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${tone==='good'?'bg-green-100 text-success':tone==='warning'?'bg-amber-100 text-warning':tone==='error'?'bg-red-100 text-error':'bg-lavender text-accent-deep'}`}><Icon name={tone==='good'?'check':tone==='info'?'doc':'alert'} size={13}/>{children}</span>}
function Field({label,children}:{label:string;children:ReactNode}) {return <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold text-copy"><span>{label}</span>{children}</label>}
function Choice({label,value,options,onChange,align}:{label:string;value:string;options:string[];onChange:(v:string)=>void;align?:'left'|'right'}) {return <Dropdown label={label} options={options} selected={Math.max(0,options.indexOf(value))} onChange={i=>onChange(options[i])} align={align}/>}
function Search({label,value,onChange}:{label:string;value:string;onChange:(s:string)=>void}) {return <div className="relative w-full sm:max-w-xs"><span className="pointer-events-none absolute left-3 top-3 text-accent-deep"><Icon name="search"/></span><Input className="pl-10" aria-label={label} placeholder={label} value={value} onChange={e=>onChange(e.target.value)}/></div>}
function State({title,body,action,icon='box'}:{title:string;body:string;action?:ReactNode;icon?:string}) {return <div className="grid justify-items-center gap-2 px-4 py-10 text-center"><div className={`${inset} mb-1 grid size-12 place-items-center rounded-full text-accent-deep`}><Icon name={icon} size={22}/></div><h3 className="text-lg font-extrabold text-navy">{title}</h3><p className="max-w-md text-sm text-copy">{body}</p>{action&&<div className="mt-2">{action}</div>}</div>}
function Table({label,heads,rows,empty,min='min-w-[40rem]'}:{label:string;heads:string[];rows:{key:string; cells:ReactNode[];fresh?:boolean}[];empty?:ReactNode;min?:string}) {
  if(!rows.length)return empty??<State title="Nothing here yet" body="Records will appear here as you work."/>
  return <div className="max-w-full overflow-x-auto rounded-md focus-visible:outline-2" tabIndex={0} role="region" aria-label={label}><table className={`${min} w-full border-separate border-spacing-0 text-left text-sm tabular-nums`}><caption className="sr-only">{label}</caption><thead className={`${inset} text-navy`}><tr>{heads.map((h,i)=><th key={i} scope="col" className="whitespace-nowrap px-3 py-3 font-bold">{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.key} className={`${r.fresh?'neo-row-in':''} odd:bg-surface even:bg-lavender/25 hover:bg-lavender/50`}>{r.cells.map((c,i)=><td key={i} className="border-b border-outline/25 px-3 py-2.5 align-middle text-copy">{c}</td>)}</tr>)}</tbody></table></div>
}
function Section({title,description,action,children,index=1}:{title:string;description?:string;action?:ReactNode;children:ReactNode;index?:number}) {return <Card index={index} className="min-w-0 p-4 sm:p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-navy">{title}</h2>{description&&<p className="mt-1 text-sm text-copy">{description}</p>}</div>{action}</div>{children}</Card>}
function Metrics({values}:{values:{label:string;value:ReactNode;hint:string;icon:string}[]}) {return <div className="grid grid-cols-1 gap-4 min-[430px]:grid-cols-2 md:grid-cols-3">{values.map((m,i)=><Card key={m.label} index={i+1} className="flex min-w-0 items-start gap-3 p-4"><div className={`${inset} grid size-10 shrink-0 place-items-center rounded-full text-accent-deep`}><Icon name={m.icon}/></div><div className="min-w-0"><p className="text-sm font-semibold text-copy">{m.label}</p><p className="my-1 break-words text-2xl font-extrabold leading-tight tracking-tight text-navy tabular-nums">{m.value}</p><p className="text-sm text-copy">{m.hint}</p></div></Card>)}</div>}
function Tabs({labels,selected,onChange,children}:{labels:string[];selected:number;onChange:(i:number)=>void;children:ReactNode}) {const uid=useId();return <><div className="mb-4 overflow-x-auto p-1"><div className="w-max"><Segments label="Section views" labels={labels} selected={selected} onChange={onChange} tabsId={uid}/></div></div><div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${selected}`}>{children}</div></>}
function Photo({p,art}:{p:Product;art:(i:number)=>ReactNode}) {const [failed,setFailed]=useState('');return p.image&&failed!==p.image?<img src={p.image} onError={()=>setFailed(p.image!)} alt="" className="size-10 shrink-0 rounded-sm object-cover"/>:p.art!==undefined?art(p.art):<span className={`${inset} grid size-10 shrink-0 place-items-center text-accent-deep`}><Icon name="box"/></span>}
const match=(q:string,...values:string[])=>values.some(v=>v.toLowerCase().includes(q.trim().toLowerCase()))
const statusTone=(s:Order['stage'])=>s==='Received'?'good':s==='Approved'||s==='Part received'?'info':s==='Cancelled'?'error':'warning'
type Dialog = {kind:'product'; product?:string; variant?:boolean}|{kind:'stock';product:string}|{kind:'order';order:string}|{kind:'compose';order?:string;product?:string;supplier?:string;req?:boolean;offer?:QuoteRequest}|{kind:'quotes';product:string}|{kind:'adjust';product:string;mode:string}|{kind:'return';order:string}|{kind:'receipt';receipt:string}|{kind:'profile';supplier:string}
type Props={page:OperationPage;nav:(p:OperationPage,order?:string)=>void;orderToReceive:string;data:Data;setData:(d:Data)=>void;auditApproval:(o:Order)=>void;quoteRequests:QuoteRequest[];requestQuote:(p:Product,qty:number)=>void;branch:number;role:number;ta:boolean;art:(i:number)=>ReactNode;recalls:Recall[];recallTarget:string}

export default function Operations({page,nav,orderToReceive,data:d,setData,auditApproval,quoteRequests,requestQuote,branch:b,role,ta,art,recalls,recallTarget}:Props) {
  const [query,setQuery]=useState(''),[filter,setFilter]=useState('All categories'),[sort,setSort]=useState('Name A–Z'),[pg,setPg]=useState(0)
  const [tab,setTab]=useState(0),[dialog,setDialog]=useState<Dialog|null>(()=>page==='inventory'&&recallTarget&&role>0?{kind:'stock',product:recallTarget}:null),[confirm,setConfirm]=useState<{title:string;message:string;action:()=>void}|null>(null)
  const [toast,setToast]=useState(''),[scenario,setScenario]=useState('Live demo'),[receiving,setReceiving]=useState(()=>{const order=d.orders.find(o=>o.id===orderToReceive&&o.branch===b);return order?`${order.id} · ${supplierById(order.supplier).name}`:''})
  const title=(ta?tamilLabels:operationLabels)[operationPages.indexOf(page)]
  const [number,kicker,description]=sections[page]
  const inventoryOnly=role===5
  const actor=inventoryOnly?'Inventory staff':role===2?'Owner':'Store manager'
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3200);return ()=>clearTimeout(timer)},[toast])
  useEffect(()=>{if(scenario!=='Loading')return;const timer=setTimeout(()=>setScenario('Live demo'),1600);return ()=>clearTimeout(timer)},[scenario])
  const save=(data:Data,message:string)=>{setData(data);setToast(message)}
  const close=()=>{setDialog(null);setConfirm(null)}
  const active=d.products.filter(p=>p.active)
  const low=active.map(p=>({p,...reorder(d,b,p)})).filter(r=>r.ready+r.inbound<=r.threshold)
  const orders=d.orders.filter(o=>o.branch===b)
  const receipts=d.receipts.filter(r=>orders.some(o=>o.id===r.order))
  const incoming=orders.filter(o=>['Approved','Part received'].includes(o.stage)&&o.supplierUpdate?.status!=='Declined')
  const latest=Math.max(0,...active.map(p=>stockFor(d,b,p.id).updated))
  const catalog=d.products.filter(p=>(filter==='All categories'||p.category===filter)&&match(query,p.en,p.ta,p.sku,p.barcode,p.brand)).sort((a,z)=>sort==='Price: low to high'?a.price-z.price:sort==='Recently updated'?z.history[0].at-a.history[0].at:a.en.localeCompare(z.en))
  const ix=Math.min(pg,Math.max(0,Math.ceil(catalog.length/6)-1))
  const inv=d.products.filter(p=>(p.active||stockFor(d,b,p.id).updated>0||inTransit(d,b,p.id)>0)&&(filter==='All categories'||p.category===filter)&&match(query,p.en,p.ta,p.sku,p.barcode))
  const shownSuppliers=suppliers.filter(s=>match(query,s.name,s.place,s.id))
  const jump=(p:OperationPage)=>{close();nav(p)}
  const orderUpdate=(o:Order,stage:Order['stage'])=>({...d,orders:d.orders.map(x=>x.id===o.id?{...x,stage,supplierReleased:x.supplierReleased||stage==='Approved'}:x)})
  const detail=dialog&&(dialog.kind==='order'||dialog.kind==='return')?d.orders.find(o=>o.id===dialog.order):undefined
  const dp=dialog&&'product' in dialog&&dialog.product?productFor(d,dialog.product):undefined
  const dr=dialog?.kind==='receipt'?d.receipts.find(r=>r.id===dialog.receipt):undefined
  const ds=dialog?.kind==='profile'?supplierById(dialog.supplier):undefined
  const dialogTitle=confirm?.title??(dialog?.kind==='product'?(dialog.variant?'Add pack variant':dp?'Edit product':'Add product'):dialog?.kind==='stock'?(dp?.en??'Stock detail'):dialog?.kind==='adjust'?dialog.mode:dialog?.kind==='compose'?(dialog.req?'New requisition':dialog.order?'Prepare purchase order':'Create purchase order'):dialog?.kind==='quotes'?'Compare supplier quotes':dialog?.kind==='order'?detail?.id:dialog?.kind==='return'?'Purchase return':dialog?.kind==='receipt'?dr?.id:ds?.name)??''
  const identity=(p:Product)=><div className="flex min-w-44 items-center gap-3"><Photo p={p} art={art}/><div><div className="font-bold text-navy">{ta?p.ta:p.en}</div><div className="text-sm text-copy">{p.sku} · {p.pack}</div>{page==='inventory'&&recalls.some(r=>r.branch===b&&r.product===p.id&&!r.closed)&&<Pill tone="error">Recalled batch</Pill>}</div></div>
  const noResults=<State icon="search" title="No matching records" body="Try a different search or clear the selected filters." action={<Button onClick={()=>{setQuery('');setFilter('All categories');setPg(0)}}>Clear filters</Button>}/>
  const filters=(label:string,category=true,sortControl=false)=><div className="mb-4 flex flex-wrap items-center gap-3"><Search label={label} value={query} onChange={v=>{setQuery(v);setPg(0)}}/>{category&&<Choice label="Category filter" value={filter} options={['All categories',...categories]} onChange={v=>{setFilter(v);setPg(0)}}/>}{sortControl&&<Choice label="Sort products" value={sort} options={['Name A–Z','Price: low to high','Recently updated']} onChange={v=>{setSort(v);setPg(0)}}/>}</div>
  const blocked=role===0||(inventoryOnly&&page!=='inventory'&&page!=='receiving')||scenario==='Permission denied'
  const demoChoice=<Choice label="Preview screen state" value={scenario} options={['Live demo','Loading','Empty','Error','Permission denied']} onChange={setScenario} align="right"/>
  return <Page className="space-y-5 pb-8">
    <Card index={0} className="isolate overflow-hidden px-5 py-6 sm:px-7">
      <svg aria-hidden="true" className="pointer-events-none absolute right-0 top-0 -z-10 hidden h-full w-72 text-accent-deep/15 sm:block" viewBox="0 0 270 150" preserveAspectRatio="xMidYMid slice" fill="none"><path d="M94 10h131l28 30v88H94zM105 25h106l25 26v62H105zM125 44h72l20 19v34h-92zM157 44v53m-32-31h92M74 30H40v34H12m228 41h19v-33h16M50 90h40m-65 15h35v20h28" stroke="currentColor" strokeWidth="2"/><circle cx="50" cy="90" r="4" fill="currentColor"/><circle cx="40" cy="64" r="4" fill="currentColor"/></svg>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-bold text-accent-deep"><span className={`${inset} rounded-full px-2 py-1 tabular-nums`}>{number}</span>{kicker}</div><h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{title}</h1><p className="mt-2 text-sm text-copy">{description}</p></div>
        {!blocked&&scenario==='Live demo'&&page==='products'&&<Button kind="primary" onClick={()=>setDialog({kind:'product'})}><Icon name="plus"/>Add product</Button>}
        {!blocked&&scenario==='Live demo'&&page==='purchasing'&&<Button kind="primary" onClick={()=>setDialog({kind:'compose'})}><Icon name="plus"/>Create purchase order</Button>}
      </div>
    </Card>
    {blocked?<Section title="Access restricted"><State icon="lock" title="Permission denied" body="Switch to Store manager or Owner to use back-office operations. Cashier access is reserved for checkout." action={role!==0?<Button onClick={()=>setScenario('Live demo')}>Return to demo</Button>:undefined}/></Section>
    :scenario==='Loading'?<Section title="Loading workspace"><div role="status" className="grid gap-3"><span className="sr-only">Loading records</span>{[0,1,2].map(i=><Skeleton key={i} className="h-16"/>)}</div></Section>
    :scenario==='Error'?<Section title="Workspace unavailable"><State icon="alert" title="Could not load records" body="This is a simulated error. No changes were lost." action={<Button onClick={()=>setScenario('Live demo')}>Retry</Button>}/></Section>
    :scenario==='Empty'?<Section title={title}><State title="No records yet" body="This empty-workspace preview leaves your session data unchanged." action={<Button onClick={()=>setScenario('Live demo')}>Return to demo</Button>}/></Section>
    :<>
      {page==='products'&&<>
        <Metrics values={[{label:'Catalogue SKUs',value:d.products.length,hint:'Across all branches',icon:'box'},{label:'Active SKUs',value:active.length,hint:'Available for purchasing',icon:'check'},{label:'Categories',value:new Set(active.map(p=>p.category)).size,hint:'With active products',icon:'doc'}]}/>
        <Section index={4} title="Product catalogue" description="Search in English or Tamil, or enter a SKU or barcode.">
          {filters('Search products',true,true)}
          <Table label="Product catalogue" heads={['Product','Category','Barcode','MRP','Selling price','GST','Status','Actions']} rows={catalog.slice(ix*6,ix*6+6).map(p=>({key:p.id,cells:[identity(p),p.category,p.barcode,money(p.mrp),<b className="text-navy">{money(p.price)}</b>,`${p.gst}%`,<Pill tone={p.active?'good':'warning'}>{p.active?'Active':'Archived'}</Pill>,<Button aria-label={`Edit ${p.en}`} onClick={()=>setDialog({kind:'product',product:p.id})}>Edit</Button>]}))} empty={noResults}/>
          {!!catalog.length&&<div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-copy"><span role="status">{ix*6+1}–{Math.min(catalog.length,(ix+1)*6)} of {catalog.length} products</span><div className="flex gap-2"><Button disabled={ix===0} onClick={()=>setPg(ix-1)}>Previous</Button><Button disabled={(ix+1)*6>=catalog.length} onClick={()=>setPg(ix+1)}>Next</Button></div></div>}
        </Section>
      </>}
      {page==='inventory'&&<>
        <Metrics values={[{label:'Stock items',value:active.length,hint:`Tracked at ${branches[b].split(',')[0]}`,icon:'box'},{label:'Low-stock SKUs',value:low.length,hint:'Available + inbound at or below reorder point',icon:'alert'},{label:'Inbound orders',value:incoming.length,hint:'Approved or partly received',icon:'truck'}]}/>
        <Section index={4} title="Stock overview" description="On-hand is sellable physical stock. Available excludes reserved stock and quarantine." action={inventoryOnly?undefined:<Button onClick={()=>jump('purchasing')}>Review reorder suggestions <Icon name="arrow"/></Button>}>
          <p className="mb-4 text-sm text-copy">Last updated: {timestamp(latest)} · Session stock ledger</p>{filters('Search inventory')}
          <Table label="Branch stock" heads={['Product','On-hand','Reserved','Available','Damaged','In transit','Last updated','Actions']} rows={inv.map(p=>{const s=stockFor(d,b,p.id);return {key:p.id,cells:[identity(p),s.on,s.reserved,<b className="text-navy">{available(s)}</b>,s.damaged,inTransit(d,b,p.id),timestamp(s.updated),<Button aria-label={`View stock for ${p.en}`} onClick={()=>{setDialog({kind:'stock',product:p.id})}}>View</Button>]}})} empty={noResults}/>
        </Section>
      </>}
      {page==='purchasing'&&<>
        <Metrics values={[{label:'Reorder suggestions',value:low.length,hint:'Based on branch stock and lead times',icon:'alert'},{label:'Awaiting approval',value:orders.filter(o=>o.stage==='Pending approval').length,hint:'Purchase orders awaiting decision',icon:'doc'},{label:'Open deliveries',value:incoming.length,hint:'Approved or partly received',icon:'truck'}]}/>
        <Section index={4} title="Purchasing desk" description="Review recommendations, compare supplier quotes and track orders.">
          <Tabs labels={['Reorder','Requisitions','Orders','Returns','Quotation requests']} selected={tab} onChange={setTab}>
          {tab===0?<Table label="Reorder suggestions" heads={['Product','Available / inbound','Why reorder?','Suggested','Actions']} rows={low.map(r=>({key:r.p.id,cells:[identity(r.p),`${r.ready} / ${r.inbound}`,<span className="block min-w-48">At or below {r.threshold}. {r.rate}/day × {r.lead} lead days + {r.safety} safety stock.</span>,<Pill tone="warning">{r.qty} packs</Pill>,<div className="flex flex-wrap gap-2"><Button onClick={()=>setDialog({kind:'quotes',product:r.p.id})}>Compare quotes</Button><Button onClick={()=>setDialog({kind:'compose',product:r.p.id,req:true})}>Requisition</Button></div>]}))} empty={<State title="Stock levels look healthy" body="No products currently meet the reorder threshold."/>}/>
          :tab===3?<Table label="Purchase returns" heads={['Return','Purchase order','Product','Quantity','Credit estimate','Reason']} rows={d.returns.filter(r=>orders.some(o=>o.id===r.order)).map(r=>({key:r.id,fresh:true,cells:[r.id,r.order,productFor(d,r.product).en,r.qty,money(r.amount),r.note]}))}/>
          :tab===4?<Table label="Quotation requests" heads={['Request','Product','Quantity','Respond by','Status','Supplier response','Actions']} rows={quoteRequests.map(q=>({key:q.id,fresh:true,cells:[q.id,q.item,q.qty,q.due,<Pill tone={q.quote?'good':'info'}>{q.quote?'Submitted':q.due<day()?'Closed':'Awaiting quote'}</Pill>,q.quote?<>{money(q.quote.rate)} per pack · {q.quote.lead} days{q.quote.note&&<p>{q.quote.note}</p>}</>:'—',q.quote&&q.product&&d.products.some(p=>p.id===q.product&&p.active)?<Button onClick={()=>setDialog({kind:'compose',product:q.product,supplier:q.supplier,offer:q})}>Prepare PO</Button>:'—']}))} empty={<State title="No quotation requests" body="Open Compare quotes from a reorder suggestion to request a sample supplier quote." action={<Button onClick={()=>setTab(0)}>Go to reorder suggestions</Button>}/>}/>
          :<><div className="mb-4 flex flex-wrap gap-3">{tab===1&&<Button onClick={()=>setDialog({kind:'compose',req:true})}><Icon name="plus"/>New requisition</Button>}<Search label="Search by reference or supplier" value={query} onChange={setQuery}/></div>
            <Table label={tab===1?'Requisitions':'Purchase orders'} heads={['Reference','Supplier','Created','Expected','Value incl. GST','Status','Actions']} rows={orders.filter(o=>(tab===1?o.id.startsWith('REQ-'):!o.id.startsWith('REQ-'))&&match(query,o.id,supplierById(o.supplier).name)).map(o=>({key:o.id,fresh:true,cells:[<b className="text-navy">{o.id}</b>,supplierById(o.supplier).name,date(o.at),o.due,money(orderTotal(o)),<div className="flex flex-wrap gap-1.5"><Pill tone={statusTone(o.stage)}>{o.stage}</Pill>{o.supplierUpdate&&<Pill tone={o.supplierUpdate.status==='Declined'?'error':'info'}>{o.supplierUpdate.status}</Pill>}</div>,<Button aria-label={`Open ${o.id}`} onClick={()=>setDialog({kind:'order',order:o.id})}>Open</Button>]}))} empty={query?noResults:<State title={tab===1?'No requisitions yet':'No purchase orders yet'} body="Create one manually or start from a reorder suggestion."/>}/></>}
          </Tabs>
        </Section>
      </>}
      {page==='receiving'&&<>
        <Metrics values={[{label:'Ready to receive',value:incoming.length,hint:'Approved and part-received orders',icon:'truck'},{label:'Manager review',value:receipts.filter(r=>r.stage==='Manager review').length,hint:'Discrepancies awaiting approval',icon:'alert'},{label:'GRNs posted',value:receipts.filter(r=>r.stage==='Posted').length,hint:'Accepted stock recorded in the ledger',icon:'check'}]}/>
        <Section index={4} title="Receiving desk" description="Select an approved order, then scan a product barcode to add one pack.">
          <Tabs labels={['Scan delivery','Review & GRNs']} selected={tab} onChange={setTab}>
          {tab===0?<>{incoming.length?<><div className="mb-4"><Choice label="Purchase order to receive" value={receiving||'Select a purchase order'} options={['Select a purchase order',...incoming.map(o=>`${o.id} · ${supplierById(o.supplier).name}`)]} onChange={v=>setReceiving(v.startsWith('Select')?'':v)}/></div>
            {incoming.filter(o=>receiving.startsWith(`${o.id} ·`)).map(o=>receipts.some(r=>r.order===o.id&&r.stage==='Manager review')?<State key={o.id} title="Delivery awaiting review" body="Resolve the existing discrepancy review before entering another delivery against this order." action={<Button onClick={()=>setTab(1)}>Open manager review</Button>}/>:<ReceiveForm key={o.id} data={d} order={o} save={r=>{save(r.stage==='Posted'?postReceipt(d,r,actor):{...d,receipts:[r,...d.receipts]},r.stage==='Posted'?'GRN posted. Inventory updated.':'Delivery saved for manager review.');setTab(1)}}/>)}
            {!incoming.some(o=>receiving.startsWith(`${o.id} ·`))&&<State title="Select a purchase order" icon="scan" body="The scan field and ordered quantities appear after you choose a delivery."/>}</>:<State title="No approved deliveries" body={inventoryOnly?'Ask a store manager to release a purchase order for receiving.':'Approve a purchase order to start receiving.'} action={inventoryOnly?undefined:<Button onClick={()=>jump('purchasing')}>Go to purchasing</Button>}/>}</>
          :<Table label="Receiving review and GRNs" heads={['GRN reference','Purchase order','Supplier','Recorded','Status','Invoice match','Actions']} rows={receipts.map(r=>({key:r.id,fresh:true,cells:[<b className="text-navy">{r.id}</b>,r.order,supplierById(orders.find(o=>o.id===r.order)!.supplier).name,date(r.at),<Pill tone={r.stage==='Posted'?'good':'warning'}>{r.stage}</Pill>,r.invoice?<Pill tone={r.invoice.matched?'good':'warning'}>{r.invoice.matched?'Matched':'Mismatch'}</Pill>:'Not matched',<Button aria-label={`Open ${r.id}`} onClick={()=>setDialog({kind:'receipt',receipt:r.id})}>Open</Button>]}))}/>}
          </Tabs>
        </Section>
      </>}
      {page==='suppliers'&&<>
        <Metrics values={[{label:'Suppliers',value:suppliers.length,hint:'In the demo directory',icon:'users'},{label:'Open purchase orders',value:incoming.length,hint:'At this branch',icon:'truck'},{label:'Outstanding payments',value:money(round(receipts.reduce((n,r)=>n+(r.invoice?.matched?r.invoice.amount:0),0)-d.returns.filter(r=>receipts.some(g=>g.order===r.order&&g.invoice?.matched)).reduce((n,r)=>n+r.amount,0))),hint:'Matched invoices less demo return credits',icon:'doc'}]}/>
        <Section index={4} title="Supplier directory" description="Compare lead times and payment terms before opening a supplier profile.">
          {filters('Search suppliers',false)}
          <Table label="Suppliers" heads={['Supplier','Location','Categories','Lead time','Terms','Actions']} rows={shownSuppliers.map(s=>({key:s.id,cells:[<div className="flex min-w-48 items-center gap-2"><span className={`${softTile} grid size-10 shrink-0 place-items-center font-bold text-accent-deep`}>{s.mark}</span><div><b className="text-navy">{s.name}</b><p>{s.id}</p></div></div>,s.place,s.cats.join(', '),`${s.lead} days`,s.terms,<Button aria-label={`Open ${s.name}`} onClick={()=>setDialog({kind:'profile',supplier:s.id})}>Profile</Button>]}))} empty={noResults}/>
        </Section>
      </>}
    </>}
    <footer className="flex flex-wrap items-center justify-between gap-3 px-1 text-sm text-copy"><p><b className="text-navy">Back-office demo</b> · {branches[b]} · Changes last until reload.</p><div className="ml-auto">{demoChoice}</div></footer>
    <Toast message={toast} icon={<Icon name="check"/>} className="bottom-4"/>
    <Modal open={!!dialog||!!confirm} title={dialogTitle} onClose={close}>
      {confirm?<><p className="text-sm text-copy">{confirm.message}</p><div className="flex flex-wrap justify-end gap-2"><Button onClick={()=>setConfirm(null)}>Go back</Button><Button kind="danger" onClick={()=>{confirm.action();close()}}>Confirm</Button></div></>
      :dialog?.kind==='product'?<ProductForm key={`${dp?.id??'new'}-${dialog.variant}`} editing={dp} variant={dialog.variant} data={d} onVariant={p=>setDialog({kind:'product',product:p.id,variant:true})} onEdit={p=>setDialog({kind:'product',product:p.id})} onArchive={p=>setConfirm({title:'Archive product?',message:'This SKU will no longer appear in active stock or new purchasing lists. Existing orders and history are retained.',action:()=>save({...d,products:d.products.map(x=>x.id===p.id?{...x,active:false}:x)},'Product archived.')})} save={p=>{save({...d,products:d.products.some(x=>x.id===p.id)?d.products.map(x=>x.id===p.id?p:x):[p,...d.products]},'Product saved.');close()}}/>
      :dialog?.kind==='stock'&&dp?<StockDetail key={dp.id} data={d} branch={b} product={dp} recalls={recalls} showBatches={recallTarget===dp.id} action={mode=>setDialog({kind:'adjust',product:dp.id,mode})}/>
      :dialog?.kind==='adjust'&&dp?<StockForm key={`${dp.id}-${dialog.mode}`} data={d} branch={b} product={dp} mode={dialog.mode} actor={actor} save={(next,destructive)=>{if(destructive)setConfirm({title:'Confirm stock decrease?',message:'This will reduce available stock and write a movement to the branch ledger.',action:()=>save(next,'Stock movement recorded.')});else{save(next,'Stock movement recorded.');setDialog({kind:'stock',product:dp.id})}}}/>
      :dialog?.kind==='quotes'&&dp?<Quotes product={dp} quantity={reorder(d,b,dp).qty} select={supplier=>setDialog({kind:'compose',product:dp.id,supplier})} request={supplierById(supplierAccountId).cats.includes(dp.category)&&!quoteRequests.some(q=>q.product===dp.id&&!q.quote&&q.due>=day())?()=>{requestQuote(dp,Math.max(1,reorder(d,b,dp).qty));setTab(4);close();setToast('Quotation request added to the Supplier Portal.')}:undefined}/>
      :dialog?.kind==='compose'?<OrderForm key={dialog.offer?.id??dialog.order??`${dialog.product}-${dialog.req}`} data={d} branch={b} previous={d.orders.find(o=>o.id===dialog.order)} product={dp} supplier={dialog.supplier} req={dialog.req} offer={dialog.offer} suggested={dp?reorder(d,b,dp).qty:0} save={o=>{save({...d,orders:[o,...d.orders.map(x=>x.id===o.source?{...x,stage:'Converted' as const,convertedTo:o.id}:x)]},o.stage==='Requisition'?'Requisition created.':'Order submitted for approval.');setTab(o.stage==='Requisition'?1:2);setDialog({kind:'order',order:o.id})}}/>
      :dialog?.kind==='order'&&detail?<OrderDetail data={d} order={detail} approve={()=>setConfirm({title:'Approve purchase order?',message:`Release ${detail.id} to ${supplierById(detail.supplier).name}?`,action:()=>{save(orderUpdate(detail,'Approved'),'Purchase order approved and released to the supplier.');auditApproval(detail)}})} prepare={()=>setDialog({kind:'compose',order:detail.id})} cancel={()=>setConfirm({title:'Cancel this record?',message:'This removes it from the active purchasing workflow. The reference remains in the order history.',action:()=>save(orderUpdate(detail,'Cancelled'),'Purchasing record cancelled.')})} receive={()=>{close();nav('receiving',detail.id)}} returnOrder={()=>setDialog({kind:'return',order:detail.id})}/>
      :dialog?.kind==='return'&&detail?<ReturnForm data={d} order={detail} save={(p,qty,note,amount)=>setConfirm({title:'Confirm purchase return?',message:`Return ${qty} packs of ${p.en} to ${supplierById(detail.supplier).name} and deduct them from sellable stock?`,action:()=>{const next=movement(d,b,p.id,'Purchase return',-qty,0,`${detail.id} · ${note}`,actor);save({...next,batches:consumeBatches(next,b,p.id,qty),returns:[{id:id('RT'),order:detail.id,product:p.id,qty,note,amount,at:Date.now()},...d.returns]},'Purchase return recorded.');setTab(3)}})}/>
      :dr?<ReceiptDetail key={dr.id} receipt={dr} order={d.orders.find(o=>o.id===dr.order)!} data={d} readOnly={inventoryOnly} approve={()=>save(postReceipt(d,dr,actor),'Review approved. GRN posted and stock updated.')} reject={()=>setConfirm({title:'Reject delivery entry?',message:'This discards the unposted entry. No stock will be updated; you can scan the delivery again.',action:()=>save({...d,receipts:d.receipts.filter(r=>r.id!==dr.id)},'Unposted delivery entry discarded.')})} invoice={invoice=>save({...d,receipts:d.receipts.map(r=>r.id===dr.id?{...r,invoice}:r)},invoice?.matched?'Invoice matched. Outstanding balance updated.':'Invoice discrepancy saved for correction.')}/>
      :ds?<SupplierProfile key={ds.id} supplier={ds} data={d} branch={b}/>:null}
    </Modal>
  </Page>
}

const actions='flex flex-wrap justify-end gap-2'
const fields='grid gap-3 min-[420px]:grid-cols-2'
const ErrorText=({text}:{text:string})=>text?<p role="alert" className="flex items-start gap-2 text-sm font-semibold text-error"><Icon name="alert"/>{text}</p>:null
const Qty=({label,value,change,max,min=0}:{label:string;value:number;change:(n:number)=>void;max?:number;min?:number})=><Input aria-label={label} type="number" min={min} max={max} step="0.01" value={value} onFocus={e=>e.target.select()} onChange={e=>change(Number(e.target.value))} required/>
const download=(name:string,text:string)=>{const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

function ProductForm({editing,variant,data,onVariant,onEdit,onArchive,save}:{editing?:Product;variant?:boolean;data:Data;onVariant:(p:Product)=>void;onEdit:(p:Product)=>void;onArchive:(p:Product)=>void;save:(p:Product)=>void}) {
  const [category,setCategory]=useState(editing?.category??categories[0]),[unit,setUnit]=useState(editing?.unit??'kg'),[image,setImage]=useState(editing?.image),[failed,setFailed]=useState(false),[error,setError]=useState(''),[tab,setTab]=useState(0),[reading,setReading]=useState(false)
  const exists=variant?undefined:editing
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget), value=(k:string)=>String(f.get(k)??'').trim()
    const sku=value('sku').toUpperCase(), barcode=value('barcode'), en=value('en'), ta=value('ta'), pack=value('pack')
    const mrp=Number(f.get('mrp')), price=Number(f.get('price')), gst=Number(f.get('gst'))
    const peers=data.products.filter(p=>p.id!==exists?.id)
    if(!sku||!en||!ta||!pack||!/^[A-Za-z0-9-]{4,32}$/.test(barcode)){setError('Enter both names, SKU, pack size and a barcode using 4–32 letters, digits or hyphens.');return}
    if(peers.some(p=>p.sku===sku||p.barcode.toUpperCase()===barcode.toUpperCase())){setError('That SKU or barcode already belongs to another product.');return}
    if(price>mrp){setError('Selling price cannot exceed MRP.');return}
    const key=exists?.id??id('PR')
    const history=exists&&exists.price===price&&exists.mrp===mrp?exists.history:[{at:Date.now(),price,mrp},...(exists?.history??[])]
    save({id:key,group:editing?.group??key,sku,barcode,en,ta,pack,category,unit,brand:value('brand'),hsn:value('hsn'),mrp,price,gst,image,history,active:exists?.active??true,art:editing?.art})
  }
  const tabs=exists?['Details','Variants','Price history']:['Details']
  return <Tabs labels={tabs} selected={tab} onChange={setTab}>
    <form hidden={tab!==0} onSubmit={submit} className="space-y-4">
      {variant&&<p className="text-sm text-copy">This pack gets its own SKU, barcode, stock and price history.</p>}
      <div className={fields}>
        <Field label="English name"><Input name="en" defaultValue={editing?.en} required maxLength={100}/></Field>
        <Field label="Tamil name"><Input lang="ta" name="ta" defaultValue={editing?.ta} required maxLength={100}/></Field>
        <Field label="SKU"><Input name="sku" defaultValue={exists?.sku} required maxLength={25}/></Field>
        <Field label="Barcode"><Input name="barcode" defaultValue={exists?.barcode} required maxLength={32}/></Field>
        <div className="grid gap-1.5 text-sm font-semibold text-copy"><span>Category</span><Choice label="Category" value={category} options={categories} onChange={setCategory}/></div>
        <div className="grid gap-1.5 text-sm font-semibold text-copy"><span>Stock unit</span><Choice label="Stock unit" value={unit} options={['kg','g','L','mL','pc','pack']} onChange={setUnit}/></div>
        <Field label="Pack size"><Input name="pack" placeholder="e.g. 500 g" defaultValue={exists?.pack} required maxLength={30}/></Field>
        <Field label="Brand"><Input name="brand" defaultValue={editing?.brand} maxLength={60}/></Field>
        <Field label="HSN (optional)"><Input name="hsn" inputMode="numeric" pattern="[0-9]{4,8}" defaultValue={editing?.hsn}/></Field>
        <Field label="MRP (₹)"><Input name="mrp" type="number" min="0" step=".01" defaultValue={editing?.mrp} required/></Field>
        <Field label="Selling price (₹)"><Input name="price" type="number" min="0" step=".01" defaultValue={editing?.price} required/></Field>
        <Field label="GST (%)"><Input name="gst" type="number" min="0" max="100" step=".01" defaultValue={editing?.gst??0} required/></Field>
      </div>
      <Field label="Product image (optional, up to 2 MB)"><Input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="py-2" onChange={e=>{const f=e.target.files?.[0];if(!f)return; if(f.size>2e6||!/^image\/(jpeg|png|webp|gif)$/.test(f.type)){setError('Choose a JPG, PNG, GIF or WebP image under 2 MB.');e.target.value='';return}setReading(true);setError('');const reader=new FileReader();reader.onload=()=>{setImage(String(reader.result));setFailed(false);setReading(false)};reader.onerror=()=>{setError('Could not read the image.');setReading(false)};reader.readAsDataURL(f)}}/></Field>
      {image&&<div className="flex flex-wrap items-center gap-3">{failed?<span className="text-sm text-error">Image could not be displayed.</span>:<img alt="Product image preview" src={image} onError={()=>setFailed(true)} className="size-16 rounded-md object-cover"/>}<Button onClick={()=>setImage(undefined)}>Remove image</Button></div>}
      <ErrorText text={error}/><div className={actions}>{exists?.active&&<Button kind="danger" onClick={()=>onArchive(exists)}>Archive</Button>}<Button type="submit" kind="primary" disabled={reading}>Save product</Button></div>
    </form>
    {tab===1&&exists&&<div className="space-y-4"><MotionList className="space-y-2" items={data.products.filter(p=>p.group===exists.group&&p.id!==exists.id).map(p=>({id:p.id,content:<div className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3 text-sm`}><div><b>{p.en} · {p.pack}</b><p>{p.sku} · {p.barcode}</p></div><Button onClick={()=>onEdit(p)}>Edit variant</Button></div>}))}/>{!data.products.some(p=>p.group===exists.group&&p.id!==exists.id)&&<p className="text-sm text-copy">No additional pack variants yet.</p>}<Button kind="primary" onClick={()=>onVariant(exists)}><Icon name="plus"/>Add variant</Button></div>}
    {tab===2&&exists&&<Table label="Price history" min="min-w-[19rem]" heads={['Effective','MRP','Selling price']} rows={exists.history.map((h,i)=>({key:`${h.at}-${i}`,cells:[timestamp(h.at),money(h.mrp),money(h.price)]}))}/>}
  </Tabs>
}

function StockDetail({data,branch,product,action,recalls,showBatches}:{data:Data;branch:number;product:Product;action:(m:string)=>void;recalls:Recall[];showBatches:boolean}) {
  const [tab,setTab]=useState(showBatches?1:0),s=stockFor(data,branch,product.id),batches=data.batches.filter(x=>x.branch===branch&&x.product===product.id&&(x.qty>0||activeRecall(recalls,branch,x.product,x.code)))
  return <div className="space-y-4">
    <div className={`${inset} grid grid-cols-2 gap-3 p-3 text-sm sm:grid-cols-3`}>{Object.entries({'On-hand':s.on,Reserved:s.reserved,Available:available(s),Damaged:s.damaged,'In transit':inTransit(data,branch,product.id)}).map(([k,v])=><div key={k}><p className="text-copy">{k}</p><b className="text-lg tabular-nums">{v}</b></div>)}</div>
    <p className="text-sm text-copy">{product.sku} · Stock in packs · Updated {timestamp(s.updated)}</p>
    <div className="flex flex-wrap gap-2">{['Stock count','Transfer stock','Adjustment','Record damage'].map(m=><Button key={m} onClick={()=>action(m)}>{m}</Button>)}</div>
    <Tabs labels={['Movements','Batches & expiry']} selected={tab} onChange={setTab}>
      {tab===0?<Table label="Stock movements" min="min-w-[28rem]" heads={['Movement','Change','Reason','Recorded by']} rows={data.moves.filter(m=>m.product===product.id&&m.branch===branch).map(m=>({key:m.id,cells:[<><b>{m.kind}</b><p>{timestamp(m.at)}</p></>,m.delta>0?`+${m.delta}`:m.delta,m.reason,m.actor]}))}/>
      :<Table label="Batches and expiry" min="min-w-[22rem]" heads={['Batch','Packs','Expiry','Status']} rows={batches.map(x=>{const recall=activeRecall(recalls,branch,x.product,x.code);return {key:x.id,cells:[x.code,x.qty,x.expiry||'Not recorded',recall?<div className="space-y-1"><Pill tone="error">Recalled</Pill><p>{recall.id} · Flag only</p></div>:!x.expiry?<Pill>Not recorded</Pill>:x.expiry<day()?<Pill tone="error">Expired</Pill>:x.expiry<=day(7)?<Pill tone="warning">Near expiry</Pill>:<Pill tone="good">Current</Pill>]}})}/>}
    </Tabs>
  </div>
}

function StockForm({data,branch,product,mode,actor,save}:{data:Data;branch:number;product:Product;mode:string;actor:string;save:(d:Data,destructive:boolean)=>void}) {
  const s=stockFor(data,branch,product.id), destinations=branches.filter((_,i)=>i!==branch)
  const [error,setError]=useState(''),[to,setTo]=useState(destinations[0]),[direction,setDirection]=useState('Increase')
  const count=mode==='Stock count', transfer=mode==='Transfer stock', damage=mode==='Record damage'
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget), qty=Number(f.get('qty')), note=String(f.get('reason')).trim()
    const delta=round(count?qty-s.on:transfer||damage||direction==='Decrease'?-qty:qty)
    if(!note||(!count&&qty<=0)||delta<-available(s)){setError('Enter a reason and a valid quantity. Reserved stock cannot be removed.');return}
    const reason=transfer?`${branches[branch]} → ${to} · ${note}`:count?`${note} · Counted ${qty}; expected ${s.on}`:note
    let next=movement(data,branch,product.id,mode,delta,damage?qty:0,reason,actor)
    const depleted=delta<0?consumeBatches(next,branch,product.id,-delta):next.batches
    next={...next,batches:depleted}
    if(transfer){
      const destination=branches.indexOf(to)
      const moved=data.batches.flatMap(x=>{const removed=round(x.qty-(depleted.find(z=>z.id===x.id)?.qty??x.qty));return removed>0?[{...x,id:id('BT'),branch:destination,qty:removed}]:[]})
      next=movement(next,destination,product.id,'Transfer in',qty,0,reason,actor)
      next={...next,batches:[...next.batches,...moved]}
    }
    if(delta>0&&!transfer){
      const batch=String(f.get('batch')??'').trim(),expiry=String(f.get('expiry')??'')
      next={...next,batches:[...next.batches,{id:id('BT'),product:product.id,branch,code:batch||'Unspecified',expiry,qty:delta}]}
    }
    save(next,delta<0)
  }
  return <form onSubmit={submit} className="space-y-4">
    <p className="text-sm text-copy"><b>{product.en}</b> · {s.on} on-hand, {available(s)} available. Decreases draw from earliest-expiring batches first.</p>
    {transfer?<Choice label="Destination branch" options={destinations} value={to} onChange={setTo}/>:!count&&!damage?<Choice label="Adjustment direction" options={['Increase','Decrease']} value={direction} onChange={setDirection}/>:null}
    <Field label={count?'Physical count of sellable packs':'Quantity in packs'}><Input name="qty" type="number" min={count?0:.01} step=".01" defaultValue={count?s.on:undefined} required/></Field>
    {(count||!transfer&&!damage&&direction==='Increase')&&<div className={fields}><Field label="Batch for added stock"><Input name="batch" maxLength={35}/></Field><Field label="Expiry (if known)"><Input name="expiry" type="date"/></Field></div>}
    <Field label="Reason"><Textarea name="reason" className="py-2" required maxLength={250}/></Field>
    <ErrorText text={error}/><div className={actions}><Button type="submit" kind="primary">{count?'Reconcile count':transfer?'Review transfer':damage?'Review damage':'Save adjustment'}</Button></div>
  </form>
}

function Quotes({product,quantity,select,request}:{product:Product;quantity:number;select:(s:string)=>void;request?:()=>void}) {
  const choices=suppliers.filter(s=>s.cats.includes(product.category)).sort((a,b)=>quotePrice(product,a.id)-quotePrice(product,b.id))
  return <><p className="text-sm text-copy">Compare sample quotes for <b>{product.en}</b> · {quantity} suggested packs. Rates exclude GST. Reliability and quality are demo supplier scores.</p>
    {request&&<Button kind="primary" onClick={request}>Request quote from Kaveri Agro Traders</Button>}
    <Table label="Supplier quote comparison" min="min-w-[35rem]" heads={['Supplier','Unit quote','Lead time','On time','Quality','Terms','Actions']} rows={choices.map((s,i)=>({key:s.id,cells:[<>{s.name}{i===0&&<div><Pill tone="good">Lowest quote</Pill></div>}</>,money(quotePrice(product,s.id)),`${s.lead} days`,`${s.onTime}%`,`${s.quality}%`,s.terms,<Button aria-label={`Use quote from ${s.name}`} onClick={()=>select(s.id)}>Use quote</Button>]}))}/></>
}

function OrderForm({data,branch,previous,product,supplier,req,suggested,offer,save}:{data:Data;branch:number;previous?:Order;product?:Product;supplier?:string;req?:boolean;suggested:number;offer?:QuoteRequest;save:(o:Order)=>void}) {
  const defaultSupplier=supplier??previous?.supplier??suppliers.find(s=>!product||s.cats.includes(product.category))!.id
  const [sid,setSid]=useState(defaultSupplier),[lines,setLines]=useState<Line[]>(previous?.lines??(product?[{product:product.id,qty:offer?.qty??(suggested||1),cost:offer?.quote?.rate??quotePrice(product,defaultSupplier),tax:product.gst}]:[]))
  const [pick,setPick]=useState(''),[error,setError]=useState(''),[freight,setFreight]=useState(previous?.freight??0),[discount,setDiscount]=useState(previous?.discount??0)
  const choices=data.products.filter(p=>p.active&&supplierById(sid).cats.includes(p.category)&&!lines.some(l=>l.product===p.id))
  const options=['Select a product',...choices.map(p=>`${p.en} · ${p.sku}`)]
  const option=choices[options.indexOf(pick)-1]
  const change=(p:string,k:'qty'|'cost'|'tax',n:number)=>setLines(lines.map(l=>l.product===p?{...l,[k]:n}:l))
  const total=orderTotal({lines,freight,discount} as Order)
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    if(!lines.length||lines.some(l=>l.qty<=0)){setError('Add at least one product with a positive quantity.');return}
    if(lines.some(l=>!supplierById(sid).cats.includes(productFor(data,l.product).category))){setError('Remove products outside this supplier’s categories or choose a different supplier.');return}
    if(total<freight){setError('Discount cannot exceed the goods value including GST.');return}
    const f=new FormData(e.currentTarget)
    save({id:id(req?'REQ':'PO'),branch,supplier:sid,lines,stage:req?'Requisition':'Pending approval',at:Date.now(),due:String(f.get('due')),notes:String(f.get('notes')).trim(),freight,discount,source:previous?.id})
  }
  return <form onSubmit={submit} className="space-y-4">
    {offer&&<p className="text-sm text-copy">Prepared from {offer.id}. The quoted rate excludes GST; verify the quantities and delivery date before submitting.</p>}
    {previous&&<p className="text-sm text-copy">Converting {previous.id} to a purchase order. Review the agreed rates before submitting.</p>}
    <div className="grid gap-1.5 text-sm font-semibold text-copy"><span>Supplier</span><Choice label="Order supplier" value={supplierById(sid).name} options={suppliers.map(s=>s.name)} onChange={name=>{const next=suppliers.find(s=>s.name===name)!.id;setSid(next);setPick('');setLines(lines.map(l=>({...l,cost:quotePrice(productFor(data,l.product),next)})))}}/></div>
    <div className="flex flex-wrap gap-2"><Choice label="Product to add" value={option?pick:'Select a product'} options={options} onChange={setPick}/><Button disabled={!option} onClick={()=>{if(option){setLines([...lines,{product:option.id,qty:1,cost:quotePrice(option,sid),tax:option.gst}]);setPick('')}}}><Icon name="plus"/>Add line</Button></div>
    <MotionList className="space-y-3" items={lines.map(l=>{const p=productFor(data,l.product);return {id:l.product,content:<div className={`${inset} space-y-2 p-3 text-sm`}><div className="flex flex-wrap items-center justify-between gap-2"><b>{p.en} · {p.pack}</b><Button kind="ghost" aria-label={`Remove ${p.en}`} onClick={()=>setLines(lines.filter(x=>x.product!==l.product))}>Remove</Button></div><div className="grid gap-2 min-[420px]:grid-cols-3"><Field label="Packs"><Qty label={`${p.en} quantity`} min={.01} value={l.qty} change={v=>change(l.product,'qty',v)}/></Field><Field label="Rate (₹)"><Qty label={`${p.en} unit cost`} value={l.cost} change={v=>change(l.product,'cost',v)}/></Field><Field label="GST (%)"><Qty label={`${p.en} GST`} value={l.tax} max={100} change={v=>change(l.product,'tax',v)}/></Field></div></div>}})}/>
    <div className={fields}><Field label="Expected delivery"><Input name="due" type="date" defaultValue={previous?.due??day(offer?.quote?.lead??supplierById(sid).lead)} required/></Field><div className={`${inset} p-3 text-sm text-copy`}>Payment terms: <b>{supplierById(sid).terms}</b></div><Field label="Freight (₹)"><Qty label="Freight" value={freight} change={setFreight}/></Field><Field label="Discount (₹)"><Qty label="Order discount" value={discount} change={setDiscount}/></Field></div>
    <Field label="Notes (optional)"><Textarea name="notes" className="py-2" defaultValue={previous?.notes} maxLength={250}/></Field>
    <p className="text-sm text-copy">Estimated order total including GST <b className="ml-2 text-lg text-navy">{money(total)}</b></p>
    <ErrorText text={error}/><div className={actions}><Button kind="primary" type="submit">{req?'Save requisition':'Submit for approval'}</Button></div>
  </form>
}

function OrderDetail({data,order:o,approve,prepare,cancel,receive,returnOrder}:{data:Data;order:Order;approve:()=>void;prepare:()=>void;cancel:()=>void;receive:()=>void;returnOrder:()=>void}) {
  const s=supplierById(o.supplier)
  return <div className="space-y-4"><Pill tone={statusTone(o.stage)}>{o.stage}</Pill>
    <div className={`${inset} grid gap-3 p-3 text-sm sm:grid-cols-2`}><div><b>{s.name}</b><p>{s.terms} · Expected {o.due}</p></div><div><b>{branches[o.branch]}</b><p>Created {timestamp(o.at)}</p></div></div>
    {(o.source||o.convertedTo)&&<p className="text-sm text-copy">{o.source?`Source requisition: ${o.source}`:`Converted to ${o.convertedTo}`}</p>}
    {o.notes&&<p className="break-words text-sm text-copy">{o.notes}</p>}
    {o.supplierUpdate&&<div className={`${inset} space-y-2 p-3 text-sm text-copy`}><b>Supplier update</b> <Pill tone={o.supplierUpdate.status==='Declined'?'error':'info'}>{o.supplierUpdate.status}</Pill><p className="break-words">{timestamp(o.supplierUpdate.at)}{o.supplierUpdate.reference?` · ${o.supplierUpdate.reference}`:''} · {o.supplierUpdate.note}</p></div>}
    {o.supplierInvoice&&<p className="break-words text-sm text-copy"><b>Supplier invoice:</b> {o.supplierInvoice.ref} · {money(o.supplierInvoice.amount)}</p>}
    <Table label="Order lines" min="min-w-[26rem]" heads={['Product','Ordered','Open','Rate','GST']} rows={o.lines.map(l=>({key:l.product,cells:[productFor(data,l.product).en,l.qty,o.stage==='Received'?0:outstanding(data,o,l.product),money(l.cost),`${l.tax}%`]}))}/>
    <p className="text-sm text-copy">Freight {money(o.freight)} · Discount {money(o.discount)} · <b className="text-navy">Total {money(orderTotal(o))}</b></p>
    <div className="flex flex-wrap gap-2">
      {o.stage==='Requisition'&&<Button kind="primary" onClick={prepare}>Prepare purchase order</Button>}
      {o.stage==='Pending approval'&&<Button kind="primary" onClick={approve}>Approve PO</Button>}
      {['Approved','Part received'].includes(o.stage)&&o.supplierUpdate?.status!=='Declined'&&<Button kind="primary" onClick={receive}>Go to receiving</Button>}
      {['Approved','Part received','Received'].includes(o.stage)&&<Button onClick={()=>download(`${o.id}.txt`,`${o.id} · ${s.name}\n${branches[o.branch]}\nExpected ${o.due} · ${s.terms}\n${o.lines.map(l=>`${productFor(data,l.product).en}: ${l.qty} × ${money(l.cost)}, GST ${l.tax}%`).join('\n')}\nTotal ${money(orderTotal(o))}\n${o.notes}`)}>Download PO</Button>}
      {['Part received','Received'].includes(o.stage)&&<Button onClick={returnOrder}>Record purchase return</Button>}
      {['Requisition','Pending approval','Approved'].includes(o.stage)&&!data.receipts.some(r=>r.order===o.id)&&<Button kind="danger" onClick={cancel}>Cancel {o.stage==='Requisition'?'requisition':'order'}</Button>}
    </div>
  </div>
}

function ReturnForm({data,order,save}:{data:Data;order:Order;save:(p:Product,qty:number,note:string,amount:number)=>void}) {
  const limits=order.lines.map(l=>{const good=data.receipts.filter(r=>r.order===order.id&&r.stage==='Posted').flatMap(r=>r.lines).filter(a=>a.product===l.product).reduce((n,a)=>n+changes(a,0).good,0)
    const returned=data.returns.filter(r=>r.order===order.id&&r.product===l.product).reduce((n,r)=>n+r.qty,0)
    return {p:productFor(data,l.product),max:Math.max(0,Math.min(available(stockFor(data,order.branch,l.product)),round(good-returned))),rate:l.cost*(1+l.tax/100)}})
  const [key,setKey]=useState(limits[0]?.p.id),[qty,setQty]=useState(1),[error,setError]=useState('')
  const selected=limits.find(x=>x.p.id===key)!
  return <form className="space-y-4" onSubmit={e=>{e.preventDefault();const note=String(new FormData(e.currentTarget).get('reason')).trim();if(!note||qty<=0||qty>selected.max){setError('Enter a reason and a return quantity within the available limit.');return}save(selected.p,qty,note,round(qty*selected.rate))}}>
    <p className="text-sm text-copy">{order.id} · Only accepted, unreserved stock can be returned. A demo credit estimate is recorded; no payment is issued.</p>
    <Choice label="Return product" value={`${selected.p.en} · ${selected.p.sku}`} options={limits.map(x=>`${x.p.en} · ${x.p.sku}`)} onChange={name=>{setKey(limits.find(x=>`${x.p.en} · ${x.p.sku}`===name)!.p.id);setQty(1)}}/>
    <Field label={`Packs to return (max ${selected.max})`}><Qty label="Return quantity" min={.01} max={selected.max} value={qty} change={setQty}/></Field>
    <Field label="Return reason"><Textarea name="reason" className="py-2" required maxLength={250}/></Field>
    <ErrorText text={error}/><p className="text-sm">Estimated credit including GST: <b>{money(round(qty*selected.rate))}</b></p>
    <div className={actions}><Button kind="danger" type="submit" disabled={selected.max<=0}>Review return</Button></div>
  </form>
}

function Discrepancies({line,expected}:{line:Arrival;expected:number}) {
  const a=changes(line,expected)
  return <span className="flex flex-wrap gap-1.5">{a.short>0&&<Pill tone="warning">{a.short} short</Pill>}{a.excess>0&&<Pill tone="warning">{a.excess} excess</Pill>}{line.damage>0&&<Pill tone="error">{line.damage} damaged</Pill>}{!a.short&&!a.excess&&!line.damage&&<Pill tone="good">No discrepancy</Pill>}</span>
}

function ReceiveForm({data,order,save}:{data:Data;order:Order;save:(r:Receipt)=>void}) {
  const [scan,setScan]=useState(''),[error,setError]=useState(''),[scanStatus,setScanStatus]=useState(''),[note,setNote]=useState(''),[final,setFinal]=useState(false)
  const expected=order.lines.map(l=>({...l,qty:outstanding(data,order,l.product)})).filter(l=>l.qty>0)
  const [lines,setLines]=useState<Arrival[]>(()=>expected.map(l=>({product:l.product,received:0,damage:0,batch:'',expiry:''})))
  const scanner=useRef<HTMLInputElement>(null)
  useEffect(()=>{scanner.current?.focus()},[])
  const change=(product:string,patch:Partial<Arrival>)=>{setLines(old=>old.map(x=>x.product===product?{...x,...patch}:x));setError('')}
  const scanOne=(e:FormEvent)=>{
    e.preventDefault()
    const key=scan.trim().toLowerCase()
    const line=lines.find(x=>{const p=productFor(data,x.product);return p.barcode.toLowerCase()===key||p.sku.toLowerCase()===key})
    if(!line){setError('That barcode or SKU is not on the open lines of this purchase order.');return}
    const received=round(line.received+1)
    change(line.product,{received});setScan('');setScanStatus(`${productFor(data,line.product).en}: ${received} packs scanned.`);scanner.current?.focus()
  }
  const discrepancy=lines.some(l=>l.received!==expected.find(x=>x.product===l.product)?.qty||l.damage>0)
  const send=(e:FormEvent)=>{
    e.preventDefault()
    if(!lines.some(l=>l.received>0)){setError('Scan or enter at least one received pack.');return}
    if(lines.some(l=>l.damage>l.received||l.received>0&&!l.batch.trim())){setError('Enter a batch for received stock. Damaged quantity cannot exceed received.');return}
    if(lines.some(l=>l.received>l.damage&&l.expiry&&l.expiry<day())){setError('Expired packs cannot be posted as sellable stock. Record them as damaged.');return}
    if(discrepancy&&!note.trim()){setError('Add a note explaining the shortage, excess or damage for the manager.');return}
    save({id:id('GRN'),order:order.id,expected,lines:lines.map(l=>({...l,batch:l.batch.trim()})),at:Date.now(),final:final||lines.every(l=>l.received>=expected.find(x=>x.product===l.product)!.qty),stage:discrepancy?'Manager review':'Posted',note:note.trim()})
  }
  return <div className="space-y-4">
    <div className={`${inset} space-y-2 p-4`}><form onSubmit={scanOne} className="flex flex-wrap items-end gap-2"><div className="min-w-0 flex-1 basis-48"><Field label="Scan barcode or enter SKU"><Input ref={scanner} name="scan" value={scan} onChange={e=>setScan(e.target.value)} placeholder="Scan and press Enter" className="h-16"/></Field></div><Button kind="primary" type="submit" className="h-16"><Icon name="scan"/>Add scan</Button></form><p className="text-sm text-copy">Keyboard scanner or manual entry. Try <b>{lines[0]?productFor(data,lines[0].product).barcode:'—'}</b>.</p><p role="status" className="text-sm font-semibold text-success">{scanStatus}</p></div>
    <form onSubmit={send} className="space-y-4">
      <Table label="Open delivery lines" min="min-w-[62rem]" heads={['Product','Ordered','Received','Short','Excess','Damaged','Batch','Expiry','Discrepancies']} rows={lines.map(l=>{const p=productFor(data,l.product),qty=expected.find(x=>x.product===l.product)!.qty,x=changes(l,qty);return {key:l.product,cells:[<div className="min-w-36"><b>{p.en}</b><p>{p.sku}</p></div>,qty,<Qty label={`${p.en} received`} value={l.received} change={received=>change(l.product,{received})}/>,x.short,x.excess,<Qty label={`${p.en} damaged`} value={l.damage} max={l.received} change={damage=>change(l.product,{damage})}/>,<Input aria-label={`${p.en} batch`} className="min-w-24" value={l.batch} maxLength={35} onChange={e=>change(l.product,{batch:e.target.value})}/>,<Input aria-label={`${p.en} expiry`} type="date" className="min-w-35" value={l.expiry} onChange={e=>change(l.product,{expiry:e.target.value})}/>,<Discrepancies line={l} expected={qty}/>]}})}/>
      <p className="text-sm text-copy">Ordered shows the balance due for this delivery. Received includes damaged packs. Leave expiry blank if it is not known.</p>
      {discrepancy&&<div className={`${inset} space-y-3 p-3`}><Pill tone="warning">Manager review required</Pill><Field label="Discrepancy note"><Textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={250} className="py-2"/></Field><label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><Input className="min-h-0! size-5! shrink-0 accent-accent-deep" type="checkbox" checked={final} onChange={e=>setFinal(e.target.checked)}/>Final delivery — close any short balance after review</label></div>}
      <ErrorText text={error}/><div className={actions}><Button type="submit" kind="primary">{discrepancy?'Submit for manager review':'Post GRN and update stock'}</Button></div>
    </form>
  </div>
}

function ReceiptDetail({receipt:r,order:o,data,readOnly,approve,reject,invoice}:{receipt:Receipt;order:Order;data:Data;readOnly:boolean;approve:()=>void;reject:()=>void;invoice:(i:Receipt['invoice'])=>void}) {
  const expected=receiptAmount(r,o)
  const [ref,setRef]=useState(r.invoice?.ref??o.supplierInvoice?.ref??''),[amount,setAmount]=useState(r.invoice?String(r.invoice.amount):o.supplierInvoice?String(o.supplierInvoice.amount):''),[error,setError]=useState('')
  const submit=(e:FormEvent)=>{
    e.preventDefault()
    if(!ref.trim()||!amount.trim()||!Number.isFinite(Number(amount))||Number(amount)<0){setError('Enter a valid invoice reference and amount.');return}
    if(data.receipts.some(x=>x.id!==r.id&&x.invoice?.ref.toLowerCase()===ref.trim().toLowerCase()&&data.orders.find(a=>a.id===x.order)?.supplier===o.supplier)){setError('This supplier invoice reference is already used on another GRN.');return}
    setError('');invoice({ref:ref.trim(),amount:round(Number(amount)),matched:round(Number(amount))===expected})
  }
  return <div className="space-y-4"><Pill tone={r.stage==='Posted'?'good':'warning'}>{r.stage}</Pill><p className="text-sm text-copy">{o.id} · {supplierById(o.supplier).name} · {timestamp(r.at)}</p>
    <Table label="Received quantities" min="min-w-[36rem]" heads={['Product','Ordered','Received','Sellable','Batch / expiry','Discrepancy']} rows={r.lines.map(l=>{const qty=r.expected.find(x=>x.product===l.product)!.qty;return {key:l.product,cells:[productFor(data,l.product).en,qty,l.received,changes(l,qty).good,<>{l.batch||'—'}<p>{l.expiry||'Not recorded'}</p></>,<Discrepancies line={l} expected={qty}/>]}})}/>
    {r.note&&<p className={`${inset} p-3 text-sm text-copy`}><b>Review note</b> · {r.note} {r.final?'· Close outstanding balance after approval.':''}</p>}
    {readOnly?<p className="text-sm text-copy">{r.stage==='Manager review'?'A store manager or owner must review this discrepancy before stock is posted.':'This receipt is posted. A store manager or owner can match the supplier invoice.'}</p>
    :r.stage==='Manager review'?<><p className="text-sm text-copy">Approval posts sellable packs and moves damaged packs to quarantine. Stock is unchanged until approval.</p><div className={actions}><Button kind="danger" onClick={reject}>Reject entry</Button><Button kind="primary" onClick={approve}>Approve and post GRN</Button></div></>
    :<form className="space-y-3" onSubmit={submit}><h3 className="font-extrabold text-navy">Invoice match</h3><p className="text-sm text-copy">PO total: {money(orderTotal(o))}. Accepted GRN value at PO rates and GST: <b>{money(expected)}</b>. Discounts are prorated; freight applies on the final GRN. No payment is made.</p>
      {r.invoice&&<Pill tone={r.invoice.matched?'good':'warning'}>{r.invoice.matched?'Matched — added to outstanding balance':`Mismatch · ${money(Math.abs(round(r.invoice.amount-expected)))} difference`}</Pill>}
      <div className={fields}><Field label="Supplier invoice reference"><Input value={ref} onChange={e=>setRef(e.target.value)} required maxLength={40}/></Field><Field label="Invoice total (₹)"><Input value={amount} onChange={e=>setAmount(e.target.value)} type="number" min="0" step=".01" required/></Field></div>
      <ErrorText text={error}/><div className={actions}><Button onClick={()=>download(`${r.id}.txt`,`${r.id} · ${o.id}\n${supplierById(o.supplier).name}\n${r.lines.map(l=>`${productFor(data,l.product).en}: ${l.received} received (${l.damage} damaged) · batch ${l.batch||'—'} · expiry ${l.expiry||'not recorded'}`).join('\n')}\nAccepted value ${money(expected)}`)}>Download GRN</Button><Button type="submit" kind="primary">Match invoice</Button></div>
    </form>}
  </div>
}

function SupplierProfile({supplier:s,data,branch}:{supplier:typeof suppliers[number];data:Data;branch:number}) {
  const [tab,setTab]=useState(0)
  const products=data.products.filter(p=>p.active&&s.cats.includes(p.category))
  const orders=data.orders.filter(o=>o.branch===branch&&o.supplier===s.id)
  const invoices=data.receipts.filter(r=>r.invoice?.matched&&orders.some(o=>o.id===r.order))
  const credits=data.returns.filter(r=>invoices.some(x=>x.order===r.order))
  const ledger=[...invoices.map(r=>({id:r.id,ref:r.invoice!.ref,at:r.at,type:'Matched invoice',amount:r.invoice!.amount})),...credits.map(r=>({id:r.id,ref:r.order,at:r.at,type:'Return credit (demo)',amount:-r.amount}))].sort((a,b)=>b.at-a.at)
  const balance=round(ledger.reduce((n,x)=>n+x.amount,0))
  return <div className="space-y-4">
    <div className={`${inset} grid gap-3 p-3 text-sm sm:grid-cols-2`}><div><b>{s.contact}</b><p>{s.place} · {s.id}</p></div><div className="break-all"><p>{s.phone}</p><p>{s.email}</p></div><div><b>{s.terms}</b><p>Payment terms</p></div><div><b>{money(balance)}</b><p>Outstanding at this branch</p></div></div>
    <Tabs labels={['Products','Quotes','Performance','Statement','Documents']} selected={tab} onChange={setTab}>
      {tab===0?<Table label="Supplier products" min="min-w-[20rem]" heads={['Product','SKU','Pack']} rows={products.map(p=>({key:p.id,cells:[p.en,p.sku,p.pack]}))}/>
      :tab===1?<Table label="Supplier quotations" min="min-w-[23rem]" heads={['Product','Rate excl. GST','Lead time','Terms']} rows={products.map(p=>({key:p.id,cells:[p.en,money(quotePrice(p,s.id)),`${s.lead} days`,s.terms]}))}/>
      :tab===2?<div className="grid gap-3 text-sm text-copy sm:grid-cols-2">{[['Delivery on time',`${s.onTime}%`],['Quality acceptance',`${s.quality}%`],['Typical lead time',`${s.lead} days`],['POs at this branch',String(orders.filter(o=>o.id.startsWith('PO-')&&o.stage!=='Cancelled').length)]].map(([k,v])=><div key={k} className={`${inset} p-3`}><b className="text-lg text-navy">{v}</b><p>{k}</p></div>)}<p className="sm:col-span-2">Performance rates and lead time are sample supplier metrics.</p></div>
      :tab===3?<div className="space-y-3"><p className="text-sm text-copy">Outstanding balance <b className="text-navy">{money(balance)}</b>. Matched invoices and estimated return credits only; settlements are not connected.</p><Table label="Supplier statement" min="min-w-[24rem]" heads={['Date','Reference','Entry','Amount']} rows={ledger.map(x=>({key:x.id,cells:[date(x.at),x.ref,x.type,money(x.amount)]}))}/>{ledger.length>0&&<Button onClick={()=>download(`${s.id}-statement.txt`,`${s.name} · ${branches[branch]}\n${ledger.map(x=>`${date(x.at)} · ${x.ref} · ${x.type} · ${money(x.amount)}`).join('\n')}\nOutstanding ${money(balance)}`)}>Download statement</Button>}</div>
      :<div className="space-y-3"><p className="text-sm text-copy">Sample document records. Downloads contain demo metadata, not verified originals.</p>{s.docs.map(doc=><div key={doc} className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3 text-sm`}><b>{doc}</b><Button onClick={()=>download(`${s.id}-${doc}.txt`,`${s.name} (${s.id})\n${doc}\nDemo record — not a compliance document.`)}>Download sample</Button></div>)}</div>}
    </Tabs>
  </div>
}
