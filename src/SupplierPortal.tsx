import { Button, Card } from './UI'
import { Notice } from './FulfilmentUI'
import { Facts, Grid, Metric, Open, Panel, Status, copy, dateField, entry, field, metricsGrid, note, row, type DialogModel } from './PortalUI'
import { branches, categories, day, id, money, orderTotal, productFor, round, timestamp, type Order, type SupplierUpdate } from './operations-data'
import { invoiceStatus, releasedToSupplier, supplierAccountId as sid, type Listing, type SupplierDocument } from './portal-data'
import type { PortalActions, SupplierPage } from './Stage7'

type Props=PortalActions&{page:SupplierPage;go:(p:SupplierPage)=>void;updateOrder:(id:string,patch:Partial<Pick<Order,'supplierUpdate'|'supplierInvoice'|'due'>>)=>void}
const rate=field('rate','Sample rate per pack (₹)',{type:'number',min:.01,max:1_000_000,step:'.01'})
const orderState=(o:Order)=>['Cancelled','Received','Part received'].includes(o.stage)?o.stage:o.supplierUpdate?.status??'Awaiting response'
export default function SupplierPortal({page,go,state,operations:ops,show,change,updateOrder}:Props) {
  const profile=state.profiles[sid], listings=state.listings.filter(l=>l.supplier===sid), quotes=state.requests.filter(q=>q.supplier===sid)
  const orders=ops.orders.filter(o=>o.supplier===sid&&releasedToSupplier(o))
  const invoices=state.invoices.filter(i=>i.supplier===sid)
  const due=round(invoices.filter(i=>!i.settled).reduce((n,i)=>n+i.amount,0))
  const record=(action:string,ref:string,reason:string)=>change(action,ref,reason,s=>s)
  const editProfile=()=>show({title:'Edit supplier profile',fields:[field('name','Business name',{initial:profile.name}),field('contact','Contact name',{initial:profile.contact}),field('email','Demo email',{type:'email',initial:profile.email}),field('area','Location',{initial:profile.area}),field('terms','Sample terms',{initial:profile.terms})],save:v=>change('Updated supplier profile',sid,v.name,s=>({...s,profiles:{...s.profiles,[sid]:{...profile,name:v.name,contact:v.contact,email:v.email,area:v.area,terms:v.terms}}}))})
  const editDoc=(existing?:SupplierDocument)=>show({title:existing?'Replace document reference':'Add document reference',message:'Sample metadata only. Do not enter real identifiers or upload files.',fields:[field('name','Document name',{initial:existing?.name}),field('ref','Sample reference',{initial:existing?.reference}),field('expiry','Sample expiry date',{type:'date',initial:existing?.expiry,optional:true})],save:v=>{
    const doc:SupplierDocument={id:existing?.id??id('DOC'),name:v.name,reference:v.ref,expiry:v.expiry,status:'Pending review'}
    change('Submitted document reference',doc.id,doc.name,s=>({...s,profiles:{...s.profiles,[sid]:{...profile,docs:[doc,...profile.docs.filter(d=>d.id!==doc.id)]}}}))
  }})
  const editListing=(existing?:Listing,pricing=false)=>show({title:pricing?'Edit sample price':existing?'Edit catalogue item':'Add catalogue item',message:pricing?'Sample prices are not binding and do not change existing purchase orders.':'New items are drafts. Submit them for platform review when ready.',
    fields:[...(pricing?[]:[field('name','Product name',{initial:existing?.name}),field('sku','Supplier SKU',{initial:existing?.sku}),field('category','Category',{choices:categories,initial:existing?.category}),field('pack','Pack size',{initial:existing?.pack})]),{...rate,initial:existing?.rate},field('minimum','Minimum packs',{type:'number',min:1,max:10000,initial:existing?.minimum??1}),dateField('effective','Effective date',existing?.effective??day())],
    save:v=>{
      if(!pricing&&listings.some(l=>l.id!==existing?.id&&l.sku.toLowerCase()===v.sku.toLowerCase()))return 'This SKU already exists in your catalogue.'
      const listing:Listing={id:existing?.id??id('LIST'),supplier:sid,name:pricing?existing!.name:v.name,sku:pricing?existing!.sku:v.sku,category:pricing?existing!.category:v.category,pack:pricing?existing!.pack:v.pack,status:pricing?existing!.status:'Draft',rate:round(Number(v.rate)),minimum:Number(v.minimum),effective:v.effective}
      change(pricing?'Updated sample price':'Saved catalogue draft',listing.id,listing.name,s=>({...s,listings:[listing,...s.listings.filter(l=>l.id!==listing.id)]}))
    }})
  const submitListing=(l:Listing)=>show({title:'Submit item for review?',message:`Send ${l.name} to the local platform moderation queue.`,submit:'Submit for review',save:()=>change('Submitted catalogue item',l.id,l.name,s=>({...s,listings:s.listings.map(x=>x.id===l.id?{...x,status:'Pending review',reason:undefined}:x)}))})
  const progress=(o:Order,status:SupplierUpdate['status'])=>show({title:`${status==='Declined'?'Decline purchase order':status==='Dispatched'?'Confirm dispatch':status==='Acknowledged'?'Acknowledge purchase order':'Mark order as packing'}?`,message:`${o.id} · The store will see this update in Purchasing. No inventory is posted.`,
    fields:[...(status==='Declined'?[]:[dateField('due','Expected delivery',o.due)]),...(status==='Dispatched'?[field('reference','Sample dispatch reference')]:[]),note(status==='Declined'?'Reason for declining':'Update for the store',status!=='Declined')],
    submit:status==='Declined'?'Confirm decline':status==='Dispatched'?'Confirm dispatched':status==='Packing'?'Confirm packing':'Confirm acknowledged',danger:status==='Declined',save:v=>{
      const reason=v.note||`Supplier status: ${status.toLowerCase()}.`
      updateOrder(o.id,{due:v.due||o.due,supplierUpdate:{status,at:Date.now(),note:reason,reference:v.reference}})
      record(`Supplier update: ${status}`,o.id,reason)
    }})
  const addInvoice=(o:Order)=>show({title:'Submit sample invoice',message:'One sample invoice per purchase order. The store can match it against a posted goods receipt. No funds move.',
    fields:[field('ref','Invoice reference'),field('amount','Invoice amount incl. GST (₹)',{type:'number',step:'.01',min:.01,max:100_000_000,initial:orderTotal(o)}),dateField('due','Sample due date',day(30))],
    submit:'Submit invoice',save:v=>{
      if(invoices.some(i=>i.ref.toLowerCase()===v.ref.toLowerCase()))return 'Use a unique sample invoice reference.'
      const invoice={id:id('INV'),order:o.id,supplier:sid,ref:v.ref,amount:round(Number(v.amount)),day:day(),due:v.due}
      updateOrder(o.id,{supplierInvoice:{ref:invoice.ref,amount:invoice.amount}})
      change('Submitted supplier invoice',o.id,invoice.ref,s=>({...s,invoices:[invoice,...s.invoices]}))
    }})
  const orderDetail=(o:Order):DialogModel=>{
    const pending=o.stage==='Approved'||o.stage==='Part received', status=o.supplierUpdate?.status
    return {title:o.id,body:<div className="space-y-3">
      <Facts pairs={[['Store branch',branches[o.branch]],['Expected arrival',o.due],['Store receipt status',o.stage],['Supplier status',orderState(o)],['PO total incl. GST',money(orderTotal(o))],['Store note',o.notes||'—']]}/>
      <ul className={`space-y-1 ${copy}`}>{o.lines.map(l=><li key={l.product}>{productFor(ops,l.product).en} · {l.qty} × {money(l.cost)} · {l.tax}% GST</li>)}</ul>
      {o.supplierUpdate&&<Notice tone="info">{timestamp(o.supplierUpdate.at)} · {o.supplierUpdate.note}{o.supplierUpdate.reference&&` · ${o.supplierUpdate.reference}`}</Notice>}
      <div className={row}>
        {pending&&!status&&<><Button kind="primary" onClick={()=>progress(o,'Acknowledged')}>Acknowledge PO</Button><Button kind="danger" onClick={()=>progress(o,'Declined')}>Decline PO</Button></>}
        {pending&&status==='Acknowledged'&&<Button kind="primary" onClick={()=>progress(o,'Packing')}>Start packing</Button>}
        {pending&&status==='Packing'&&<Button kind="primary" onClick={()=>progress(o,'Dispatched')}>Record dispatch</Button>}
        {!o.supplierInvoice&&(pending&&status==='Dispatched'||o.stage==='Received')&&<Button onClick={()=>addInvoice(o)}>Submit invoice</Button>}
      </div></div>}
  }
  if(page==='Dashboard')return <><div className={metricsGrid}>
    <Metric label="Awaiting PO response" value={orders.filter(o=>orderState(o)==='Awaiting response').length} note="Approved by the store"/>
    <Metric label="Open quotation requests" value={quotes.filter(q=>!q.quote).length} note="Ready for a sample submission"/>
    <Metric label="Unsettled invoices" value={money(due)} note="Sample amounts, including GST"/>
  </div><Panel title="Work queue" description="Review incoming purchase orders and check for new quotation requests."><div className={row}><Button kind="primary" onClick={()=>go('Purchase orders')}>Review purchase orders</Button><Button onClick={()=>go('Quotations')}>Open quotations</Button><Button onClick={()=>go('Payment status')}>Check payment status</Button></div></Panel></>
  if(page==='Profile & documents')return <>
    <Panel title="Business profile" action={<Button onClick={editProfile}>Edit profile</Button>}><Facts pairs={[['Supplier',profile.name],['Primary contact',profile.contact],['Email',profile.email],['Location',profile.area],['Sample terms',profile.terms],['Supplier ID',sid]]}/></Panel>
    <Panel title="Document register" description="These sample records do not establish real document validity." action={<Button kind="primary" onClick={()=>editDoc()}>Add document</Button>}>
      <Grid label="Documents" heads={['Document','Reference','Sample expiry','Status','Actions']} rows={profile.docs.map(d=>entry(d.id,d.status,`${d.name} ${d.reference}`,d.name,d.reference,d.expiry||'Not set',<Status value={d.status}/>,<Open label={d.name} text="Replace" action={()=>editDoc(d)}/>))}/>
    </Panel></>
  if(page==='Catalogue'||page==='Price lists'){
    const price=page==='Price lists'
    return <Panel title={price?'Supplier price list':'Supplier catalogue'} description={price?'Sample per-pack rates, minimum quantities, and effective dates.':'Manage drafts and submit them to Platform Admin for review.'} action={!price&&<Button kind="primary" onClick={()=>editListing()}>Add item</Button>}>
      <Grid label={page} heads={price?['SKU / item','Pack rate','Minimum','Effective','Listing','Actions']:['SKU / item','Category','Pack','Status','Actions']} rows={listings.map(l=>entry(l.id,l.status,`${l.sku} ${l.name} ${l.category}`,
        <><b>{l.name}</b><p>{l.sku}</p></>,...(price?[money(l.rate),`${l.minimum} packs`,l.effective]:[l.category,l.pack]),
        <><Status value={l.status}/>{l.reason&&!price&&<p className="mt-1">{l.reason}</p>}</>,<div className={row}><Open label={l.name} text="Edit" action={()=>editListing(l,price)}/>{!price&&['Draft','Rejected'].includes(l.status)&&<Open label={l.name} text="Submit" action={()=>submitListing(l)}/>}</div>))}/>
    </Panel>
  }
  if(page==='Quotations')return <Panel title="Quotation requests" description="Review store requirements and submit or revise a sample quote. Quotes do not create purchase orders.">
    <Grid label="Quotations" heads={['Request','Store','Item / quantity','Respond by','Status','Actions']} rows={quotes.map(q=>{
      const status=q.due<day()?'Closed':q.quote?'Submitted':'Open'
      return entry(q.id,status,`${q.store} ${q.item}`,q.id,q.store,`${q.item} × ${q.qty}`,q.due,<Status value={status}/>,<Open label={q.id} action={()=>show({title:q.id,body:<Facts pairs={[['Store',q.store],['Requested',`${q.qty} packs of ${q.item}`],['Respond by',q.due],['Current quote',q.quote?`${money(q.quote.rate)} per pack · ${q.quote.lead} day(s) · ${q.quote.note||'No note'}`:'None']]}/>,message:status==='Closed'?undefined:'Sample quotation only; no order or payment is created.',fields:status==='Closed'?undefined:[{...rate,initial:q.quote?.rate},field('lead','Lead time in days',{type:'number',min:0,max:90,initial:q.quote?.lead??3}),note('Quote note',true,q.quote?.note)],submit:q.quote?'Update quote':'Submit quote',save:status==='Closed'?undefined:v=>change(q.quote?'Revised quote':'Submitted quote',q.id,q.item,s=>({...s,requests:s.requests.map(x=>x.id===q.id?{...x,quote:{rate:round(Number(v.rate)),lead:Number(v.lead),note:v.note,at:Date.now()}}:x)}))})}/>)
    })}/>
  </Panel>
  if(page==='Purchase orders'||page==='Fulfilment'){
    const fulfil=page==='Fulfilment'
    const visible=fulfil?orders.filter(o=>o.supplierUpdate&&o.supplierUpdate.status!=='Declined'&&o.stage!=='Cancelled'):orders
    return <Panel title={fulfil?'Dispatch queue':'Released purchase orders'} description={fulfil?'Track packing, dispatch and store receipt.':'Orders appear here after store approval.'} action={fulfil&&<Button onClick={()=>go('Purchase orders')}>Open purchase orders</Button>}>
      <Grid label={page} empty={fulfil?'No acknowledged orders yet':'No released purchase orders'} heads={['Purchase order','Store branch','Expected','PO total','Status','Actions']} rows={visible.map(o=>entry(o.id,orderState(o),`${branches[o.branch]} ${o.supplierUpdate?.reference??''}`,o.id,branches[o.branch],o.due,money(orderTotal(o)),<Status value={orderState(o)}/>,<Open label={o.id} action={()=>show(orderDetail(o))}/>))}/>
    </Panel>
  }
  return <>
    <div className={metricsGrid}><Metric label="Invoiced" value={money(invoices.reduce((n,i)=>n+i.amount,0))}/><Metric label="Unsettled" value={money(due)}/><Metric label="Settled (demo)" value={money(invoices.filter(i=>i.settled).reduce((n,i)=>n+i.amount,0))}/></div>
    <Panel title={page==='Statements'?'Supplier account statement':page==='Payment status'?'Invoice payment status':'Submitted sample invoices'} description="Amounts include sample GST. A posted receipt match is required before Platform Admin can record a demo settlement." action={<Button onClick={()=>go('Purchase orders')}>Open purchase orders</Button>}>
      <Grid label={page} empty="No invoices submitted" heads={['Reference','Purchase order','Issued','Due','Amount','Status','Actions']} rows={invoices.map(i=>{
        const status=invoiceStatus(i,ops)
        return entry(i.id,status,`${i.ref} ${i.order}`,i.ref,i.order,i.day,i.due,money(i.amount),<Status value={status}/>,<Open label={i.ref} action={()=>show({title:i.ref,body:<Facts pairs={[['Purchase order',i.order],['Invoice amount',money(i.amount)],['Issued',i.day],['Due',i.due],['Payment status',status],['Demo settlement date',i.settled??'Not recorded']]}/>})}/>)
      })}/>
    </Panel>
    {page==='Statements'&&<Card className="p-4"><p className={copy}>This statement reflects submitted invoices and simulated settlements for this supplier only. It is not a tax or banking document.</p></Card>}
  </>
}
