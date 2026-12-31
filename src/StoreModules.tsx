import { useEffect, useId, useState, type ReactNode } from 'react'
import { Button, Card, Dropdown, Input, Modal, MotionList, Page, Segments, Skeleton, Textarea, Toast, Toggle, inset, rowIcon, totalCard } from './UI'
import { Blank, Chip, Field, FIcon, Notice } from './FulfilmentUI'
import { branches, day, money, round, type Data } from './operations-data'
import { activeRecall, clientSales, complianceViews, financeTotals, ledgerBalance, moduleLabels, modulePages, newId, points, recallBatches, receiptRef, settlementNames, staffViews, tenderNames, type CheckKind, type FinanceEntry, type ModuleData, type ModulePage, type Sale, type StaffEntry, type StaffKind } from './store-modules-data'
import { downloadSample } from './setup-data'

type Props={page:ModulePage;branch:number;role:number;data:ModuleData;setData:React.Dispatch<React.SetStateAction<ModuleData>>;inventory:Data;openBatch:(product:string)=>void;openPos:()=>void}
const flex='flex flex-wrap items-center gap-2'
const copy='text-sm leading-relaxed text-copy'
const descriptors=[
  ['user','Customer relationships','Find a customer, follow their linked POS purchases and manage credit, loyalty and feedback.'],
  ['money','Store accounts','Review branch sales, cash flow and open balances without connecting financial services.'],
  ['clock','Team operations','Manage the branch roster, working time and daily responsibilities.'],
  ['shield','Store checks','Track expiry dates, follow-up actions and product recalls for this branch.'],
]
type Row={id:string;title:ReactNode;detail?:ReactNode;status?:ReactNode;action?:ReactNode}
function Records({items,empty='No records yet',hint='New demo records will appear here.',action}:{items:Row[];empty?:string;hint?:string;action?:ReactNode}) {
  return items.length?<MotionList className="space-y-2" items={items.map(r=>({id:r.id,content:<div className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3 text-sm`}><div className="min-w-0 flex-1 basis-36 break-words"><p className="font-bold text-navy">{r.title}</p>{r.detail&&<div className="mt-1 text-copy">{r.detail}</div>}</div>{r.status}{r.action}</div>}))}/>:<Blank title={empty} text={hint} action={action}/>
}
function Heading({level=2,children,className=''}:{level?:1|2|3;children:ReactNode;className?:string}) {
  return <div role="heading" aria-level={level} className={`font-extrabold tracking-tight text-navy ${className}`}>{children}</div>
}
function Panel({title,text,action,children}:{title:string;text?:string;action?:ReactNode;children:ReactNode}) {
  return <Card index={2} className="min-w-0 space-y-4 p-4 sm:p-5"><header className="flex flex-wrap items-center justify-between gap-3"><div><Heading className="text-xl">{title}</Heading>{text&&<p className={`mt-1 ${copy}`}>{text}</p>}</div>{action}</header>{children}</Card>
}
function Stat({label,value,hint,index=1}:{label:string;value:ReactNode;hint?:string;index?:number}) {
  return <Card index={index} className="min-w-0 space-y-1 p-4"><p className="text-sm font-bold text-copy">{label}</p><p className="break-words text-2xl font-extrabold tracking-tight text-navy tabular-nums">{value}</p>{hint&&<p className={copy}>{hint}</p>}</Card>
}
function Tabs({labels,tab,choose,children}:{labels:readonly string[];tab:number;choose:(n:number)=>void;children:ReactNode}) {
  const uid=useId()
  return <div className="min-w-0 space-y-4"><div className="max-w-full overflow-x-auto p-1"><div className="w-max"><Segments label="Module views" labels={[...labels]} selected={tab} onChange={choose} tabsId={uid}/></div></div><div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${tab}`} className="min-w-0 space-y-4">{children}</div></div>
}
function Status({children,tone='info'}:{children:ReactNode;tone?:'info'|'good'|'warn'|'error'}) {return <Chip tone={tone}>{children}</Chip>}
function Due({value,expiry=false,done=false}:{value?:string;expiry?:boolean;done?:boolean}) {
  if(done)return <Status tone="good">Completed</Status>
  if(!value)return <Status>Recorded</Status>
  return <Status tone={value<day()?'error':value<=day(7)?'warn':'info'}>{value<day()?(expiry?'Expired':'Overdue'):value===day()?(expiry?'Expires today':'Due today'):value<=day(7)?(expiry?'Expiring soon':'Due soon'):'Upcoming'}</Status>
}
function statusTone(s:string) {return ['Approved','Completed','Recorded','Settled','Reviewed','Active'].includes(s)?'good':['Rejected','Inactive'].includes(s)?'error':['Pending','Open','Draft'].includes(s)?'warn':'info'}

type FieldDef={key:string;label:string;type?:'text'|'date'|'time'|'number'|'note'|'choice'|'tel';initial?:string|number;options?:{value:string;label:string}[];optional?:boolean;min?:number;max?:number;step?:string}
type Editor={title:string;message?:string;fields?:FieldDef[];submit?:string;save?:(values:Record<string,string>)=>string|void;body?:ReactNode}
function EditForm({model,close}:{model:Editor;close:()=>void}) {
  const [error,setError]=useState('')
  const [choices,setChoices]=useState<Record<string,string>>(()=>Object.fromEntries((model.fields??[]).filter(f=>f.options).map(f=>[f.key,String(f.initial??f.options?.[0]?.value??'')])))
  return <form className="space-y-4" onSubmit={e=>{e.preventDefault();const values={...Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,String(v).trim()])),...choices};if(model.fields?.some(f=>!f.optional&&!values[f.key])){setError('Complete all required fields.');return}const message=model.save?.(values);if(message)setError(message);else close()}}>
    {model.message&&<p className={copy}>{model.message}</p>}
    {model.fields?.map(f=>f.options?<div key={f.key} className="space-y-1.5"><p className="text-sm font-bold text-navy">{f.label}</p><Dropdown label={f.label} options={f.options.map(o=>o.label)} selected={Math.max(0,f.options.findIndex(o=>o.value===choices[f.key]))} onChange={i=>setChoices(v=>({...v,[f.key]:f.options![i].value}))}/></div>:
      <Field key={f.key} label={f.label}>{f.type==='note'?<Textarea name={f.key} className="min-h-24 py-2" defaultValue={f.initial} maxLength={240} required={!f.optional}/>:<Input name={f.key} type={f.type??'text'} defaultValue={f.initial} min={f.min} max={f.max} step={f.step} maxLength={100} required={!f.optional}/>}</Field>)}
    {error&&<Notice>{error}</Notice>}
    <div className={`${flex} justify-end`}><Button onClick={close}>Cancel</Button><Button kind="primary" type="submit">{model.submit??'Save demo record'}</Button></div>
  </form>
}
const field=(key:string,label:string,extra:Partial<FieldDef>={}):FieldDef=>({key,label,...extra})
const dates=(key:string,label:string,initial=day())=>field(key,label,{type:'date',initial})
const amount=(label='Amount (₹)',max=1000000,min=.01,initial?:number)=>field('amount',label,{type:'number',min,max,step:'.01',initial})
const choices=(key:string,label:string,opts:readonly string[],initial?:string)=>field(key,label,{type:'choice',options:opts.map(s=>({value:s,label:s})),initial})
const note=(key:string,label:string,optional=false,initial='')=>field(key,label,{type:'note',initial,optional})
type Context=Props&{edit:(form:Editor)=>void;save:(update:(d:ModuleData)=>ModuleData,message:string)=>void;manage:boolean}

