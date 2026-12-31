import { useEffect, useId, useState, type Dispatch, type FormEvent, type ReactNode, type SetStateAction } from 'react'
import { Button, Card, Dropdown, Input, Modal, MotionList, Page, Segments, Skeleton, Textarea, Toast, Toggle, inset, rowIcon, totalCard } from './UI'
import { Blank, Chip, Field, FIcon, Notice } from './FulfilmentUI'
import { CapsuleComparison, DataDonut, DataMini, DataProgress, RingGauge } from './DataVisuals'
import { branches, day, id, money, round, suppliers, timestamp, type Data } from './operations-data'
import { financeTotals, type ModuleData } from './store-modules-data'
import { downloadSample, invitationRoles, planAllows, plans, roles, type SetupState } from './setup-data'
import { answerQuestion, controlLabels, controlPages, controlRole, exampleQuestions, forecast, moveLot, periodFor, periodOptions, salesProduct, stockCandidates, stockSnapshot, tenderSettings, transferLimit, trend, type Answer, type ControlPage, type ControlState, type Period } from './control-data'

export type ControlProps={
  page:ControlPage;branch:number;role:number;ta:boolean;setLanguage:(v:boolean)=>void;modules:ModuleData;inventory:Data;setInventory:Dispatch<SetStateAction<Data>>;
  setup:SetupState;setSetup:Dispatch<SetStateAction<SetupState>>;state:ControlState;setState:Dispatch<SetStateAction<ControlState>>;
  openSetup:(s:'plans'|'subscription')=>void;openInventory:(b:number,product?:string)=>void;openFinance:(b:number)=>void;
}
type Context=ControlProps&{flash:(s:string)=>void;period:Period}
const flex='flex flex-wrap items-center gap-2'
const copy='text-sm leading-relaxed text-copy'
const grid='grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3'
const descriptions=[
  ['money','Performance desk','Read branch sales, stock and suppliers from the shared demo ledgers.'],
  ['shield','Evidence and review','Ask about store performance and review recommendations before saving a decision.'],
  ['store','Multi-branch operations','Compare locations, transfer lots and export a consolidated report.'],
  ['box','Store preferences','Manage the sample profile, devices, language and subscription.'],
]
const analyticsViews=['Sales','Margin','Category','Dead stock','Forecasts','Suppliers']
const settingsViews=['Store profile','Tax & invoice','Payment methods','Printers & scanner','Notifications','Users','Language','Subscription']
const colors=['var(--color-accent-deep)','var(--color-info)','var(--color-success)','var(--color-warning)','var(--color-ai)','var(--color-error)','var(--color-copy)']
function Heading({level=2,children,className=''}:{level?:1|2|3;children:ReactNode;className?:string}) {
  return <div role="heading" aria-level={level} className={`font-extrabold tracking-tight text-navy ${className}`}>{children}</div>
}
function Panel({title,description,action,children,index=2}:{title:string;description?:string;action?:ReactNode;children:ReactNode;index?:number}) {
  return <Card index={index} className="min-w-0 space-y-4 p-4 sm:p-5"><header className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><Heading className="text-xl">{title}</Heading>{description&&<p className={`mt-1 ${copy}`}>{description}</p>}</div>{action}</header>{children}</Card>
}
function Metric({label,value,detail,index=1,children}:{label:string;value:ReactNode;detail?:string;index?:number;children?:ReactNode}) {
  return <Card index={index} className="flex min-w-0 flex-wrap items-start justify-between gap-2 p-4"><div className="min-w-0 space-y-1"><p className="text-sm font-bold text-copy">{label}</p><p className="break-words text-2xl font-extrabold tracking-tight tabular-nums">{value}</p>{detail&&<p className={copy}>{detail}</p>}</div>{children}</Card>
}
function Tabs({labels,tab,setTab,children}:{labels:string[];tab:number;setTab:(i:number)=>void;children:ReactNode}) {
  const uid=useId()
  return <div className="min-w-0 space-y-4"><div className="max-w-full overflow-x-auto p-1"><div className="w-max"><Segments label="Workspace views" labels={labels} selected={tab} onChange={setTab} tabsId={uid}/></div></div><div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${tab}`} className="space-y-4">{children}</div></div>
}
function Table({heads,rows,label}:{heads:string[];rows:{key:string;cells:ReactNode[]}[];label:string}) {
  return rows.length?<div role="region" aria-label={label} tabIndex={0} className="max-w-full overflow-x-auto rounded-md"><table className="w-full text-left text-sm tabular-nums"><caption className="sr-only">{label}</caption><thead className={inset}><tr>{heads.map(h=><th key={h} scope="col" className="whitespace-nowrap px-3 py-3">{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.key} className="even:bg-lavender/30">{r.cells.map((cell,i)=><td key={i} className="min-w-20 px-3 py-3 align-middle text-copy">{cell}</td>)}</tr>)}</tbody></table></div>:<Blank title="No records yet" text="Records will appear when there is activity for this view."/>
}
function Gate({ctx,tier,owner=false}:{ctx:Context;tier?:number;owner?:boolean}) {
  const roleBlocked=ctx.role===0||owner&&ctx.role!==2
  return <Panel title="Access restricted"><Blank icon="shield" title={roleBlocked?'Permission denied':'Plan required'} text={roleBlocked?(owner?'This view requires the demo Owner. Switch accounts from the profile menu.':'Use a demo Store manager or Owner account to open this view.'):`This feature requires ${plans[tier!].name} or higher. Existing POS, Finance and Inventory screens are unchanged.`}
    action={!roleBlocked&&ctx.role===2?<Button kind="primary" onClick={()=>ctx.openSetup('plans')}>Compare demo plans</Button>:!roleBlocked?<p className={copy}>Ask the demo Owner to select an eligible plan.</p>:undefined}/></Panel>
}
const hasTier=(ctx:Context,tier:number)=>tier===0||planAllows(ctx.setup.plan,tier)
const csv=(rows:(string|number)[][])=>rows.map(row=>row.map(v=>typeof v==='number'?String(v):`"${v.replaceAll('"','""')}"`).join(',')).join('\n')
const axis=(v:number)=>new Intl.NumberFormat('en-IN',{notation:'compact',maximumFractionDigits:1}).format(v)
const formatPercent=(n:number)=>`${round(n)}%`

export default function IntelligenceControl(props:ControlProps) {
  const {page,role,branch,setup}=props
  const [scenario,setScenario]=useState(0),[range,setRange]=useState(1),[toast,setToast]=useState('')
  const index=controlPages.indexOf(page),[icon,kicker,description]=descriptions[index]
  const period=periodFor(range), ctx:Context={...props,period,flash:setToast}
  const restore=<Button onClick={()=>setScenario(0)}>{scenario===3?'Retry':'Return to live demo'}</Button>
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3200);return ()=>clearTimeout(timer)},[toast])
  return <Page lang="en" className="min-w-0 space-y-5 pb-8">
    <Card index={0} className="isolate overflow-hidden p-5 sm:p-7">
      <svg aria-hidden="true" viewBox="0 0 270 150" className="pointer-events-none absolute top-0 right-0 -z-10 hidden h-full w-72 text-accent-deep/15 sm:block" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="195" cy="75" r="55"/><circle cx="195" cy="75" r="37"/><path d="M12 109h87l31-40 33 16 28-37 37 14 24-38M138 113h112M195 6v139"/><circle cx="130" cy="69" r="4"/><circle cx="191" cy="48" r="4"/></svg>
      <div className={`${flex} mb-3`}><span className={`${rowIcon} text-accent-deep`}><FIcon name={icon} size={18}/></span><p className="text-sm font-bold text-accent-deep">Intelligence &amp; control · {kicker}</p></div>
      <Heading level={1} className="text-3xl sm:text-4xl">{controlLabels[index]}</Heading><p className={`mt-2 max-w-lg ${copy}`}>{description}</p>
    </Card>
    <div className="flex flex-wrap items-center justify-between gap-3 px-1"><div className={flex}><Chip icon="store">{page==='branches'?'All branches':branches[branch]}</Chip><Chip icon="shield">{controlRole(role)} · Demo</Chip><Chip>{setup.plan===null?'Basic analytics preview · No plan selected':plans[setup.plan].name}</Chip></div>
      <div className={`${flex} ml-auto justify-end`}>{page!=='settings'&&<Dropdown label="Data period" options={periodOptions} selected={range} onChange={setRange} align="right"/>}<Dropdown label="Preview screen state" options={['Live demo','Loading preview','Empty preview','Error preview','Permission preview']} selected={scenario} onChange={setScenario} align="right"/></div>
    </div>
    {scenario===1?<Panel title="Loading preview"><div role="status" className="space-y-3"><p className={copy}>Loading sample data · no network request</p><Skeleton className="h-16"/><Skeleton className="h-16"/>{restore}</div></Panel>:
      scenario>1?<Panel title={controlLabels[index]}><Blank icon={scenario===2?'box':scenario===3?'alert':'shield'} title={scenario===2?'No records in this preview':scenario===3?'Could not load sample data':'Permission denied'} text="This state is simulated. Your demo records and access are unchanged." action={restore}/></Panel>:
      page!=='settings'&&(role===0||page==='branches'&&role!==2)?<Gate ctx={ctx} owner={page==='branches'}/>:
      page==='assistant'&&!hasTier(ctx,3)?<Gate ctx={ctx} tier={3}/>:
      page==='branches'&&!hasTier(ctx,4)?<Gate ctx={ctx} tier={4} owner/>:
      page==='analytics'?<Analytics ctx={ctx}/>:page==='assistant'?<Assistant key={range} ctx={ctx}/>:page==='branches'?<Branches ctx={ctx}/>:<Settings ctx={ctx}/>}
    <footer className={copy}>Prototype only · Shared mock records · Changes reset on reload.</footer>
    <Toast className="bottom-4" message={toast} icon={<FIcon name="check" size={16}/>}/>
  </Page>
}

