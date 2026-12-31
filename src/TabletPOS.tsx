import { useState, type ReactNode } from 'react'
import { Button, Card, ListRow, Modal, Page, inset, totalCard } from './UI'
import { Chip, FIcon, Notice, useOffline } from './FulfilmentUI'
import type { Bill, Line } from './App'
import type { Client, ModuleData, Sale } from './store-modules-data'

type Product={name:string[];pack:string;sku:string;price:number;cat:number;barcode:string;available:number}
type MathResult={subtotal:number;discount:number;tax:number;total:number}
type PayState='ready'|'pending'|'failed'|'success'
type Payment={
  open:boolean;start:()=>void;close:()=>void;methods:{label:string[];icon:string}[];enabled:(i:number)=>boolean;
  method:number;choose:(i:number)=>void;state:PayState;setState:(s:PayState)=>void;received:string;setReceived:(s:string)=>void;
  paid:number;receipt:Bill|null;pendingAllowed:boolean;complete:()=>void;creditApproved:boolean;needsCreditPin:boolean;approveCredit:()=>void
}
type Props={
  products:Product[];categories:string[][];art:(i:number)=>ReactNode;ta:boolean;toggleLanguage:()=>void;branch:number;branches:string[][];
  selectBranch:(i:number)=>void;exit:()=>void;signOut:()=>void;bill:Bill;held:Bill[];customers:Client[];sales:Sale[];
  refunds:ModuleData['refunds'];favourites:number[];toggleFavourite:(id:number)=>void;totals:(bill:Bill)=>MathResult;
  money:(n:number)=>string;net:(line:Line)=>number;invoice:(id:number)=>string;add:(id:number,qty?:number)=>void;
  changeQty:(id:number,qty:number)=>void;restore:(line:Line)=>void;attach:(customer:number)=>void;discount:(amount:number)=>void;
  hold:()=>void;resume:(bill:Bill)=>void;refund:(sale:Sale)=>void;payment:Payment
}
type Dialog='menu'|'devices'|'scan'|'quantity'|'customer'|'discount'|'held'|'returns'|'favourites'|null
const touch='min-h-12! min-w-12 touch-manipulation'
const primary=`${touch} min-h-16!`
const group='flex flex-wrap items-center gap-2'
const label='text-sm font-bold text-copy'
const landscape='lg:landscape:'
const managerPin='2468'
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100
const weight=(n:number)=>Math.round(n*1000)/1000