export default function StoreModules(props:Props) {
  const {page,branch,role,data}=props
  const [scenario,setScenario]=useState(0),[editor,setEditor]=useState<Editor|null>(null),[toast,setToast]=useState('')
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3200);return ()=>clearTimeout(timer)},[toast])
  const i=modulePages.indexOf(page)
  const [icon,kicker,description]=descriptors[i]
  const context:Context={...props,manage:role>0,edit:setEditor,save:(fn,message)=>{props.setData(fn);setToast(message)}}
  const blocked=role===0&&page!=='customers'
  const restore=<Button onClick={()=>setScenario(0)}>{scenario===3?'Retry':'Return to live demo'}</Button>
  return <Page lang="en" className="min-w-0 space-y-5 pb-8">
    <Card index={0} className="isolate overflow-hidden p-5 sm:p-7">
      <svg aria-hidden="true" viewBox="0 0 240 132" className="pointer-events-none absolute right-0 top-0 -z-10 hidden h-full w-64 text-accent-deep/15 sm:block" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="170" cy="70" r="58"/><circle cx="170" cy="70" r="42"/><path d="M10 76h104m-70 29h72m54-35 43-52m-42 52 45 41M170 2v134M99 70h142"/><rect x="150" y="50" width="40" height="40" rx="9"/><path d="m157 69 9 9 16-18"/></svg>
      <div className={`${flex} mb-3`}><span className={`${rowIcon} text-accent-deep`}><FIcon name={icon} size={18}/></span><p className="text-sm font-bold text-accent-deep">Store modules · {kicker}</p></div>
      <Heading level={1} className="text-3xl sm:text-4xl">{moduleLabels[i]}</Heading><p className={`mt-2 max-w-lg ${copy}`}>{description}</p>
    </Card>
    <div className="flex flex-wrap items-center justify-between gap-3 px-1"><div className={flex}><Chip icon="store">{branches[branch]}</Chip><Chip icon="shield">{['Cashier','Store manager','Owner'][role]} · Demo</Chip></div><div className="ml-auto"><Dropdown label="Preview screen state" options={['Live demo','Loading preview','Empty preview','Error preview','Permission preview']} selected={scenario} onChange={setScenario} align="right"/></div></div>
    {blocked||scenario===4?<Panel title="Access restricted"><Blank title="Permission denied" text={blocked?'Switch to Store manager or Owner from the workspace role menu.':'This preview simulates restricted access. It does not change your role.'} icon="shield" action={blocked?undefined:restore}/></Panel>:
      scenario===1?<Panel title="Loading preview"><div role="status" className="space-y-3"><p className={copy}>Loading sample records · no network request</p><Skeleton className="h-16"/><Skeleton className="h-16"/>{restore}</div></Panel>:
      scenario===2||scenario===3?<Panel title={moduleLabels[i]}><Blank title={scenario===2?'No records in this preview':'Could not load demo records'} text="This is a simulated state. Your branch data is unchanged." icon={scenario===2?'box':'alert'} action={restore}/></Panel>:
      page==='customers'?<Customers ctx={context}/>:page==='finance'?<Finance ctx={context}/>:page==='staff'?<Staff ctx={context}/>:<Compliance ctx={context}/>}
    <footer className={copy}>Local demo · {data.sales.filter(s=>s.branch===branch).length} sample or confirmed POS receipts at this branch · Changes reset on reload.</footer>
    <Modal open={!!editor} onClose={()=>setEditor(null)} title={editor?.title??''}>{editor?.save?<EditForm model={editor} close={()=>setEditor(null)}/>:editor?.body}</Modal>
    <Toast className="bottom-4" message={toast} icon={<FIcon name="check" size={16}/>}/>
  </Page>
}

