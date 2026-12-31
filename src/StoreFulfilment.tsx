import { useEffect, useState, type FormEvent } from 'react'
import { Button, Card, Dropdown, Input, Modal, MotionList, Page, Segments, Textarea, Toast, inset, softTile } from './UI'
import { listed, money, storeData } from './customer-data'
import { aisleNames, alternatives, isTerminal, partner, pickupCode, quantity, remaining, revisionTotal, timerText, timestamp, type Command, type MarketOrder, type Send } from './fulfilment-data'
import { Blank, Chip, Field, FIcon, Notice, Panel, PhaseChip, Timeline, useClock, useOffline } from './FulfilmentUI'

type Props={orders:MarketOrder[];send:Send;role:number;ta:boolean}
const filters=['All','Awaiting','In progress','Closed']
const flex='flex flex-wrap items-center gap-2'
type Dialog={type:'change';line:number}|{type:'reject'|'cancel'}|null

export default function StoreFulfilment({orders,send,role,ta}:Props) {
  const [filter,setFilter]=useState(0),[store,setStore]=useState(0),[selected,setSelected]=useState(''),[q,setQ]=useState('')
  const [mode,setMode]=useState(0),[error,setError]=useState(''),[toast,setToast]=useState(''),[dialog,setDialog]=useState<Dialog>(null)
  const offline=useOffline()||mode===1
  const valid=orders.filter(o=>o.flow&&(store===0||o.cart.store===store-1))
  const now=useClock(valid.some(o=>o.flow?.phase==='placed'||o.flow?.phase==='ready'))
  const queue=valid.filter(o=>{
    const p=o.flow!.phase
    return (filter===0||filter===1&&p==='placed'||filter===2&&p!=='placed'&&!isTerminal(p)||filter===3&&isTerminal(p))
      &&[o.id,o.address.area,o.flow!.customer].some(v=>v.toLowerCase().includes(q.trim().toLowerCase()))
  })
  const current=queue.find(o=>o.id===selected)??queue[0]
  const f=current?.flow
  const locked=offline||mode===2
  const t=(en:string,tm:string)=>ta?tm:en
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),2800);return ()=>clearTimeout(timer)},[toast])
  const action=(a:Command,message='')=>{
    if(!current||locked)return false
    const fail=send(current.id,a)
    setError(fail)
    if(fail)return false
    if(message)setToast(message)
    if(filter!==0){setFilter(0);setSelected(current.id)}
    return true
  }
  const choose=(id:string)=>{setSelected(id);setError('');setDialog(null)}
  const show=(d:Dialog)=>{setError('');setDialog(d)}
  const awaiting=valid.filter(o=>o.flow?.phase==='placed').length, ready=valid.filter(o=>o.flow?.phase==='ready'||o.flow?.phase==='assigned').length
  const stageGroups=[{title:'Awaiting acceptance',value:awaiting,icon:'clock',hint:'Review before the acceptance deadline'},{title:'In preparation',value:valid.filter(o=>['picking','packing'].includes(o.flow!.phase)).length,icon:'box',hint:'Picking or packing in the store'},{title:'At handover',value:ready,icon:'truck',hint:'Ready or assigned to a partner'}]
  return <Page className="space-y-5 pb-8">
    <Card index={0} className="relative isolate overflow-hidden p-5 sm:p-6">
      <svg aria-hidden="true" viewBox="0 0 240 150" fill="none" className="pointer-events-none absolute right-0 top-0 -z-10 hidden h-full w-64 text-accent-deep/15 sm:block"><g stroke="currentColor" strokeWidth="2"><path d="m149 15 67 34v62l-67 31-67-31V49Zm-67 34 67 32 67-32m-67 32v61m-36-109 66 32v30M5 78h51m-33 22h33m-9 22h25"/><circle cx="44" cy="42" r="12"/></g></svg>
      <div className="mb-2"><Chip icon="store">Online orders</Chip></div>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{t('Order fulfilment','ஆர்டர் நிறைவேற்றம்')}</h1>
      <p className="mt-2 max-w-[34rem] text-sm text-copy">Accept customer orders, pick by aisle and coordinate a verified handover to a delivery partner.</p>
    </Card>
    {role===0?<Panel title="Store team only"><Blank title="Permission required" text="Switch to Store manager or Owner to accept and fulfil online orders." icon="shield"/></Panel>:<>
      <div className="grid gap-3 md:grid-cols-3">{stageGroups.map((m,i)=><Card key={m.title} index={i+1} className="flex items-start gap-3 p-4"><span className={`${inset} grid size-10 shrink-0 place-items-center rounded-full text-accent-deep`}><FIcon name={m.icon}/></span><div><h2 className="text-sm font-bold">{m.title}</h2><p className="text-2xl font-extrabold tabular-nums">{m.value}</p><p className="text-sm text-copy">{m.hint}</p></div></Card>)}</div>
      {offline&&<Notice tone="warn">Offline · You can review orders, but updates are disabled until you reconnect.</Notice>}
      {mode===2?<Panel title="Order queue"><Blank title="Could not load the queue" text="This is a simulated error. Your orders and changes are still present." icon="alert" action={<Button onClick={()=>setMode(0)}>Retry queue</Button>}/></Panel>:
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,1.72fr)]">
        <Panel title="Order queue" index={4}>
          <div className="flex flex-wrap gap-2"><Dropdown label="Pickup store filter" options={['All pickup stores',...storeData.map(s=>s.name[ta?1:0])]} selected={store} onChange={i=>{setStore(i);choose('')}}/><Input aria-label="Search orders" placeholder="Search order or area" value={q} onChange={e=>{setQ(e.target.value);choose('')}}/></div>
          <div className="overflow-x-auto p-1"><div className="w-max"><Segments label="Queue status filter" labels={filters} selected={filter} onChange={i=>{setFilter(i);choose('')}}/></div></div>
          {!queue.length?<Blank title="No orders in this view" text="Place an order in the Customer app, or change the store, search or status filter." icon="orders"/>:
          <MotionList className="space-y-2" items={queue.map(o=>{
            const flow=o.flow!, seconds=remaining(flow.deadline,now), active=current?.id===o.id
            return {id:o.id,content:<Button aria-current={active?'true':undefined} aria-label={`Open ${o.id}`} onClick={()=>choose(o.id)} className={`${active?inset:softTile} w-full justify-start p-3! text-left`}>
              <div className="w-full min-w-0 space-y-1"><div className="flex flex-wrap items-center justify-between gap-1"><strong className="text-base">{o.id}</strong><PhaseChip phase={flow.phase} ta={ta}/></div><p className="break-words text-sm text-copy">{storeData[o.cart.store].name[ta?1:0]} · {quantity(o)} items</p><p className="break-words text-sm text-copy">{flow.customer} · {o.address.area}</p>{flow.phase==='placed'&&<p className={`flex items-center gap-1 text-sm font-bold ${seconds>0?'text-warning':'text-error'}`}><FIcon name="clock" size={14}/>{seconds?`Accept within ${timerText(seconds)}`:'Acceptance expired'}</p>}</div>
            </Button>}
          })}/>}
        </Panel>
        {current&&f?<div key={current.id} className="min-w-0 space-y-4">
          <Card index={5} className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold text-accent-deep">{storeData[current.cart.store].name[ta?1:0]}</p><h2 className="text-2xl font-extrabold tracking-tight">{current.id}</h2><p className="mt-1 break-words text-sm text-copy">{f.customer} · {current.address.area} · {timestamp(current.at)}</p></div><PhaseChip phase={f.phase} ta={ta}/></div>
            <div className={`${inset} flex flex-wrap justify-between gap-3 p-3 text-sm`}><p><b>{quantity(current)}</b> items · <b>{current.cart.lines.length}</b> lines</p><p><b>{money(current.total)}</b> · {current.method===2?'Cash on delivery':'Demo prepaid'}</p></div>
            {f.refund>0&&<Notice tone="info">Demo refund recorded: {money(f.refund)}. No money moved.</Notice>}
            {f.reason&&<Notice tone={f.phase==='failed'?'error':'warn'}>{f.reason}</Notice>}
            {error&&!dialog&&<Notice>{error}</Notice>}
            {f.phase==='placed'&&<>
              <p className="text-sm text-copy">{remaining(f.deadline,now)?`Accept within ${timerText(remaining(f.deadline,now))} to start picking.`:'Acceptance expired. Close this order with a reason.'}</p>
              <div className={flex}><Button kind="primary" disabled={locked||!remaining(f.deadline,now)} onClick={()=>action({type:'accept'},'Order accepted. Start picking.')}><FIcon name="check" size={17}/>Accept order</Button><Button kind="danger" disabled={locked} onClick={()=>show({type:'reject'})}>Reject order</Button></div>
            </>}
            {f.phase==='picking'&&<>
              {f.revision&&<Notice tone={f.revision.state==='accepted'?'info':'warn'}>{f.revision.state==='pending'?'Waiting for customer approval. Packing is blocked.':f.revision.state==='declined'?'Customer declined the change. Propose a different quantity or cancel the order.':`Customer approved the change. Revised total: ${money(current.total)}.`}</Notice>}
              <p className="text-sm font-bold text-copy">{current.cart.lines.filter(l=>f.picked.includes(l.id)).length} of {current.cart.lines.length} lines checked</p>
              <div className="space-y-4">{aisleNames.map((aisle,i)=>{
                const lines=current.cart.lines.filter(l=>listed(l.id,current.cart.store).product.category===i)
                if(!lines.length)return null
                return <section key={aisle} className="min-w-0 space-y-2"><h3 className={`${inset} rounded-md px-3 py-2 text-sm font-extrabold`}>{aisle}</h3>{lines.map(l=>{
                  const picked=f.picked.includes(l.id), active=f.revision?.line===l.id&&f.revision.state==='pending', product=listed(l.id,current.cart.store).product
                  return <div key={l.id} className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"><Button aria-label={`${picked?'Uncheck':'Check off'} ${product.name[0]}`} aria-pressed={picked} disabled={locked||active} onClick={()=>action({type:'pick',line:l.id})} className="min-h-14 min-w-0 justify-start text-left"><span className={`${inset} grid size-8 shrink-0 place-items-center text-success`}>{picked?<FIcon name="check" size={18}/>:<FIcon name="box" size={17}/>}</span><span className="min-w-0 break-words">{l.qty} × {product.name[ta?1:0]} <span className="text-copy">· {product.pack}</span></span></Button><Button kind="ghost" aria-label={`Unavailable: ${product.name[0]}`} disabled={locked||f.revision?.state==='pending'} onClick={()=>show({type:'change',line:l.id})}>Unavailable</Button></div>
                })}</section>
              })}</div>
              <Button kind="primary" disabled={locked||current.cart.lines.some(l=>!f.picked.includes(l.id))||f.revision?.state==='pending'||f.revision?.state==='declined'} onClick={()=>action({type:'pack'},'Pick list complete. Ready to pack.')}>Confirm picks and pack <FIcon name="arrow" size={17}/></Button>
            </>}
            {f.phase==='packing'&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();action({type:'ready',packages:Number(new FormData(e.currentTarget).get('packages'))},'Marked ready. Delivery offer published.')}}><p className="text-sm text-copy">Seal all picked items and attach the order reference to each package.</p><Field label="Sealed package count"><Input className="max-w-32" name="packages" type="number" min={1} max={20} defaultValue={1} required/></Field><Button kind="primary" disabled={locked} type="submit">Mark ready for pickup <FIcon name="box" size={17}/></Button></form>}
            {(f.phase==='ready'||f.phase==='assigned')&&<>
              <div className={`${inset} grid gap-2 p-3 text-sm sm:grid-cols-2`}><div><p className="text-copy">Pickup order code</p><b className="text-lg tracking-wider">{pickupCode(current)}</b></div><div><p className="text-copy">Packed and sealed</p><b className="text-lg">{f.packages} {f.packages===1?'package':'packages'}</b></div></div>
              {f.phase==='ready'?<div className={flex}>{f.declined||!remaining(f.offerUntil??0,now)?<><Chip tone="warn">{f.declined?'Partner declined':'Offer expired'}</Chip><Button disabled={locked} onClick={()=>action({type:'reoffer'},'New delivery offer published.')}>Reissue delivery offer</Button></>:<p className="text-sm text-copy">Offer available in the Delivery Partner app · {timerText(remaining(f.offerUntil??0,now))} left.</p>}</div>:
                <><p className="text-sm"><b>{partner.name}</b> · {partner.id} · {partner.vehicle}</p>{f.pickupVerified?<form className={flex} onSubmit={e=>{e.preventDefault();action({type:'dispatch',partnerId:String(new FormData(e.currentTarget).get('partnerId'))},'Packages handed over and order dispatched.')}}><Input className="max-w-48" name="partnerId" aria-label="Verify partner ID" placeholder="Enter partner ID" required/><Button type="submit" kind="primary" disabled={locked}>Hand over and dispatch <FIcon name="truck" size={18}/></Button></form>:<Notice tone="info">Waiting for the partner to verify the order code and confirm the package count.</Notice>}</>}
            </>}
            {f.phase==='dispatched'&&<Notice tone="info">Dispatched with {partner.name}. Waiting for delivery proof.</Notice>}
            {f.phase==='delivered'&&<Chip tone="good">Delivery proof confirmed · {f.proof?.kind}</Chip>}
            {f.phase!=='placed'&&f.phase!=='dispatched'&&!isTerminal(f.phase)&&<div><Button kind="danger" disabled={locked} onClick={()=>show({type:'cancel'})}>Cancel order</Button></div>}
          </Card>
          <Panel title="Timestamped timeline" index={6}><Timeline flow={f} ta={ta}/></Panel>
        </div>:<Panel title="Order details" index={5}><Blank title="Select an order" text="The pick list and fulfilment actions will appear here." icon="orders"/></Panel>}
      </div>}
      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-copy"><p>Shared order demo · records reset when you reload.</p><div className="ml-auto"><Dropdown label="Preview queue state" options={['Live queue','Offline preview','Error preview']} selected={mode} onChange={setMode} align="right"/></div></footer>
    </>}
    <Toast className="bottom-4" message={toast} icon={<FIcon name="check" size={16}/>}/>
    <Modal open={!!dialog} title={dialog?.type==='change'?'Resolve unavailable item':dialog?.type==='reject'?'Reject this order?':'Cancel this order?'} onClose={()=>show(null)}>
      {dialog?.type==='change'&&current?<ChangeForm key={`${current.id}-${dialog.line}`} order={current} line={dialog.line} error={error} locked={locked} submit={command=>{if(action(command,'Change sent for customer approval.'))show(null)}}/>:dialog&&current?<form className="space-y-4" onSubmit={e=>{e.preventDefault();if(action({type:dialog.type==='reject'?'reject':'cancel',reason:String(new FormData(e.currentTarget).get('reason'))},'Order closed. Customer status updated.'))show(null)}}>
        <p className="text-sm text-copy">This closes the order, releases its demo stock reservation, withdraws any delivery assignment and updates the customer. {current.method===2?'No cash will be collected.':`A demo refund will be recorded against the original ${money(f?.original??current.total)} payment.`}</p>
        <Field label="Reason for customer"><Textarea className="py-2" name="reason" maxLength={250} required/></Field>{error&&<Notice>{error}</Notice>}<div className={flex}><Button onClick={()=>show(null)}>Keep order</Button><Button kind="danger" type="submit" disabled={locked}>{dialog.type==='reject'?'Confirm rejection':'Confirm cancellation'}</Button></div>
      </form>:null}
    </Modal>
  </Page>
}