function Analytics({ctx}:{ctx:Context}) {
  const [tab,setTab]=useState(0)
  const {period:p,modules,inventory,branch}=ctx
  const sales=financeTotals(modules,branch,p.from,p.to), points=trend(modules,branch,p.length)
  const inPeriod=`${p.from} to ${p.to}`
  const categories=new Map<string,number>()
  for(const s of sales.sales)for(const line of s.lines){
    const category=line.category??salesProduct(line,inventory)?.category??'Other'
    categories.set(category,round((categories.get(category)??0)+line.amount))
  }
  const segments=[...categories].sort((a,b)=>b[1]-a[1]).map(([label,n],i)=>({label,value:money(n),share:sales.gross>0?round(n/sales.gross*100):0,color:colors[i%colors.length]}))
  const dead=stockCandidates(inventory,sales.sales,branch), f=forecast(modules,branch,p)
  const orderList=inventory.orders.filter(o=>o.branch===branch)
  const supplierRows=suppliers.map(s=>{
    const orders=orderList.filter(o=>o.supplier===s.id)
    const posted=inventory.receipts.filter(r=>r.stage==='Posted'&&orders.some(o=>o.id===r.order)&&r.at>=new Date(`${p.from}T00:00:00`).getTime()&&r.at<new Date(`${day(1)}T00:00:00`).getTime())
    const onTime=posted.filter(r=>r.at<new Date(`${orders.find(o=>o.id===r.order)!.due}T23:59:59.999`).getTime()).length
    const received=posted.reduce((n,r)=>n+r.lines.reduce((x,l)=>x+l.received,0),0)
    const damage=posted.reduce((n,r)=>n+r.lines.reduce((x,l)=>x+l.damage,0),0)
    return {s,posted:posted.length,onTime,received,damage,open:orders.filter(o=>['Approved','Part received'].includes(o.stage)).length}
  })
  const required=tab===4?3:tab===3||tab===5?1:0
  return <Tabs labels={analyticsViews} tab={tab} setTab={setTab}>
    {!hasTier(ctx,required)?<Gate ctx={ctx} tier={required}/>:
    tab===0?<><div className={grid}><Metric label="Gross sales · Excl. GST" value={money(sales.gross)} detail={`${sales.sales.length} confirmed POS receipts`}><DataMini type="spark" values={points.map(x=>x.current)}/></Metric><Metric label="Net sales · Excl. GST" value={money(sales.net)} detail="After discounts and refunds"/><Metric label="Net GST" value={money(sales.tax)} detail="After refund GST reversals"/></div>
      <Panel title="Gross sales trend" description={`${inPeriod} · Before discounts and refunds, excluding GST.`} action={<Button onClick={()=>ctx.openFinance(branch)}>View Finance</Button>}>
        {!sales.sales.length&&!sales.refunds.length?<Blank title="No sales activity in this period" text="Choose a longer period or confirm a demo POS receipt."/>:<>
          <CapsuleComparison points={points} max={Math.max(...points.flatMap(x=>[x.current,x.previous]),1)} format={money} formatAxis={axis} selectionKey={`${branch}:${p.length}`} labels={{chart:'Gross sales trend',current:'Selected period',previous:'Previous equal period',difference:'Difference',hint:'Select a capsule for exact values, or use the table below.'}}/>
          <Table label="Sales report values" heads={['Date bucket','Gross sales','Prior gross sales','Net sales','Estimated margin']} rows={points.map(x=>({key:x.detail!,cells:[x.detail,money(x.current),money(x.previous),money(x.net),money(x.margin)]}))}/>
        </>}
      </Panel></>:
    tab===1?<><div className={grid}><Metric label="Net sales · Excl. GST" value={money(sales.net)}/><Metric label="Estimated product cost" value={money(sales.costs)}/><Metric label="Estimated gross margin" value={money(sales.margin)} detail={sales.net>0?`${formatPercent(sales.margin/sales.net*100)} of net sales`:'Margin rate unavailable'}><RingGauge value={sales.net>0?sales.margin/sales.net*100:0}/></Metric></div>
      <Panel title="Margin breakdown" description={`${inPeriod} · GST excluded. Cost is an estimate; approved expenses are not part of gross margin.`}><Table label="Margin breakdown" heads={['Measure','Amount']} rows={([['Gross sales',sales.gross],['Discounts',sales.discounts],['Refunds',sales.refundNet],['Net sales',sales.net],['Estimated cost',sales.costs],['Estimated margin',sales.margin]] as const).map(([label,n])=>({key:label,cells:[label,money(n)]}))}/></Panel></>:
    tab===2?<Panel title="Category share" description={`${inPeriod} · Gross POS line amounts before discounts, refunds and GST. This total matches Finance gross sales.`}>
      {segments.length?<DataDonut segments={segments} total={money(sales.gross)} totalLabel="Gross sales"/>:<Blank title="No category sales yet" text="Confirm a sample sale or select another period."/>}
    </Panel>:
    tab===3?<Panel title="Dead-stock candidates" description={`${inPeriod} · Active SKUs with current on-hand stock but no confirmed POS line in the selected period. The inventory snapshot is current; the sales sample is not proof of dead stock.`}>
      {!sales.sales.length?<Blank title="Not enough data" text="There are no confirmed receipts to compare against Inventory for this period."/>:
      !dead.length?<Blank title="No candidates found" text="All active stocked products have at least one recorded sale in this period."/>:
      <MotionList className="space-y-2" items={dead.map(x=>({id:x.p.id,content:<div className={`${inset} flex flex-wrap items-center justify-between gap-3 p-3 text-sm`}><div className="min-w-0 flex-1 basis-40 space-y-2"><b>{x.p.en} · {x.p.sku}</b><p className="text-copy">{x.on} packs on hand · {x.reserved} reserved</p><DataProgress value={x.on/dead[0].on*100}/></div><Button onClick={()=>ctx.openInventory(branch,x.p.id)}>View stock</Button></div>}))}/>}
    </Panel>:
    tab===4?<Panel title="Sales forecast · AI demo" description={`${inPeriod} · A simple average across ${p.length} calendar days projected 7 days ahead. No live model or seasonal adjustment.`}>
      {!f.supported?<Blank title="Not enough data" text={`${f.days} distinct sales days in this period. At least 3 are needed for a demo forecast.`}/>:
      <><div className={grid}><Metric label="7-day gross projection" value={money(f.next)} detail={`Confidence: ${f.confidence}`}/><Metric label="Average gross per calendar day" value={money(f.daily)}/><Metric label="Source gross sales" value={money(f.gross)} detail={`${f.receipts} receipts across ${f.days} distinct sales days`}/></div>
      <div className={`${inset} p-3`}><p className={`mb-2 ${copy}`}>Daily gross baseline compared with the highest recorded day in the selected period</p><DataProgress value={f.daily/Math.max(1,...Array.from({length:p.length},(_,i)=>{const d=day(-i);return financeTotals(modules,branch,d,d).gross}))*100}/></div></>}
    </Panel>:
    <Panel title="Supplier performance" description={`${inPeriod} · On-time posted receipts and accepted pack rates from the receiving ledger. Open orders are a current snapshot.`}>
      <Table label="Supplier performance" heads={['Supplier','Open POs','Posted receipts','On time','Accepted packs']} rows={supplierRows.map(x=>({key:x.s.id,cells:[x.s.name,x.open,x.posted,x.posted?<div className="space-y-1"><b>{x.onTime}/{x.posted}</b><DataProgress value={x.onTime/x.posted*100}/></div>:'Not enough data',x.received?<div className="space-y-1"><b>{round(x.received-x.damage)}/{round(x.received)}</b><DataProgress value={(x.received-x.damage)/x.received*100}/></div>:'Not enough data']}))}/>
    </Panel>}
  </Tabs>
}