function Heading({level=2,children,className=''}:{level?:1|2|3;children:ReactNode;className?:string}) {
  return <div role="heading" aria-level={level} className={`font-extrabold text-navy ${className}`}>{children}</div>
}
function Pad({value,change,decimal=false,limit=9,places=2,mask=false,name}:{value:string;change:(s:string)=>void;decimal?:boolean;limit?:number;places?:number;mask?:boolean;name:string}) {
  const append=(key:string)=>{
    if(value.length>=limit||key==='.'&&value.includes('.')||(key!=='.'&&(value.split('.')[1]?.length??0)>=places))return
    change(key==='.'&&!value?'0.':value+key)
  }
  return <div className="space-y-2">
    <div className={`${inset} flex min-h-12 items-center justify-between gap-2 px-3 py-2`}><span className={label}>{name}</span><output aria-label={name} className="break-all text-right text-xl font-extrabold tabular-nums">{mask?'•'.repeat(value.length)||'—':value||'—'}</output></div>
    <div role="group" aria-label={`${name} keypad`} className="grid grid-cols-3 gap-2">
      {['1','2','3','4','5','6','7','8','9',decimal?'.':'Clear','0','Delete'].map(k=><Button key={k} className={`${touch} px-1! text-lg`} onClick={()=>k==='Delete'?change(value.slice(0,-1)):k==='Clear'?change(''):append(k)}>{k}</Button>)}
    </div>
    {decimal&&<Button kind="ghost" className={touch} onClick={()=>change('')}>Clear amount</Button>}
  </div>
}
function DemoQR() {
  return <div className={`${inset} grid justify-items-center gap-2 p-3`}>
    <svg role="img" aria-label="Sample QR graphic, not a payable code" viewBox="0 0 25 25" className="size-24 rounded-sm bg-white p-2 text-navy">
      {[0,1,2].map(i=><g key={i} transform={`translate(${i===1?18:0} ${i===2?18:0})`}><rect x="0" y="0" width="7" height="7" fill="currentColor"/><rect x="1" y="1" width="5" height="5" fill="white"/><rect x="2" y="2" width="3" height="3" fill="currentColor"/></g>)}
      {Array.from({length:625},(_,i)=>{const x=i%25,y=Math.floor(i/25);return !((x<8&&y<8)||(x>16&&y<8)||(x<8&&y>16))&&(x*11+y*7+x*y*3)%13<5?<rect key={i} x={x} y={y} width="1" height="1" fill="currentColor"/>:null})}
    </svg>
    <p className={label}>Demo UPI QR · not payable</p>
  </div>
}
function TabletPayment({p,offline,printer,notify}:{p:Props;offline:boolean;printer:boolean;notify:(s:string)=>void}) {
  const pay=p.payment
  const [pin,setPin]=useState(''),[error,setError]=useState(''),[sharing,setSharing]=useState(false),[copied,setCopied]=useState('')
  const amount=Number(pay.received),cash=pay.method===0,split=pay.method===3,credit=pay.method===4
  const ready=pay.pendingAllowed&&(!offline||cash)
  const receipt=pay.receipt
  const text=receipt?[p.invoice(receipt.id),p.branches[p.branch][0],...receipt.lines.map(l=>`${l.qty} × ${p.products[l.id].name[0]} — ${p.money(p.net(l))}`),`Discount: ${p.money(p.totals(receipt).discount)}`,`GST: ${p.money(p.totals(receipt).tax)}`,`Total: ${p.money(pay.paid)}`,`Tender: ${pay.methods[pay.method].label[0]}`].join('\n'):''
  return <div className="space-y-3">
    <div className={`${totalCard} flex flex-wrap items-center justify-between gap-2 p-4`}><span className="text-sm font-bold">{receipt?'Receipt total':'Amount due'}</span><strong className="text-2xl">{p.money(pay.paid)}</strong></div>
    {pay.state==='ready'&&<>
      <div role="group" aria-label="Payment method" className="grid grid-cols-2 gap-2 min-[450px]:grid-cols-3">{pay.methods.map((m,i)=>pay.enabled(i)&&<Button key={m.icon} className={primary} aria-pressed={pay.method===i} disabled={offline&&i!==0} onClick={()=>{pay.choose(i);setPin('');setError('')}}>{m.label[p.ta?1:0]}</Button>)}</div>
      {offline&&<Notice tone="warn">Offline · only simulated cash is available. No transactions are sent.</Notice>}
      {pay.method<0&&<p className={label}>Select an available payment method.</p>}
      {(cash||split)&&<>
        <Pad name={cash?'Cash received (₹)':'Cash portion (₹)'} value={pay.received} change={pay.setReceived} decimal/>
        <div className={group}>{(cash?[pay.paid,Math.ceil(pay.paid/100)*100,Math.ceil(pay.paid/500)*500]:[round(pay.paid/2)]).filter((v,i,a)=>a.indexOf(v)===i).map(v=><Button className={touch} key={v} onClick={()=>pay.setReceived(String(v))}>{p.money(v)}</Button>)}</div>
        <div className={`${inset} flex flex-wrap justify-between gap-2 p-3 text-sm font-bold`}><span>{cash?'Change due':'Remaining on UPI'}</span><span>{p.money(Math.max(0,round(cash?amount-pay.paid:pay.paid-amount)))}</span></div>
        {pay.received&&!pay.pendingAllowed&&<p className={label}>{cash?'Enter at least the full amount due.':'Cash must be greater than zero and below the total.'}</p>}
      </>}
      {(pay.method===1||split)&&<DemoQR/>}
      {pay.method===2&&<Notice tone="info">Demo card terminal · continue to simulate settlement.</Notice>}
      {credit&&(p.bill.customer<0?<Notice tone="warn">Attach a customer to the bill before using credit.</Notice>:<>
        <p className={label}>Credit for {p.customers[p.bill.customer]?.name}</p>
        {pay.needsCreditPin&&!pay.creditApproved&&<><Pad value={pin} change={v=>{setPin(v);setError('')}} mask limit={4} name="Manager PIN"/><p className={label}>Demo manager PIN: {managerPin}</p><Button className={touch} onClick={()=>pin===managerPin?pay.approveCredit():setError('Incorrect demo PIN.')}>Authorise credit</Button></>}
      </>)}
      {error&&<Notice>{error}</Notice>}
      <Button kind="primary" className={`${primary} w-full`} disabled={!ready} onClick={()=>pay.setState('pending')}>Continue to confirmation</Button>
    </>}
    {pay.state==='pending'&&<><Notice tone="warn">Payment pending · the bill is not yet paid.</Notice>{offline&&!cash&&<Notice tone="warn">Reconnect or switch to cash to continue.</Notice>}<div className={group}><Button className={primary} kind="primary" disabled={!ready} onClick={pay.complete}>Confirm demo {credit?'credit':'payment'}</Button><Button className={touch} kind="danger" onClick={()=>pay.setState('failed')}>Simulate failure</Button>{offline&&!cash&&<Button className={touch} onClick={()=>pay.setState('ready')}>Switch method</Button>}</div></>}
    {pay.state==='failed'&&<><Notice>Payment failed. Nothing was charged; the bill is still open.</Notice><Button className={primary} kind="primary" onClick={()=>pay.setState('ready')}>Try again</Button></>}
    {pay.state==='success'&&receipt&&<>
      <Chip tone="good" icon="check">{credit?'Credit recorded':'Payment successful'}</Chip>
      <div className={`${inset} space-y-2 p-3 text-sm`}><p className="font-extrabold">{p.invoice(receipt.id)} · {p.branches[p.branch][p.ta?1:0]}</p>{receipt.lines.map(l=><div key={l.id} className="flex justify-between gap-2"><span>{l.qty} × {p.products[l.id].name[p.ta?1:0]}</span><b className="shrink-0">{p.money(p.net(l))}</b></div>)}
        <p>Discount: {p.money(p.totals(receipt).discount)} · GST: {p.money(p.totals(receipt).tax)}</p>
        <p>{pay.methods[pay.method].label[0]}{cash?` · Change ${p.money(round(amount-pay.paid))}`:split?` · Cash ${p.money(amount)} · UPI ${p.money(round(pay.paid-amount))}`:''}</p>
      </div>
      {!printer&&<Notice tone="warn">Printer unavailable. You can still share this receipt.</Notice>}
      <div className={group}><Button className={touch} disabled={!printer} onClick={()=>{setError('Demo print completed. No printer was contacted.');notify('Demo print completed')}}><FIcon name="print"/>Print receipt</Button><Button className={touch} aria-expanded={sharing} onClick={()=>{setSharing(!sharing);setCopied('')}}>Share receipt</Button></div>
      {error&&<p role="status" className={label}>{error}</p>}
      {sharing&&<div className="space-y-2"><p className={label}>Shareable demo receipt</p><pre className={`${inset} select-text whitespace-pre-wrap break-words p-3 text-sm`}>{text}</pre><Button className={touch} onClick={async()=>{try{await navigator.clipboard.writeText(text);setCopied('Receipt copied.')}catch{setCopied('Copy is unavailable in this preview. The receipt text is shown above.')}}}>Copy receipt</Button>{copied&&<p role="status" className={label}>{copied}</p>}</div>}
      <Button kind="primary" className={`${primary} w-full`} onClick={pay.close}>New bill</Button>
    </>}
  </div>
}

