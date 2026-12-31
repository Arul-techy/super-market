import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ownerRanges, ownerSnapshot, ownerWindow, type OwnerDecision, type OwnerEvent, type OwnerRange, type OwnerScenario } from './owner-data'
import { CapsuleComparison, DataDonut, DataMini, DataProgress, RingGauge } from './DataVisuals'
import { Button, Card, Drawer, Dropdown, Input, ListRow, Modal, MotionList, NavAction, Page, Segments, Sidebar, Skeleton, TableRow, Textarea, Toast, Toggle, inset, panel, rowIcon, sidebarPanel, softTile, totalCard, variants } from './UI'
import Operations, { operationLabels, operationPages, type OperationPage } from './Operations'
import { available, branches as operationBranches, categories as operationCategories, day, id, seed, stockFor, supplierById } from './operations-data'
import { initialDriver, partner, seedOrders, transition, type Send } from './fulfilment-data'
import { initialSetup, isPortalRole, type LoginRole, type PortalRole } from './setup-data'
import { initialPortal, supplierAccountId, withAudit } from './portal-data'
import { initialModules, moduleLabels, modulePages, type ModulePage, type Sale } from './store-modules-data'
import { controlLabels, controlPages, initialControl, type ControlPage } from './control-data'

const Customer = lazy(()=>import('./Customer'))
const DeliveryPartner = lazy(()=>import('./DeliveryPartner'))
const StoreFulfilment = lazy(()=>import('./StoreFulfilment'))
const AccessSetup = lazy(()=>import('./AccessSetup'))
const WorkspaceLogin = lazy(()=>import('./AccessSetup').then(module=>({default:module.WorkspaceLogin})))
const StoreModules = lazy(()=>import('./StoreModules'))
const IntelligenceControl = lazy(()=>import('./IntelligenceControl'))
const Stage7 = lazy(()=>import('./Stage7'))
const TabletPOS = lazy(()=>import('./TabletPOS'))

const paths: Record<string, string> = {
  basket:'M3 10h18l-2 10H5L3 10Zm4 0 5-7 5 7M9 14v3m6-3v3', store:'M3 9l2-5h14l2 5v3a3 3 0 0 1-4 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-4-2V9Zm0 0h18M5 14v6h14v-6m-9 6v-4h4v4',
  cart:'M2 3h3l3 12h11l3-9H6m3 13h.01m9 0h.01M10 19a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm9 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z', clock:'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  layers:'m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5', help:'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  chevron:'m6 9 6 6 6-6', right:'m9 18 6-6-6-6', arrow:'M4 12h16m-6-6 6 6-6 6', scan:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 8v8m3-8v8m4-8v8m3-8v8',
  search:'M21 21l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z', receipt:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2V3Zm4 6h6m-6 4h6', plus:'M12 5v14M5 12h14', minus:'M5 12h14',
  trash:'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7', pause:'M9 5v14m6-14v14', user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  tag:'M20 13l-7 7a2 2 0 0 1-3 0l-7-7V4h9l8 6a2 2 0 0 1 0 3ZM7.5 8h.01', keyboard:'M3 6h18v12H3V6Zm3 4h.01m4 0h.01m4 0h.01m4 0h.01M7 14h10', globe:'M2 12h20m0 0a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 2a18 18 0 0 1 0 20 18 18 0 0 1 0-20Z',
  menu:'M4 6h16M4 12h16M4 18h16', close:'m6 6 12 12M18 6 6 18', check:'m5 12 4 4L19 6', info:'M12 11v5m0-8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  cash:'M2 5h20v14H2V5Zm3 5v4m14-4v4m-4-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', upi:'M3 3h7v7H3V3Zm11 0h7v7h-7V3ZM3 14h7v7H3v-7Zm11 0h3v3h4v4h-7v-7Z', card:'M3 5h18v14H3V5Zm0 5h18M6 15h4', split:'M5 12h6m0 0 5-6h4m-9 6 5 6h4',
  alert:'M12 8v5m0 3h.01M12 3 2 21h20L12 3Z', print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6v-7Zm11-3h.01', edit:'M4 16v4h4L20 8l-4-4L4 16Zm10-10 4 4',
  grid:'M3 3h7v7H3V3Zm11 0h7v7h-7V3ZM3 14h7v7H3v-7Zm11 0h7v7h-7v-7Z', grain:'M5 21 18 5m-7 9C5 15 3 12 4 8c5 0 7 2 7 6Zm3-3c-1-5 1-8 6-9 1 5-1 8-6 9Zm-5 6c3 2 7 1 9-3-3-2-7-1-9 3Z', milk:'M7 8 10 3h7l2 5v13H5V8h14m-9-5v5m3 4c3 3 3 5 0 5s-3-2 0-5Z', leaf:'M20 4C9 3 4 7 4 14a6 6 0 0 0 6 6c7 0 11-5 10-16ZM4 20 15 9', cookie:'M20 9a8 8 0 1 1-8-6 4 4 0 0 0 4 4 4 4 0 0 0 4 2Zm-10 2h.01m4 5h.01m-6 0h.01', drink:'M6 8h12l-2 13H8L6 8Zm6 0 2-5h5M4 8h16',
  chart:'M3 3v18h18M7 15l4-5 4 3 5-7', percent:'M5 19 19 5M10 7.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm9 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  box:'m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Zm-9 4.5 9 4.5 9-4.5M12 12v9M7.5 5.25l9 4.5', bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-8 12a2 2 0 0 0 4 0', calendar:'M3 6h18v15H3V6Zm4-3v6m10-6v6M3 11h18', spark:'M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z', up:'M12 19V5m-5 5 5-5 5 5', down:'M12 5v14m-5-5 5 5 5-5',
}
function Icon({name, size=20}:{name:string;size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name] ?? paths.info}/></svg>
}
const tones={success:'bg-green-100 text-success',warning:'bg-amber-100 text-warning',error:'bg-red-100 text-error',info:'bg-sky-100 text-info',ai:'bg-violet-100 text-ai'}
function Status({tone,children}:{tone:keyof typeof tones;children:ReactNode}) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}><Icon name={{success:'check',warning:'clock',error:'alert',info:'info',ai:'layers'}[tone]} size={14}/>{tone==='ai'?'AI ':null}{children}</span>
}
function Key({children,dark=false}:{children:ReactNode;dark?:boolean}){return <kbd className={`rounded-sm px-2 py-1 font-sans text-xs font-bold ${dark?'bg-navy/40 text-white':'bg-surface text-muted shadow-pressed'}`}>{children}</kbd>}

type Pair=[string,string]
const categories:Pair[]=[['All items','அனைத்தும்'],['Grocery','மளிகை'],['Dairy','பால் பொருட்கள்'],['Produce','காய்கறி & பழம்'],['Snacks','சிற்றுண்டி'],['Beverages','பானங்கள்']]
const products=[
  {name:['Ponni Boiled Rice','பொன்னி புழுங்கல் அரிசி'],pack:'5 kg',sku:'GR-1001',price:425,gst:5,cat:1},
  {name:['Aavin Standardised Milk','ஆவின் நிலைப்படுத்திய பால்'],pack:'500 mL',sku:'DY-2004',price:27,gst:0,cat:2},
  {name:['Nendran Banana','நேந்திரன் வாழைப்பழம்'],pack:'1 kg',sku:'PR-3007',price:68,gst:0,cat:3},
  {name:['Aachi Sambar Powder','ஆச்சி சாம்பார் பொடி'],pack:'100 g',sku:'GR-1018',price:54,gst:5,cat:1},
  {name:['Britannia Marie Gold','பிரிட்டானியா மேரி கோல்ட்'],pack:'250 g',sku:'SN-4003',price:45,gst:18,cat:4},
  {name:['Sakthi Filter Coffee','சக்தி ஃபில்டர் காபி'],pack:'200 g',sku:'BV-5001',price:139,gst:5,cat:5},
  {name:['Udhayam Toor Dal','உதயம் துவரம் பருப்பு'],pack:'1 kg',sku:'GR-1022',price:168,gst:5,cat:1},
  {name:['Aavin Curd','ஆவின் தயிர்'],pack:'500 g',sku:'DY-2008',price:42,gst:5,cat:2},
  {name:['Tender Coconut','இளநீர்'],pack:'1 pc',sku:'PR-3012',price:55,gst:0,cat:5},
]
const categoryMarks=[['grid','text-accent-deep'],['grain','text-[#92501c]'],['milk','text-[#2458a0]'],['leaf','text-[#237153]'],['cookie','text-[#a04764]'],['drink','text-[#6d28a0]']]
const visual=[
  ['#f1dfce','#b76d34','#fff4dc','PONNI','RICE'],['#dce8fc','#2760a8','#eef8ff','AAVIN','MILK'],['#f4ebc8','#8b7025','#fff5be','NENDRAN',''],['#f1dcd9','#bd4e3b','#fff3d5','AACHI','SAMBAR'],['#f1e5cf','#a74a2c','#fff0c3','MARIE','GOLD'],['#e6ddec','#5f386d','#f8e7d9','SAKTHI','COFFEE'],['#f3e1cf','#bd601f','#fff1bd','UDHAYAM','DAL'],['#ddeafb','#2a64a4','#eff7ff','AAVIN','CURD'],['#dbebdf','#39805d','#e8f6ce','COCONUT',''],
]
function ProductArt({id,small=false,large=false}:{id:number;small?:boolean;large?:boolean}){
  const [back,dark,light,brand,label]=visual[id]
  return <div aria-hidden="true" className={`grid shrink-0 place-items-center overflow-hidden ${large?'size-full':small?'size-10 rounded-sm':'h-[52px] w-[54px] rounded-sm'}`} style={{background:`radial-gradient(ellipse at 30% 12%, ${light}, ${back})`}}>
    <svg viewBox="0 0 82 72" className="h-full w-full">
      <ellipse cx="42" cy="61" rx="24" ry="4" fill={dark} opacity=".2"/>
      {id===2?<g stroke="#a07024" strokeWidth="1.1" strokeLinejoin="round">
        <path d="M52 22c1-5 3-6 5-8l4 4-4 9" fill="#718044"/><path d="M57 19c-2 17-15 25-35 22l-1 5c18 12 40-2 41-24Z" fill="#e4af3a"/>
        <path d="M51 20c-2 20-12 29-31 29l-1 5c21 8 37-8 38-31Z" fill="#f9d85b"/><path d="M57 25c2 20-10 30-27 31l-1 5c23 3 37-17 32-35Z" fill="#efbb39"/><path d="M53 31C48 45 38 50 25 51" fill="none" stroke="#fff2a1" strokeWidth="2"/>
      </g>:id===8?<g><ellipse cx="42" cy="41" rx="21" ry="22" fill="#538d53"/><ellipse cx="42" cy="38" rx="18" ry="20" fill="#85b767"/><ellipse cx="41" cy="23" rx="12" ry="6" fill="#e8ebbc"/><path d="M44 23l8-13h9" fill="none" stroke="#ca633d" strokeWidth="2.8"/></g>:id===1||id===7?<g transform="rotate(-8 42 39)">
        <path d="M24 28l8-13h23l6 11v31l-8 5H24Z" fill={light} stroke={dark} strokeWidth="1.2"/><path d="M24 28h29v34H24Z" fill="#f6fbff"/><path d="M53 28l8-2v31l-8 5ZM32 15h23l-2 13H24Z" fill="#b3cef0"/>
        <path d="M24 47c11-6 19 1 29-5v20H24Z" fill={dark}/><text x="38" y="39" fill={dark} textAnchor="middle" fontSize="8" fontWeight="800">{brand}</text><text x="38" y="55" fill="#fff" textAnchor="middle" fontSize="5" fontWeight="700">{label}</text>
      </g>:<g transform={id===4?'rotate(-22 42 38)':'rotate(-7 42 38)'}>
        <path d={id===4?'M18 24h46l-2 8 2 21H18l2-8Z':'M25 12h32l-2 8 4 38-5 3H28l-5-3 4-38Z'} fill={dark}/>
        <path d={id===4?'M21 29h40v19H21Z':'M27 21h28l2 15-1 17H26l-1-17Z'} fill={light}/>
        <path d={id===4?'M21 26h39m-39 24h39':'M28 15h26m-26 42h26'} stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" strokeDasharray="2 1"/>
        <text x="41" y={id===4?37:33} fill={dark} textAnchor="middle" fontSize={id===6?'5.5':'8'} fontWeight="800">{brand}</text>
        <text x="41" y={id===4?44:41} fill={dark} textAnchor="middle" fontSize="5.5" fontWeight="750">{label}</text>
        {id!==4&&<path d="M34 47q7-2 14 0l-3 4h-8Z" fill={dark} opacity=".7"/>}
      </g>}
    </svg>
  </div>
}
const barcode=(i:number)=>`8906041000${String(i+1).padStart(3,'0')}`
const operationIcons=['tag','box','doc','scan','store']
const operationTamil=['பொருட்கள்','சரக்கு','கொள்முதல்','சரக்கு பெறுதல்','வழங்குநர்கள்']
const opsInitial=()=>seed(products.map((p,i)=>({id:`P-${i+1}`,en:p.name[0],ta:p.name[1],sku:p.sku,barcode:barcode(i),category:operationCategories[p.cat-1],unit:p.pack.split(' ')[1],pack:p.pack,brand:['Ponni','Aavin','','Aachi','Britannia','Sakthi','Udhayam','Aavin',''][i],hsn:'',mrp:p.price+Math.ceil(p.price*.08),price:p.price,gst:p.gst,art:i})))
const branches:Pair[]=[['T. Nagar, Chennai','தி. நகர், சென்னை'],['Anna Nagar, Chennai','அண்ணா நகர், சென்னை'],['RS Puram, Coimbatore','ஆர்.எஸ். புரம், கோயம்புத்தூர்']]
const roles=[['Cashier','காசாளர்'],['Store manager','கடை மேலாளர்'],['Owner','உரிமையாளர்'],['Customer','வாடிக்கையாளர்'],['Delivery Partner','விநியோக கூட்டாளர்'],['Inventory staff','சரக்கு பணியாளர்'],['Supplier','வழங்குநர்'],['Platform Admin','தள நிர்வாகி']] as const satisfies ReadonlyArray<readonly [LoginRole,string]>
const moduleTamil=['வாடிக்கையாளர்கள்','நிதி','பணியாளர்கள்','இணக்கம்']
const moduleIcons=['user','cash','clock','doc']
const controlTamil=['பகுப்பாய்வு','AI உதவியாளர்','கிளைகள்','அமைப்புகள்']
const controlIcons=['chart','spark','store','layers']
const methods=[{label:['Cash','ரொக்கம்'],icon:'cash'},{label:['UPI','UPI'],icon:'upi'},{label:['Card','அட்டை'],icon:'card'},{label:['Split','பிரித்துச் செலுத்து'],icon:'split'},{label:['Credit','கடன்'],icon:'user'}]
export type Line={id:number;qty:number;off?:number}
export type Bill={id:number;lines:Line[];discount:number;customer:number;time?:number}
type Store={active:Bill;held:Bill[];next:number}
const fresh=(id:number):Bill=>({id,lines:[],discount:0,customer:-1})
const sample:Bill={...fresh(1048),lines:[{id:0,qty:1},{id:1,qty:2},{id:2,qty:1},{id:3,qty:1},{id:4,qty:2}],discount:25}
const initial:Store[] = branches.map((_,i)=>i===0?{active:sample,held:[{...fresh(1046),lines:[{id:6,qty:2}],customer:0},{...fresh(1047),lines:[{id:5,qty:1},{id:7,qty:2}]}],next:1049}:{active:fresh(1001),held:[],next:1002})
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100
const net=(l:Line)=>round(products[l.id].price*l.qty*(1-(l.off??0)/100))
function totals(bill:Bill){
  const subtotal=round(bill.lines.reduce((n,l)=>n+net(l),0))
  const discount=round(Math.min(subtotal,bill.discount))
  const tax=round(bill.lines.reduce((n,l)=>n+(subtotal?net(l)*(1-discount/subtotal):0)*products[l.id].gst/100,0))
  const cgst=round(tax/2), sgst=round(tax-cgst)
  return {subtotal,discount,cgst,sgst,tax,total:round(subtotal-discount+tax)}
}
const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:2}).format(n)
const invoice=(id:number)=>`POS-${String(id).padStart(4,'0')}`
type Dialog='held'|'discount'|'line'|'customer'|'pay'|'void'|'help'|'scanner'|null
type OwnerDialog = 'help' | 'notifications' | 'chart' | 'edit' | number | null
type OwnerRecord = { reviewed: number[]; decision?: OwnerDecision; log: OwnerEvent[] }
const defaultOwnerRecord: OwnerRecord = { reviewed: [], log: [] }
const ownerPeriods: Pair[] = [['Today','இன்று'],['7 days','7 நாட்கள்'],['30 days','30 நாட்கள்']]