function SaleDetails({sale,data}:{sale:Sale;data:ModuleData}) {
  return <div className="space-y-3 text-sm"><p>{sale.day} · {tenderNames[sale.tender]} · {data.refunds[sale.id]?'Refunded':'Confirmed demo sale'}</p><ul className={`${inset} space-y-2 p-3`}>{sale.lines.map((l,i)=><li key={i} className="flex flex-wrap justify-between gap-2"><span>{l.qty} × {l.name}</span><b>{money(l.amount)}</b></li>)}</ul><p>Gross {money(sale.gross)} · Discounts {money(sale.discount)} · GST {money(sale.tax)}</p><p className="font-extrabold">Original total: {money(sale.total)}</p>{data.refunds[sale.id]&&<p>Refund simulation · {data.refunds[sale.id].day} · {data.refunds[sale.id].reason}</p>}</div>
}
function saleRows(sales:Sale[],ctx:Context):Row[] {
  return [...sales].reverse().sort((a,b)=>b.day.localeCompare(a.day)).map(s=>({id:s.id,title:`${receiptRef(s)} · ${money(s.total)}`,detail:`${s.day} · ${tenderNames[s.tender]} · ${ctx.data.customers.find(c=>c.id===s.customer)?.name??'Walk-in'}`,status:<Status tone={ctx.data.refunds[s.id]?'warn':'good'}>{ctx.data.refunds[s.id]?'Refunded':'Confirmed'}</Status>,action:<Button aria-label={`View receipt ${receiptRef(s)}`} onClick={()=>ctx.edit({title:receiptRef(s),body:<SaleDetails sale={s} data={ctx.data}/>})}>View receipt</Button>}))
}
function collectCredit(ctx:Context,s:Sale) {
  if(!ctx.manage)return
  ctx.edit({title:`Record credit repayment · ${receiptRef(s)}`,message:`Open balance: ${money(ledgerBalance(ctx.data,s))}. No money will move.`,fields:[amount('Repayment (₹)',ledgerBalance(ctx.data,s))],submit:'Record demo repayment',save:v=>{const value=Number(v.amount);if(value<=0||value>ledgerBalance(ctx.data,s))return 'Enter an amount within the open balance.';ctx.save(d=>({...d,payments:[...d.payments,{id:newId('CR'),sale:s.id,day:day(),amount:value}]}),'Repayment recorded in the demo ledger.')}})
}
function Customers({ctx}:{ctx:Context}) {
  const {data,branch,manage,edit,save}=ctx
  const [query,setQuery]=useState(''),[selected,select]=useState(data.customers[0]?.id??''),[tab,setTab]=useState(0)
  const clients=data.customers.filter(c=>`${c.name} ${c.phone} ${c.id}`.toLowerCase().includes(query.trim().toLowerCase()))
  const customer=clients.find(c=>c.id===selected)??clients[0]
  const sales=customer?clientSales(data,branch,customer.id):[]
  const credit=sales.filter(s=>s.tender===4)
  const feedback=data.feedback.filter(f=>f.customer===customer?.id&&f.branch===branch)
  const profile=(existing?:typeof customer)=>edit({title:existing?'Edit demo profile':'Add demo customer',fields:[field('name','Customer name',{initial:existing?.name}),field('phone','Sample phone',{type:'tel',initial:existing?.phone}),note('note','Profile note (optional)',true,existing?.note)],save:v=>{
    const phone=v.phone.replace(/\D/g,'');if(phone.length!==10||data.customers.some(c=>c.phone===phone&&c.id!==existing?.id))return 'Enter a unique sample phone number with 10 digits.'
    const c={id:existing?.id??newId('CUS'),name:v.name,phone,note:v.note}
    save(d=>({...d,customers:existing?d.customers.map(x=>x.id===c.id?c:x):[...d.customers,c]}),'Demo customer saved.');setQuery('');select(c.id);setTab(0)
  }})
  return <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
    <Panel title="Customer directory" action={manage&&<Button kind="primary" onClick={()=>profile()}>Add customer</Button>}>
      <Input type="search" aria-label="Search customers" placeholder="Search name or phone" value={query} onChange={e=>setQuery(e.target.value)}/>
      <Records empty="No matching customers" hint="Try another name or phone number." action={query&&<Button onClick={()=>setQuery('')}>Clear search</Button>} items={clients.map(c=>({id:c.id,title:c.name,detail:`${c.phone} · ${c.id}`,action:<Button aria-label={`Open ${c.name}`} aria-pressed={customer?.id===c.id} onClick={()=>{select(c.id);setTab(0)}}>Open</Button>}))}/>
    </Panel>
    {customer&&<Panel title={customer.name} text={`${customer.id} · ${customer.phone}`} action={manage&&<Button onClick={()=>profile(customer)}>Edit profile</Button>}>
      <Tabs labels={['Profile','Purchase history','Credit ledger','Loyalty','Feedback']} tab={tab} choose={setTab}>
        {tab===0?<><div className="grid gap-3 sm:grid-cols-2"><Stat label="Branch purchases" value={sales.length}/><Stat label="Open credit" value={money(credit.reduce((n,s)=>n+ledgerBalance(data,s),0))}/></div><p className={copy}>{customer.note||'No profile note recorded.'}</p><p className={copy}>Attach this customer before confirming a POS sale to link the receipt. Walk-in sales appear only in Finance.</p><Button onClick={ctx.openPos}>Open POS</Button></>:
          tab===1?<Records items={saleRows(sales,ctx)} empty="No linked purchases" hint="Attach this customer when confirming a demo bill at this branch." action={<Button onClick={ctx.openPos}>Open POS</Button>}/>:
          tab===2?<><Records empty="No credit entries" hint="Approved POS credit sales appear here." items={credit.map(s=>({id:s.id,title:`${receiptRef(s)} · ${money(ledgerBalance(data,s))} open`,detail:<><p>{s.day} · Original credit {money(s.total)}</p>{data.payments.filter(p=>p.sale===s.id).map(p=><p key={p.id}>{p.day} · Demo repayment {money(p.amount)}</p>)}</>,action:manage&&ledgerBalance(data,s)>0&&<Button onClick={()=>collectCredit(ctx,s)}>Record repayment</Button>}))}/>{!manage&&<p className={copy}>Credit is read-only for the demo Cashier role.</p>}</>:
          tab===3?<><Stat label="Sample loyalty points" value={points(data,sales)} hint="1 point per ₹100 per confirmed receipt. Refunded receipts do not earn points."/><Records empty="No point activity" hint="Points are calculated from linked receipts at this branch." items={sales.filter(s=>points(data,[s])>0).map(s=>({id:s.id,title:receiptRef(s),detail:s.day,status:<Status tone="good">+{points(data,[s])} points</Status>}))}/><p className={copy}>Points are illustrative and have no redemption value.</p></>:
          <><Records empty="No feedback recorded" hint="Capture a sample comment from this customer." items={feedback.map(f=>({id:f.id,title:`${f.rating}/5 · ${f.day}`,detail:f.note,status:<Status tone={f.resolved?'good':'warn'}>{f.resolved?'Resolved':'Open'}</Status>,action:manage&&!f.resolved&&<Button onClick={()=>save(d=>({...d,feedback:d.feedback.map(x=>x.id===f.id?{...x,resolved:true}:x)}),'Feedback resolved.')}>Resolve</Button>}))}/>
          <Button kind="primary" onClick={()=>edit({title:'Record sample feedback',fields:[choices('rating','Rating',['5','4','3','2','1']),note('note','Customer comment')],save:v=>save(d=>({...d,feedback:[{id:newId('FB'),customer:customer.id,branch,day:day(),note:v.note,rating:Number(v.rating),resolved:false},...d.feedback]}),'Feedback recorded.')})}>Add feedback</Button></>}
      </Tabs>
    </Panel>}
  </div>
}