export default function TabletPOS(p:Props) {
  const [category,setCategory]=useState(0),[collection,setCollection]=useState<'all'|'frequent'|'favourites'>('all')
  const [query,setQuery]=useState(''),[keys,setKeys]=useState(false),[numericKeys,setNumericKeys]=useState(false)
  const [sheet,setSheet]=useState(false),[dialog,setDialog]=useState<Dialog>(null),[notice,setNotice]=useState('')
  const [value,setValue]=useState(''),[pin,setPin]=useState(''),[error,setError]=useState(''),[unit,setUnit]=useState<'kg'|'g'>('kg')
  const [editId,setEditId]=useState(0),[existing,setExisting]=useState(false),[returnSale,setReturnSale]=useState<Sale|null>(null)
  const [undo,setUndo]=useState<{bill:number;line:Line}|null>(null),[camera,setCamera]=useState(true),[printer,setPrinter]=useState(true),[offlineMode,setOfflineMode]=useState(false),[sampleId,setSampleId]=useState(1)
  const offline=useOffline()||offlineMode
  const tr=(v:readonly string[])=>v[p.ta?1:0]
  const math=p.totals(p.bill)
  const names=p.products.map(v=>tr(v.name))
  const counts=p.products.map((v,i)=>p.sales.filter(s=>!p.refunds[s.id]).reduce((n,s)=>n+s.lines.filter(l=>l.product===`P-${i+1}`||l.name===v.name[0]).reduce((sum,l)=>sum+l.qty,0),0))
  const frequent=counts.map((n,i)=>({n,i})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,6).map(x=>x.i)
  const catalog=(collection==='frequent'?frequent:p.products.map((_,i)=>i)).filter(i=>{
    const v=p.products[i]
    return (category===0||v.cat===category)&&(collection!=='favourites'||p.favourites.includes(i))&&query.toLowerCase().trim().split(/\s+/).every(word=>[...v.name,v.sku,v.barcode].join(' ').toLowerCase().includes(word))
  })
  const close=()=>{setDialog(null);setError('')}
  const open=(next:Dialog)=>{setValue(next==='discount'?String(p.bill.discount||''):'');setPin('');setError('');setReturnSale(null);setDialog(next)}
  const loose=(i:number)=>p.products[i].cat===3
  const currentQty=(i:number)=>p.bill.lines.find(l=>l.id===i)?.qty??0
  const canAdd=(i:number,n=loose(i)?.001:1)=>weight(currentQty(i)+n)<=p.products[i].available
  const action=(id:number)=>{
    if(!canAdd(id))return
    if(loose(id)){setEditId(id);setExisting(false);setUnit('kg');open('quantity');setValue('1')}
    else {p.add(id);setNotice(`${names[id]} added`)}
  }
  const remove=(line:Line)=>{setUndo({bill:p.bill.id,line});p.changeQty(line.id,0);setNotice(`${names[line.id]} removed`)}
  const restore=()=>{if(!undo||undo.bill!==p.bill.id)return;if(!canAdd(undo.line.id,undo.line.qty)){setNotice('Not enough available stock to undo this removal.');return}p.restore(undo.line);setUndo(null);setNotice(`${names[undo.line.id]} restored`)}
  const showQuantity=(l:Line)=>{setEditId(l.id);setExisting(true);setUnit('kg');open('quantity');setValue(String(l.qty))}
  const doHold=()=>{p.hold();setUndo(null);setNotice(`${p.invoice(p.bill.id)} held`)}
  const selectCollection=(next:typeof collection)=>{setCollection(next);setCategory(0);setQuery('')}
  const totalDock=<div className={`${totalCard} flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-3`}>
    <div className="min-w-0"><p className="text-sm font-semibold text-indigo-100">Total payable</p><p className="break-words text-2xl font-extrabold tabular-nums sm:text-3xl" aria-live="polite">{p.money(math.total)}</p></div>
    <div className={group}><Button className={`${touch} lg:landscape:hidden`} aria-expanded={sheet} aria-controls="tablet-bill" onClick={()=>{setSheet(!sheet);setKeys(false)}}>{sheet?'Hide bill':'View bill'} · {p.bill.lines.length}</Button><Button kind="primary" className={`${primary} px-6 text-base`} disabled={!p.bill.lines.length} onClick={()=>{setKeys(false);p.payment.start()}}>Pay <FIcon name="arrow"/></Button></div>
  </div>
  return <Page instant className="mx-auto flex min-h-dvh max-w-[84rem] flex-col lg:px-4 lg:py-4 [&_dialog>div:first-child>button]:size-12!">
    <div className="flex h-dvh min-h-0 flex-col bg-canvas lg:h-[calc(100dvh-2rem)] lg:rounded-xl lg:border-8 lg:border-navy lg:shadow-raised">
      <header className={`${totalCard} flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-none px-3 py-2 sm:px-4`}>
        <div className="flex min-w-0 items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-md bg-white/15"><FIcon name="store" size={24}/></span><div className="min-w-0"><p className="text-sm font-semibold text-indigo-100">Marudham Market · {tr(p.branches[p.branch])}</p><Heading level={1} className="text-xl text-white! sm:text-2xl">Tablet POS</Heading></div></div>
        <div className={group}><Chip icon={offline?'alert':'check'} tone={offline?'warn':'good'}>{offline?'Offline':'Demo online'}</Chip><Button className={touch} onClick={()=>open('devices')}>Devices</Button><Button className={touch} onClick={()=>open('menu')}>Menu</Button></div>
      </header>
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-3 p-3 lg:landscape:grid-cols-[minmax(0,1fr)_minmax(22rem,36%)] lg:landscape:grid-rows-1 lg:landscape:p-4">
        <div className="flex min-h-0 min-w-0 flex-col gap-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Button kind="inset" className={`${primary} min-w-0 justify-start text-left`} aria-label="Search products" aria-expanded={keys} onClick={()=>{setKeys(!keys);setSheet(false)}}><FIcon name="search"/><span className="min-w-0 break-all">{query||'Search products, SKU or barcode'}</span></Button>
            <Button className={primary} onClick={()=>open('scan')}><FIcon name="scan"/>Scan</Button>
          </div>
          {!keys&&<>
            <div role="group" aria-label="Product collections" className={group}>{([['all','Catalogue'],['frequent','Frequently sold'],['favourites','Favourites']] as const).map(([v,text])=><Button key={v} className={touch} aria-pressed={v===collection} onClick={()=>selectCollection(v)}>{text}</Button>)}{collection==='favourites'&&<Button className={touch} kind="ghost" onClick={()=>open('favourites')}>Edit favourites</Button>}</div>
            <div role="group" aria-label="Product categories" className="grid grid-cols-3 gap-2 xl:grid-cols-6">{p.categories.map((v,i)=><Button key={i} className={`${touch} min-w-0 px-1! py-1 text-center leading-normal [overflow-wrap:anywhere]`} aria-pressed={category===i} onClick={()=>setCategory(i)}>{tr(v)}</Button>)}</div>
          </>}
          <div role="region" aria-label="Product results" className="min-h-24 flex-1 overflow-y-auto overscroll-contain p-1">
            {catalog.length?<div className="grid grid-cols-2 gap-3 min-[660px]:grid-cols-3">{catalog.map(i=>{
              const v=p.products[i],left=weight(v.available-currentQty(i)),low=v.available<=5
              return <Button key={v.sku} className="flex h-full min-h-40 min-w-0 touch-manipulation flex-col items-stretch justify-start gap-2 p-2! text-left" disabled={!canAdd(i)} aria-label={`Add ${names[i]}`} onClick={()=>action(i)}>
                <span className="relative block h-16 overflow-hidden rounded-sm lg:h-20">{p.art(i)}{p.favourites.includes(i)&&<span aria-hidden="true" className="absolute top-1 right-1 rounded-full bg-surface px-2 py-1 text-accent-deep">★</span>}</span>
                <span className="text-sm font-extrabold leading-normal [overflow-wrap:anywhere]">{names[i]}</span>
                <span className="flex flex-wrap items-center justify-between gap-1 text-sm"><span className="text-copy">{loose(i)?'Loose · per kg':v.pack}</span><b>{p.money(v.price)}</b></span>
                <span className="mt-auto"><Chip icon={left<=0||low?'alert':'check'} tone={left<=0?'error':low?'warn':'good'}>{left<=0?'No stock left':low?`${left} ${loose(i)?'kg':'packs'} left`:'In stock'}</Chip></span>
              </Button>
            })}</div>:<Card instant className="space-y-2 p-4"><Heading>No products found</Heading><p className={label}>{collection==='favourites'?'Add favourites with Edit favourites, or clear the filters.':'Try a different search or category.'}</p><Button className={touch} onClick={()=>selectCollection('all')}>Clear filters</Button></Card>}
          </div>
          {keys&&<div className={`${inset} shrink-0 space-y-2 p-2`} aria-label="On-screen search keyboard">
            <div className={group}><Button className={touch} onClick={()=>setNumericKeys(!numericKeys)}>{numericKeys?'ABC':'123'}</Button><Button className={touch} onClick={()=>setQuery('')}>Clear</Button><Button kind="primary" className={`${touch} ml-auto`} onClick={()=>setKeys(false)}>Done</Button></div>
            <div className="grid max-h-[30dvh] grid-cols-5 gap-2 overflow-y-auto p-1 min-[550px]:grid-cols-9">
              {(numericKeys?'1234567890-':'QWERTYUIOPASDFGHJKLZXCVBNM').split('').map(k=><Button key={k} className={`${touch} px-0!`} onClick={()=>setQuery(q=>(q+k).slice(0,40))}>{k}</Button>)}
              <Button className={`${touch} col-span-2`} onClick={()=>setQuery(q=>(q+' ').slice(0,40))}>Space</Button><Button className={`${touch} col-span-2`} onClick={()=>setQuery(q=>q.slice(0,-1))}>Delete</Button>
            </div>
          </div>}
        </div>
        <Card instant as="section" aria-label="Current bill" className="flex min-h-0 min-w-0 flex-col gap-2 p-2 sm:p-3">
          <div id="tablet-bill" className={`${sheet?'flex max-h-[50dvh]':'hidden'} min-h-0 flex-col gap-2 lg:landscape:flex lg:landscape:max-h-none lg:landscape:flex-1`}>
            <div className="flex flex-wrap items-center justify-between gap-2"><div><Heading className="text-xl">Current bill</Heading><p className={label}>{p.invoice(p.bill.id)} · {p.bill.lines.length} lines</p></div><Button className={touch} kind="inset" onClick={()=>open('customer')}><FIcon name="user"/>{p.customers[p.bill.customer]?.name??'Walk-in'}</Button></div>
            <div className={group}>
              <Button className={touch} disabled={!p.bill.lines.length} onClick={doHold}>Hold</Button><Button className={touch} onClick={()=>open('held')}>Held ({p.held.length})</Button>
              <Button className={touch} disabled={!p.bill.lines.length} onClick={()=>open('discount')}>Discount</Button><Button className={touch} onClick={()=>open('returns')}>Returns</Button>
            </div>
            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-1" aria-label="Bill lines">
              {p.bill.lines.map(l=><ListRow key={l.id} className="space-y-2 p-2.5">
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-sm font-bold leading-normal [overflow-wrap:anywhere]">{names[l.id]}</p><p className={label}>{loose(l.id)?`${l.qty} kg`:p.products[l.id].pack} · {p.money(p.products[l.id].price)}{loose(l.id)?'/kg':''}</p></div><b className="shrink-0 text-sm">{p.money(p.net(l))}</b></div>
                <div className={group}>
                  <Button className={`${touch} text-lg`} aria-label={`Decrease ${names[l.id]}`} onClick={()=>{const next=weight(l.qty-(loose(l.id)?.1:1));if(next<=0)remove(l);else p.changeQty(l.id,next)}}>−</Button>
                  <Button className={touch} kind="inset" aria-label={`Enter ${loose(l.id)?'weight':'quantity'} for ${names[l.id]}`} onClick={()=>showQuantity(l)}>{l.qty}{loose(l.id)?' kg':''}</Button>
                  <Button className={`${touch} text-lg`} aria-label={`Increase ${names[l.id]}`} disabled={!canAdd(l.id,loose(l.id)?.1:1)} onClick={()=>p.changeQty(l.id,l.qty+(loose(l.id)?.1:1))}>+</Button>
                  <Button className={`${touch} ml-auto`} kind="danger" aria-label={`Remove ${names[l.id]}`} onClick={()=>remove(l)}>Remove</Button>
                </div>
              </ListRow>)}
              {!p.bill.lines.length&&<li className="grid min-h-24 place-content-center text-center text-sm font-semibold text-copy">Tap a product or scan a demo barcode to start.</li>}
            </ul>
            <p className={label}>Subtotal {p.money(math.subtotal)} · GST {p.money(math.tax)}{math.discount>0?` · Discount −${p.money(math.discount)}`:''}</p>
          </div>
          {(notice||undo?.bill===p.bill.id)&&<div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-1"><p role="status" className={`${label} min-w-0 flex-1 break-words`}>{notice}</p>{undo?.bill===p.bill.id&&<Button className={touch} onClick={restore}>Undo</Button>}</div>}
          {totalDock}
        </Card>
      </div>
    </div>
    <Modal instant open={!!dialog} onClose={close} title={dialog==='menu'?'Tablet menu':dialog==='devices'?'Demo devices':dialog==='scan'?'Camera barcode scan':dialog==='quantity'?`${loose(editId)?'Enter weight':'Enter quantity'} · ${names[editId]}`:dialog==='customer'?'Customer lookup':dialog==='discount'?'Bill discount':dialog==='held'?'Held bills':dialog==='returns'?'Returns':'Edit favourites'}>
      {dialog==='menu'&&<div className="grid gap-2"><Button className={primary} kind="primary" onClick={close}>Back to Tablet POS</Button><Button className={touch} onClick={p.exit}>Desktop POS</Button><Button className={touch} onClick={p.toggleLanguage}>{p.ta?'Show English product names':'Show Tamil product names'}</Button><Heading>Branch</Heading>{p.branches.map((b,i)=><Button className={touch} key={i} aria-pressed={p.branch===i} onClick={()=>{if(p.branch!==i)p.selectBranch(i);else close()}}>{tr(b)}</Button>)}<Button className={touch} kind="danger" onClick={p.signOut}>Sign out</Button></div>}
      {dialog==='devices'&&<div className="space-y-3"><p className={label}>These controls simulate device and connection states. No hardware is accessed.</p><div className="grid gap-2">
        {[['Camera scanner',camera,()=>setCamera(!camera)],['Receipt printer',printer,()=>setPrinter(!printer)],['Offline mode',offlineMode,()=>setOfflineMode(!offlineMode)]].map(([name,on,toggle])=><Button key={String(name)} className={`${touch} justify-between`} aria-pressed={Boolean(on)} onClick={toggle as ()=>void}>{String(name)} <b>{on?'On':'Off'}</b></Button>)}</div>
        {!camera&&<Notice tone="warn">Scanner unavailable · add products by touch instead.</Notice>}{!printer&&<Notice tone="warn">Printer unavailable · share the receipt instead.</Notice>}{offline&&<Notice tone="warn">Offline · cash demo only.</Notice>}</div>}
      {dialog==='scan'&&(camera?<div className="space-y-3">
        <div className={`${totalCard} grid min-h-28 place-content-center gap-2 p-4 text-center`}><div className="mx-auto"><FIcon name="scan" size={40}/></div><p className="text-sm font-bold">Simulated camera viewfinder</p></div><p className={label}>Select a sample barcode, then simulate scanning.</p>
        <div className="grid gap-2">{p.products.slice(0,3).map((v,i)=><Button key={v.sku} className={`${touch} flex-wrap justify-between`} aria-pressed={i===sampleId} onClick={()=>setSampleId(i)}>{names[i]} <span className="text-copy">{v.barcode}</span></Button>)}</div>
        <Button className={`${primary} w-full`} kind="primary" disabled={!canAdd(sampleId)} onClick={()=>{close();action(sampleId)}}>Simulate scan</Button>{!canAdd(sampleId)&&<Notice tone="warn">This sample item is out of available stock.</Notice>}</div>:<div className="space-y-3"><Notice>Scanner unavailable. No camera access was attempted.</Notice><div className={group}><Button className={touch} onClick={()=>open('devices')}>Device settings</Button><Button className={touch} onClick={()=>{close();setKeys(true);setSheet(false)}}>Search products</Button></div></div>)}
      {dialog==='quantity'&&<div className="space-y-3">
        {loose(editId)&&<div role="group" aria-label="Weight unit" className={group}>{(['kg','g'] as const).map(u=><Button key={u} className={touch} aria-pressed={u===unit} onClick={()=>{if(u===unit)return;setValue(value?String(weight(Number(value)*(u==='g'?1000:.001))):'');setUnit(u);setError('')}}>{u}</Button>)}</div>}
        <Pad value={value} change={v=>{setValue(v);setError('')}} name={loose(editId)?`Weight (${unit})`:'Number of packs'} decimal={loose(editId)&&unit==='kg'} places={3}/>
        <p className={label}>{p.products[editId].available} {loose(editId)?'kg':'packs'} available at this branch.</p>{error&&<Notice>{error}</Notice>}
        <Button kind="primary" className={`${primary} w-full`} onClick={()=>{const n=weight(Number(value)/(loose(editId)&&unit==='g'?1000:1));const total=n+(existing?0:currentQty(editId));if(!Number.isFinite(n)||n<=0||weight(total)>p.products[editId].available){setError('Enter a positive amount within available stock.');return}if(existing)p.changeQty(editId,n);else p.add(editId,n);setNotice(`${names[editId]} ${existing?'updated':'added'}`);close()}}>{existing?'Update line':'Add to bill'}</Button>
      </div>}
      {dialog==='customer'&&<div className="space-y-3"><Pad value={value} change={setValue} name="Phone number" limit={10}/><div className="grid gap-2">{p.customers.map((c,i)=>(!value||c.phone.includes(value))&&<Button className={`${touch} flex-wrap justify-between`} key={c.id} onClick={()=>{p.attach(i);setNotice(`Customer: ${c.name}`);close()}}>{c.name}<span>{c.phone}</span></Button>)}{value&&!p.customers.some(c=>c.phone.includes(value))&&<p className={label}>No matching customer.</p>}<Button className={touch} onClick={()=>{p.attach(-1);setNotice('Walk-in customer selected');close()}}>Use walk-in</Button></div></div>}
      {dialog==='discount'&&<div className="space-y-3"><Pad name="Discount amount (₹)" value={value} change={v=>{setValue(v);setError('')}} decimal/><Pad name="Manager PIN" value={pin} change={v=>{setPin(v);setError('')}} mask limit={4}/><p className={label}>Demo manager PIN: {managerPin} · Maximum discount {p.money(round(math.subtotal*.25))} (25%).</p>{error&&<Notice>{error}</Notice>}<Button className={`${primary} w-full`} kind="primary" onClick={()=>{const n=Number(value);if(pin!==managerPin){setError('Incorrect demo manager PIN.');return}if(!value||!Number.isFinite(n)||n<0||n>round(math.subtotal*.25)){setError('Enter an amount within the manager limit.');return}p.discount(round(n));setNotice('Bill discount applied');close()}}>Apply discount</Button></div>}
      {dialog==='held'&&<div className="space-y-3">{p.bill.lines.length>0&&p.held.length>0&&<Notice tone="info">Resuming a bill will hold the current bill.</Notice>}{p.held.length?p.held.map(b=><div className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3`} key={b.id}><div><b>{p.invoice(b.id)} · {p.money(p.totals(b).total)}</b><p className={label}>{b.lines.length} lines · {p.customers[b.customer]?.name??'Walk-in'}</p></div><Button className={touch} kind="primary" aria-label={`Resume ${p.invoice(b.id)}`} onClick={()=>{p.resume(b);setUndo(null);setNotice(`${p.invoice(b.id)} resumed`);close()}}>Resume</Button></div>):<p className={label}>No held bills at this branch.</p>}</div>}
      {dialog==='returns'&&<div className="space-y-3">{returnSale?<><Notice tone="warn">Record a full demo return of {p.money(returnSale.total)}. No money moves and stock is not restocked.</Notice><Pad value={pin} change={v=>{setPin(v);setError('')}} mask limit={4} name="Manager PIN"/><p className={label}>Demo manager PIN: {managerPin}</p>{error&&<Notice>{error}</Notice>}<div className={group}><Button className={touch} onClick={()=>{setReturnSale(null);setPin('');setError('')}}>Back to receipts</Button><Button kind="danger" className={primary} onClick={()=>{if(pin!==managerPin){setError('Incorrect demo manager PIN.');return}p.refund(returnSale);setNotice('Demo return recorded');close()}}>Confirm demo return</Button></div></>:<>
        <p className={label}>Choose a confirmed, non-credit receipt from this branch.</p>{[...p.sales].reverse().filter(s=>s.tender!==4).map(s=><Button key={s.id} className={`${touch} w-full flex-wrap justify-between`} disabled={!!p.refunds[s.id]} onClick={()=>setReturnSale(s)}>{s.id.split(':').at(-1)} · {p.money(s.total)} <span>{p.refunds[s.id]?'Returned':'Review return'}</span></Button>)}{!p.sales.some(s=>s.tender!==4)&&<p className={label}>No eligible receipts yet.</p>}
      </>}</div>}
      {dialog==='favourites'&&<div className="grid gap-2">{names.map((name,id)=><Button key={id} className={`${touch} justify-between`} aria-pressed={p.favourites.includes(id)} onClick={()=>p.toggleFavourite(id)}>{name}<span aria-hidden="true">{p.favourites.includes(id)?'★':'☆'}</span></Button>)}</div>}
    </Modal>
    <Modal instant open={p.payment.open} onClose={p.payment.close} title={p.payment.state==='success'?'Receipt':'Collect payment'}>{p.payment.open&&<TabletPayment p={p} offline={offline} printer={printer} notify={setNotice}/>}</Modal>
  </Page>
}