export default function App() {
  const [ta,setTa]=useState(false), [page,setPage]=useState<'pos'|'tablet'|'library'|'owner'|'fulfilment'|OperationPage|ModulePage|ControlPage>('pos'), [branch,setBranch]=useState(0), [role,setRole]=useState(0)
  const [showSetup,setShowSetup]=useState(false),[setup,setSetup]=useState(initialSetup)
  const [setupSection,setSetupSection]=useState<'plans'|'subscription'|undefined>(),[control,setControl]=useState(initialControl)
  const [preferredRole,setPreferredRole]=useState<LoginRole>('Owner')
  const [portalRole,setPortalRole]=useState<PortalRole|null>(null),[portal,setPortal]=useState(initialPortal)
  const [operations,setOperations]=useState(opsInitial),[orderToReceive,setOrderToReceive]=useState('')
  const [modules,setModules]=useState(initialModules),[recallTarget,setRecallTarget]=useState('')
  const [marketOrders,setMarketOrders]=useState(seedOrders),[driver,setDriver]=useState(initialDriver)
  const operationsPage=operationPages.find(p=>p===page)
  const modulePage=modulePages.find(p=>p===page)
  const controlPage=controlPages.find(p=>p===page)
  const customers=modules.customers
  const send:Send=(id,command)=>{
    if(!navigator.onLine)return 'You are offline. Reconnect and try again.'
    const current=marketOrders.find(o=>o.id===id)
    if(!current)return 'Order not found. Refresh the queue selection and try again.'
    if(role===4&&portal.suspended.includes(partner.id))return 'This demo delivery account is suspended.'
    const review=portal.partnerReview[partner.id]
    const effectiveDriver={...driver,kyc:review==='Verified'?'verified' as const:review==='Rejected'?'in-review' as const:driver.kyc}
    const next=transition(current,command,Date.now(),marketOrders,effectiveDriver)
    if(typeof next==='string')return next
    setMarketOrders(old=>old.map(o=>o.id===id?next:o))
    return ''
  }
  const [ownerRange,setOwnerRange]=useState<OwnerRange>(7), [ownerScenario,setOwnerScenario]=useState<OwnerScenario>('sample'), [ownerDialog,setOwnerDialog]=useState<OwnerDialog>(null)
  const [ownerRecords,setOwnerRecords]=useState<Record<string,OwnerRecord>>({})
  const [stores,setStores]=useState(initial), [query,setQuery]=useState(''), [cat,setCat]=useState(0), [browse,setBrowse]=useState(false), [recent,setRecent]=useState<number[]>([])
  const [modal,setModal]=useState<Dialog>(null), [menu,setMenu]=useState(false), [notice,setNotice]=useState(''), [draft,setDraft]=useState(''), [error,setError]=useState(''), [lineId,setLineId]=useState(0), [gst,setGst]=useState(false)
  const [productPage,setProductPage]=useState(0)
  const [highlight,setHighlight]=useState<{id:number;bill:number}|null>(null)
  const [method,setMethod]=useState(0), [received,setReceived]=useState(''), [reference,setReference]=useState(''), [payState,setPayState]=useState<'ready'|'pending'|'success'|'failed'>('ready'), [receipt,setReceipt]=useState<Bill|null>(null)
  const [tabletCredit,setTabletCredit]=useState(false),[tabletFavourites,setTabletFavourites]=useState<number[]>([0,1,4])
  const search=useRef<HTMLInputElement>(null)
  const t=(en:string,tamil:string)=>ta?tamil:en
  const local=(p:readonly string[])=>p[ta?1:0]
  const store=stores[branch], bill=store.active, math=totals(bill)
  const ownerKey=`${branch}-${ownerRange}`
  const ownerRecord=ownerRecords[ownerKey]??defaultOwnerRecord
  const updateOwner=(fn:(r:OwnerRecord)=>OwnerRecord)=>setOwnerRecords(old=>({...old,[ownerKey]:fn(old[ownerKey]??defaultOwnerRecord)}))
  const units=round(bill.lines.reduce((n,l)=>n+l.qty,0))
  const update=(fn:(s:Store)=>Store)=>setStores(all=>all.map((s,i)=>i===branch?fn(s):s))
  const edit=(fn:(b:Bill)=>Bill)=>update(s=>({...s,active:fn(s.active)}))
  const notify=(s:string)=>setNotice(s)
  const close=()=>{if(modal==='pay'&&payState==='pending')setPayState('ready');setModal(null);setError('')}
  const open=(m:Dialog)=>{setError('');setDraft(m==='discount'?(bill.discount?String(bill.discount):''):'');setModal(m)}
  const focusScan=()=>requestAnimationFrame(()=>search.current?.focus())
  const add=(id:number,qty=1)=>{
    setHighlight({id,bill:bill.id})
    const quant=page==='tablet'?(n:number)=>Math.round(n*1000)/1000:round
    edit(b=>({...b,lines:b.lines.some(l=>l.id===id)?b.lines.map(l=>l.id===id?{...l,qty:quant(l.qty+qty)}:l):[...b.lines,{id,qty}]}))
    setRecent(r=>[id,...r.filter(x=>x!==id)].slice(0,4));setQuery('');setCat(0);setBrowse(false)
    notify(`${local(products[id].name)} ${t('added','சேர்க்கப்பட்டது')}`);focusScan()
  }
  const changeQty=(id:number,qty:number)=>{
    setHighlight(qty>0?{id,bill:bill.id}:null)
    edit(b=>({...b,lines:b.lines.map(l=>l.id===id?{...l,qty:page==='tablet'?Math.round(qty*1000)/1000:round(qty)}:l).filter(l=>l.qty>0)}))
  }
  const hold=()=>{
    if(!bill.lines.length)return
    update(s=>({...s,held:[...s.held,{...s.active,time:Date.now()}],active:fresh(s.next),next:s.next+1}))
    notify(`${invoice(bill.id)} ${t('held','நிறுத்தப்பட்டது')}`);focusScan()
  }
  const resume=(b:Bill)=>{
    update(s=>({...s,active:b,held:[...s.held.filter(x=>x.id!==b.id),...(s.active.lines.length?[{...s.active,time:Date.now()}]:[])]}))
    close();focusScan()
  }
  const tenderEnabled=(i:number)=>control.tenders.includes(methods[i].label[0])
  const startPay=()=>{if(!bill.lines.length)return;setTabletCredit(false);setMethod(methods.findIndex((_,i)=>i<3&&tenderEnabled(i)));setReceived(String(math.total));setReference('');setPayState('ready');setReceipt(null);open('pay')}
  const complete=()=>{
    if(payState!=='pending'||!tenderEnabled(method))return
    const gross=round(bill.lines.reduce((n,l)=>n+round(products[l.id].price*l.qty),0))
    const sale:Sale={id:`${branch}:${invoice(bill.id)}`,branch,day:day(),customer:customers[bill.customer]?.id??null,gross,
      discount:round(gross-math.subtotal+math.discount),tax:math.tax,total:math.total,tender:method,cash:method===0?math.total:method===3?round(Number(received)):0,
      cost:round(bill.lines.reduce((n,l)=>n+round(products[l.id].price*supplierById('SR-104').factor)*l.qty,0)),
      lines:bill.lines.map(l=>({name:products[l.id].name[0],qty:l.qty,amount:round(products[l.id].price*l.qty),product:`P-${l.id+1}`,category:operationCategories[products[l.id].cat-1]}))}
    setModules(d=>d.sales.some(s=>s.id===sale.id)?d:{...d,sales:[...d.sales,sale]})
    setReceipt(bill);setPayState('success')
    update(s=>({...s,active:fresh(s.next),next:s.next+1}))
  }
  useEffect(()=>{document.documentElement.lang=ta?'ta':'en'},[ta])
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),3100);return ()=>clearTimeout(timer)},[notice])
  useEffect(()=>{if(!highlight)return;const timer=setTimeout(()=>setHighlight(null),250);return ()=>clearTimeout(timer)},[highlight])
  useEffect(()=>{if(setup.session&&page==='pos')focusScan()},[page,setup.session])
  useEffect(()=>{
    function shortcuts(e:KeyboardEvent){
      if(!setup.session||showSetup||menu||modal||page!=='pos'||role>=3)return
      if(e.key==='F2'||e.key==='F4'||e.key==='F8'||e.key==='F9'){e.preventDefault();if(e.key==='F2')focusScan();if(e.key==='F4')hold();if(e.key==='F8')open('held');if(e.key==='F9')startPay()}
    }
    window.addEventListener('keydown',shortcuts);return ()=>window.removeEventListener('keydown',shortcuts)
  })
  const q=query.trim().toLowerCase()
  const matches=products.flatMap((p,id)=>(!q||[...p.name,p.sku,barcode(id)].some(s=>s.toLowerCase().includes(q)))&&(cat===0||p.cat===cat)?[id]:[])
  const exploring=!!q||browse||cat!==0
  const shown=exploring?(browse&&!q&&!cat?[...new Set([...recent,...matches])]:matches):[0,1,2,3,4,5]
  const visiblePage=Math.min(productPage,Math.max(0,Math.ceil(shown.length/6)-1))
  const resetCatalog=()=>{setQuery('');setBrowse(false);setCat(0);setProductPage(0)}
  const submitSearch=(e:FormEvent)=>{
    e.preventDefault()
    const exact=q?products.findIndex((p,id)=>p.sku.toLowerCase()===q||barcode(id)===q||p.name.some(s=>s.toLowerCase()===q)):-1
    if(exact>=0)add(exact);else if(q&&matches.length===1)add(matches[0]);else setBrowse(true)
  }
  const inventoryOnly=role===5
  const nav=(name:string,label:string,active:boolean,action:()=>void,badge?:number)=><NavAction active={active} onClick={()=>{action();setMenu(false)}}><Icon name={name} size={19}/><span className="min-w-0 flex-1 leading-normal [overflow-wrap:anywhere]">{label}</span>{badge!==undefined&&<span className="rounded-full bg-lavender px-2 py-1 text-xs font-bold text-accent-deep">{badge}</span>}</NavAction>
  const summaryRow=(label:ReactNode,value:ReactNode)=> <div className="flex items-center justify-between gap-3 text-sm text-copy"><span>{label}</span><span className="shrink-0 font-semibold text-ink">{value}</span></div>
  const paid=receipt?totals(receipt).total:math.total
  const amount=Number(received)
  const pendingAllowed=tenderEnabled(method)&&(method===0?received.trim()!==''&&Number.isFinite(amount)&&amount>=paid:method===3?received.trim()!==''&&Number.isFinite(amount)&&amount>0&&amount<paid:method===4?bill.customer>=0&&(role!==0||(page==='tablet'&&tabletCredit)):true)
  const enterTablet=()=>{if(role<3&&setup.session){close();setMenu(false);setPage('tablet');window.scrollTo(0,0)}}

  const sidebarContent=<>
      <div className="mb-10 px-2 pt-3">
        <div className={`${variants.primary} mb-3 grid size-12 place-items-center rounded-md`}><Icon name="basket" size={25}/></div>
        <p className="text-[19px] font-extrabold leading-tight tracking-[-.05em] text-navy">{t('Marudham Market','மருதம் மார்க்கெட்')}</p><p className="mt-1 text-sm text-muted">{t('Retail workspace','சில்லறை பணியிடம்')}</p>
      </div>
      <Sidebar label={t('Workspace','பணியிடம்')} active={`${page}-${modal??''}-${menu}-${role}-${ta}`} instant={page==='pos'&&modal!=='held'}>
        <p className="mb-2 px-3 text-xs font-bold tracking-[.14em] text-muted">{t('WORKSPACE','பணியிடம்')}</p>
        {role===2&&nav('chart',t('Overview','மேலோட்டம்'),page==='owner',()=>setPage('owner'))}
        {!inventoryOnly&&nav('cart',t('POS billing','விற்பனை பில்'),page==='pos'&&modal!=='held',()=>setPage('pos'))}
        {!inventoryOnly&&nav('grid',t('Tablet POS','டேப்லெட் விற்பனை'),page==='tablet',enterTablet)}
        {!inventoryOnly&&nav('clock',t('Held bills','நிறுத்திய பில்கள்'),modal==='held',()=>{setPage('pos');open('held')},store.held.length)}
        {nav('user',t('Access & setup','அணுகல் & அமைப்பு'),false,()=>{setSetupSection(undefined);setShowSetup(true)})}
        {role!==0&&<div className="!mt-5"><p className="mb-1 px-3 text-xs font-bold tracking-[.14em] text-muted">{t('OPERATIONS','செயல்பாடுகள்')}</p>
          {!inventoryOnly&&nav('receipt',t('Order fulfilment','ஆர்டர் நிறைவேற்றம்'),page==='fulfilment',()=>setPage('fulfilment'))}
          {operationPages.map((item,i)=>(!inventoryOnly||item==='inventory'||item==='receiving')&&<div key={item}>{nav(i===2?'receipt':operationIcons[i],t(operationLabels[i],operationTamil[i]),page===item,()=>{setOrderToReceive('');setRecallTarget('');setPage(item)})}</div>)}
        </div>}
        {!inventoryOnly&&<div className="!mt-5"><p className="mb-1 px-3 text-xs font-bold tracking-[.14em] text-muted">{t('STORE MODULES','கடை நிர்வாகம்')}</p>
          {modulePages.map((item,i)=>(role!==0||item==='customers')&&<div key={item}>{nav(moduleIcons[i],t(moduleLabels[i],moduleTamil[i]),page===item,()=>setPage(item))}</div>)}
        </div>}
        {role>0&&!inventoryOnly&&<div className="!mt-5"><p className="mb-1 px-3 text-xs font-bold tracking-[.14em] text-muted">{t('INTELLIGENCE & CONTROL','நுண்ணறிவு & கட்டுப்பாடு')}</p>
          {controlPages.map((item,i)=><div key={item}>{nav(controlIcons[i],t(controlLabels[i],controlTamil[i]),page===item,()=>setPage(item))}</div>)}
        </div>}
        <div className="!mt-7"><p className="mb-2 px-3 text-xs font-bold tracking-[.14em] text-muted">{t('RESOURCES','வளங்கள்')}</p>
          {nav('layers',t('Component library','கூறு நூலகம்'),page==='library',()=>setPage('library'))}
          {!inventoryOnly&&nav('help',t('Help & shortcuts','உதவி & குறுக்குவழிகள்'),false,()=>page==='owner'?setOwnerDialog('help'):open('help'))}
        </div>
      </Sidebar>
      {page!=='pos'?<div className={`${inset} mt-auto space-y-2 p-3`}><p className="text-sm font-bold">{local(roles[role])}</p><Status tone="info">{t('Demo data','மாதிரி தரவு')}</Status></div>:<div className={`${inset} mt-auto p-3`}>
        <div className="flex items-center gap-2.5"><div className={`${softTile} grid size-8 shrink-0 place-items-center text-accent-deep`}><Icon name="store" size={16}/></div><div><p className="text-sm font-bold">{t('Counter 01','கவுன்டர் 01')}</p><p className="text-sm text-muted">{t('Front checkout','முன்புற கவுன்டர்')}</p></div></div>
        <div className="mt-3"><Status tone="success">{t('Shift open','பணி நேரம் திறந்துள்ளது')}</Status></div>
      </div>}
  </>
  const enterWorkspace=(account:LoginRole)=>{
    if(isPortalRole(account)){
      setPortalRole(account);setSetup(s=>({...s,session:null,expired:false}));setShowSetup(false);setMenu(false);setModal(null);setOwnerDialog(null)
      window.scrollTo(0,0)
      return
    }
    setPortalRole(null)
    const next=roles.findIndex(([name])=>name===account)
    if(account==='Customer'||account==='Delivery Partner'){
      setSetup(s=>({...s,session:null,expired:false}));setShowSetup(false);setMenu(false);setModal(null);setOwnerDialog(null);setRole(next)
      window.scrollTo(0,0)
      return
    }
    setSetup(s=>({...s,session:account,expired:false}))
    setShowSetup(false);setMenu(false);setModal(null);setOwnerDialog(null)
    setRole(next);setPage(next===2?'owner':next===1?'fulfilment':next===5?'inventory':'pos')
    window.scrollTo(0,0)
    if(next===0)focusScan()
  }
  const signOut=(account:LoginRole=portalRole??(role===3||role===4?roles[role][0]:setup.session??'Owner'))=>{
    setPortalRole(null)
    setPreferredRole(account);setSetup(s=>({...s,session:null,expired:false}))
    if(role===4)setDriver(d=>({...d,signed:false,available:false}))
    setRole(0);setShowSetup(false);setMenu(false);setModal(null);setOwnerDialog(null);setError('');setNotice('')
    window.scrollTo(0,0)
  }
  const selectRole=(next:number)=>{
    if(next===roles.length){signOut();return}
    if(next===role)return
    const account=roles[next]?.[0]
    if(account)signOut(account)
  }
  const profileOptions=[...roles.map(local),t('Sign out','வெளியேறு')]
  const storeProfileOptions=inventoryOnly?profileOptions:[...profileOptions,t('Tablet POS','டேப்லெட் விற்பனை')]
  const sendSupport=(ref:string,label:string,note:string)=>{
    const ticket={id:id('TKT'),ref,label,note,status:'Open' as const,updated:day()}
    setPortal(p=>({...p,support:[ticket,...p.support]}))
    return ticket.id
  }
  const appLoading=<div className="mx-auto max-w-md p-6" role="status"><p className="mb-3 text-sm font-bold">{t('Loading workspace…','பணியிடம் ஏற்றுகிறது…')}</p><Skeleton className="h-24"/></div>
  if(portalRole){
    const scoped=portalRole==='Supplier'
    const supplierOrders=operations.orders.filter(o=>o.supplier===supplierAccountId)
    return <Suspense fallback={appLoading}><Stage7 key={portalRole} role={portalRole} signOut={()=>signOut()} state={portal} update={setPortal}
      operations={scoped?{...operations,orders:supplierOrders,stock:{},batches:[],moves:[],returns:operations.returns.filter(r=>supplierOrders.some(o=>o.id===r.order)),receipts:operations.receipts.filter(r=>supplierOrders.some(o=>o.id===r.order))}:operations}
      updateOrder={(order,patch)=>{if(scoped&&!portal.suspended.includes(supplierAccountId))setOperations(d=>({...d,orders:d.orders.map(o=>o.id===order&&o.supplier===supplierAccountId&&['Approved','Part received','Received'].includes(o.stage)?{...o,...patch}:o)}))}}
      customers={scoped?[]:modules.customers.map(c=>({id:c.id,name:c.name}))} orders={scoped?[]:marketOrders} driver={scoped?initialDriver:driver}/></Suspense>
  }
  if(!setup.session&&role!==3&&role!==4)return <Suspense fallback={appLoading}><WorkspaceLogin data={setup} update={setSetup} launch={enterWorkspace} preferredRole={preferredRole}/></Suspense>
  if(showSetup)return <Suspense fallback={appLoading}><AccessSetup initialSection={setupSection} data={setup} update={setSetup} close={()=>{setShowSetup(false);if(page==='pos')focusScan()}} launch={enterWorkspace}/></Suspense>
  if(role===3)return <Suspense fallback={appLoading}><Customer ta={ta} toggleLanguage={()=>setTa(!ta)} roleOptions={profileOptions} selectRole={selectRole} signOut={()=>signOut()} art={id=><ProductArt id={id} large/>} orders={marketOrders} setOrders={setMarketOrders} send={send} sendSupport={sendSupport}/></Suspense>
  if(role===4)return portal.suspended.includes(partner.id)?<Page className="mx-auto max-w-lg space-y-4 p-5"><Card className="space-y-3 p-5"><h1 className="text-xl font-extrabold">Delivery account suspended</h1><p className="text-sm text-copy">A platform admin must restore this demo account before it can start a shift.</p><Button onClick={()=>signOut()}>Return to sign-in</Button></Card></Page>:<Suspense fallback={appLoading}><DeliveryPartner ta={ta} toggleLanguage={()=>setTa(!ta)} roleOptions={profileOptions} selectRole={selectRole} signOut={()=>signOut()} orders={marketOrders} send={send} driver={driver} setDriver={setDriver} review={portal.partnerReview[partner.id]} resetReview={()=>setPortal(p=>{const partnerReview={...p.partnerReview};delete partnerReview[partner.id];return {...p,partnerReview}})} sendSupport={sendSupport}/></Suspense>
  if(page==='tablet'&&role<3)return <Suspense fallback={appLoading}><TabletPOS key={branch}
    products={products.map((p,i)=>({...p,barcode:barcode(i),available:operations.products.find(x=>x.id===`P-${i+1}`)?.active?available(stockFor(operations,branch,`P-${i+1}`)):0}))}
    categories={categories} art={i=><ProductArt id={i} large/>} ta={ta} toggleLanguage={()=>setTa(!ta)} branch={branch} branches={branches}
    selectBranch={setBranch} exit={()=>{close();setPage('pos')}} signOut={()=>signOut()} bill={bill} held={store.held} customers={customers}
    sales={modules.sales.filter(s=>s.branch===branch)} refunds={modules.refunds} favourites={tabletFavourites} toggleFavourite={pid=>setTabletFavourites(old=>old.includes(pid)?old.filter(x=>x!==pid):[...old,pid])}
    totals={totals} money={money} net={net} invoice={invoice} add={add} changeQty={changeQty} restore={line=>edit(b=>({...b,lines:b.lines.some(l=>l.id===line.id)?b.lines.map(l=>l.id===line.id?{...l,qty:Math.round((l.qty+line.qty)*1000)/1000}:l):[...b.lines,line]}))}
    attach={customer=>{edit(b=>({...b,customer}));setTabletCredit(false)}} discount={discount=>edit(b=>({...b,discount}))} hold={hold} resume={resume}
    refund={sale=>setModules(d=>d.refunds[sale.id]||sale.branch!==branch||sale.tender===4?d:{...d,refunds:{...d.refunds,[sale.id]:{day:day(),reason:'Tablet POS · approved demo return'}}})}
    payment={{open:modal==='pay',start:startPay,close,methods,enabled:tenderEnabled,method,choose:i=>{setMethod(i);setReceived(i===3?'':String(paid));setReference('');setTabletCredit(false)},state:payState,setState:setPayState,received,setReceived,paid,receipt,pendingAllowed,complete,creditApproved:tabletCredit,needsCreditPin:role===0,approveCredit:()=>setTabletCredit(true)}}
  /></Suspense>
  return <div className="mx-auto min-h-dvh max-w-[1720px] p-4 sm:p-5 xl:grid xl:grid-cols-[188px_minmax(0,1fr)] xl:gap-6">
    <aside className={`${sidebarPanel} hidden xl:sticky xl:top-5 xl:flex xl:h-[calc(100dvh-40px)] xl:w-auto xl:overflow-y-auto`}>{sidebarContent}</aside>
    <Drawer open={menu} onClose={()=>setMenu(false)} label={t('Navigation','வழிசெலுத்தல்')} closeLabel={t('Close navigation','வழிசெலுத்தலை மூடு')}>{sidebarContent}</Drawer>
    <div className={`min-w-0 ${page==='pos'?'xl:flex xl:h-[calc(100dvh-40px)] xl:min-h-[690px] xl:flex-col':''}`}>
      <header className="mb-5 flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Button roundButton className="xl:hidden" onClick={()=>setMenu(!menu)} aria-label={t('Open navigation','வழிசெலுத்தலைத் திற')} aria-expanded={menu}><Icon name="menu"/></Button>
          <Dropdown label={t('Branch','கிளை')} options={branches.map(local)} selected={branch} onChange={next=>{setBranch(next);setRecallTarget('');resetCatalog();setRecent([])}} icon={<Icon name="store" size={17}/>}/>
          {page==='pos'&&<Status tone="success">{t('Demo scanner ready','மாதிரி ஸ்கேனர் தயார்')}</Status>}
          {page==='owner'&&<Dropdown label={t('Date range','தேதி வரம்பு')} selected={ownerRanges.indexOf(ownerRange)} onChange={i=>setOwnerRange(ownerRanges[i])} options={ownerPeriods.map(local)} icon={<Icon name="calendar" size={17}/>}/>}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {page==='owner'&&<><Button roundButton aria-label={t('Notifications','அறிவிப்புகள்')} onClick={()=>setOwnerDialog('notifications')}><Icon name="bell" size={18}/></Button><Button roundButton aria-label={t('Dashboard help','டாஷ்போர்டு உதவி')} onClick={()=>setOwnerDialog('help')}><Icon name="help" size={18}/></Button></>}
          <Button aria-label={t('Switch to Tamil','ஆங்கிலத்திற்கு மாறு')} onClick={()=>setTa(!ta)}><Icon name="globe" size={17}/><span lang={ta?'en':'ta'}>{ta?'English':'தமிழ்'}</span></Button>
          <Dropdown label={t('Profile menu','சுயவிவரப் பட்டியல்')} options={storeProfileOptions} selected={role} align="right" onChange={i=>i===profileOptions.length?enterTablet():selectRole(i)} icon={<span className="grid size-7 shrink-0 place-items-center rounded-full bg-lavender text-xs font-extrabold text-accent-deep" aria-hidden="true">{inventoryOnly?'IS':['AK','SR','VM'][role]}</span>}/>
        </div>
      </header>

      {page==='owner'?<OwnerDashboard ta={ta} branch={branch} days={ownerRange} setDays={setOwnerRange} scenario={ownerScenario} setScenario={setOwnerScenario} dialog={ownerDialog} setDialog={setOwnerDialog} record={ownerRecord} update={updateOwner}/>:page==='library'?<Library ta={ta} onHelp={()=>open('help')}/>:page==='fulfilment'?<Suspense fallback={appLoading}><StoreFulfilment orders={marketOrders} send={send} role={role} ta={ta}/></Suspense>:controlPage?<Suspense fallback={appLoading}><IntelligenceControl key={`${controlPage}-${branch}-${role}`} page={controlPage} branch={branch} role={role} ta={ta} setLanguage={setTa} modules={modules} inventory={operations} setInventory={setOperations} setup={setup} setSetup={setSetup} state={control} setState={setControl} openSetup={section=>{setSetupSection(section);setShowSetup(true)}} openInventory={(b,product)=>{setBranch(b);setRecallTarget(product??'');setPage('inventory')}} openFinance={b=>{setBranch(b);setPage('finance')}}/></Suspense>:modulePage?<Suspense fallback={appLoading}><StoreModules key={`${modulePage}-${branch}-${role}`} page={modulePage} branch={branch} role={role} data={modules} setData={setModules} inventory={operations} openPos={()=>setPage('pos')} openBatch={product=>{setRecallTarget(product);setPage('inventory')}}/></Suspense>:operationsPage?<Operations key={`${operationsPage}-${branch}-${role}`} page={operationsPage} nav={(next,order)=>{setOrderToReceive(order??'');setRecallTarget('');setPage(next)}} orderToReceive={orderToReceive} data={operations} setData={setOperations} quoteRequests={portal.requests.filter(q=>q.branch===branch)} requestQuote={(product,qty)=>{
        const request={id:id('RFQ'),supplier:supplierAccountId,store:`${setup.business.name} · ${operationBranches[branch]}`,item:`${product.en} · ${product.pack}`,qty,due:day(4),branch,product:product.id}
        setPortal(p=>withAudit({...p,requests:[request,...p.requests]},role===2?'Owner':'Store manager','Requested supplier quote',request.id,request.item))
      }} auditApproval={o=>setPortal(p=>withAudit(p,role===2?'Owner':'Store manager','Approved purchase order',o.id,supplierById(o.supplier).name))} branch={branch} role={role} ta={ta} art={i=><ProductArt id={i} small/>} recalls={modules.recalls} recallTarget={recallTarget}/>:<Page instant className="flex min-h-0 flex-1 flex-col pb-24 lg:pb-0">
        <h1 className="sr-only">{t('POS billing','விற்பனை பில்')}</h1>
        <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
          <div className="grid min-h-0 min-w-0 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
            <section aria-labelledby="quick-title" className="min-w-0">
              <form onSubmit={submitSearch} className="relative">
                <div className="pointer-events-none absolute top-[22px] left-4 text-accent-deep"><Icon name="search" size={20}/></div>
                <Input ref={search} aria-label={t('Search by product name, SKU or barcode','பெயர், SKU அல்லது பார்கோடு மூலம் தேடவும்')} value={query} onChange={e=>{setQuery(e.target.value);setProductPage(0)}} onKeyDown={e=>{if(e.key==='Escape')resetCatalog();if(e.key==='ArrowDown'){e.preventDefault();setBrowse(true);requestAnimationFrame(()=>document.getElementById('catalog-first')?.focus())}}} placeholder={t('Search products, SKU or barcode','பொருள், SKU அல்லது பார்கோடு…')} className="h-16 rounded-full! pl-11 pr-15 min-[1320px]:pr-24"/>
                <div className="pointer-events-none absolute top-[21px] right-16 hidden min-[1320px]:block"><Key>F2</Key></div>
                <Button roundButton onClick={()=>open('scanner')} aria-label={t('Open demo barcode scanner','மாதிரி பார்கோடு ஸ்கேனரைத் திற')} className="absolute top-2.5 right-2.5 text-accent-deep"><Icon name="scan" size={21}/></Button>
              </form>
              <div className={`mt-4 grid gap-2.5 ${ta?'grid-cols-2 min-[1500px]:grid-cols-3':'grid-cols-3'}`}>{categories.map((c,i)=><Button key={c[0]} aria-pressed={cat===i} onClick={()=>{setCat(i);setBrowse(i!==0||!browse);setProductPage(0)}} className="min-w-0 gap-1.5 px-1.5 py-1 text-center leading-normal"><span className={categoryMarks[i][1]}><Icon name={categoryMarks[i][0]} size={16}/></span><span className="min-w-0 [overflow-wrap:anywhere]">{local(c)}</span></Button>)}</div>
              <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-2">
                <h2 id="quick-title" className="text-xl leading-tight font-extrabold tracking-tight">{q?t('Search results','தேடல் முடிவுகள்'):cat?local(categories[cat]):t('Quick add','விரைவாகச் சேர்')}</h2>
                {exploring?<div className="flex items-center">{shown.length>6&&<><Button kind="ghost" roundButton aria-label={t('Previous products','முந்தைய பொருட்கள்')} disabled={!visiblePage} onClick={()=>setProductPage(visiblePage-1)}><span className="rotate-180"><Icon name="right" size={16}/></span></Button><Button kind="ghost" roundButton aria-label={t('Next products','அடுத்த பொருட்கள்')} disabled={(visiblePage+1)*6>=shown.length} onClick={()=>setProductPage(visiblePage+1)}><Icon name="right" size={16}/></Button></>}<Button kind="ghost" onClick={()=>{resetCatalog();focusScan()}}>{t('Reset','மீட்டமை')}</Button></div>:<Button kind="ghost" onClick={()=>{setBrowse(true);setProductPage(0)}}>{t('View all','அனைத்தையும் பார்')}<Icon name="right" size={15}/></Button>}
              </div>
              {!exploring&&<p className="mb-3 text-sm text-muted">{t('Popular at this counter','இந்தக் கவுன்டரில் பிரபலமானவை')}</p>}
              {exploring&&<p className="mb-3 text-sm text-muted">{shown.length} {t(shown.length===1?'product':'products','பொருட்கள்')}{!q&&!cat&&recent.length>0?` · ${t('Recent first','சமீபத்தியவை முதலில்')}`:''}</p>}
              {shown.length?<ul className="grid grid-cols-2 gap-2.5 min-[1500px]:gap-4">{shown.slice(visiblePage*6,visiblePage*6+6).map((id,i)=>{
                const p=products[id],name=local(p.name)
                return <Card as="li" instant key={id} className="flex min-w-0 flex-col justify-between px-2 py-1 sm:px-3">
                  <div className={`flex min-w-0 items-center gap-2 ${ta?'flex-wrap':'max-[370px]:flex-wrap'}`}><ProductArt id={id}/><div className="min-w-0"><p className="text-sm leading-normal font-bold [overflow-wrap:anywhere]">{name}</p><p className="text-sm text-muted">{p.pack}</p></div></div>
                  <div className="flex items-center justify-between gap-1"><span className="text-sm font-extrabold">{money(p.price)}</span><Button roundButton id={i===0?'catalog-first':undefined} onClick={()=>{add(id);setProductPage(0)}} aria-label={`${t('Add','சேர்')} ${name}`} className="text-accent-deep"><Icon name="plus" size={18}/></Button></div>
                </Card>
              })}</ul>:<p className={`${inset} p-4 text-sm text-muted`}>{t('No matching products. Check the barcode or try another search.','பொருட்கள் கிடைக்கவில்லை. பார்கோடைச் சரிபார்க்கவும் அல்லது வேறு சொல்லைத் தேடவும்.')}</p>}
            </section>
            <Card instant aria-labelledby="bill-title" className="flex min-h-0 min-w-0 flex-col p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <div><h2 id="bill-title" className="text-xl font-extrabold tracking-tight">{t('Current bill','தற்போதைய பில்')}</h2><p className="mt-1 text-sm text-muted">#{invoice(bill.id)} · {units} {t(units===1?'unit':'units','அலகுகள்')}</p></div>
                <Button onClick={()=>open('held')} className="px-2.5"><Icon name="clock" size={16}/>{t('Held','நிறுத்தியவை')}<span className="rounded-full bg-lavender px-1.5 py-0.5 text-xs text-accent-deep">{store.held.length}</span></Button>
              </div>
              {bill.lines.length?<ul className="-mx-1.5 max-h-[26rem] min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-1.5 py-2 [scrollbar-color:#a0a7c1_transparent] [scrollbar-width:thin] xl:max-h-none" aria-label={t('Bill lines','பில் வரிகள்')}>
                {bill.lines.map(l=>{const p=products[l.id],name=local(p.name);return <ListRow key={l.id} className={`grid grid-cols-[minmax(0,1fr)_auto_44px] items-center gap-x-1.5 px-2 py-2 ${highlight?.id===l.id&&highlight.bill===bill.id?'neo-row-highlight':''}`}>
                  <Button kind="ghost" className="col-span-2 min-w-0 justify-start gap-2 px-0 text-left text-ink! sm:col-span-1" onClick={()=>{setLineId(l.id);open('line');setDraft(String(l.qty))}} aria-label={`${t('Edit','திருத்து')} ${name}`}><ProductArt id={l.id} small/><span className="min-w-0"><strong className="block text-sm leading-normal [overflow-wrap:anywhere]">{name}</strong><span className="mt-0.5 block text-sm font-normal text-muted">{p.pack} · {money(p.price)}{l.off?` · −${l.off}%`:''}</span></span></Button>
                  <div className="col-span-2 row-start-2 flex flex-wrap items-center justify-between gap-1 sm:col-span-1 sm:row-start-auto sm:flex-col sm:items-end">
                    <span className="pr-2 text-right text-sm font-extrabold"><span className="sr-only">{t('Line amount','வரி தொகை')} </span>{money(net(l))}</span>
                    <div className="surface-well flex items-center rounded-full bg-surface shadow-pressed"><Button roundButton onClick={()=>changeQty(l.id,l.qty-1)} aria-label={`${t('Decrease','குறை')} ${name}`}><Icon name="minus" size={15}/></Button><span className="min-w-6 px-0.5 text-center text-sm font-bold">{l.qty}</span><Button roundButton onClick={()=>changeQty(l.id,l.qty+1)} aria-label={`${t('Increase','அதிகரி')} ${name}`}><Icon name="plus" size={15}/></Button></div>
                  </div>
                  <Button kind="ghost" roundButton onClick={()=>changeQty(l.id,0)} aria-label={`${t('Remove','நீக்கு')} ${name}`} className="col-start-3 row-start-1 justify-self-end hover:text-error"><Icon name="trash" size={17}/></Button>
                </ListRow>})}
              </ul>:<div className="grid flex-1 place-content-center px-2 py-10 text-center"><div className={`${inset} mx-auto mb-3 grid size-12 place-items-center text-accent-deep`}><Icon name="basket"/></div><p className="font-bold">{t('This bill is empty','இந்த பில் காலியாக உள்ளது')}</p><p className="my-3 text-sm text-muted">{t('Scan a barcode or choose a product to begin.','தொடங்க பார்கோடை ஸ்கேன் செய்யவும் அல்லது பொருளைத் தேர்ந்தெடுக்கவும்.')}</p><Button onClick={()=>{setBrowse(true);setProductPage(0);focusScan()}}>{t('Browse products','பொருட்களைப் பார்')}</Button></div>}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                <Button kind="danger" disabled={!bill.lines.length} onClick={()=>open('void')}><Icon name="trash" size={16}/>{t('Clear bill','பில்லை அழி')}</Button>
                <Button disabled={!bill.lines.length} onClick={hold}><Icon name="pause" size={16}/>{t('Hold bill','பில்லை நிறுத்து')}<Key>F4</Key></Button>
              </div>
            </Card>
          </div>
          <Card instant aria-labelledby="summary-title" className="flex min-w-0 flex-col gap-4 p-4 lg:sticky lg:top-5 lg:self-start xl:h-full">
            <div className="flex items-center gap-2"><span className={`${softTile} grid size-10 shrink-0 place-items-center text-accent-deep`}><Icon name="receipt" size={19}/></span><h2 id="summary-title" className="text-xl font-extrabold tracking-tight">{t('Bill summary','பில் சுருக்கம்')}</h2></div>
            <Button kind="inset" onClick={()=>open('customer')} className="min-h-14 w-full justify-start py-2 text-left font-normal">
              <Icon name="user" size={18}/><span className="min-w-0 flex-1"><strong className="block">{bill.customer<0?t('Walk-in customer','நேரடி வாடிக்கையாளர்'):customers[bill.customer].name}</strong><span className="text-muted">{bill.customer<0?t('Add customer','வாடிக்கையாளரைச் சேர்'):customers[bill.customer].phone}</span></span><Icon name={bill.customer<0?'plus':'edit'} size={16}/>
            </Button>
            <div>
              <div className="py-2">{summaryRow(t('Subtotal','கூட்டுத்தொகை'),money(math.subtotal))}</div>
              <div className="flex min-h-11 items-center justify-between gap-2"><Button kind="ghost" disabled={!bill.lines.length} onClick={()=>open('discount')} className="-ml-2 px-2 text-accent-deep"><Icon name="tag" size={16}/>{t('Discount','தள்ளுபடி')}<Icon name="edit" size={13}/></Button><span className="text-sm font-bold text-success">{math.discount?'−':''}{money(math.discount)}</span></div>
              <div className="flex min-h-11 items-center justify-between gap-2"><Button kind="ghost" aria-expanded={gst} onClick={()=>setGst(!gst)} className="-ml-2 px-2"><span>GST</span><Icon name="chevron" size={14}/></Button><span className="text-sm font-bold">{money(math.tax)}</span></div>
              {gst&&<div className={`${inset} space-y-2 px-3 py-2`}>{summaryRow('CGST',money(math.cgst))}{summaryRow('SGST',money(math.sgst))}<p className="text-sm text-muted">{t('After bill discount','பில் தள்ளுபடிக்குப் பின்')}</p></div>}
            </div>
            <div className="mt-auto space-y-4">
              <div className={`${totalCard} px-4 py-5`}>
                <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-20 -z-10 size-48 rounded-full border border-white/15 shadow-[0_0_0_16px_#ffffff09,0_0_0_34px_#ffffff09,0_0_0_48px_#ffffff09]"/>
                <p className="text-sm font-semibold text-indigo-100">{t('Total payable','செலுத்த வேண்டிய மொத்தம்')}</p><p aria-live="polite" className={`mt-2 break-words leading-none font-extrabold tracking-[-.065em] ${money(math.total).length>9?'text-[32px]':'text-[48px]'}`}>{money(math.total)}</p><p className="mt-3 text-sm text-indigo-100">{t('Inclusive of all taxes','அனைத்து வரிகளும் உட்பட')}</p>
              </div>
              <Button kind="primary" onClick={startPay} disabled={!bill.lines.length} className="hidden min-h-16 w-full justify-between px-3 text-base lg:inline-flex"><Icon name="card" size={19}/>{t('Collect payment','பணம் பெறு')}<Key dark>F9</Key></Button>
              <p className="text-center text-sm text-muted">{methods.filter((_,i)=>tenderEnabled(i)).map(m=>local(m.label)).join(' · ')}</p>
            </div>
          </Card>
        </div>
        <div className={`${totalCard} fixed inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2 px-3 py-2 lg:hidden`}><div className="min-w-0"><p className="text-sm text-indigo-100">{t('Total payable','செலுத்த வேண்டிய மொத்தம்')}</p><strong className="break-words text-xl">{money(math.total)}</strong></div><Button kind="primary" onClick={startPay} disabled={!bill.lines.length} className="min-h-16 shrink-0"><Icon name="card" size={18}/>{t('Collect payment','பணம் பெறு')}</Button></div>
        <footer className="mt-3 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <Button kind="ghost" onClick={()=>open('help')} className="px-0"><Icon name="keyboard" size={19}/>{t('Shortcuts','குறுக்குவழிகள்')}</Button>
          <span className="flex items-center gap-1.5"><Key>F2</Key> {t('Search','தேடு')}</span><span className="flex items-center gap-1.5"><Key>F4</Key> {t('Hold','நிறுத்து')}</span><span className="flex items-center gap-1.5"><Key>F8</Key> {t('Held bills','நிறுத்தியவை')}</span><span className="flex items-center gap-1.5"><Key>F9</Key> {t('Payment','பணம்')}</span>
          <span className="sm:ml-auto">{t('Demo session · no live transactions','மாதிரி அமர்வு · நேரடி பரிவர்த்தனை இல்லை')}</span>
        </footer>
      </Page>}
      <Toast instant={page==='pos'} message={notice} icon={<Icon name="check" size={17}/>} className="bottom-26 lg:bottom-4"/>
    </div>
    <Modal open={!!modal} instant={modal!==null&&!['held','help'].includes(modal)} closeLabel={t('Close','மூடு')} title={modal?{held:t('Held bills','நிறுத்திய பில்கள்'),discount:t('Bill discount','பில் தள்ளுபடி'),line:t('Edit bill line','பில் வரியைத் திருத்து'),customer:t('Attach customer','வாடிக்கையாளரை இணை'),pay:payState==='success'?t('Receipt','ரசீது'):t('Collect payment','பணம் பெறு'),void:t('Clear this bill?','இந்த பில்லை அழிக்கவா?'),help:t('Help & shortcuts','உதவி & குறுக்குவழிகள்'),scanner:t('Demo barcode scanner','மாதிரி பார்கோடு ஸ்கேனர்')}[modal]:''} onClose={close}>
      {modal==='held'&&(store.held.length?<ul className="space-y-4">{store.held.map(b=><ListRow key={b.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><div><p className="font-bold text-navy">#{invoice(b.id)} · {money(totals(b).total)}</p><p className="mt-1 text-muted">{b.lines.length} {t('lines','வரிகள்')} · {b.customer>=0?customers[b.customer].name:t('Walk-in','நேரடி வாடிக்கையாளர்')}{b.time?` · ${new Date(b.time).toLocaleTimeString(ta?'ta-IN':'en-IN',{hour:'numeric',minute:'2-digit'})}`:''}</p></div><Button kind="primary" onClick={()=>resume(b)}>{t('Resume','தொடர்')}<Icon name="arrow" size={16}/></Button></ListRow>)}</ul>:<p className="text-sm text-muted">{t('No held bills in this branch.','இந்தக் கிளையில் நிறுத்திய பில்கள் இல்லை.')}</p>)}
      {modal==='held'&&!!bill.lines.length&&!!store.held.length&&<p className="text-sm text-muted">{t('Resuming a bill will hold the current one.','ஒரு பில்லைத் தொடரும்போது தற்போதைய பில் நிறுத்தப்படும்.')}</p>}
      {modal==='void'&&<><p className="text-sm text-muted">{t('All items, discounts and the attached customer will be removed from this unpaid bill.','இந்த செலுத்தப்படாத பில்லில் உள்ள பொருட்கள், தள்ளுபடிகள் மற்றும் வாடிக்கையாளர் நீக்கப்படுவார்கள்.')}</p><div className="flex justify-end gap-2"><Button onClick={close}>{t('Cancel','ரத்து')}</Button><Button kind="danger" onClick={()=>{edit(b=>fresh(b.id));close();focusScan()}}>{t('Clear bill','பில்லை அழி')}</Button></div></>}
      {modal==='discount'&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();const n=Number(draft);const limit=round(math.subtotal*(role===0?.1:role===1?.25:1));if(n<0||n>limit||!Number.isFinite(n)){setError(`${t('Maximum discount for this role:','இந்தப் பொறுப்பிற்கான அதிகபட்ச தள்ளுபடி:')} ${money(limit)}`);return}edit(b=>({...b,discount:round(n)}));close()}}>
        <label className="block text-sm font-semibold" htmlFor="discount">{t('Discount amount (₹)','தள்ளுபடி தொகை (₹)')}</label><Input id="discount" type="number" step="0.01" min="0" value={draft} onChange={e=>{setDraft(e.target.value);setError('')}} aria-invalid={!!error} aria-describedby="discount-note"/>
        <p id="discount-note" className={`text-sm ${error?'text-error':'text-muted'}`} role={error?'alert':undefined}>{error||`${t('Role limit:','பொறுப்பின் வரம்பு:')} ${[10,25,100][role]}%`}</p><Button kind="primary" type="submit">{t('Apply discount','தள்ளுபடியைப் பயன்படுத்து')}</Button>
      </form>}
      {modal==='line'&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);const qty=Number(draft),off=Number(data.get('off'));if(qty<=0||off<0||off>[10,25,100][role])return;edit(b=>({...b,lines:b.lines.map(l=>l.id===lineId?{...l,qty,off}:l)}));close()}}>
        <p className="font-bold text-navy">{local(products[lineId].name)}</p>
        <label className="block text-sm font-semibold">{t('Quantity / pack weight','அளவு / பொதி எடை')}<Input required className="mt-1" type="number" step={products[lineId].cat===3?'0.01':'1'} min={products[lineId].cat===3?'0.01':'1'} max="999" value={draft} onChange={e=>setDraft(e.target.value)}/></label>
        <label className="block text-sm font-semibold">{t('Line discount (%)','வரி தள்ளுபடி (%)')}<Input required className="mt-1" name="off" type="number" min="0" max={[10,25,100][role]} step="0.01" defaultValue={bill.lines.find(l=>l.id===lineId)?.off??0}/></label>
        <Button kind="primary" type="submit">{t('Save line','வரியைச் சேமி')}</Button>
      </form>}
      {modal==='customer'&&<><label className="block text-sm font-semibold">{t('Find by phone or name','தொலைபேசி அல்லது பெயரால் தேடு')}<Input className="mt-1" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="9840012604"/></label>
        <div className="space-y-2">{customers.map((c,i)=>[c.name.toLowerCase(),c.phone].some(text=>text.includes(draft.trim().toLowerCase()))&&<Button key={c.phone} className="w-full justify-between" aria-pressed={bill.customer===i} onClick={()=>{edit(b=>({...b,customer:i}));close()}}>{c.name} <span className="text-muted">{c.phone}</span></Button>)}
          {draft&&!customers.some(c=>[c.name.toLowerCase(),c.phone].some(text=>text.includes(draft.trim().toLowerCase())))&&<p className="text-sm text-muted">{t('No customer found.','வாடிக்கையாளர் கிடைக்கவில்லை.')}</p>}
          <Button kind="ghost" onClick={()=>{edit(b=>({...b,customer:-1}));close()}}>{t('Use walk-in customer','நேரடி வாடிக்கையாளரைப் பயன்படுத்து')}</Button>
        </div></>}
      {modal==='scanner'&&<><p className="text-sm text-muted">{t('A keyboard-wedge scanner can enter a barcode followed by Enter. To try it without hardware, scan a sample below.','ஸ்கேனர் பார்கோடை உள்ளிட்ட பின் Enter அனுப்பலாம். கருவி இல்லாமல் கீழுள்ள மாதிரியைப் பயன்படுத்தவும்.')}</p>{products.slice(0,3).map((p,i)=><Button className="w-full justify-between" key={p.sku} onClick={()=>{close();add(i)}}>{local(p.name)} <span>{barcode(i)}</span></Button>)}</>}
      {modal==='help'&&<><p className="text-sm text-muted">{t('Keyboard and scanner shortcuts for the checkout counter.','கவுன்டருக்கான விசைப்பலகை மற்றும் ஸ்கேனர் குறுக்குவழிகள்.')}</p><ul className={`${inset} px-4 py-2 text-sm`}>{[['F2',t('Focus product search','பொருள் தேடலுக்குச் செல்')],['Enter',t('Add exact barcode, SKU or a single match','சரியான பார்கோடு, SKU அல்லது ஒரு பொருளைச் சேர்')],['F4',t('Hold the current bill','தற்போதைய பில்லை நிறுத்து')],['F8',t('View held bills','நிறுத்திய பில்களைப் பார்')],['F9',t('Open payment','பணம் செலுத்தலைத் திற')],['Esc',t('Close the dialog or clear search','சாளரத்தை மூடு அல்லது தேடலை அழி')]].map(([key,label])=><li key={key} className="flex min-h-11 items-center justify-between gap-3"><span>{label}</span><Key>{key}</Key></li>)}</ul></>}
      {modal==='pay'&&<>
        <div className={`${totalCard} flex items-center justify-between gap-2 p-4`}><span className="text-sm font-semibold">{payState==='success'?t('Receipt total','ரசீது மொத்தம்'):t('Amount due','செலுத்த வேண்டிய தொகை')}</span><strong className="text-2xl">{money(paid)}</strong></div>
        {payState==='ready'&&<>
          <div role="group" aria-label={t('Tender type','கட்டண வகை')} className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">{methods.map((m,i)=>tenderEnabled(i)&&<Button key={m.icon} aria-pressed={method===i} onClick={()=>{setMethod(i);setError('');setReceived(i===3?'':String(paid));setReference('')}} className="min-h-16 min-w-0 flex-col px-1 text-center [overflow-wrap:anywhere]"><Icon name={m.icon} size={19}/>{local(m.label)}</Button>)}</div>
          {(method===0||method===3)&&<><label className="block text-sm font-semibold">{method===0?t('Cash received (₹)','பெற்ற ரொக்கம் (₹)'):t('Cash portion (₹)','ரொக்கப் பகுதி (₹)')}<Input className="mt-1" type="number" min="0" step="0.01" value={received} onChange={e=>setReceived(e.target.value)}/></label>
            {summaryRow(method===0?t('Change to return','திருப்பித் தரும் சில்லறை'):t('Remaining on UPI','மீதமுள்ள UPI தொகை'),money(Math.max(0,round(method===0?amount-paid:paid-amount))))}
            <div className="flex flex-wrap gap-2">{(method===0?[paid,Math.ceil(paid/100)*100,Math.ceil(paid/500)*500]:[round(paid/2)]).filter((n,i,a)=>a.indexOf(n)===i).map(n=><Button key={n} onClick={()=>setReceived(String(n))}>{money(n)}</Button>)}</div></>}
          {[1,2,3].includes(method)&&<label className="block text-sm font-semibold">{t('Reference (optional for demo)','குறிப்பு (மாதிரியில் விருப்பம்)')}<Input className="mt-1" value={reference} onChange={e=>setReference(e.target.value)} placeholder={t('Transaction reference','பரிவர்த்தனை குறிப்பு')}/></label>}
          {method===4&&<div className={`${inset} p-3 text-sm`}>{role===0?t('Switch to Store manager or Owner to approve customer credit.','கடனை ஒப்புதல் அளிக்க கடை மேலாளர் அல்லது உரிமையாளராக மாறவும்.'):bill.customer<0?t('Attach a customer before recording credit.','கடனைப் பதிவு செய்ய வாடிக்கையாளரை இணைக்கவும்.'):customers[bill.customer].name}</div>}
          <p className="text-sm text-muted">{t('Demo only. No money will move.','மாதிரி மட்டும். பணப் பரிமாற்றம் நடைபெறாது.')}</p>
          <Button kind="primary" className="w-full" disabled={!pendingAllowed} onClick={()=>setPayState('pending')}>{t('Continue to confirmation','உறுதிப்படுத்தத் தொடர்')}<Icon name="arrow" size={17}/></Button>
        </>}
        {payState==='pending'&&<><Status tone="warning">{t('Payment pending','பணம் நிலுவையில் உள்ளது')}</Status><p className="text-sm text-muted">{t('Choose a simulated outcome for','மாதிரி முடிவைத் தேர்வு செய்யவும்:')} {local(methods[method].label)}. {t('The bill is not yet paid.','பில் இன்னும் செலுத்தப்படவில்லை.')}</p><div className="flex flex-wrap gap-2"><Button kind="primary" onClick={complete}>{method===4?t('Approve demo credit','மாதிரி கடனை ஒப்புதல்'):t('Confirm demo payment','மாதிரி பணத்தை உறுதிசெய்')}</Button><Button kind="danger" onClick={()=>setPayState('failed')}>{t('Simulate failure','தோல்வியை மாதிரியாக்கவும்')}</Button></div></>}
        {payState==='failed'&&<><Status tone="error">{t('Payment failed','பணம் செலுத்தல் தோல்வி')}</Status><p className="text-sm text-muted">{t('Nothing was charged. This bill is still open. Try again or switch tender.','பணம் பிடிக்கப்படவில்லை. பில் இன்னும் திறந்துள்ளது. மீண்டும் முயலவும் அல்லது கட்டண முறையை மாற்றவும்.')}</p><Button kind="primary" onClick={()=>setPayState('ready')}>{t('Try again','மீண்டும் முயலவும்')}</Button></>}
        {payState==='success'&&receipt&&<><Status tone="success">{method===4?t('Credit recorded','கடன் பதிவு செய்யப்பட்டது'):t('Payment successful','பணம் செலுத்தப்பட்டது')}</Status><div className={`${inset} space-y-2 p-3`} aria-label={t('Receipt preview','ரசீது முன்னோட்டம்')}><p className="font-bold text-navy">#{invoice(receipt.id)} · {local(branches[branch])}</p>{receipt.lines.map(l=><div key={l.id}>{summaryRow(`${l.qty} × ${local(products[l.id].name)}`,money(net(l)))}</div>)}{summaryRow(t('Discount','தள்ளுபடி'),money(totals(receipt).discount))}{summaryRow('GST',money(totals(receipt).tax))}{summaryRow(t('Tender','கட்டண முறை'),local(methods[method].label))}{method===0&&summaryRow(t('Change','சில்லறை'),money(round(amount-paid)))}{method===3&&<>{summaryRow(t('Cash','ரொக்கம்'),money(amount))}{summaryRow('UPI',money(round(paid-amount)))}</>}{reference&&summaryRow(t('Reference','குறிப்பு'),reference)}</div><div className="flex flex-wrap gap-2"><Button onClick={()=>{const text=[invoice(receipt.id),local(branches[branch]),...receipt.lines.map(l=>`${l.qty} × ${local(products[l.id].name)} — ${money(net(l))}`),`GST: ${money(totals(receipt).tax)}`,`${t('Total','மொத்தம்')}: ${money(paid)}`,local(methods[method].label)].join('\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`${invoice(receipt.id)}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}><Icon name="receipt" size={16}/>{t('Download receipt','ரசீதைப் பதிவிறக்கு')}</Button><Button kind="primary" onClick={()=>{close();focusScan()}}>{t('Next bill','அடுத்த பில்')}</Button></div></>}
      </>}
    </Modal>
  </div>
}

const ownerCash=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n)
const ownerTasks: { title:Pair; action:Pair; icon:string; tone:keyof typeof tones; examples:string[] }[]=[
  {title:['Low stock','குறைந்த இருப்பு'],action:['Review','பரிசீலி'],icon:'box',tone:'warning',examples:['Udhayam Toor Dal · 1 kg','Ponni Boiled Rice · 5 kg']},
  {title:['Expiring batches','காலாவதியாகும் தொகுதிகள்'],action:['Inspect','ஆய்வு செய்'],icon:'clock',tone:'error',examples:['Aavin Curd · BT-128','Aavin Standardised Milk · BT-131']},
  {title:['Purchase approvals','கொள்முதல் ஒப்புதல்கள்'],action:['Review','பரிசீலி'],icon:'receipt',tone:'info',examples:['PO-2084 · Sri Lakshmi Traders','PO-2087 · Kovai Foods']},
  {title:['Online orders','இணைய ஆர்டர்கள்'],action:['View','பார்'],icon:'cart',tone:'info',examples:['ORD-2186 · Click & collect','ORD-2189 · Local delivery']},
  {title:['Reconciliation','கணக்கு ஒப்புமை'],action:['Check','சரிபார்'],icon:'cash',tone:'warning',examples:['Counter 01 · UPI settlement','Counter 02 · Closing cash']},
]
const ownerChartColors=['#4f5df5','#7162a9','#368072','#ad6a3f','#546384']
type OwnerText=(english:string,tamil:string)=>string
type OwnerSnapshot=ReturnType<typeof ownerSnapshot>