const financeViews=['Reports','Expenses','Income','Payables','Receivables','Reconciliation']
function Finance({ctx}:{ctx:Context}) {
  const {data,branch,edit,save,role}=ctx
  const [tab,setTab]=useState(0),[from,setFrom]=useState(day(-6)),[to,setTo]=useState(day()),[withTax,setWithTax]=useState(true)
  const valid=!!from&&!!to&&from<=to
  const summary=financeTotals(data,branch,from,to)
  const credit=data.sales.filter(s=>s.branch===branch&&s.tender===4&&s.day<=to)
  const balanceAt=(s:Sale)=>round(s.total-data.payments.filter(p=>p.sale===s.id&&p.day<=to).reduce((n,p)=>n+p.amount,0))
  const metrics=[
    ['Gross sales (before discounts, excl. GST)',summary.gross],['Discounts',summary.discounts],['Refunds (excl. GST)',summary.refundNet],['Net GST after refunds',summary.tax],
    ['Net sales (excl. GST)',summary.net],['Estimated product cost',summary.costs],['Gross margin (excl. GST)',summary.margin],['Other income',summary.income],['Approved expenses',summary.expenses],
  ] as const
  const netShown=round(summary.net+(withTax?summary.tax:0))
  const reconciliationKey=(i:number)=>`${branch}:${from}:${to}:${i}`
  const exportReport=()=>edit({title:'Export a sample finance report',message:`${branches[branch]} · ${from} to ${to} · Net sales ${withTax?'include':'exclude'} GST. This creates a local CSV; no records are sent.`,submit:'Download demo CSV',save:()=>{
    downloadSample('marudham-demo-finance.csv',[`Demo finance report,${from},${to}`,`Branch,"${branches[branch]}"`,'Metric,Amount INR',`Net sales ${withTax?'incl.':'excl.'} GST,${netShown.toFixed(2)}`,...metrics.map(([k,v])=>`"${k.replaceAll('"','""')}",${v.toFixed(2)}`)].join('\n'),'text/csv')
  }})
  const addEntry=(kind:FinanceEntry['kind'])=>edit({title:`Record demo ${kind.toLowerCase()}`,fields:[field('label','Description'),amount(),dates('day','Record date',day()>to?to:day()<from?from:day()),...(kind==='Payable'?[dates('due','Due date',day(7))]:[])],save:v=>{
    if(v.day<from||v.day>to)return 'Choose a date within the displayed period.'
    if(kind==='Payable'&&v.due<v.day)return 'The due date cannot be before the record date.'
    save(d=>({...d,entries:[{id:newId(kind==='Expense'?'EXP':kind==='Income'?'INC':'PAY'),branch,day:v.day,kind,label:v.label,amount:Number(v.amount),status:kind==='Expense'?'Pending':kind==='Income'?'Recorded':'Open',due:v.due},...d.entries]}),kind==='Expense'?'Expense submitted for Owner approval.':'Demo record saved.')
  }})
  const setEntry=(e:FinanceEntry,status:FinanceEntry['status'])=>edit({title:`${status==='Approved'?'Approve':status==='Rejected'?'Reject':'Settle'} ${e.label}?`,message:`${money(e.amount)} · This updates the demo record only.`,submit:`Confirm ${status==='Approved'?'approval':status==='Rejected'?'rejection':'settlement'}`,save:()=>save(d=>({...d,entries:d.entries.map(x=>x.id===e.id?{...x,status}:x)}),`Demo entry ${status.toLowerCase()}.`)})
  const kind=tab===1?'Expense':tab===2?'Income':'Payable'
  const entryRows:Row[]=summary.entries.filter(e=>e.kind===kind).map(e=>({id:e.id,title:`${e.label} · ${money(e.amount)}`,detail:`${e.day} · ${e.id}${e.due?` · Due ${e.due}`:''}`,status:<div className={flex}><Status tone={statusTone(e.status)}>{e.status}</Status>{e.status==='Open'&&e.due&&<Due value={e.due}/>}</div>,
    action:e.status==='Pending'?(role===2?<div className={flex}><Button onClick={()=>setEntry(e,'Approved')}>Approve</Button><Button kind="danger" onClick={()=>setEntry(e,'Rejected')}>Reject</Button></div>:<span className={copy}>Owner approval required</span>):e.status==='Open'?<Button onClick={()=>setEntry(e,'Settled')}>Mark settled</Button>:undefined}))
  const refund=(s:Sale)=>edit({title:`Simulate full refund · ${receiptRef(s)}`,message:`${money(s.total)} including GST. Updates Finance and customer history only; no money moves and no stock is returned.`,fields:[note('reason','Refund reason')],submit:'Confirm demo refund',save:v=>save(d=>({...d,refunds:{...d.refunds,[s.id]:{day:day(),reason:v.reason}}}),'Sample refund recorded for today.')})
  const saleActivity=[...summary.sales,...summary.refunds.filter(s=>!summary.sales.some(p=>p.id===s.id))]
  return <>
    <Card index={1} className="flex min-w-0 flex-wrap items-end gap-3 p-4">
      <Field label="Period start"><Input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></Field>
      <Field label="Period end"><Input type="date" value={to} onChange={e=>setTo(e.target.value)}/></Field>
      <Button onClick={()=>{setFrom(day());setTo(day())}}>Today</Button><Button onClick={()=>{setFrom(day(-6));setTo(day())}}>Last 7 days</Button>
      <Toggle checked={withTax} onChange={setWithTax}>Include GST in net sales headline</Toggle>
    </Card>
    {!valid?<Notice>Enter a start and end date. The end date must be on or after the start date.</Notice>:<Tabs labels={financeViews} tab={tab} choose={setTab}>
      {tab===0?<><div className={`${totalCard} p-5`}><p className="text-sm font-bold">Net sales · {withTax?'Including':'Excluding'} GST</p><p className="mt-1 break-words text-3xl font-extrabold tabular-nums">{money(netShown)}</p><p className="mt-2 text-sm">{from} to {to} · {summary.sales.length} confirmed POS receipts · {summary.refunds.length} refunds</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{metrics.map(([label,value],i)=><Stat key={label} index={i+1} label={label} value={money(value)} hint={i===6?'Net sales less estimated product cost':undefined}/>)}</div>
        <Panel title="POS sales and refund activity" text="Only confirmed receipts post here. Refunds post on the date recorded. Margin uses estimated demo costs, not statutory reporting." action={<Button kind="primary" onClick={exportReport}>Export report</Button>}>
          <Records empty="No transactions in this period" hint="Adjust the dates or confirm a demo bill at the POS." action={<Button onClick={ctx.openPos}>Open POS</Button>} items={saleRows(saleActivity,ctx).map(r=>{const s=saleActivity.find(x=>x.id===r.id)!;return {...r,action:<div className={flex}>{r.action}{role===2&&to>=day()&&from<=day()&&s.tender!==4&&!data.refunds[s.id]&&<Button kind="danger" onClick={()=>refund(s)}>Simulate refund</Button>}</div>}})}/>
          <p className={`mt-3 ${copy}`}>Only the demo Owner can simulate a full refund against a non-credit receipt. Refunds are recorded for today.</p>
        </Panel></>:
        tab<=3?<Panel title={financeViews[tab]} text={tab===1?'Only approved expenses count in the report.':tab===2?'Non-POS income is tracked separately from sales.':'Sample vendor obligations, grouped by record date.'} action={<Button kind="primary" onClick={()=>addEntry(kind)}>Add {kind.toLowerCase()}</Button>}><Records items={entryRows} empty={`No ${financeViews[tab].toLowerCase()} in this period`} hint="Change the date range or add a sample record."/></Panel>:
        tab===4?<Panel title="Customer receivables" text={`POS credit balances through ${to}. Older unpaid receipts are included; repayments also update Customer → Credit ledger.`}><Stat label="Open at period end" value={money(credit.reduce((n,s)=>n+balanceAt(s),0))}/><Records empty="No credit receipts yet" hint="Approve a POS credit sale for an attached customer to create a receivable." items={credit.map(s=>({id:s.id,title:`${data.customers.find(c=>c.id===s.customer)?.name??'Sample customer'} · ${money(balanceAt(s))}`,detail:`${receiptRef(s)} · ${s.day} · Original ${money(s.total)}`,status:<Status tone={balanceAt(s)>0?'warn':'good'}>{balanceAt(s)>0?'Open':'Settled'}</Status>,action:to>=day()&&ledgerBalance(data,s)>0&&<Button onClick={()=>collectCredit(ctx,s)}>Record repayment</Button>}))}/></Panel>:
        <Panel title="Tender reconciliation" text="Compare counted or confirmed amounts with POS tenders including GST and less refunds. Split tenders are separated. Credit sales and repayments are tracked in Receivables, not counted here.">
          <Records items={settlementNames.map((name,i)=>{const expected=summary.expected[i],key=reconciliationKey(i),observed=data.counts[key],diff=observed===undefined?undefined:round(observed-expected);return {id:name,title:name,detail:`Expected ${money(expected)} · ${observed===undefined?'No count saved':`Counted ${money(observed)} · Variance ${money(diff!)}`}`,status:<Status tone={diff===0?'good':diff===undefined?'info':'warn'}>{diff===0?'Matched':diff===undefined?'Not counted':'Review variance'}</Status>,action:<Button onClick={()=>edit({title:`Record ${name} count`,message:`Expected POS net tender for this period: ${money(expected)}. No bank or device is queried.`,fields:[amount('Observed total (₹)',1000000,-1000000,observed??expected)],save:v=>save(d=>({...d,counts:{...d.counts,[key]:Number(v.amount)}}),'Demo tender count saved.')})}>Record count</Button>}})}/>
        </Panel>}
    </Tabs>}
  </>
}