function Assistant({ctx}:{ctx:Context}) {
  const [prompt,setPrompt]=useState(''),[question,ask]=useState(''),[draft,setDraft]=useState<string|null>(null)
  const [review,setReview]=useState<'edit'|'approve'|'dismiss'|null>(null),[edited,setEdited]=useState(''),[error,setError]=useState('')
  const [recorded,setRecorded]=useState('')
  const {period:p,branch,modules,inventory,state,setState,flash}=ctx
  const answer:Answer|null=question?answerQuestion(question,modules,inventory,branch,p):null
  const key=`${branch}:${p.from}:${p.to}:${question}`
  const recommendation=draft??answer?.recommendation
  const submit=(q:string)=>{if(!q.trim()){setError('Enter a question or choose an example.');return}ask(q.trim());setDraft(null);setRecorded('');setError('')}
  const open=(action:typeof review)=>{setReview(action);setEdited(recommendation??'');setError('')}
  const decide=(status:'Approved'|'Dismissed')=>{
    if(!recommendation)return
    const decision={id:id('AI'),branch,day:day(),period:`${p.from} to ${p.to}`,question,note:recommendation,status}
    setState(s=>({...s,decisions:[decision,...s.decisions]}));setRecorded(key);setReview(null);flash(`${status}. No purchasing or stock change was made.`)
  }
  return <>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <Panel title="Ask the AI assistant" description="Scripted demo answers use the visible branch records. No prompts are sent to a model or service." index={1}>
        <form className="space-y-3" onSubmit={e=>{e.preventDefault();submit(prompt)}}>
          <Field label="Question"><Textarea className="min-h-24 py-2" value={prompt} onChange={e=>{setPrompt(e.target.value);setError('')}} maxLength={220} placeholder="Ask about sales, margin, stock or forecasts"/></Field>
          {error&&!review&&<Notice>{error}</Notice>}
          <Button kind="primary" type="submit">Ask AI</Button>
        </form>
        <div className="space-y-2"><p className="text-sm font-bold">Try an example</p>{exampleQuestions.map(q=><Button key={q} className="w-full justify-start text-left" onClick={()=>{setPrompt(q);submit(q)}}>{q}</Button>)}</div>
      </Panel>
      <Panel title="Answer and evidence" description={`${branches[branch]} · ${p.from} to ${p.to}`}>
        {!answer?<Blank icon="shield" title="Ask a question to start" text="Answers show the data period, source figures, and how much confidence to place in them."/>:
        <div className="space-y-4" aria-live="polite">
          <div className={flex}><span className="rounded-full bg-lavender px-3 py-1 text-xs font-extrabold text-ai">AI · Scripted demo</span><Chip tone={answer.confidence==='Insufficient'?'warn':'info'}>Confidence: {answer.confidence}</Chip></div>
          <Heading level={3} className="text-lg">{answer.title}</Heading><p className={copy}>{answer.detail}</p>
          <div className={`${inset} space-y-1 p-3 text-sm`}><p className="font-bold">Source figures</p><p className="text-copy">{answer.source}</p><p className="text-copy">Period: {p.from} to {p.to}</p></div>
          {recommendation&&<div className="space-y-2"><p className="text-sm font-bold">Suggested follow-up</p><p className={copy}>{recommendation}</p>
            {recorded===key?<Chip tone="good">Decision recorded</Chip>:<div className={flex}><Button kind="primary" onClick={()=>open('approve')}>Approve</Button><Button onClick={()=>open('edit')}>Edit</Button><Button kind="ghost" onClick={()=>open('dismiss')}>Dismiss</Button></div>}
          </div>}
        </div>}
      </Panel>
    </div>
    <Panel title="AI decision history" description="Only decisions for the selected branch are shown. Approval saves a local follow-up note; it does not place orders or change stock.">
      <Table label="AI decision history" heads={['Recorded','Question and period','Follow-up note','Decision']} rows={state.decisions.filter(x=>x.branch===branch).map(x=>({key:x.id,cells:[x.day,<>{x.question}<br/>{x.period}</>,x.note,<Chip tone={x.status==='Approved'?'good':'info'}>{x.status}</Chip>]}))}/>
    </Panel>
    <Modal open={!!review} onClose={()=>{setReview(null);setError('')}} title={review==='edit'?'Edit AI follow-up':review==='dismiss'?'Dismiss AI follow-up?':'Approve AI follow-up?'}>
      {review==='edit'?<form className="space-y-3" onSubmit={e=>{e.preventDefault();if(!edited.trim()){setError('Enter a follow-up note.');return}setDraft(edited.trim());setReview(null);flash('Draft updated. Approve or dismiss it when ready.')}}><Field label="Follow-up note"><Textarea className="min-h-24 py-2" value={edited} onChange={e=>setEdited(e.target.value)} maxLength={240} required/></Field>{error&&<Notice>{error}</Notice>}<Button kind="primary" type="submit">Save draft</Button></form>:
      <><p className={copy}>{recommendation}</p><p className={copy}>This saves the decision to the demo history. No store operation is executed.</p><div className={flex}><Button onClick={()=>setReview(null)}>Cancel</Button><Button kind="primary" onClick={()=>decide(review==='dismiss'?'Dismissed':'Approved')}>{review==='dismiss'?'Confirm dismissal':'Confirm approval'}</Button></div></>}
    </Modal>
  </>
}