function OwnerHeading({icon,title,children}:{icon:string;title:string;children?:ReactNode}) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2.5"><span className={`${softTile} grid size-9 shrink-0 place-items-center rounded-full text-accent-deep`}><Icon name={icon} size={18}/></span><h2 className="text-lg leading-tight font-extrabold tracking-tight">{title}</h2></div>{children}</div>
}
function MetricTile({name,value,definition,change,icon,color,tone,t,mini,index}:{name:string;value:string;definition:string;change:string;icon:string;color:string;tone:'success'|'warning';t:OwnerText;mini:ReactNode;index:number}) {
  return <Card as="article" index={index} clickable className="min-w-0 p-3 sm:p-4">
    <div className="flex items-center justify-between gap-2"><span className={`grid size-10 place-items-center rounded-full shadow-soft ${color}`}><Icon name={icon} size={19}/></span>
      <div className="group relative"><Button kind="ghost" roundButton aria-label={`${name}: ${definition}`} className="-mr-2"><Icon name="info" size={17}/></Button>
        <span aria-hidden="true" className={`${softTile} pointer-events-none invisible absolute right-0 top-full z-20 w-36 p-3 text-sm text-navy group-focus-within:visible group-hover:visible sm:w-44`}>{definition}</span>
      </div>
    </div>
    <h2 className="mt-3 text-sm font-semibold text-muted">{name}</h2>
    <p className="my-1 break-words text-[clamp(1.22rem,2vw,1.72rem)] leading-tight font-extrabold tracking-[-.045em]">{value}</p>
    <div className="flex min-h-9 items-end justify-between gap-1"><div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className={`flex items-center gap-0.5 text-sm font-bold ${tone==='success'?'text-success':'text-warning'}`}><Icon name={change.startsWith('−')?'down':'up'} size={14}/>{change}</span><span className="text-sm text-muted">{t('vs prior','முந்தையதைவிட')}</span></div><div className="flex max-w-[43%] shrink-0 justify-end">{mini}</div></div>
  </Card>
}
function SalesTrend({data,t,days,setDays,current,previous,onData,scope}:{data:OwnerSnapshot;t:OwnerText;days:OwnerRange;setDays:(d:OwnerRange)=>void;current:string;previous:string;onData:()=>void;scope:string}) {
  const points=data.points
  const top=Math.max(...points.flatMap(p=>[p.current,p.previous]))
  const step=top>90000?50000:top>30000?10000:5000
  const max=Math.ceil(top/(4*step))*4*step
  const compact=(v:number)=>v>=100000?`₹${+(v/100000).toFixed(2)}L`:v?`₹${v/1000}k`:'₹0'
  return <Card index={5} clickable className="min-w-0 p-4 sm:p-5" aria-label={t('Sales trend','விற்பனைப் போக்கு')}>
    <OwnerHeading icon="chart" title={t('Sales trend','விற்பனைப் போக்கு')}>
      <Segments label={t('Sales period','விற்பனைக் காலம்')} labels={ownerPeriods.map(p=>t(...p))} selected={ownerRanges.indexOf(days)} onChange={i=>setDays(ownerRanges[i])}/>
    </OwnerHeading>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-muted">
      <span>{current} · {t('vs','எதிராக')} {previous}</span>
      <Button kind="ghost" onClick={onData} className="gap-1 px-0 text-accent-deep! hover:underline">{t('View data','தரவைக் காண்')}<Icon name="right" size={14}/></Button>
    </div>
    <CapsuleComparison points={points} max={max} format={ownerCash} formatAxis={compact} selectionKey={scope} labels={{chart:t('Net sales in INR, compared with the previous period.','முந்தைய காலத்துடன் ஒப்பிடப்பட்ட நிகர விற்பனை ரூபாயில்.'), current:t('Selected period','தேர்ந்தெடுத்த காலம்'), previous:t('Previous period','முந்தைய காலம்'), difference:t('Difference','வேறுபாடு'), hint:t('Hover, focus, or tap a bar for exact values.','துல்லிய மதிப்புகளுக்கு ஒரு பட்டியைத் தேர்ந்தெடுக்கவும்.')}}/>
  </Card>
}