const staffActions:Record<StaffKind,string>={'Attendance':'Record attendance','Shifts':'Schedule shift','Leave':'Request leave','Tasks':'Assign task','Payroll inputs':'Add payroll input'}
const accessRules=[
  ['Customer profiles','View','Manage','Manage'],
  ['Credit and feedback','View credit; add feedback','Record repayments; resolve feedback','Record repayments; resolve feedback'],
  ['Finance workspace','No access','Manage; submit expenses','Manage and approve expenses'],
  ['Full demo refunds','No access','No access','Simulate'],
  ['Staff operations','No access','Manage branch team','Manage branch team'],
  ['Payroll inputs','No access','No access','Record and review'],
  ['Compliance and recalls','No access','Manage branch records','Manage branch records'],
]
function Staff({ctx}:{ctx:Context}) {
  const {branch,role,data,edit,save}=ctx
  const [tab,setTab]=useState(0),[filter,setFilter]=useState('')
  const employees=data.employees.filter(e=>e.branch===branch),active=employees.filter(e=>e.active)
  const finding=employees.filter(e=>`${e.name} ${e.id} ${e.role}`.toLowerCase().includes(filter.trim().toLowerCase()))
  const restricted=tab===5&&role!==2
  const employee=(person?:typeof employees[number])=>edit({title:person?'Edit employee':'Add demo employee',fields:[field('name','Employee name',{initial:person?.name}),choices('role','Demo job role',['Cashier','Store manager','Stock assistant'],person?.role),choices('state','Roster status',['Active','Inactive'],person?.active===false?'Inactive':'Active')],save:v=>{
    const record={id:person?.id??newId('EMP'),branch,name:v.name,role:v.role,active:v.state==='Active'}
    save(d=>({...d,employees:person?d.employees.map(e=>e.id===person.id?record:e):[...d.employees,record]}),'Demo roster updated.')
  }})
  const create=(kind:StaffKind)=> {
    const fields:Record<StaffKind,FieldDef[]>={
      Attendance:[dates('day','Attendance date'),choices('label','Attendance status',['Present','Absent','Late']),field('detail','Check-in time (optional)',{type:'time',optional:true})],
      Shifts:[dates('day','Shift date',day(1)),field('label','Starts at',{type:'time',initial:'09:00'}),field('detail','Ends at',{type:'time',initial:'17:00'})],
      Leave:[dates('day','First day of leave',day(1)),dates('end','Last day of leave',day(1)),field('label','Leave type',{initial:'Personal leave'}),note('detail','Sample note (optional)',true)],
      Tasks:[dates('day','Due date',day(1)),field('label','Task title'),note('detail','Instructions (optional)',true)],
      'Payroll inputs':[dates('day','Input date'),field('label','Input label'),amount('Sample amount (₹)'),note('detail','Review note (optional)',true)],
    }
    edit({title:staffActions[kind],message:kind==='Payroll inputs'?'Records a sample amount only. No wages, tax or payment are calculated.':undefined,fields:[field('employee','Assigned employee',{options:active.map(e=>({value:e.id,label:e.name}))}),...fields[kind]],save:v=>{
      if(kind==='Attendance'&&data.staff.some(r=>r.kind===kind&&r.day===v.day&&r.employee===v.employee))return 'Attendance already exists for this employee and date.'
      if(kind==='Leave'&&v.end<v.day)return 'The last day must be on or after the first day.'
      if(kind==='Shifts'&&v.detail<=v.label)return 'The end time must be later than the start time. Only same-day shifts are supported.'
      const status=kind==='Leave'?'Pending':kind==='Tasks'?'Open':kind==='Shifts'?'Scheduled':kind==='Payroll inputs'?'Draft':'Recorded'
      save(d=>({...d,staff:[{id:newId('ST'),employee:v.employee,branch,kind,day:v.day,end:v.end,label:v.label,detail:v.detail,amount:v.amount?Number(v.amount):undefined,status},...d.staff]}),'Demo staff record saved.')
    }})
  }
  const decide=(r:StaffEntry,status:string)=>edit({title:`Mark ${r.label} as ${status.toLowerCase()}?`,message:'This updates the local branch record only.',submit:`Confirm ${status.toLowerCase()}`,save:()=>save(d=>({...d,staff:d.staff.map(x=>x.id===r.id?{...x,status}:x)}),'Staff record updated.')})
  const view=staffViews[tab]
  const records=data.staff.filter(r=>r.branch===branch&&r.kind===view)
  const pending=data.staff.filter(r=>r.branch===branch&&r.kind==='Leave'&&r.status==='Pending').length
  const tasks=data.staff.filter(r=>r.branch===branch&&r.kind==='Tasks'&&r.status==='Open').length
  return <>
    <div className="grid gap-3 sm:grid-cols-3"><Stat label="Active employees" value={active.length}/><Stat label="Pending leave" value={pending}/><Stat label="Open tasks" value={tasks}/></div>
    <Tabs labels={staffViews} tab={tab} choose={setTab}>
      {tab===0?<Panel title="Branch roster" text="Roster roles describe sample jobs; they do not create accounts or change your active demo permissions." action={<Button kind="primary" onClick={()=>employee()}>Add employee</Button>}>
        <Input type="search" aria-label="Search employees" placeholder="Search by name or role" className="sm:max-w-xs" value={filter} onChange={e=>setFilter(e.target.value)}/>
        <Records empty="No matching employees" hint="Clear your search or add a demo employee." items={finding.map(e=>({id:e.id,title:e.name,detail:`${e.id} · ${e.role}`,status:<Status tone={statusTone(e.active?'Active':'Inactive')}>{e.active?'Active':'Inactive'}</Status>,action:<Button aria-label={`Edit ${e.name}`} onClick={()=>employee(e)}>Edit employee</Button>}))}/>
      </Panel>:tab===6?<Panel title="Role-permission matrix" text="These are the fixed rules enforced by the Group 2 prototype. Switch roles in the workspace header to try them.">
        <div className="max-w-full overflow-x-auto rounded-md" role="region" aria-label="Role-permission matrix" tabIndex={0}><table className="w-full text-left text-sm"><thead className={inset}><tr>{['Action','Cashier','Store manager','Owner'].map(h=><th key={h} scope="col" className="px-3 py-3">{h}</th>)}</tr></thead><tbody>{accessRules.map(([label,...cells])=><tr key={label} className="even:bg-lavender/30"><th scope="row" className="px-3 py-3 text-navy">{label}</th>{cells.map((text,i)=><td key={i} className="px-3 py-3 text-copy">{text}</td>)}</tr>)}</tbody></table></div>
      </Panel>:restricted?<Panel title="Payroll inputs"><Blank icon="shield" title="Permission denied" text="Only the demo Owner can view, record or review payroll inputs."/></Panel>:
      <Panel title={view} text={tab===5?'Sample payroll inputs only. No payroll run, deductions or payment.':!active.length?'Add an active employee before creating records.':'Records are local to this branch.'} action={active.length>0?<Button kind="primary" onClick={()=>create(view as StaffKind)}>{staffActions[view as StaffKind]}</Button>:<Button onClick={()=>setTab(0)}>Open employees</Button>}>
        <Records items={records.map(r=>({id:r.id,title:`${r.label}${r.kind==='Shifts'?`–${r.detail}`:''}${r.amount!==undefined?` · ${money(r.amount)}`:''}`,detail:`${employees.find(e=>e.id===r.employee)?.name??'Sample employee'} · ${r.day}${r.end&&r.end!==r.day?` to ${r.end}`:''}${r.detail&&r.kind!=='Shifts'?` · ${r.detail}`:''}`,status:<div className={flex}><Status tone={statusTone(r.status)}>{r.status}</Status>{r.kind==='Tasks'&&r.status==='Open'&&<Due value={r.day}/>}</div>,
          action:r.kind==='Leave'&&r.status==='Pending'?<div className={flex}><Button onClick={()=>decide(r,'Approved')}>Approve</Button><Button kind="danger" onClick={()=>decide(r,'Rejected')}>Reject</Button></div>:r.kind==='Tasks'&&r.status==='Open'?<Button onClick={()=>decide(r,'Completed')}>Complete task</Button>:r.kind==='Payroll inputs'&&r.status==='Draft'?<Button onClick={()=>decide(r,'Reviewed')}>Mark reviewed</Button>:r.kind==='Shifts'&&r.status==='Scheduled'?<Button onClick={()=>decide(r,'Cancelled')}>Cancel shift</Button>:undefined}))}/>
      </Panel>}
    </Tabs>
  </>
}