function Branches({ctx}:{ctx:Context}) {
  const [tab,setTab]=useState(0),[metric,setMetric]=useState(0)
  const {inventory,modules,period:p}=ctx
  const rows=branches.map((name,b)=>({name,b,stock:stockSnapshot(inventory,b),sales:financeTotals(modules,b,p.from,p.to),previous:financeTotals(modules,b,day(1-p.length*2),day(-p.length))}))
  const sum=(key:'gross'|'discounts'|'refundNet'|'tax'|'net'|'costs'|'margin')=>round(rows.reduce((n,r)=>n+r.sales[key],0))
  const count=rows.reduce((n,r)=>n+r.sales.sales.length,0)
  const tableRows=rows.map(r=>({key:r.name,cells:[r.name,r.sales.sales.length,money(r.sales.gross),money(r.sales.discounts),money(r.sales.refundNet),money(r.sales.tax),money(r.sales.net),money(r.sales.margin)]}))
  const axisPoints=rows.map(r=>({label:r.name.split(',')[0],detail:r.name,current:metric===0?r.sales.gross:r.stock.on,previous:metric===0?r.previous.gross:r.stock.ready}))
  const exportReport=()=>{
    downloadSample('marudham-demo-consolidated.csv',csv([
      ['Demo consolidated branch report',p.from,p.to],['Branch','Receipts','Gross sales ex GST','Discounts','Refunds ex GST','Net GST','Net sales ex GST','Estimated margin ex GST'],
      ...rows.map(r=>[r.name,r.sales.sales.length,r.sales.gross,r.sales.discounts,r.sales.refundNet,r.sales.tax,r.sales.net,r.sales.margin]),
      ['All branches',count,sum('gross'),sum('discounts'),sum('refundNet'),sum('tax'),sum('net'),sum('margin')],
    ]),'text/csv')
    ctx.flash('Consolidated demo report downloaded.')
  }
  return <Tabs labels={['Overview','Comparison','Stock transfers','Consolidated reports']} tab={tab} setTab={setTab}>
    {tab===0?<div className={grid}>{rows.map(r=><Panel index={r.b+1} key={r.name} title={r.name} description={`${p.from} to ${p.to}`}><p className="text-2xl font-extrabold">{money(r.sales.net)}</p><p className={copy}>Net sales excl. GST · {r.sales.sales.length} receipts</p><p className={copy}>{r.stock.on} packs on hand · {r.stock.ready} available · {r.stock.damaged} damaged</p><div className={flex}><Button onClick={()=>ctx.openInventory(r.b)}>Inventory</Button><Button onClick={()=>ctx.openFinance(r.b)}>Finance</Button></div></Panel>)}</div>:
    tab===1?<Panel title="Branch comparison" description={metric===0?`${p.from} to ${p.to} · Gross sales excl. GST, before discounts and refunds.`:'Current Inventory snapshot. Available excludes reserved stock.'} action={<Segments label="Branch comparison metric" labels={['Gross sales','Stock']} selected={metric} onChange={setMetric}/>}>
      <CapsuleComparison points={axisPoints} max={Math.max(1,...axisPoints.flatMap(x=>[x.current,x.previous]))} format={metric===0?money:n=>`${n} packs`} formatAxis={axis} selectionKey={`${metric}:${p.length}`} labels={{chart:'Branch comparison',current:metric===0?'Selected period':'On hand',previous:metric===0?'Previous equal period':'Available',difference:'Difference',hint:'Tap or focus a branch for exact values.'}}/>
      <Table label="Exact branch comparison values" heads={['Branch',metric===0?'Current gross sales':'On hand',metric===0?'Previous gross sales':'Available']} rows={axisPoints.map(x=>({key:x.label,cells:[x.detail,metric===0?money(x.current):x.current,metric===0?money(x.previous):x.previous]}))}/>
    </Panel>:
    tab===2?<Transfers ctx={ctx}/>:
    <><div className={grid}><Metric label="Consolidated net sales · Excl. GST" value={money(sum('net'))} detail={`${count} confirmed receipts`}/><Metric label="Net GST" value={money(sum('tax'))}/><Metric label="Estimated gross margin" value={money(sum('margin'))}/></div>
    <Panel title="Consolidated branch report" description={`${p.from} to ${p.to} · GST shown separately. Totals use the same branch ledger as Finance.`} action={<Button kind="primary" onClick={exportReport}>Export consolidated CSV</Button>}>
      <Table label="Consolidated branch totals" heads={['Branch','Receipts','Gross excl. GST','Discounts','Refunds excl. GST','Net GST','Net excl. GST','Estimated margin']} rows={[...tableRows,{key:'total',cells:[<b>All branches</b>,count,money(sum('gross')),money(sum('discounts')),money(sum('refundNet')),money(sum('tax')),money(sum('net')),money(sum('margin'))]}]}/>
    </Panel></>}
  </Tabs>
}