function OwnerDashboard({ta,branch,days,setDays,scenario,setScenario,dialog,setDialog,record,update}:{
  ta:boolean;branch:number;days:OwnerRange;setDays:(d:OwnerRange)=>void;scenario:OwnerScenario;setScenario:(s:OwnerScenario)=>void;dialog:OwnerDialog;setDialog:(d:OwnerDialog)=>void;
  record:OwnerRecord;update:(fn:(r:OwnerRecord)=>OwnerRecord)=>void
}) {
  const t:OwnerText=(en,tm)=>ta?tm:en
  const local=(pair:string[])=>pair[ta?1:0]
  const data=ownerSnapshot(branch,days,ta)
  const current=ownerWindow(days,ta), previous=ownerWindow(days,ta,true)
  const key=`${branch}-${days}`
  const [revision,setRevision]=useState(0), [loaded,setLoaded]=useState(0)
  const [ranking,setRanking]=useState<'best'|'slow'>('best'), [quantity,setQuantity]=useState(''), [snapshotTime]=useState(Date.now)
  useEffect(()=>{
    if(loaded===revision)return
    const timer=window.setTimeout(()=>setLoaded(revision),485)
    return ()=>window.clearTimeout(timer)
  },[revision,loaded])
  const loading=loaded!==revision
  const visible=scenario==='sample'&&!loading
  const changeScenario=(s:OwnerScenario)=>{setScenario(s);setRevision(r=>r+1);setDialog(null)}
  const counts=data.queue.map((n,i)=>record.reviewed.includes(i)?0:n)
  const alerts=counts[0]+counts[1]
  const waiting=counts.filter(Boolean).length
  const selectedTask=typeof dialog==='number'?ownerTasks[dialog]:null
  const reorderName=local(products[data.reorder.product].name)
  const decision=record.decision??{quantity:data.reorder.suggested,status:'ready'}
  const log=(r:OwnerRecord,title:Pair,detail:string)=>[{title,detail,time:Date.now()},...r.log]
  const decide=(status:OwnerDecision['status'],n=decision.quantity)=>{
    const title:Pair=status==='approved'?['Reorder approved','மறுஆர்டர் ஒப்புதல்']:status==='dismissed'?['Reorder dismissed','மறுஆர்டர் நிராகரிப்பு']:['Reorder quantity updated','மறுஆர்டர் அளவு மாற்றம்']
    update(r=>({...r,decision:{quantity:n,status},log:log(r,title,`${products[data.reorder.product].sku} · ${n} × 1 kg`)}))
    setDialog(null)
  }
  const diff=(n:number,suffix:string)=>`${n<0?'−':n>0?'+':''}${Math.abs(n).toFixed(suffix==='%'||suffix===' pp'?1:0)}${suffix}`
  const pct=(value:number,prior:number)=>100*(value/prior-1)
  const metrics=[
    {name:t('Net sales','நிகர விற்பனை'),value:ownerCash(data.net),definition:t('Sales after discounts and returns, excluding GST.','தள்ளுபடி மற்றும் திருப்பிய பொருட்களுக்குப் பின் GST இல்லாத விற்பனை.'),change:diff(pct(data.net,data.before),'%'),icon:'chart',color:'bg-lavender text-accent-deep',good:data.net>=data.before},
    {name:t('Gross margin','மொத்த இலாப விகிதம்'),value:`${data.margin.toFixed(1)}%`,definition:t('Net sales less product cost, as a share of net sales.','பொருள் செலவைக் கழித்த தொகை, நிகர விற்பனையின் சதவீதமாக.'),change:diff(data.margin-data.previousMargin,' pp'),icon:'percent',color:'bg-green-100 text-success',good:data.margin>=data.previousMargin},
    {name:t('Expenses','செலவுகள்'),value:ownerCash(data.expenses),definition:t('Operating expenses excluding the cost of goods sold.','விற்கப்பட்ட பொருட்களின் விலை தவிர இயக்கச் செலவுகள்.'),change:diff(pct(data.expenses,data.previousExpenses),'%'),icon:'cash',color:'bg-amber-100 text-warning',good:data.expenses<=data.previousExpenses},
    {name:t('Orders','ஆர்டர்கள்'),value:data.orders.toLocaleString('en-IN'),definition:t('Completed in-store and online orders in the selected period.','தேர்ந்தெடுத்த காலத்தில் நிறைவான கடை மற்றும் இணைய ஆர்டர்கள்.'),change:diff(pct(data.orders,data.previousOrders),'%'),icon:'cart',color:'bg-sky-100 text-info',good:data.orders>=data.previousOrders},
    {name:t('Stock alerts','இருப்பு எச்சரிக்கைகள்'),value:String(alerts),definition:t('Unreviewed low-stock items and batches close to expiry.','பரிசீலிக்காத குறைந்த இருப்பும் காலாவதியாகும் தொகுதிகளும்.'),change:diff(alerts-data.previousAlerts,''),icon:'box',color:'bg-orange-100 text-warning',good:alerts<=data.previousAlerts},
  ]
  const ratioPair=(n:number,previous:number)=>[n,previous].map(v=>v/Math.max(1,n,previous)*100)
  const miniVisuals=[
    <DataMini type="spark" values={data.points.map(p=>p.current)}/>,
    <DataMini type="ring" values={[data.margin]}/>,
    <DataMini type="capsules" values={ratioPair(data.expenses,data.previousExpenses)}/>,
    <DataMini type="capsules" values={ratioPair(data.orders,data.previousOrders)}/>,
    <DataMini type="segments" values={[alerts/Math.max(data.previousAlerts,1)*100]}/>,
  ]
  const rankings=data.unitCounts.map((n,i)=>({n,i})).sort((a,b)=>ranking==='best'?b.n-a.n:a.n-b.n).slice(0,4)
  const snapshotActivity:OwnerEvent[]=[
    {title:['Counter sales snapshot','கவுன்டர் விற்பனை நிலவரம்'],detail:ownerCash(data.net),time:snapshotTime-36*60_000},
    {title:['Online order queue updated','இணைய ஆர்டர் வரிசை புதுப்பிக்கப்பட்டது'],detail:`${counts[3]} ${t('to review','பரிசீலிக்க')}`,time:snapshotTime-74*60_000},
    {title:['Inventory position refreshed','இருப்பு நிலை புதுப்பிக்கப்பட்டது'],detail:`${alerts} ${t('stock alerts','இருப்பு எச்சரிக்கைகள்')}`,time:snapshotTime-112*60_000},
  ]
  const timestamp=(ms:number)=>new Intl.DateTimeFormat(ta?'ta-IN':'en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(ms)
  const taskStatus=(i:number)=>counts[i]?`${counts[i]} ${[t('items below minimum','குறைந்த இருப்புப் பொருட்கள்'),t('batches due soon','விரைவில் காலாவதியாகும்'),t('awaiting approval','ஒப்புதல் நிலுவை'),t('awaiting fulfilment','நிறைவேற்றல் நிலுவை'),t('settlements to check','ஒப்புமை நிலுவை')][i]}`:t('Reviewed','பரிசீலிக்கப்பட்டது')
  const taskList=(inbox=false)=><MotionList items={ownerTasks.flatMap((task,i)=>inbox&&!counts[i]?[]:[{id:task.icon,content:<div className={`${softTile} flex min-h-14 flex-wrap items-center gap-2 p-2`}>
    <span className={`${rowIcon} ${tones[task.tone]}`}><Icon name={task.icon} size={17}/></span>
    <div className="min-w-0 flex-1 basis-32"><p className="text-sm leading-normal font-bold [overflow-wrap:anywhere]">{local(task.title)}</p><p className={`mt-0.5 flex items-start gap-1 text-sm leading-normal [overflow-wrap:anywhere] ${counts[i]?'text-muted':'text-success'}`}><Icon name={counts[i]?'clock':'check'} size={14}/>{taskStatus(i)}</p></div>
    <Button kind={i===2&&counts[i]?'primary':'secondary'} aria-label={`${local(task.action)}: ${local(task.title)}`} onClick={()=>setDialog(i)} className="px-2.5">{local(task.action)}</Button>
  </div>}])} className="space-y-2"/>

  return <Page className="space-y-5 pb-5">
    <header className="flex flex-wrap items-end justify-between gap-3 px-0.5">
      <div className="min-w-0"><p className="mb-1.5 flex items-center gap-2 text-sm font-bold text-accent-deep"><Icon name="chart" size={17}/>{t('Store overview','கடை மேலோட்டம்')}</p><h1 className={`text-[clamp(1.8rem,3.7vw,2.6rem)] font-extrabold [overflow-wrap:anywhere] ${ta?'leading-normal':'leading-tight tracking-tight'}`}>{t('Owner dashboard','உரிமையாளர் டாஷ்போர்டு')}</h1><p className="mt-1.5 text-sm text-muted">{local(branches[branch])} · {t('Sales, stock and what needs attention.','விற்பனை, இருப்பு மற்றும் கவனம் தேவைப்படும் பணிகள்.')}</p></div>
      <div className={`${softTile} flex items-center gap-2 px-3 py-2.5 text-sm font-semibold`}><Icon name="calendar" size={17}/>{current}</div>
    </header>
    {loading?<Card instant className="p-7" role="status" aria-busy="true"><div className="flex items-center gap-3"><Icon name="clock"/><strong>{t('Loading dashboard…','டாஷ்போர்டு ஏற்றப்படுகிறது…')}</strong></div><p className="mt-2 text-sm text-muted">{local(branches[branch])} · {current}</p><div aria-hidden="true" className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">{metrics.map(m=><Skeleton key={m.icon} className="h-24"/>)}</div></Card>:scenario!=='sample'?<Card className="p-8" role={scenario==='error'?'alert':'status'}><Status tone={scenario==='error'?'error':'info'}>{scenario==='error'?t('Could not load demo data','மாதிரி தரவை ஏற்ற முடியவில்லை'):t('No data for this selection','இந்தத் தேர்விற்குத் தரவு இல்லை')}</Status><h2 className="mt-4 text-xl font-bold">{scenario==='error'?t('Dashboard unavailable','டாஷ்போர்டு கிடைக்கவில்லை'):t('Nothing to report yet','இதுவரை அறிக்கை இல்லை')}</h2><p className="mt-2 text-sm text-muted">{scenario==='error'?t('This is a simulated error. Retry to reload the sample dashboard.','இது மாதிரி பிழை. மாதிரி டாஷ்போர்டை மீண்டும் ஏற்றவும்.'):t('There are no sales, stock alerts or activities in this demo scenario.','இந்த மாதிரியில் விற்பனை, இருப்பு எச்சரிக்கை அல்லது செயல்பாடுகள் இல்லை.')}</p><Button kind="primary" className="mt-4" onClick={()=>changeScenario('sample')}>{scenario==='error'?t('Retry','மீண்டும் முயல்'):t('Show sample data','மாதிரித் தரவைக் காண்')}</Button></Card>:<div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(320px,1fr)]">
      <section className="order-1 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5 lg:col-span-2" aria-label={t('Key performance indicators','முக்கிய செயல்திறன் குறியீடுகள்')}>
        {metrics.map(({good,...metric},i)=><MetricTile key={metric.icon} {...metric} t={t} tone={good?'success':'warning'} mini={miniVisuals[i]} index={i}/>)}
      </section>
      <div className="order-3 min-w-0 lg:order-2"><SalesTrend scope={key} data={data} t={t} days={days} setDays={setDays} current={current} previous={previous} onData={()=>setDialog('chart')}/></div>
      <Card index={6} clickable className="order-first min-w-0 p-4 sm:p-5 lg:order-3">
        <OwnerHeading icon="alert" title={t('Priority actions','முன்னுரிமைப் பணிகள்')}><Status tone={waiting?'warning':'success'}>{waiting?`${waiting} ${t('open queues','திறந்த பட்டியல்கள்')}`:t('All reviewed','அனைத்தும் பரிசீலிக்கப்பட்டது')}</Status></OwnerHeading>
        {taskList()}
      </Card>
      <Card index={7} clickable className="order-5 min-w-0 p-4 sm:p-5 lg:order-4">
        <OwnerHeading icon="spark" title={t('Reorder recommendation','மறுஆர்டர் பரிந்துரை')}><Status tone="ai">{t('Suggestion','பரிந்துரை')}</Status></OwnerHeading>
        <div className={`${softTile} flex flex-wrap items-center gap-3 p-3`}><ProductArt id={data.reorder.product}/><div className="min-w-0 flex-1"><p className="font-bold">{reorderName}</p><p className="text-sm text-muted">{products[data.reorder.product].sku} · 1 kg</p></div><p className="font-extrabold text-accent-deep">{decision.quantity} × 1 kg</p></div>
        <p className="mt-3 text-sm text-muted">{`${data.reorder.onHand} ${t('packs on hand; average demand is','பொதிகள் இருப்பில்; சராசரி தேவை')} ${data.reorder.daily} ${t('packs/day. Suggested stock covers four days of demand.','பொதிகள்/நாள். பரிந்துரைக்கப்பட்ட அளவு நான்கு நாள் தேவையை நிறைவு செய்யும்.')}`}</p>
        <dl className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2 text-sm"><div><dt className="text-muted">{t('Data period','தரவுக் காலம்')}</dt><dd className="font-bold">{current}</dd></div><div><dt className="text-muted">{t('Demo confidence','மாதிரி நம்பிக்கை')}</dt><dd className="mt-1"><RingGauge value={data.reorder.confidence} half label={`${data.reorder.confidence}%`}>{data.reorder.confidence}%</RingGauge></dd></div></dl>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">{decision.status==='ready'?<><Button kind="primary" onClick={()=>decide('approved')}><Icon name="check" size={17}/>{t('Approve','ஒப்புதல்')}</Button><Button onClick={()=>{setQuantity(String(decision.quantity));setDialog('edit')}}><Icon name="edit" size={17}/>{t('Edit','திருத்து')}</Button><Button kind="ghost" onClick={()=>decide('dismissed')}>{t('Dismiss','நிராகரி')}</Button></>:<Status tone={decision.status==='approved'?'success':'info'}>{decision.status==='approved'?t('Approved in demo · no purchase order sent','மாதிரி ஒப்புதல் · கொள்முதல் ஆணை அனுப்பப்படவில்லை'):t('Recommendation dismissed','பரிந்துரை நிராகரிக்கப்பட்டது')}</Status>}</div>
      </Card>
      <Card index={8} className="order-6 min-w-0 p-4 sm:p-5 lg:order-5">
        <OwnerHeading icon="layers" title={t('Category performance','வகை செயல்திறன்')}/>
        <p className="mb-4 text-sm text-muted">{t('Share of net sales','நிகர விற்பனைப் பங்கு')}</p>
        <DataDonut total={ownerCash(data.net)} totalLabel={t('Total','மொத்தம்')} segments={data.categorySales.map((n,i)=>({label:local(categories[i+1]),value:ownerCash(n),share:data.shares[i],color:ownerChartColors[i]}))}/>
      </Card>
      <Card index={9} clickable className="order-7 min-w-0 p-4 sm:p-5 lg:order-6">
        <OwnerHeading icon="basket" title={t('Product performance','பொருள் செயல்திறன்')}><Segments label={t('Product ranking','பொருள் தரவரிசை')} labels={[t('Best-selling','அதிக விற்பனை'),t('Slow-moving','குறைந்த விற்பனை')]} selected={ranking==='best'?0:1} onChange={i=>setRanking(i===0?'best':'slow')}/></OwnerHeading>
        <ol className="space-y-2.5">{rankings.map(({n,i},slot)=><ListRow key={slot} className="flex items-center gap-3 p-2.5"><span className={`${rowIcon} size-11 overflow-hidden bg-surface`}><ProductArt id={i} small/></span><div className="min-w-0 flex-1"><p className="text-sm font-bold">{local(products[i].name)}</p><p className="mb-1.5 text-sm text-muted">{products[i].sku} · {products[i].pack}</p><DataProgress value={100*n/Math.max(1,...data.unitCounts)}/></div><span className="text-right text-sm font-bold">{n} {t('sold','விற்றது')}</span></ListRow>)}</ol>
      </Card>
      <Card index={10} className="order-8 min-w-0 p-4 sm:p-5 lg:order-7">
        <OwnerHeading icon="clock" title={t('Recent activity','சமீபத்திய செயல்கள்')}/>
        <MotionList className="space-y-3" items={[...record.log,...snapshotActivity].slice(0,5).map((a,i)=>({id:`${a.time}-${a.title[0]}`,content:<div className={`${softTile} flex gap-2 p-3`}><span className={`${rowIcon} bg-surface text-accent-deep`}><Icon name={i<record.log.length?'check':'clock'} size={17}/></span><div className="min-w-0 flex-1"><p className="text-sm font-bold">{local(a.title)}</p><p className="text-sm text-muted">{a.detail}</p></div><time className="text-right text-sm text-muted" dateTime={new Date(a.time).toISOString()}>{timestamp(a.time)}</time></div>}))}/>
      </Card>
    </div>}
    <Modal open={dialog!==null} closeLabel={t('Close','மூடு')} title={dialog==='help'?t('Dashboard help','டாஷ்போர்டு உதவி'):dialog==='notifications'?t('Notifications','அறிவிப்புகள்'):dialog==='chart'?t('Sales data','விற்பனைத் தரவு'):dialog==='edit'?t('Edit reorder quantity','மறுஆர்டர் அளவைத் திருத்து'):local(selectedTask?.title??['',''])} onClose={()=>setDialog(null)}>
      {dialog==='help'&&<><p className="text-sm text-muted">{t('Use the branch and date controls to compare store performance. All data and actions are simulated. No orders or approvals are sent to a live system.','கிளை மற்றும் தேதி மூலம் செயல்திறனை ஒப்பிடுங்கள். தரவும் செயல்களும் மாதிரி மட்டுமே. நேரடி அமைப்பிற்கு ஆணைகள் அனுப்பப்படாது.')}</p><fieldset><legend className="mb-3 text-sm font-bold">{t('Preview dashboard states','டாஷ்போர்டு நிலைகளை முன்னோட்டமிடு')}</legend><div className="flex flex-wrap gap-3">{(['sample','empty','error'] as const).map((s,i)=><Button key={s} aria-pressed={scenario===s} onClick={()=>changeScenario(s)}>{[t('Reload sample','மாதிரியை மீண்டும் ஏற்று'),t('Empty state','வெற்று நிலை'),t('Error state','பிழை நிலை')][i]}</Button>)}</div></fieldset></>}
      {dialog==='notifications'&&(visible&&waiting?taskList(true):<p className="text-sm text-muted">{loading?t('Notifications are loading.','அறிவிப்புகள் ஏற்றப்படுகின்றன.'):t('No notifications for this selection.','இந்தத் தேர்விற்கு அறிவிப்புகள் இல்லை.')}</p>)}
      {dialog==='chart'&&<><p className="text-sm text-muted">{current} · {t('vs','எதிராக')} {previous}</p><div role="region" aria-label={t('Sales data','விற்பனைத் தரவு')} tabIndex={0} className="max-w-full overflow-x-auto rounded-md focus-visible:outline-2 focus-visible:outline-accent-deep"><table className="w-full min-w-max border-separate border-spacing-y-2 text-sm"><thead><tr><th scope="col" className="px-2 text-left">{t('Interval','இடைவெளி')}</th><th scope="col" className="text-right">{t('Selected','தேர்ந்தெடுத்தது')}</th><th scope="col" className="text-right">{t('Previous','முந்தையது')}</th></tr></thead><tbody>{data.points.map(p=><TableRow key={p.key}><th scope="row" className="p-2 text-left">{p.detail}</th><td className="p-2 text-right">{ownerCash(p.current)}</td><td className="p-2 text-right">{ownerCash(p.previous)}</td></TableRow>)}</tbody></table></div></>}
      {dialog==='edit'&&<form className="space-y-4" onSubmit={e=>{e.preventDefault();const n=Number(quantity);if(Number.isInteger(n)&&n>0&&n<=9999)decide('ready',n)}}><p className="text-sm text-muted">{reorderName} · {t('One pack is 1 kg. Saving does not approve this recommendation.','ஒரு பொதி 1 kg. சேமிப்பது பரிந்துரைக்கு ஒப்புதல் அல்ல.')}</p><label className="block text-sm font-semibold">{t('Quantity (packs)','அளவு (பொதிகள்)')}<Input className="mt-2" type="number" min="1" max="9999" step="1" required value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><Button kind="primary" type="submit">{t('Save quantity','அளவைச் சேமி')}</Button></form>}
      {selectedTask&&typeof dialog==='number'&&<><Status tone={counts[dialog]?selectedTask.tone:'success'}>{taskStatus(dialog)}</Status><p className="text-sm text-muted">{local(branches[branch])} · {current} · {t('Sample records','மாதிரிப் பதிவுகள்')}</p><ul className={`${inset} space-y-2 p-4 text-sm font-semibold`}>{selectedTask.examples.slice(0, data.queue[dialog]).map(x=><li key={x}>{x}</li>)}</ul>{counts[dialog]>0&&<Button kind="primary" onClick={()=>{const index=dialog;update(r=>({...r,reviewed:[...r.reviewed,index],log:log(r,['Priority queue reviewed','முன்னுரிமைப் பட்டியல் பரிசீலிக்கப்பட்டது'],local(selectedTask.title))}));setDialog(null)}}>{t('Mark reviewed','பரிசீலிக்கப்பட்டதாகக் குறி')}<Icon name="check" size={17}/></Button>}</>}
    </Modal>
  </Page>
}

function Library({ta,onHelp}:{ta:boolean;onHelp:()=>void}) {
  const t=(a:string,b:string)=>ta?b:a
  const [tab,setTab]=useState(0), [toggle,setToggle]=useState(false),[demo,setDemo]=useState(''),[loading,setLoading]=useState(false),[direction,setDirection]=useState(false)
  const [branchSample,setBranchSample]=useState(0), [exampleRows,setExampleRows]=useState([1,2])
  const nextRow=useRef(3)
  useEffect(()=>{if(!loading)return;const timer=window.setTimeout(()=>{setLoading(false);setDemo(ta?'உதாரணம் முடிந்தது':'Example completed')},700);return ()=>window.clearTimeout(timer)},[loading,ta])
  useEffect(()=>{if(!demo)return;const timer=window.setTimeout(()=>setDemo(''),3100);return ()=>window.clearTimeout(timer)},[demo])
  const tabs=[t('Foundations','அடிப்படை'),t('Controls & forms','கட்டுப்பாடுகள் & படிவங்கள்'),t('Data & feedback','தரவு & பின்னூட்டம்')]
  const card=(title:string,children:ReactNode,index=0)=><Card key={title} index={index} clickable={tab!==0} className="space-y-4 p-5"><h2 className="text-lg font-bold text-navy">{title}</h2>{children}</Card>
  const swatches=[['Canvas & surface','#E6E9F4'],['Shadow','#BEC3D9'],['Highlight','#FFFFFF'],['Field edge','#A0A7C1'],['Accent','#4F5DF5'],['Deep accent','#3730A3'],['Navy / ink','#1E1B4B'],['Supporting text','#4B5563'],['Success','#166534'],['Warning','#92400E'],['Error','#B91C1C'],['Info','#075985'],['AI','#6D28D9']]
  return <Page className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-7">
    <div><p className="mb-2 text-sm font-semibold text-muted">{t('Resources / Design system','வளங்கள் / வடிவமைப்பு அமைப்பு')}</p><h1 className="text-[32px] leading-tight font-extrabold tracking-tight text-navy">{t('Component library','கூறு நூலகம்')}</h1><p className="mt-2 text-sm text-muted">{t('Neumorphic foundations and interactive examples.','மென்மையான ஆழம் கொண்ட வடிவமைப்பும் ஊடாடும் எடுத்துக்காட்டுகளும்.')}</p></div>
    <Segments label={t('Library sections','நூலகப் பிரிவுகள்')} tabsId="library" labels={tabs} selected={tab} onChange={i=>{setTab(i);setDemo('')}}/>
    <div id="library-panel" role="tabpanel" aria-labelledby={`library-tab-${tab}`} className="space-y-5">
    {tab===0&&<>{card(t('Colour tokens','வண்ண டோக்கன்கள்'),<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{swatches.map(([name,hex])=><div key={name} className={`${softTile} p-3`}><div aria-hidden="true" className="mb-2 h-12 rounded-sm shadow-pressed" style={{backgroundColor:hex,boxShadow:hex==='#E6E9F4'?undefined:'none'}}/><p className="text-sm font-bold">{name}</p><p className="text-sm text-muted">{hex}</p></div>)}</div>)}{card(t('Type, spacing & depth','எழுத்து, இடைவெளி & ஆழம்'),<><p className="text-2xl font-extrabold tracking-tight text-navy">Inter + Noto Sans Tamil · மருதம்</p><p className="text-sm text-muted">4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 px · 18 / 28 px · 120 / 220 / 250 / 300 / 600 ms</p><p className="font-bold">{money(123456.78)} · 1 kg · 250 g · 1 L</p><div className="grid gap-4 sm:grid-cols-3">{[[panel,t('Raised','உயர்ந்தது')],[softTile,t('Small raised','சிறிய உயர்வு')],[inset,t('Pressed','அழுத்தப்பட்டது')]].map(([style,label])=><div key={label} className={`${style} p-4 text-center text-sm font-bold`}>{label}</div>)}</div></>,1)}</>}
    {tab===1&&<>{card(t('Action states','செயல் நிலைகள்'),<><div className="flex flex-wrap items-center gap-3"><Button kind="primary" onClick={()=>setDemo(t('Primary action triggered','முதன்மை செயல் தொடங்கியது'))}>{t('Primary','முதன்மை')}</Button><Button onClick={()=>setDemo(t('Secondary action triggered','இரண்டாம் செயல் தொடங்கியது'))}>{t('Secondary','இரண்டாம்')}</Button><Button kind="ghost" onClick={onHelp}>{t('Tertiary','மூன்றாம்')}</Button><Button kind="danger" onClick={()=>setDemo(t('Destructive example selected','அழிக்கும் உதாரணம் தேர்வு செய்யப்பட்டது'))}><Icon name="trash" size={16}/>{t('Destructive','அழிக்கும்')}</Button><Button disabled>{t('Disabled','முடக்கப்பட்டது')}</Button><Toggle checked={toggle} onChange={setToggle}>{t('Toggle selected','தேர்வு நிலை')}</Toggle><Button onClick={()=>setLoading(true)} disabled={loading} aria-busy={loading}><Icon name="clock" size={16}/>{loading?t('Loading…','ஏற்றுகிறது…'):t('Try loading','ஏற்றுதலை முயலவும்')}</Button><Button roundButton aria-label={t('Open shortcut dialog','குறுக்குவழி சாளரத்தைத் திற')} onClick={onHelp}><Icon name="help"/></Button></div><p className="text-sm text-muted">{t('Tab for focus. Hover or press any enabled control.','கவனம் செலுத்த Tab அழுத்தவும். இயக்கப்பட்ட கட்டுப்பாட்டை அழுத்தவும்.')}</p>{loading&&<Skeleton className="h-16 max-w-72"/>}</>)}
      {card(t('Form states','படிவ நிலைகள்'),<div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">{t('Product search','பொருள் தேடல்')}<Input type="search" className="mt-1" placeholder="Ponni rice"/></label>
        <label className="text-sm font-semibold">{t('Invalid amount (₹)','தவறான தொகை (₹)')}<Input type="number" className="mt-1" defaultValue={-25} aria-invalid="true" aria-describedby="sample-error"/><span id="sample-error" className="mt-1 block text-error">{t('Enter an amount of ₹0 or more.','₹0 அல்லது அதற்கு மேல் உள்ளிடவும்.')}</span></label>
        <div className="space-y-1 text-sm font-semibold"><p>{t('Branch','கிளை')}</p><Dropdown label={t('Example branch','மாதிரி கிளை')} options={branches.map(b=>b[ta?1:0])} selected={branchSample} onChange={setBranchSample}/></div>
        <label className="text-sm font-semibold">{t('Disabled field','முடக்கப்பட்ட புலம்')}<Input disabled className="mt-1" defaultValue="Counter 01"/></label>
        <label className="text-sm font-semibold">{t('Date and time','தேதி மற்றும் நேரம்')}<Input type="datetime-local" className="mt-1"/></label>
        <label className="text-sm font-semibold">{t('Attachment (local sample)','இணைப்பு (உள்ளூர் மாதிரி)')}<Input type="file" className="mt-1 py-2"/></label>
        <label className="text-sm font-semibold sm:col-span-2">{t('Notes','குறிப்புகள்')}<Textarea className="mt-1 py-2" placeholder={t('Add a checkout note','ஒரு விற்பனை குறிப்பைச் சேர்')}/></label>
        <label className="flex min-h-11 items-center gap-2 text-sm"><Input type="checkbox" className="size-5! min-h-0! accent-primary"/>{t('Email receipt (example)','மின்னஞ்சல் ரசீது (உதாரணம்)')}</label>
        <label className="flex min-h-11 items-center gap-2 text-sm"><Input type="radio" name="sample-tender" defaultChecked className="size-5! min-h-0! accent-primary"/>{t('Cash tender (example)','ரொக்கம் (உதாரணம்)')}</label>
      </div>,1)}</>}
    {tab===2&&<>{card(t('Status & feedback','நிலை & பின்னூட்டம்'),<><div className="flex flex-wrap gap-2"><Status tone="success">{t('Paid','செலுத்தப்பட்டது')}</Status><Status tone="warning">{t('Pending','நிலுவை')}</Status><Status tone="error">{t('Failed','தோல்வி')}</Status><Status tone="info">{t('Demo mode','மாதிரி முறை')}</Status><Status tone="ai">{t('Insight','நுண்ணறிவு')}</Status></div><div className={`${inset} flex items-center gap-2 p-3 text-sm text-info`}><Icon name="info" size={17}/>{t('Example banner: live payments are not connected.','உதாரண அறிவிப்பு: நேரடி கட்டணங்கள் இணைக்கப்படவில்லை.')}</div><Button onClick={onHelp}>{t('Open example dialog','உதாரண சாளரத்தைத் திற')}</Button></>)}
      {card(t('Table & sort','அட்டவணை & வரிசை'),<table className="w-full border-separate border-spacing-y-2 text-sm"><thead><tr><th className="px-3 text-left" scope="col">{t('Product','பொருள்')}</th><th aria-sort={direction?'descending':'ascending'} scope="col" className="text-right"><Button onClick={()=>setDirection(!direction)}>{t('Price','விலை')} {direction?'↓':'↑'}</Button></th></tr></thead><tbody>{products.slice(0,5).sort((a,b)=>direction?b.price-a.price:a.price-b.price).map(p=><TableRow key={p.sku}><td className="p-3">{p.name[ta?1:0]}</td><td className="p-3 text-right">{money(p.price)}</td></TableRow>)}</tbody></table>,1)}
      {card(t('List changes','பட்டியல் மாற்றங்கள்'),<><Button onClick={()=>{const id=nextRow.current++;setExampleRows(rows=>[...rows,id])}}><Icon name="plus" size={17}/>{t('Add sample row','மாதிரி வரியைச் சேர்')}</Button><MotionList className="space-y-2" items={exampleRows.map(n=>({id:String(n),content:<div className={`${softTile} flex items-center justify-between gap-2 px-3 py-1`}><span className="text-sm font-semibold">{t('Sample row','மாதிரி வரி')} {n}</span><Button kind="ghost" roundButton aria-label={`${t('Remove sample row','மாதிரி வரியை நீக்கு')} ${n}`} onClick={()=>setExampleRows(rows=>rows.filter(id=>id!==n))}><Icon name="trash" size={17}/></Button></div>}))}/></>,2)}
      <p className="text-sm text-muted">{t('Scan input, quantity steppers, held bills, totals and tender states are interactive on the POS screen.','ஸ்கேன், அளவு, நிறுத்திய பில்கள், மொத்தம் மற்றும் கட்டண நிலைகளை விற்பனைத் திரையில் பயன்படுத்தலாம்.')}</p></>}
    </div>
    <Toast message={demo} icon={<Icon name="check" size={17}/>} className="bottom-4"/>
  </Page>
}
