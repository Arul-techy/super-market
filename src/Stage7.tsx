import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Button, Card, Dropdown, NavAction, Page, Sidebar, Skeleton, Toast, inset, totalCard } from './UI'
import { Blank, Chip, FIcon, Notice } from './FulfilmentUI'
import { H, PortalDialog, copy, row, type DialogModel } from './PortalUI'
import { supplierAccountId, withAudit, type PortalState } from './portal-data'
import type { Data, Order } from './operations-data'
import type { PortalRole } from './setup-data'
import type { Driver, MarketOrder } from './fulfilment-data'
import SupplierPortal from './SupplierPortal'
import PlatformAdmin from './PlatformAdmin'

const supplierMenu=[
  ['Trade workspace',[['Dashboard','grid'],['Profile & documents','user'],['Catalogue','box'],['Price lists','money'],['Quotations','orders']]],
  ['Order management',[['Purchase orders','orders'],['Fulfilment','truck']]],
  ['Accounts',[['Invoices','orders'],['Statements','money'],['Payment status','check']]],
] as const
const adminMenu=[
  ['Platform workspace',[['Overview','grid'],['Store applications','orders'],['Stores','store'],['Customers','user'],['Delivery partners','truck'],['Suppliers','box']]],
  ['Marketplace',[['Catalogue moderation','box'],['Orders','orders'],['Disputes','alert'],['Promotions','tag']]],
  ['Commercial',[['Plans','box'],['Subscriptions','orders'],['Commissions','money'],['Settlements','money']]],
  ['Administration',[['Support','help'],['Audit log','orders'],['Settings','settings']]],
] as const
export type SupplierPage=typeof supplierMenu[number][1][number][0]
export type AdminPage=typeof adminMenu[number][1][number][0]
type Patch=Partial<Pick<Order,'supplierUpdate'|'supplierInvoice'|'due'>>
type Props={role:PortalRole;signOut:()=>void;state:PortalState;update:Dispatch<SetStateAction<PortalState>>;operations:Data;updateOrder:(id:string,patch:Patch)=>void;customers:{id:string;name:string}[];orders:MarketOrder[];driver:Driver}
export type PortalActions={
  state:PortalState;operations:Data;show:(dialog:DialogModel)=>void;
  change:(action:string,target:string,note:string,update:(s:PortalState)=>PortalState)=>void
}
export default function Stage7({role,signOut,state,update,operations,updateOrder,customers,orders,driver}:Props) {
  const supplier=role==='Supplier'
  const menu=supplier?supplierMenu:adminMenu
  const views:string[]=menu.flatMap(([,items])=>items.map(([view])=>view))
  const [page,setPage]=useState<string>(supplier?'Dashboard':'Overview')
  const [scenario,setScenario]=useState(0),[dialog,show]=useState<DialogModel|null>(null),[toast,setToast]=useState('')
  const heading=useRef<HTMLHeadingElement>(null)
  const go=(next:string)=>{setPage(next);setScenario(0);show(null);window.scrollTo(0,0);requestAnimationFrame(()=>heading.current?.focus())}
  useEffect(()=>{if(scenario!==1)return;const timer=setTimeout(()=>setScenario(0),1200);return ()=>clearTimeout(timer)},[scenario])
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3200);return ()=>clearTimeout(timer)},[toast])
  const change:PortalActions['change']=(action,target,note,apply)=>{
    update(s=>role==='Supplier'&&s.suspended.includes(supplierAccountId)?s:withAudit(apply(s),role,action,target,note))
    setToast(`${action} · ${target}`)
  }
  const actions={state,operations,show,change}
  const profile=state.profiles[supplierAccountId]
  const permitted=menu.some(([,items])=>items.some(([view])=>view===page))
  const suspended=supplier&&state.suspended.includes(supplierAccountId)
  return <Page lang="en" className="mx-auto grid min-h-dvh max-w-[1600px] items-start gap-5 px-4 py-4 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-6">
    <aside aria-label={`${role} workspace`} className="min-w-0 lg:sticky lg:top-6">
      <Card instant className="space-y-3 p-3 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
        <div className={`${inset} flex items-center gap-2.5 p-3`}><FIcon name={supplier?'box':'store'} size={23}/><div><p className="text-sm font-extrabold text-navy">Marudham Market</p><p className="text-sm text-copy">{supplier?'Supplier Portal':'Platform Admin'}</p></div></div>
        {!suspended&&<><div className="lg:hidden"><Dropdown label={`${role} navigation`} options={views} selected={views.indexOf(page)} onChange={i=>go(views[i])}/></div>
          <div className="hidden lg:block"><Sidebar label={`${role} navigation`} active={page}>{menu.map(([group,items])=><div key={group}><p className="mb-1 px-2 text-sm font-bold text-copy">{group}</p>{items.map(([view,icon])=><NavAction key={view} active={page===view} onClick={()=>go(view)}><FIcon name={icon} size={17}/>{view}</NavAction>)}</div>)}</Sidebar></div></>}
        <Button className="w-full" onClick={signOut}><FIcon name="logout" size={17}/>Sign out</Button>
      </Card>
    </aside>
    <section className="min-w-0 space-y-4" aria-label={`${role} content`}>
      <Card index={0} className={`${totalCard} min-w-0 p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-2"><p className="break-words text-sm font-bold text-indigo-100">{supplier?profile.name:`${state.settings.label} · Platform operations`}</p>
            <h1 ref={heading} tabIndex={-1} className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl">{page}</h1>
            <p className="text-sm text-indigo-100">{supplier?`${supplierAccountId} · ${profile.area}`:'Onboarding, marketplace operations, and commercial controls'}</p></div>
          <Chip icon="info">Session-only demo</Chip>
        </div>
      </Card>
      {suspended||!permitted||scenario===3?<Card className="space-y-3 p-4"><H>Permission denied</H><Notice>{suspended?'This demo supplier account is suspended. Its records are not available until a platform admin restores access.':'This view is not available to the current demo role.'}</Notice>{!suspended&&<Button onClick={()=>go(supplier?'Dashboard':'Overview')}>Return to {supplier?'dashboard':'overview'}</Button>}</Card>:
        scenario===1?<Card className="space-y-3 p-4" role="status"><p className={copy}>Loading {page.toLowerCase()}…</p><Skeleton className="h-32"/></Card>:
        scenario===2?<Card className="space-y-3 p-4"><H>Could not load this view</H><Notice>This is a simulated error. Your demo records weren’t changed.</Notice><Button kind="primary" onClick={()=>setScenario(1)}>Retry</Button></Card>:
        scenario===4?<Card className="p-4"><Blank title="No records to display" text="This preview leaves your demo records unchanged." action={<Button onClick={()=>setScenario(0)}>Return to demo</Button>}/></Card>:
        supplier?<SupplierPortal key={page} page={page as SupplierPage} go={go} {...actions} updateOrder={updateOrder}/>:
          <PlatformAdmin key={page} page={page as AdminPage} go={go} {...actions} customers={customers} orders={orders} driver={driver}/>}
      {!suspended&&<div className={`${row} justify-between border-t border-outline/40 pt-3`}><p className={copy}>Mock records only. Reloading resets all changes.</p><Dropdown label="Preview demo states" options={['Live demo','Loading','Error','Permission denied','Empty']} selected={scenario} onChange={setScenario}/></div>}
    </section>
    <PortalDialog model={dialog} close={()=>show(null)}/><Toast message={toast} icon={<FIcon name="check" size={16}/>} className="bottom-4"/>
  </Page>
}