function Transfers({ctx}:{ctx:Context}) {
  const {inventory,modules,setInventory,branch,flash}=ctx
  const [from,setFrom]=useState(branch),[to,setTo]=useState((branch+1)%branches.length),[chosen,setChosen]=useState(''),[qty,setQty]=useState(''),[reason,setReason]=useState(''),[error,setError]=useState(''),[confirm,setConfirm]=useState(false)
  const lots=inventory.batches.filter(l=>l.branch===from&&transferLimit(inventory,modules.recalls,l.id,to)>0)
  const lot=lots.find(x=>x.id===chosen)??lots[0]
  const max=lot?transferLimit(inventory,modules.recalls,lot.id,to):0
  const product=(productId:string)=>inventory.products.find(p=>p.id===productId)
  const transfers=inventory.moves.filter(m=>m.kind==='Transfer stock')
  const save=()=>{
    if(!lot)return
    const next=moveLot(inventory,modules.recalls,lot.id,to,Number(qty),reason,'Owner')
    if(!next){setConfirm(false);setError('This lot no longer has enough eligible stock. Review the available quantity.');return}
    setInventory(next);setConfirm(false);setQty('');setReason('');setError('');flash('Transfer posted to both Inventory ledgers.')
  }
  return <>
    <Panel title="Transfer stock between branches" description="Select an exact batch. Reserved quantities and expired or recalled lots cannot be transferred here. The batch code and expiry travel with the stock.">
      <form className="space-y-4" onSubmit={e=>{e.preventDefault();if(!lot||Number(qty)<=0||Number(qty)>max||!reason.trim()){setError('Choose an eligible lot, enter a valid quantity and give a reason.');return}setError('');setConfirm(true)}}>
        <div className={flex}><Dropdown label="Source branch" options={branches} selected={from} onChange={v=>{setFrom(v);if(v===to)setTo((v+1)%branches.length);setChosen('');setQty('');setError('')}}/><Dropdown label="Destination branch" options={branches.filter((_,i)=>i!==from)} selected={branches.map((_,i)=>i).filter(i=>i!==from).indexOf(to)} onChange={i=>{setTo(branches.map((_,i)=>i).filter(i=>i!==from)[i]);setQty('');setError('')}}/></div>
        {lot?<><Dropdown label="Eligible batch" options={lots.map(l=>`${product(l.product)?.en??l.product} · ${l.code}`)} selected={lots.indexOf(lot)} onChange={i=>{setChosen(lots[i].id);setQty('');setError('')}}/>
          <p className={copy}>{lot.code} · {max} packs transferable out of {lot.qty} in this lot · Expiry: {lot.expiry||'Not recorded'}</p>
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Quantity in packs"><Input type="number" min=".01" max={max} step=".01" required value={qty} onChange={e=>setQty(e.target.value)}/></Field><Field label="Transfer reason"><Input required maxLength={120} value={reason} onChange={e=>setReason(e.target.value)}/></Field></div>
          {error&&<Notice>{error}</Notice>}<Button kind="primary" type="submit">Review transfer</Button></>:
          <Blank title="No eligible batches" text="Choose another branch pair or receive stock in Inventory." action={<Button onClick={()=>ctx.openInventory(from)}>Open source Inventory</Button>}/>}
      </form>
    </Panel>
    <Panel title="Transfer history" description="Outgoing records from both the Branches workspace and the existing Inventory transfer workflow.">
      <Table label="Transfer history" heads={['Recorded','Product','Packs','Movement note','Inventory']} rows={transfers.map(m=>({key:m.id,cells:[timestamp(m.at),product(m.product)?.en??m.product,-m.delta,m.reason,<Button onClick={()=>ctx.openInventory(m.branch,m.product)}>Source stock</Button>]}))}/>
    </Panel>
    <Modal open={confirm} onClose={()=>setConfirm(false)} title="Post this demo transfer?"><p className={copy}>Move {qty} packs of {lot?product(lot.product)?.en:''} ({lot?.code}) from {branches[from]} to {branches[to]}. Both branch ledgers and batch balances update together.</p><div className={flex}><Button onClick={()=>setConfirm(false)}>Go back</Button><Button kind="primary" onClick={save}>Confirm transfer</Button></div></Modal>
  </>
}

