import { Button } from './UI'
import { Notice } from './FulfilmentUI'
import { Facts, Grid, Metric, Open, Panel, Status, dateField, entry, field, metricsGrid, note, row } from './PortalUI'
import { day, id, money, round, suppliers, timestamp } from './operations-data'
import { partner, phases, quantity, type Driver, type MarketOrder } from './fulfilment-data'
import { plans } from './setup-data'
import { invoiceStatus, netSettlement, type Application, type Case, type Promotion, type StoreRecord } from './portal-data'
import type { AdminPage, PortalActions } from './Stage7'

type Props=PortalActions&{page:AdminPage;go:(p:AdminPage)=>void;customers:{id:string;name:string}[];orders:MarketOrder[];driver:Driver}
const planOptions=['Not configured',...plans.map(p=>p.name)]
const planLabel=(n:number|null)=>n===null?planOptions[0]:plans[n].name
const planValue=(name:string)=>name===planOptions[0]?null:plans.findIndex(p=>p.name===name)
const closed=(a:Application)=>a.status==='Approved'||a.status==='Rejected'
export default function PlatformAdmin({page,go,state:s,operations,show,change,customers,orders,driver}:Props) {
  const count=s.applications.filter(a=>!closed(a)).length
  const decision=(a:Application,status:Application['status'])=>{
    const approve=status==='Approved', reject=status==='Rejected', action=approve?'Approve application':reject?'Reject application':'Request information'
    show({title:`${action}?`,message:approve?`Activate ${a.name} in the demo store directory. You can assign a sample plan now or later.`:reject?`Reject ${a.name} without activating a store.`:`Record missing information for ${a.name}. No message is sent.`,
      fields:[...(approve?[field('plan','Sample plan',{choices:planOptions})]:[]),note(approve?'Approval reason':reject?'Rejection reason':'Information needed')],submit:`Confirm ${approve?'approval':reject?'rejection':'request'}`,danger:reject,
      save:v=>change(approve?'Approved application':reject?'Rejected application':'Requested information',a.id,v.note,d=>{
        const plan=approve?planValue(v.plan):null
        const store:StoreRecord={id:`STORE-${a.id.split('-').at(-1)}`,name:a.name,area:a.area,status:'Active',application:a.id,activated:day(),plan,subscription:plan===null?'Not configured':'Trial'}
        return {...d,applications:d.applications.map(x=>x.id===a.id?{...x,status,note:v.note}:x),stores:approve?[store,...d.stores]:d.stores}
      })})
  }
  const updateSubscription=(store:StoreRecord)=>show({title:`Edit subscription · ${store.name}`,message:'Changes apply to the platform’s demo records only. No billing or store entitlements change.',fields:[field('plan','Sample plan',{choices:planOptions,initial:planLabel(store.plan)}),field('status','Subscription status',{choices:['Not configured','Trial','Active','Paused'],initial:store.subscription}),note('Change reason')],submit:'Save subscription',save:v=>{
    const plan=planValue(v.plan),status=v.status as StoreRecord['subscription']
    if((plan===null)!==(status==='Not configured'))return 'Choose both a plan and subscription status, or set both to Not configured.'
    change('Updated subscription',store.id,v.note,d=>({...d,stores:d.stores.map(x=>x.id===store.id?{...x,plan,subscription:status}:x)}))
  }})
  const suspend=(key:string,name:string,isSuspended:boolean,store=false)=>show({title:isSuspended?'Restore access?':'Suspend this record?',message:`${name} will be ${isSuspended?'restored':'suspended'} in the demo ${store?'store directory':'directory'}. Records are retained.`,fields:[note()],submit:isSuspended?'Confirm restore':'Confirm suspension',danger:!isSuspended,save:v=>change(isSuspended?'Restored access':'Suspended record',key,v.note,d=>store?{...d,stores:d.stores.map(x=>x.id===key?{...x,status:isSuspended?'Active':'Suspended'}:x)}:{...d,suspended:isSuspended?d.suspended.filter(x=>x!==key):[...d.suspended,key]})})
  const caseDetail=(c:Case,group:'support'|'disputes')=>show({title:`${c.id} · ${c.label}`,body:<Facts pairs={[['Related record',c.ref],['Current status',c.status],['Last updated',c.updated],['Latest note',c.note]]}/>,fields:[field('status','Case status',{choices:['Open','In review','Resolved'],initial:c.status}),note('Resolution or update')],submit:'Save case update',save:v=>change(group==='support'?'Updated support ticket':'Updated dispute',c.id,v.note,d=>({...d,[group]:d[group].map(x=>x.id===c.id?{...x,status:v.status as Case['status'],note:v.note,updated:day()}:x)}))})
  const addCase=(group:'support'|'disputes')=>show({title:group==='support'?'Create support ticket':'Open a dispute',fields:[field('label','Subject'),field('ref','Related record ID'),note('Details')],submit:'Create case',save:v=>{
    const c:Case={id:id(group==='support'?'TKT':'DSP'),label:v.label,ref:v.ref,status:'Open',note:v.note,updated:day()}
    change('Created case',c.id,c.label,d=>({...d,[group]:[c,...d[group]]}))
  }})
  if(page==='Overview')return <>
    <div className={metricsGrid}><Metric label="Applications to review" value={count} note="Pending or awaiting information"/><Metric label="Active demo stores" value={s.stores.filter(x=>x.status==='Active').length} note="Platform directory"/><Metric label="Open disputes" value={s.disputes.filter(x=>x.status!=='Resolved').length} note="Includes cases in review"/></div>
    <Panel title="Operations queue" description="Review store applications, moderate catalogue items, and track settlement exceptions."><div className={row}>{(['Store applications','Catalogue moderation','Settlements','Audit log'] as const).map((p,i)=><Button key={p} kind={i===0?'primary':'secondary'} onClick={()=>go(p)}>{p}</Button>)}</div></Panel>
  </>
  if(page==='Store applications')return <Panel title="Application review queue" description="Review business details, sample documents, and current application status.">
    <Grid label="Store applications" heads={['Application','Location','Submitted','Status','Actions']} rows={s.applications.map(a=>entry(a.id,a.status,`${a.name} ${a.area}`,<><b>{a.name}</b><p>{a.id}</p></>,a.area,a.submitted,<Status value={a.status}/>,<Open label={a.id} text="Review" action={()=>show({title:`${a.id} · ${a.name}`,body:<div className="space-y-4">
      <Facts pairs={[['Applicant',a.contact],['Location',a.area],['Status',a.status],['Submitted',a.submitted],['Sample documents',a.documents.join(', ')||'None provided'],['Latest decision note',a.note??'—']]}/>
      {closed(a)?a.status==='Approved'&&<Button onClick={()=>go('Stores')}>View active store directory</Button>:<div className={row}><Button kind="primary" onClick={()=>decision(a,'Approved')}>Approve</Button><Button onClick={()=>decision(a,'Information requested')}>Request information</Button><Button kind="danger" onClick={()=>decision(a,'Rejected')}>Reject</Button></div>}
    </div>})}/>))}/>
  </Panel>
  if(page==='Stores'||page==='Subscriptions'){
    const sub=page==='Subscriptions'
    return <Panel title={sub?'Store subscriptions':'Store directory'} description={sub?'Assign plans and manage demo subscription states. Billing is not connected.':'Approved applications become active stores in this directory.'}>
      <Grid label={page} heads={['Store','Location','Plan',sub?'Subscription':'Store status','Actions']} rows={s.stores.map(x=>{
        const status=sub?x.subscription:x.status
        return entry(x.id,status,`${x.name} ${x.area} ${planLabel(x.plan)}`,<><b>{x.name}</b><p>{x.id}</p></>,x.area,planLabel(x.plan),<Status value={status}/>,<Open label={x.id} text={sub?'Edit':'Open'} action={()=>sub?updateSubscription(x):show({title:x.name,body:<div className="space-y-3"><Facts pairs={[['Store ID',x.id],['Location',x.area],['Status',x.status],['Activated',x.activated],['Application',x.application??'Seeded demo store'],['Plan',planLabel(x.plan)]]}/><div className={row}><Button onClick={()=>updateSubscription(x)}>Edit subscription</Button><Button kind={x.status==='Active'?'danger':'secondary'} onClick={()=>suspend(x.id,x.name,x.status==='Suspended',true)}>{x.status==='Active'?'Suspend store':'Restore store'}</Button></div></div>})}/>)
      })}/>
    </Panel>
  }
  if(page==='Customers'||page==='Delivery partners'||page==='Suppliers'){
    const directory=page==='Customers'?customers.map(c=>({...c,detail:'Demo customer account'})):page==='Delivery partners'?
      [{id:partner.id,name:partner.name,detail:partner.vehicle}]:suppliers.map(x=>({id:x.id,name:s.profiles[x.id]?.name??x.name,detail:s.profiles[x.id]?.area??x.place}))
    return <Panel title={page} description="Review demo directory records and record account status changes.">
      <Grid label={page} heads={['Name','Reference','Details','Status','Actions']} rows={directory.map(x=>{
        const suspended=s.suspended.includes(x.id),verification=s.partnerReview[x.id]??(driver.kyc==='verified'?'Verified':driver.kyc==='in-review'?'In review':'Not submitted')
        const status=suspended?'Suspended':page==='Delivery partners'?verification:'Active'
        return entry(x.id,status,`${x.name} ${x.detail}`,x.name,x.id,x.detail,<Status value={status}/>,<Open label={x.id} action={()=>show({title:x.name,body:<div className="space-y-3"><Facts pairs={[['Account',x.id],['Details',x.detail],['Status',status]]}/>
          {page==='Suppliers'&&s.profiles[x.id]?.docs.map(d=><div className={row} key={d.id}><span className="text-sm">{d.name} · {d.reference}</span><Status value={d.status}/>{d.status==='Pending review'&&<Button onClick={()=>show({title:`Review ${d.name}`,fields:[field('status','Document decision',{choices:['Verified','Rejected']}),note()],submit:'Confirm document decision',save:v=>change(`${v.status} supplier document`,d.id,v.note,st=>({...st,profiles:{...st.profiles,[x.id]:{...st.profiles[x.id],docs:st.profiles[x.id].docs.map(doc=>doc.id===d.id?{...doc,status:v.status as 'Verified'|'Rejected'}:doc)}}}))})}>Review</Button>}</div>)}
          <div className={row}>{page==='Delivery partners'&&!suspended&&<Button onClick={()=>show({
            title:'Review partner verification',message:'Record the sandbox review outcome only.',fields:[field('status','Decision',{choices:['Verified','Rejected']}),note()],submit:'Confirm review',
            save:v=>change(`${v.status} delivery partner`,x.id,v.note,d=>({...d,partnerReview:{...d.partnerReview,[x.id]:v.status as 'Verified'|'Rejected'}})),
          })}>Review verification</Button>}<Button kind={suspended?'secondary':'danger'} onClick={()=>suspend(x.id,x.name,suspended)}>{suspended?'Restore account':'Suspend account'}</Button></div>
        </div>})}/>)
      })}/>
    </Panel>
  }
  if(page==='Catalogue moderation')return <Panel title="Supplier catalogue moderation" description="Review submitted sample listings. Approval or rejection appears in the supplier’s catalogue.">
    <Grid label="Catalogue moderation" heads={['Item','Supplier','Category','Status','Actions']} rows={s.listings.filter(l=>l.status!=='Draft').map(l=>{
      const supplier=s.profiles[l.supplier]?.name??suppliers.find(x=>x.id===l.supplier)?.name??l.supplier
      return entry(l.id,l.status,`${l.sku} ${l.name} ${supplier} ${l.category}`,<><b>{l.name}</b><p>{l.sku}</p></>,supplier,l.category,<Status value={l.status}/>,<Open label={l.id} text="Review" action={()=>show({title:l.name,body:<div className="space-y-3"><Facts pairs={[['SKU',l.sku],['Supplier',supplier],['Sample rate',money(l.rate)],['Pack',l.pack],['Status',l.status],['Review reason',l.reason??'—']]}/>
        {l.status==='Pending review'&&<div className={row}>{(['Listed','Rejected'] as const).map(status=><Button key={status} kind={status==='Listed'?'primary':'danger'} onClick={()=>show({title:status==='Listed'?'Approve catalogue item?':'Reject catalogue item?',message:`The supplier will see this decision for ${l.name}.`,fields:[note()],submit:status==='Listed'?'Confirm approval':'Confirm rejection',danger:status==='Rejected',save:v=>change(status==='Listed'?'Approved catalogue item':'Rejected catalogue item',l.id,v.note,d=>({...d,listings:d.listings.map(x=>x.id===l.id?{...x,status,reason:v.note}:x)}))})}>{status==='Listed'?'Approve':'Reject'}</Button>)}</div>}
      </div>})}/>)
    })}/>
  </Panel>
  if(page==='Orders')return <Panel title="Marketplace orders" description="Inspect sample order progress and open a related dispute.">
    <Grid label="Orders" heads={['Order','Placed','Quantity','Sample total','Status','Actions']} rows={orders.map(o=>{
      const status=o.flow?phases[o.flow.phase][0]:'Sample order'
      return entry(o.id,status,o.flow?.customer??'',o.id,timestamp(o.at),quantity(o),money(o.total),<Status value={status}/>,<Open label={o.id} action={()=>show({title:o.id,body:<div className="space-y-3"><Facts pairs={[['Status',status],['Quantity',quantity(o)],['Sample total',money(o.total)],['Customer',o.flow?.customer??'Demo customer'],['Disputes',s.disputes.filter(d=>d.ref===o.id).length]]}/><Button onClick={()=>go('Disputes')}>Open disputes queue</Button></div>})}/>)
    })}/>
  </Panel>
  if(page==='Disputes'||page==='Support'){
    const group=page==='Disputes'?'disputes':'support'
    return <Panel title={group==='disputes'?'Order disputes':'Support tickets'} description="Track review progress and record the outcome. No notifications or refunds are sent." action={<Button kind="primary" onClick={()=>addCase(group)}>{group==='disputes'?'Open dispute':'Create ticket'}</Button>}>
      <Grid label={page} heads={['Case','Related record','Updated','Status','Actions']} rows={s[group].map(c=>entry(c.id,c.status,`${c.label} ${c.ref} ${c.note}`,<><b>{c.label}</b><p>{c.id}</p></>,c.ref,c.updated,<Status value={c.status}/>,<Open label={c.id} action={()=>caseDetail(c,group)}/>))}/>
    </Panel>
  }
  if(page==='Plans')return <Panel title="Plan catalogue" description="Blueprint tiers are shown without configured pricing or quotas." action={<Button onClick={()=>go('Subscriptions')}>Manage subscriptions</Button>}>
    <Grid label="Plans" heads={['Tier','Description','Pricing','Actions']} rows={plans.map(p=>entry(p.name,'Unconfigured',`${p.description} ${p.features.join(' ')}`,p.name,p.description,<Status value="Unconfigured"/>,<Open label={p.name} action={()=>show({title:p.name,body:<Facts pairs={[['Features',p.features.join(' · ')],['Price','Not configured'],['Limits','Not configured'],['Renewal policy','Not configured']]}/>})}/>))}/>
  </Panel>
  if(page==='Commissions')return <Panel title="Store commission records" description="Rates and effective dates are illustrative. They do not calculate charges or amend settlements.">
    <Grid label="Commissions" heads={['Store','Sample rate','Effective','Status','Actions']} rows={s.stores.map(x=>{
      const c=s.commissions.find(v=>v.store===x.id),status=c?'Illustrative':'Not configured'
      return entry(x.id,status,x.name,x.name,c?`${c.rate}%`:'—',c?.effective??'—',<Status value={status}/>,<Open label={x.id} text="Edit" action={()=>show({title:`Commission · ${x.name}`,fields:[field('rate','Illustrative rate (%)',{type:'number',min:0,max:100,step:'.01',initial:c?.rate}),dateField('effective','Sample effective date',c?.effective??day()),note('Sandbox note',false,c?.note)],submit:'Save sample commission',save:v=>change('Updated sample commission',x.id,v.note,d=>({...d,commissions:[{store:x.id,rate:round(Number(v.rate)),effective:v.effective,note:v.note},...d.commissions.filter(y=>y.store!==x.id)]}))})}/>)
    })}/>
  </Panel>
  if(page==='Settlements')return <>
    <Panel title="Marketplace settlements" description="Illustrative statement values only. Recording settlement does not move funds.">
      <Grid label="Marketplace settlements" heads={['Reference','Payee','Period','Sample net','Status','Actions']} rows={s.settlements.map(z=>entry(z.id,z.status,`${z.payee} ${z.period}`,z.id,z.payee,z.period,money(netSettlement(z)),<Status value={z.status}/>,<Open label={z.id} action={()=>show({title:z.id,body:<div className="space-y-3"><Facts pairs={[['Gross value',money(z.gross)],['Refunds',money(z.refunds)],['Sample fees',money(z.fees)],['Sample commission',money(z.commission)],['Delivery adjustment',money(z.delivery)],['Net demo amount',money(netSettlement(z))],['Status',z.status],['Recorded on',z.settled??'—']]}/>
        {z.status==='Pending'&&<Button kind="primary" onClick={()=>show({title:'Confirm demo settlement?',message:`Record ${money(netSettlement(z))} for ${z.payee}. No funds will move.`,fields:[note('Settlement note')],submit:'Confirm settlement',save:v=>change('Recorded marketplace settlement',z.id,v.note,d=>({...d,settlements:d.settlements.map(x=>x.id===z.id?{...x,status:'Settled',settled:day()}:x)}))})}>Record settlement</Button>}
      </div>})}/>))}/>
    </Panel>
    <Panel title="Supplier invoice settlements" description="Only invoices matched to a posted store receipt can be marked settled.">
      <Grid label="Supplier invoice settlements" heads={['Invoice','Purchase order','Amount','Status','Actions']} rows={s.invoices.map(i=>{
        const status=invoiceStatus(i,operations)
        return entry(i.id,status,`${i.ref} ${i.order}`,i.ref,i.order,money(i.amount),<Status value={status}/>,<Open label={i.ref} action={()=>show({title:`Invoice ${i.ref}`,body:<div className="space-y-3"><Facts pairs={[['Purchase order',i.order],['Sample amount',money(i.amount)],['Status',status],['Settled on',i.settled??'—']]}/>
          {status==='Ready for settlement'&&<Button kind="primary" onClick={()=>show({title:'Confirm supplier settlement?',message:'Record a demo payment status. No funds will move.',fields:[note('Settlement note')],submit:'Confirm settlement',save:v=>change('Recorded supplier settlement',i.ref,v.note,d=>({...d,invoices:d.invoices.map(x=>x.id===i.id?{...x,settled:day()}:x)}))})}>Record settlement</Button>}
        </div>})}/>)
      })}/>
    </Panel></>
  if(page==='Promotions'){
    const edit=(p?:Promotion)=>show({title:p?'Edit promotion':'Create promotion',message:'A local scheduling record only. No storefront pricing or advertising changes.',fields:[field('label','Promotion name',{initial:p?.label}),field('audience','Demo audience',{initial:p?.audience}),dateField('from','Starts on',p?.from??day()),dateField('to','Ends on',p?.to??day(2)),field('status','Status',{choices:['Draft','Published','Paused'],initial:p?.status})],submit:'Save promotion',save:v=>{
      if(v.to<v.from)return 'The end date must be on or after the start date.'
      const promotion:Promotion={id:p?.id??id('PRM'),label:v.label,audience:v.audience,from:v.from,to:v.to,status:v.status as Promotion['status']}
      change('Saved demo promotion',promotion.id,`${v.label} · ${v.status}`,d=>({...d,promotions:[promotion,...d.promotions.filter(x=>x.id!==promotion.id)]}))
    }})
    return <Panel title="Promotion calendar" description="Plan sample campaigns and their publication status." action={<Button kind="primary" onClick={()=>edit()}>Create promotion</Button>}>
      <Grid label="Promotions" heads={['Promotion','Audience','Window','Status','Actions']} rows={s.promotions.map(p=>entry(p.id,p.status,`${p.label} ${p.audience}`,p.label,p.audience,`${p.from} to ${p.to}`,<Status value={p.status}/>,<Open label={p.id} text="Edit" action={()=>edit(p)}/>))}/>
    </Panel>
  }
  if(page==='Audit log')return <Panel title="Session audit log" description="Read-only history of supplier, store purchasing, and platform actions in this demo. Filter by actor.">
    <Grid label="Audit log" empty="No audit events yet" heads={['Time','Actor','Action','Target','Note']} rows={s.audit.map(a=>entry(a.id,a.actor,`${a.action} ${a.target} ${a.note}`,timestamp(a.at),a.actor,a.action,a.target,a.note))}/>
  </Panel>
  return <Panel title="Platform preferences" description="Preferences apply to this demo console only." action={<Button kind="primary" onClick={()=>show({title:'Edit platform preferences',fields:[field('label','Workspace label',{initial:s.settings.label}),field('email','Demo support email',{type:'email',initial:s.settings.email}),field('review','Review reminder',{choices:['On','Off'],initial:s.settings.review?'On':'Off'})],submit:'Save preferences',save:v=>change('Updated platform settings','Platform',v.label,d=>({...d,settings:{label:v.label,email:v.email,review:v.review==='On'}}))})}>Edit settings</Button>}>
    <Facts pairs={[['Workspace label',s.settings.label],['Demo support email',s.settings.email],['Review reminder',s.settings.review?'On':'Off'],['Persistence','Current browser session only']]}/>
    {s.settings.review&&<Notice tone="info">{count} store {count===1?'application needs':'applications need'} review or information.</Notice>}
  </Panel>
}