function ChangeForm({order,line,error,locked,submit}:{order:MarketOrder;line:number;error:string;locked:boolean;submit:(a:Command)=>void}) {
  const l=order.cart.lines.find(l=>l.id===line)!
  const product=listed(line,order.cart.store).product
  const options=l.substitute?alternatives(order,l):[]
  const [kind,setKind]=useState(0),[qty,setQty]=useState(Math.max(0,l.qty-1))
  const replacement=options[kind-1]?.id??line
  const due=revisionTotal(order,{line,replacement,qty})
  const send=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();submit({type:'propose',line,replacement,qty,reason:String(new FormData(e.currentTarget).get('reason'))})}
  return <form onSubmit={send} className="space-y-4">
    <p className="text-sm text-copy"><b>{product.name[0]}</b> · {l.qty} packs ordered. {l.substitute?'The customer allows replacement suggestions. Every change still needs their approval.':'The customer did not allow substitute suggestions. Offer a reduced quantity instead.'}</p>
    <Dropdown label="Resolution type" options={['Reduce or remove quantity',...options.map(p=>`Substitute: ${p.name[0]} · ${money(listed(p.id,order.cart.store).price)}`)]} selected={kind} onChange={i=>{setKind(i);setQty(i===0?Math.max(0,l.qty-1):l.qty)}}/>
    <Field label={kind===0?'Available packs (0 to remove)':'Replacement quantity'}><Input type="number" min={kind===0?0:1} max={kind===0?l.qty-1:l.qty} value={qty} onChange={e=>setQty(Number(e.target.value))} required/></Field>
    <Field label="Reason"><Input name="reason" defaultValue="Requested quantity unavailable" maxLength={120} required/></Field>
    <div className={`${inset} p-3 text-sm`}><p>Revised total <b>{money(due)}</b></p>{order.method!==2&&<p>Additional demo refund <b>{money(order.total-due)}</b></p>}</div>
    {error&&<Notice>{error}</Notice>}<Button kind="primary" disabled={locked} type="submit">Request customer approval</Button>
  </form>
}