function Settings({ctx}:{ctx:Context}) {
  const [tab,setTab]=useState(0)
  const owner=ctx.role===2, manager=ctx.role>=1
  const locked=[0,1,2,5,7].includes(tab)?!owner:tab===4&&!manager
  return <Tabs labels={settingsViews} tab={tab} setTab={setTab}>
    {locked?<Panel title={settingsViews[tab]}><Blank icon="shield" title="Permission denied" text={tab===4?'Only the demo Manager or Owner can change notification preferences.':'Only the demo Owner can manage this setting.'}/></Panel>:<SettingsPanel key={tab} tab={tab} ctx={ctx}/>}
  </Tabs>
}

const printerOptions=['Thermal receipt · demo','No printer','Unavailable device · test error']
const scannerOptions=['Keyboard wedge','Manual entry','Unavailable device · test error']
const taxOptions=['Not configured','Illustrative GST setup','Leave for accountant review']
const noticeLabels={inventory:'Inventory and expiry alerts',orders:'Order updates',summary:'Daily summary'}
function SettingsPanel({tab,ctx}:{tab:number;ctx:Context}) {
  const {setup,setSetup,state,setState,flash}=ctx
  const [error,setError]=useState(''),[taxMode,setTaxMode]=useState(setup.tax?.mode??0)
  const [printer,setPrinter]=useState(setup.printer?.model??0),[passed,setPassed]=useState(setup.printer?.tested??false)
  const [scanner,setScanner]=useState(state.scanner),[scanMessage,setScanMessage]=useState('')
  const [tenders,setTenders]=useState(state.tenders),[inviteRole,setInviteRole]=useState(0)
  const [language,setLanguage]=useState(ctx.ta?1:0),[notifications,setNotifications]=useState(state.notifications)
  const [sampleBarcode]=useState(ctx.inventory.products.find(p=>p.active)?.barcode??'')
  const values=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setError('');const f=new FormData(e.currentTarget);return (key:string)=>String(f.get(key)??'').trim()}
  const saveButton=(label:string)=><Button kind="primary" type="submit">{label}</Button>
  const feedback=error&&<Notice>{error}</Notice>
  if(tab===0)return <Panel title="Store profile" description="Uses the same sample business details as Access & Setup.">
    <form className="space-y-4" onSubmit={e=>{const v=values(e);if(!v('name')||v('open')===v('close')){setError('Enter a store name and different opening and closing times.');return}setSetup(s=>({...s,business:{name:v('name'),email:v('email'),phone:v('phone'),open:v('open'),close:v('close')}}));flash('Demo store profile saved.')}}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Store name"><Input name="name" required maxLength={80} defaultValue={setup.business.name}/></Field><Field label="Contact email (demo)"><Input name="email" type="email" required maxLength={100} defaultValue={setup.business.email}/></Field><Field label="Contact phone (optional)"><Input name="phone" type="tel" maxLength={25} defaultValue={setup.business.phone}/></Field><Field label="Opens at"><Input name="open" type="time" required defaultValue={setup.business.open}/></Field><Field label="Closes at"><Input name="close" type="time" required defaultValue={setup.business.close}/></Field></div>
      {setup.location&&<p className={copy}>Setup address: {setup.location.address}</p>}{feedback}{saveButton('Save store profile')}
    </form>
  </Panel>
  if(tab===1)return <Panel title="Tax and invoice" description="These are sample preferences, not statutory advice. They do not change existing product GST, receipt IDs, or Finance totals.">
    <form className="space-y-4" onSubmit={e=>{const v=values(e),prefix=v('prefix').toUpperCase();if(!/^[A-Z0-9-]{1,15}$/.test(prefix)){setError('Use 1–15 letters, numbers or hyphens for the sample invoice prefix.');return}setSetup(s=>({...s,tax:{mode:taxMode,prefix,reference:v('reference')}}));setState(s=>({...s,invoiceFooter:v('footer')}));flash('Demo tax and invoice preferences saved.')}}>
      <Dropdown label="Tax configuration" options={taxOptions} selected={taxMode} onChange={setTaxMode}/>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Sample tax reference"><Input name="reference" defaultValue={setup.tax?.reference} maxLength={80}/></Field><Field label="Invoice prefix"><Input name="prefix" required maxLength={15} defaultValue={setup.tax?.prefix??'MM-'}/></Field></div>
      <Field label="Sample invoice footer"><Input name="footer" maxLength={100} defaultValue={state.invoiceFooter}/></Field>
      <div className={`${inset} p-3 text-sm`}><b>Saved invoice preview · {setup.tax?.prefix??'MM-'}0001</b><p className="mt-1 break-words text-copy">{state.invoiceFooter||'Demo invoice · Not a tax document'}</p></div>
      {feedback}{saveButton('Save tax and invoice settings')}
    </form>
  </Panel>
  if(tab===2)return <Panel title="Payment methods" description="Controls which tenders are offered on new POS bills. No payment credentials or live processors are used. Finance retains all existing receipts.">
    <form className="space-y-4" onSubmit={e=>{e.preventDefault();if(!tenders.some(t=>['Cash','UPI','Card'].includes(t))){setError('Keep at least one of Cash, UPI or Card available for checkout.');return}setState(s=>({...s,tenders:tenderSettings.filter(t=>tenders.includes(t))}));setError('');flash('Demo POS tenders saved.')}}>
      <div className="grid gap-2 sm:grid-cols-2">{tenderSettings.map(t=><Toggle key={t} checked={tenders.includes(t)} onChange={v=>{setError('');setTenders(old=>v?[...old,t]:old.filter(x=>x!==t))}}>{t}</Toggle>)}</div>
      {feedback}{saveButton('Save payment methods')}
    </form>
  </Panel>
  if(tab===3)return <Panel title="Printers and scanner" description="Run a mock receipt print or barcode lookup. Nothing is printed or sent to a device.">
    <form className="space-y-4" onSubmit={e=>{const v=values(e);if(!v('barcode')||scanner===scannerOptions[2]){setScanMessage('');setError('The demo scanner is unavailable or no barcode was entered.');return}const p=ctx.inventory.products.find(x=>x.active&&x.barcode===v('barcode'));setScanMessage(p?`Found ${p.en} · ${p.sku}. No item was added to a bill.`:'');if(!p)setError('Barcode not found in the active demo catalogue.')}}>
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <div className="space-y-2"><p className="text-sm font-bold">Receipt printer</p><Dropdown label="Receipt printer" options={printerOptions} selected={printer} onChange={i=>{setPrinter(i);setPassed(i===1);setError('')}}/><Button onClick={()=>{if(printer===2){setPassed(false);setError('The simulated printer is unavailable. Choose the demo printer or no printer.');return}setPassed(true);setError('');flash(printer===1?'No demo printer selected.':'Test receipt confirmed. Nothing printed.')}}>{printer===1?'Confirm no printer':'Run print test'}</Button>{passed&&<div><Chip tone="good">{printer===1?'Not configured':'Test passed'}</Chip></div>}</div>
        <div className="space-y-2"><p className="text-sm font-bold">Barcode scanner</p><Dropdown label="Scanner mode" options={scannerOptions} selected={scannerOptions.indexOf(scanner)} onChange={i=>{setScanner(scannerOptions[i]);setScanMessage('');setError('')}}/><Field label="Barcode to test"><Input name="barcode" defaultValue={sampleBarcode}/></Field>{saveButton('Test barcode')}{scanMessage&&<Notice tone="info">{scanMessage}</Notice>}</div>
      </div>{feedback}
      <Button kind="primary" onClick={()=>{if(printer!==1&&!passed){setError('Run a successful printer test or select No printer before saving.');return}setError('');setSetup(s=>({...s,printer:{model:printer,tested:passed}}));setState(s=>({...s,scanner}));flash('Demo device preferences saved.')}}>Save devices</Button>
    </form>
  </Panel>
  if(tab===4)return <Panel title="Notification preferences" description="Save sample alert preferences only. No push messages, scheduled summaries, emails or SMS are sent.">
    <div className="grid gap-2 sm:grid-cols-2">{(Object.keys(noticeLabels) as (keyof typeof noticeLabels)[]).map(k=><Toggle key={k} checked={notifications[k]} onChange={v=>setNotifications(s=>({...s,[k]:v}))}>{noticeLabels[k]}</Toggle>)}</div>
    <Button kind="primary" onClick={()=>{setState(s=>({...s,notifications}));flash('Demo notification preferences saved.')}}>Save notifications</Button>
  </Panel>
  if(tab===5)return <Panel title="Demo users and invitations" description="Manage the same sample accounts and invitation codes used by Login and Access & Setup. No invitation is sent.">
    <Table label="Demo accounts" heads={['Role','Demo email','MFA']} rows={roles.map(role=>({key:role,cells:[role,setup.accounts[role].email,<Toggle checked={setup.accounts[role].mfa} onChange={v=>{setSetup(s=>({...s,accounts:{...s.accounts,[role]:{...s.accounts[role],mfa:v}}}));flash('Demo MFA preference saved.')}}>{role} MFA</Toggle>]}))}/>
    <form className="space-y-3" onSubmit={e=>{const v=values(e),email=v('email').toLowerCase();if(!email||setup.invites.some(i=>i.email.toLowerCase()===email&&!i.accepted)){setError('Enter a sample email without an existing pending invite.');return}const code=`DEMO-${101+setup.invites.length}`;setSetup(s=>({...s,invites:[...s.invites,{code,email,role:invitationRoles[inviteRole],accepted:false}]}));e.currentTarget.reset();flash(`Invite ${code} created. No message sent.`)}}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Invite email"><Input required type="email" name="email" maxLength={100} placeholder="staff@example.test"/></Field><div className="space-y-1.5"><p className="text-sm font-bold">Invitation role</p><Dropdown label="Invitation role" options={invitationRoles} selected={inviteRole} onChange={setInviteRole}/></div></div>
      {feedback}{saveButton('Create demo invite')}
    </form>
    <Table label="Sample invitations" heads={['Code','Email','Role','Status']} rows={setup.invites.map(i=>({key:i.code,cells:[i.code,i.email,i.role,<Chip tone={i.accepted?'good':'info'}>{i.accepted?'Accepted':'Pending'}</Chip>]}))}/>
  </Panel>
  if(tab===6)return <Panel title="Workspace language" description="Updates the same English/Tamil preference as the workspace header. Existing bilingual screens switch languages; some demo forms remain in English.">
    <Dropdown label="Workspace language" options={['English','தமிழ்']} selected={language} onChange={setLanguage}/><Button kind="primary" onClick={()=>{ctx.setLanguage(language===1);flash('Workspace language saved for this session.')}}>Apply language</Button>
  </Panel>
  return <Panel title="Subscription" description="Open the existing Access & Setup panel to compare tiers, change the demo plan or review billing. Prices and quotas are not configured.">
    <div className={`${totalCard} space-y-1 p-4`}><p className="text-sm">Selected plan</p><p className="text-2xl font-extrabold">{setup.plan===null?'No plan selected':plans[setup.plan].name}</p><p className="text-sm">{setup.payment} · No live billing</p></div>
    <div className={flex}><Button kind="primary" onClick={()=>ctx.openSetup('subscription')}>Manage subscription</Button><Button onClick={()=>ctx.openSetup('plans')}>Compare plans</Button></div>
  </Panel>
}