const checkActions:Record<CheckKind,string>={'Licences':'Add licence record','Inspections':'Schedule inspection','Temperature logs':'Log temperature','Cleaning':'Schedule cleaning','Pest control':'Log pest-control visit'}
function Compliance({ctx}:{ctx:Context}) {
  const {branch,data,inventory,edit,save,openBatch}=ctx
  const [tab,setTab]=useState(0)
  const checks=data.checks.filter(c=>c.branch===branch)
  const recalls=data.recalls.filter(r=>r.branch===branch)
  const active=recalls.filter(r=>!r.closed)
  const deadlines=[...checks.filter(c=>!c.complete),...active].filter(r=>r.due&&r.due<=day(7))
  const batches=recallBatches(inventory,branch).filter(b=>!activeRecall(data.recalls,branch,b.product,b.code))
  const create=(kind:CheckKind,existing?:typeof checks[number])=>{
    const temp=kind==='Temperature logs',licence=kind==='Licences'
    edit({title:existing?'Edit sample licence':checkActions[kind],message:'Use sample information only. Dates and readings are operational demos, not legal requirements or safety assessments.',fields:[
      field('label',licence?'Licence reference':temp?'Equipment or area':'Activity or area',{initial:existing?.label}),dates('day',temp?'Reading date':'Record date',existing?.day),
      ...(temp?[field('temperature','Reading (°C)',{type:'number',min:-100,max:100,step:'.1'})]:[dates('due',licence?'Expiry date':'Follow-up due date',existing?.due??day(7))]),
      note('note','Notes (optional)',true,existing?.note),
    ],save:v=>{
      if(v.due&&v.due<v.day)return 'The expiry or due date cannot be before the record date.'
      const row={id:existing?.id??newId('CHK'),branch,kind,label:v.label,day:v.day,due:v.due,note:v.note,temperature:temp?Number(v.temperature):undefined,complete:temp}
      save(d=>({...d,checks:existing?d.checks.map(c=>c.id===existing.id?row:c):[row,...d.checks]}),'Compliance record saved in this demo.')
    }})
  }
  const startRecall=()=>edit({title:'Flag a batch for demo recall',message:'Inventory will show the exact branch, SKU and batch as recalled. This does not change quantities, prevent sales or notify anyone.',fields:[
    field('batch','Affected inventory batch',{options:batches.map(b=>({value:b.id,label:`${inventory.products.find(p=>p.id===b.product)?.en??b.product} · ${b.code} · ${b.qty} packs`}))}),dates('due','Follow-up due',day(1)),note('reason','Recall reason'),
  ],submit:'Flag batch in Inventory',save:v=>{
    const batch=batches.find(b=>b.id===v.batch);if(!batch)return 'Choose an available inventory batch.'
    const row={id:newId('RCL'),branch,product:batch.product,code:batch.code,day:day(),due:v.due,reason:v.reason,closed:false}
    save(d=>({...d,recalls:[row,...d.recalls]}),'Batch flagged in Inventory.')
  }})
  const view=complianceViews[tab]
  return <>
    <div className="grid gap-3 sm:grid-cols-3"><Stat label="Due or expiring within 7 days" value={deadlines.length} hint="Includes overdue records"/><Stat label="Active recalls" value={active.length} hint="Flagged inventory batches"/><Stat label="Temperature readings" value={checks.filter(c=>c.kind==='Temperature logs').length} hint="Sample observations"/></div>
    <Tabs labels={complianceViews} tab={tab} choose={setTab}>
      {tab===5?<Panel title="Product recalls" text="Flags match the branch, product and lot code in Inventory. They do not quarantine stock or send notifications." action={batches.length>0&&<Button kind="primary" onClick={startRecall}>Start demo recall</Button>}>
        {!batches.length&&<p className={copy}>No unflagged batches with stock are available at this branch.</p>}
        <Records empty="No recalls at this branch" hint="Select an inventory batch to create a demo recall." items={recalls.map(r=>({id:r.id,title:`${inventory.products.find(p=>p.id===r.product)?.en??r.product} · ${r.code}`,detail:<><p>{r.id} · Opened {r.day} · Follow-up {r.due}</p><p>{r.reason}</p></>,status:<div className={flex}><Status tone={r.closed?'good':'error'}>{r.closed?'Recall closed':'Recalled'}</Status>{!r.closed&&<Due value={r.due}/>}</div>,action:<div className={flex}><Button onClick={()=>openBatch(r.product)}>View inventory batch</Button>{!r.closed&&<Button onClick={()=>edit({title:`Close recall for ${r.code}?`,message:'The active Inventory warning will be removed. The recall record stays in this list.',submit:'Close demo recall',save:()=>save(d=>({...d,recalls:d.recalls.map(x=>x.id===r.id?{...x,closed:true}:x)}),'Demo recall closed. Inventory flag removed.')})}>Close recall</Button>}</div>}))}/>
      </Panel>:<Panel title={view} text={tab===2?'Manual sample readings only. No sensor, threshold assessment or corrective action is automated.':'Dates are illustrative. The prototype does not prescribe legal, inspection or food-safety requirements.'} action={<Button kind="primary" onClick={()=>create(view as CheckKind)}>{checkActions[view as CheckKind]}</Button>}>
        <Records empty={`No ${view.toLowerCase()} recorded`} hint="Add a sample record for this branch." items={checks.filter(c=>c.kind===view).map(c=>({id:c.id,title:`${c.label}${c.temperature!==undefined?` · ${c.temperature} °C`:''}`,detail:<><p>{c.day}{c.due?` · ${tab===0?'Expires':'Due'} ${c.due}`:''}</p>{c.note&&<p>{c.note}</p>}</>,status:tab===2?<Status tone="good">Recorded</Status>:<Due value={c.due} expiry={tab===0} done={c.complete}/>,action:tab===0?<Button onClick={()=>create('Licences',c)}>Edit licence</Button>:tab!==2&&!c.complete?<Button onClick={()=>edit({title:`Complete ${c.label}?`,message:'This records a demo completion only.',submit:'Mark completed',save:()=>save(d=>({...d,checks:d.checks.map(x=>x.id===c.id?{...x,complete:true}:x)}),'Demo compliance check completed.')})}>Mark complete</Button>:undefined}))}/>
      </Panel>}
    </Tabs>
  </>
}
