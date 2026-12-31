import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button, Card, Dropdown, Input, Modal, Page, Segments, Textarea, Toggle, inset, softTile } from './UI'
import { money, storeData } from './customer-data'
import { activeJob, distance, earnings, partner, pickupCode, remaining, timerText, timestamp, type Driver, type MarketOrder, type Send } from './fulfilment-data'
import { Blank, Chip, Field, FIcon, Notice, Panel, PhaseChip, PhoneAction, Timeline, useClock, useOffline } from './FulfilmentUI'

type Props={orders:MarketOrder[];send:Send;driver:Driver;setDriver:(d:Driver)=>void;roleOptions:string[];selectRole:(r:number)=>void;ta:boolean;toggleLanguage:()=>void;signOut:()=>void;review?:'Verified'|'Rejected';resetReview:()=>void;sendSupport:(ref:string,title:string,note:string)=>string}
type Tab='jobs'|'history'|'account'
const dates=(orders:MarketOrder[])=>[...orders].sort((a,b)=>(b.flow?.events.at(-1)?.at??b.at)-(a.flow?.events.at(-1)?.at??a.at))
const pickupAddresses=['24, South Usman Road, T. Nagar','18, Luz Church Road, Mylapore','46, Arya Gowda Road, West Mambalam']

function RouteMap({toDrop=false}:{toDrop?:boolean}) {
  return <figure className={`${inset} overflow-hidden`}>
    <svg role="img" aria-label={toDrop?'Illustrated route from pickup to customer drop-off':'Illustrated route to the pickup store'} viewBox="0 0 360 155" className="block w-full bg-[#dde5ee]">
      <path d="M-5 34H360m-5 89H0M85 0v155M266 0v155M0 83h343M171 0v155M43 0v155m278-155v155" fill="none" stroke="#f4f7fc" strokeWidth="10"/>
      <path d="M-5 34H360m-5 89H0M85 0v155M266 0v155M0 83h343M171 0v155M43 0v155m278-155v155" stroke="#b8c3d4" fill="none"/>
      <path d="M266 0v37l-29 23v73l-24 22" fill="none" stroke="#a7c7de" strokeWidth="12"/>
      <path d="M45 124h82V84h89V48h85" fill="none" stroke="#3730a3" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="45" cy="124" r="9" fill="#3730a3" stroke="#fff" strokeWidth="3"/><path d="M301 27c-8 0-14 5-14 13 0 10 14 19 14 19s14-9 14-19c0-8-6-13-14-13Z" fill="#1e1b4b" stroke="#fff" strokeWidth="2"/><circle cx="301" cy="40" r="4" fill="#fff"/>
    </svg>
    <figcaption className="px-3 py-2 text-sm font-bold text-navy">Route preview · schematic, not live navigation</figcaption>
  </figure>
}
function Stop({icon,title,body}:{icon:string;title:string;body:ReactNode}) {return <div className="flex items-start gap-3"><span className={`${inset} grid size-10 shrink-0 place-items-center rounded-full text-accent-deep`}><FIcon name={icon} size={18}/></span><div className="min-w-0"><p className="font-extrabold text-navy">{title}</p><div className="break-words text-sm text-copy">{body}</div></div></div>}
function ProofForm({o,offline,send,error,setError}:{o:MarketOrder;offline:boolean;send:Send;error:string;setError:(v:string)=>void}) {
  const [method,setMethod]=useState(0),[photo,setPhoto]=useState(''),[reading,setReading]=useState(false),[badImage,setBadImage]=useState(false),[cod,setCod]=useState(false)
  const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();if(offline)return;const code=String(new FormData(e.currentTarget).get('otp')??'');setError(send(o.id,{type:'deliver',otp:method===0?code:undefined,image:method===1?photo:undefined,cod}))}
  return <Panel title="Confirm delivery proof">
    <Segments label="Delivery proof method" labels={['Customer OTP','Photo proof']} selected={method} onChange={i=>{setMethod(i);setError('')}}/>
    <form className="space-y-4" onSubmit={submit}>
      {method===0?<><p className="text-sm text-copy">Ask the customer for the six-digit code from their tracking screen.</p><Field label="Customer delivery OTP"><Input className="h-14 text-lg! tracking-widest" name="otp" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" placeholder="000000" required/></Field></>:<>
        <p className="text-sm text-copy">Use a photo of the packages at the drop point only with permission. Avoid faces and identity documents.</p>
        <Field label="Delivery photo (up to 3 MB)"><Input className="py-2" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>{const file=e.target.files?.[0];setPhoto('');setBadImage(false);if(!file)return;if(file.size>3e6||!/^image\/(jpeg|png|webp)$/.test(file.type)){setError('Choose a JPEG, PNG or WebP photo under 3 MB.');return}setReading(true);setError('');const reader=new FileReader();reader.onload=()=>{setPhoto(String(reader.result));setReading(false)};reader.onerror=()=>{setError('Could not read the photo. Try another image.');setReading(false)};reader.readAsDataURL(file)}}/></Field>
        {photo&&!badImage&&<img src={photo} alt="Delivery photo preview" className="max-h-40 w-full rounded-md object-contain" onError={()=>{setBadImage(true);setError('This photo could not be displayed. Choose another image.')}}/>}</>}
      {o.method===2&&<Toggle checked={cod} onChange={setCod}>Confirm demo cash collection · {money(o.total)}</Toggle>}
      {error&&<Notice>{error}</Notice>}<PhoneAction type="submit" disabled={offline||reading||method===1&&(!photo||badImage)||o.method===2&&!cod}><FIcon name="check"/>Confirm delivery</PhoneAction>
    </form>
  </Panel>
}

export default function DeliveryPartner({orders,send,driver,setDriver,roleOptions,selectRole,ta,toggleLanguage,signOut,review,resetReview,sendSupport}:Props) {
  const [tab,setTab]=useState<Tab>('jobs'),[error,setError]=useState(''),[offlinePreview,setOfflinePreview]=useState(false),[proof,setProof]=useState(false)
  const [modal,setModal]=useState<'fail'|'support'|'signout'|null>(null),[jobDetail,setJobDetail]=useState(''),[reason,setReason]=useState(0),[helpTopic,setHelpTopic]=useState(0)
  const [offerId,setOfferId]=useState('')
  const active=orders.find(activeJob)
  const live=dates(orders.filter(o=>o.flow?.phase==='ready'&&!o.flow.declined))
  const now=useClock(driver.signed&&driver.available&&!!live.length&&!active)
  const liveOffers=live.filter(o=>remaining(o.flow!.offerUntil??0,now)>0)
  const offer=liveOffers.find(o=>o.id===offerId)??liveOffers[0]??live[0]
  const expired=offer?remaining(offer.flow!.offerUntil??0,now)===0:false
  const history=dates(orders.filter(o=>o.flow?.partnerId===partner.id&&!activeJob(o)))
  const complete=history.filter(o=>o.flow?.phase==='delivered')
  const historyRecord=history.find(o=>o.id===jobDetail)
  const offline=useOffline()||offlinePreview
  const scroll=useRef<HTMLDivElement>(null), heading=useRef<HTMLHeadingElement>(null)
  const phase=active?.flow?.phase
  const ready=review==='Verified'||(!review&&driver.kyc==='verified')
  const currentScreen=!driver.signed?'sign-in':tab!=='jobs'?tab:!ready?review??driver.kyc:active?`${phase}-${active.flow!.pickupVerified}-${proof}`:'offers'
  useEffect(()=>{scroll.current?.scrollTo({top:0});heading.current?.focus({preventScroll:true})},[currentScreen])
  const switchTab=(next:Tab)=>{setTab(next);setError('');setJobDetail('')}
  const apply=(o:MarketOrder,command:Parameters<Send>[1])=>{if(offline)return false;const fail=send(o.id,command);setError(fail);return !fail}
  const show=(next:typeof modal)=>{setModal(next);setError('')}
  const cancelReasons=['Customer not reachable','Address not accessible','Customer refused the order','Package damaged in transit']
  const topics=['Pickup problem','Delivery problem','Earnings question','Other']
  const partnerName=ta?'அருண் குமார்':partner.name
  const t=(en:string,tamil:string)=>ta?tamil:en
  const title=!driver.signed?t('Start your shift','பணியைத் தொடங்கு'):tab==='history'?t('Earnings & history','வருமானம் மற்றும் வரலாறு'):tab==='account'?t('Partner account','கூட்டாளர் கணக்கு'):!ready?t('Verify your profile','சுயவிவரத்தைச் சரிபார்'):active?phase==='assigned'?t('Store pickup','கடையில் பெறுதல்'):proof?t('Delivery proof','விநியோகச் சான்று'):t('Route to customer','வாடிக்கையாளருக்கான வழி'):t('Delivery jobs','விநியோகப் பணிகள்')
  const hLabel=ta?'விநியோக கூட்டாளர்':'DELIVERY PARTNER'
  const jobAddress=(o:MarketOrder,drop:boolean)=>drop?`${o.address.line}, ${o.address.area} ${o.address.pin}`:pickupAddresses[o.cart.store]

  return <div className="mx-auto grid min-h-dvh max-w-[494px] place-items-center sm:px-4 sm:py-4">
    <div className="relative flex h-dvh max-h-dvh w-full min-w-0 flex-col overflow-hidden bg-canvas sm:h-[calc(100dvh-32px)] sm:rounded-[40px] sm:border-[8px] sm:border-navy sm:shadow-raised">
      <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:thin]">
        <Page key={currentScreen} className="pb-8">
          <header className="relative isolate overflow-hidden bg-navy px-4 pt-5 pb-5 text-white sm:px-5">
            <svg aria-hidden="true" viewBox="0 0 190 128" className="pointer-events-none absolute -right-2 bottom-0 -z-10 h-full w-44 text-white/25" fill="none"><path d="M20 100h55V70h48V33h42m-15-15 15 15-15 15" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5"/><circle cx="20" cy="100" r="8" stroke="currentColor"/><circle cx="123" cy="33" r="25" stroke="currentColor"/></svg>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p className="flex items-center gap-2 text-sm font-extrabold"><FIcon name="truck" size={19}/>{hLabel}</p><Button kind="ghost" className="bg-white/15 text-white!" onClick={toggleLanguage}><span lang={ta?'en':'ta'}>{ta?'English':'தமிழ்'}</span></Button></div>
            <h1 tabIndex={-1} ref={heading} className="text-2xl font-extrabold leading-normal sm:text-3xl">{title}</h1><p className="mt-2 text-sm text-indigo-100">{driver.signed?`${partnerName} · ${partner.id}`:t('Marudham Market · Demo delivery','மருதம் மார்க்கெட் · மாதிரி விநியோகம்')}</p>
          </header>
          <div className="space-y-4 px-4 pt-4 sm:px-5">
            {offline&&<Notice tone="warn">Offline · Delivery changes are paused. {offlinePreview&&<Button kind="ghost" onClick={()=>setOfflinePreview(false)}>Reconnect</Button>}</Notice>}
            {!driver.signed?<><Card index={0} className="space-y-4 p-4"><span className={`${inset} grid size-14 place-items-center rounded-full text-accent-deep`}><FIcon name="user" size={26}/></span><h2 className="text-lg font-extrabold">Partner sign-in</h2><p className="text-sm text-copy">Use the provided demo profile for this session. No credentials, phone verification or real identity documents are needed.</p><div className={`${inset} p-3 text-sm`}><b>{partnerName}</b><p>{partner.id} · {partner.vehicle}</p></div><PhoneAction disabled={offline} onClick={()=>{setDriver({...driver,signed:true});setTab('jobs')}}>Sign in as demo partner <FIcon name="arrow"/></PhoneAction></Card><div className="flex justify-end"><Dropdown label="Switch role" options={roleOptions} selected={4} onChange={selectRole} align="right"/></div></>
            :tab==='account'?<>
              <Panel title="Shift settings">{ready&&!offline?<Toggle checked={driver.available} onChange={value=>setDriver({...driver,available:value})}>{driver.available?'Available for offers':'Not available for offers'}</Toggle>:<p className="text-sm text-copy">Availability can be changed once verification is complete and you’re online.</p>}<div><Chip icon="shield" tone={ready?'good':review==='Rejected'?'error':'warn'}>{ready?'Demo KYC verified':review==='Rejected'?'KYC rejected':driver.kyc==='in-review'?'KYC in review':'KYC not submitted'}</Chip></div>{!ready&&<Button onClick={()=>switchTab('jobs')}>Open KYC verification</Button>}<Toggle checked={offlinePreview} onChange={setOfflinePreview}>Preview offline mode</Toggle></Panel>
              <Panel title="Support" index={1}><p className="text-sm text-copy">Send a demo support request about a pickup, delivery or earnings. For a live issue, no support team is contacted.</p>{driver.ticket&&<Notice tone="info">{driver.ticket}</Notice>}<Button onClick={()=>show('support')}><FIcon name="help"/>Contact support</Button></Panel>
              <Panel title="Workspace" index={2}><div className="flex flex-wrap gap-2"><Dropdown label="Switch role" options={roleOptions} selected={4} onChange={selectRole}/><Button kind="danger" onClick={()=>show('signout')}>Sign out</Button></div></Panel>
            </>:tab==='history'?<>
              <Card index={0} className="grid grid-cols-2 gap-3 p-4"><div><p className="text-sm font-bold text-copy">Demo earnings</p><p className="mt-1 text-2xl font-extrabold tabular-nums">{money(complete.reduce((n,o)=>n+earnings(o),0))}</p></div><div><p className="text-sm font-bold text-copy">Completed jobs</p><p className="mt-1 text-2xl font-extrabold tabular-nums">{complete.length}</p></div><p className="col-span-2 text-sm text-copy">Earnings are recorded after confirmed delivery. No payouts are made.</p></Card>
              <Panel title="Job history" index={1}>{history.length?history.map(o=><div key={o.id} className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3 text-sm`}><div><b>{o.id} · {o.address.area}</b><p>{timestamp(o.flow!.events.at(-1)!.at)}</p><PhaseChip phase={o.flow!.phase}/></div><div className="grid justify-items-end gap-1"><b>{money(o.flow?.phase==='delivered'?earnings(o):0)}</b><Button onClick={()=>setJobDetail(o.id)} aria-label={`View history for ${o.id}`}>View</Button></div></div>):<Blank title="No finished jobs yet" text="Completed and failed jobs will appear here." icon="orders"/>}</Panel>
              {historyRecord&&<Panel title={`${historyRecord.id} · Timeline`} index={2}><Timeline flow={historyRecord.flow!}/></Panel>}
            </>:!ready?<>
              <Panel title="Demo KYC checklist"><div className="space-y-3"><Stop icon="shield" title="Identity" body={`${partnerName} · Sample partner record`}/><Stop icon="truck" title="Vehicle and licence" body={partner.vehicle}/><Stop icon="money" title="Payout details" body="Sample settlement account · no real transfers"/></div><p className="text-sm text-copy">Review the sample checklist. Do not upload personal documents to the demo.</p>{review==='Rejected'?<><Notice>Platform Admin rejected this sample review. Resubmit the checklist for another review.</Notice><PhoneAction disabled={offline} onClick={()=>{resetReview();setDriver({...driver,kyc:'in-review',available:false})}}>Resubmit sample KYC</PhoneAction></>:driver.kyc==='in-review'?<><Chip tone="warn">KYC review pending</Chip><p className="text-sm text-copy">Review this record in Platform Admin → Delivery partners, or simulate approval here.</p><PhoneAction disabled={offline} onClick={()=>setDriver({...driver,kyc:'verified'})}>Simulate approval <FIcon name="check"/></PhoneAction></>:<PhoneAction disabled={offline} onClick={()=>setDriver({...driver,kyc:'in-review'})}>Submit sample KYC <FIcon name="arrow"/></PhoneAction>}</Panel>
            </>:active&&phase==='assigned'?<>
              <Panel title={`Pickup · ${active.id}`}><PhaseChip phase={phase}/><Stop icon="store" title={storeData[active.cart.store].name[ta?1:0]} body={jobAddress(active,false)}/><Stop icon="box" title={`${active.flow!.packages} ${active.flow!.packages===1?'sealed package':'sealed packages'}`} body="Ask the store team for the pickup code."/><RouteMap/></Panel>
              {active.flow!.pickupVerified?<Panel title="Waiting for store handover" index={1}><Notice tone="info">Pickup code and package count match. The store must verify partner ID {partner.id} and dispatch the order before you leave.</Notice></Panel>:
              <Panel title="Verify pickup" index={1}><PickupForm key={active.id} o={active} offline={offline} error={error} apply={apply}/></Panel>}
              <details className={`${softTile} px-4 py-2`}><summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md text-sm font-bold"><FIcon name="clock" size={17}/>Job timeline</summary><Timeline flow={active.flow!}/></details>
            </>:active&&phase==='dispatched'?<>
              <Panel title={`${active.id} · Drop-off`}><PhaseChip phase={phase}/><Stop icon="pin" title={active.address.label} body={jobAddress(active,true)}/><Stop icon="orders" title="Delivery instructions" body="Use the main entrance. Call on arrival and verify the order before leaving packages."/><RouteMap toDrop/></Panel>
              {proof?<ProofForm key={active.id} o={active} offline={offline} send={(id,a)=>{const result=send(id,a);if(!result){setProof(false);switchTab('history');setJobDetail(id)}return result}} error={error} setError={setError}/>:<PhoneAction disabled={offline} onClick={()=>{setProof(true);setError('')}}>Arrived at drop-off <FIcon name="arrow"/></PhoneAction>}
              <div className="flex flex-wrap items-center justify-between gap-2"><Button kind="danger" disabled={offline} onClick={()=>show('fail')}>Report failed delivery</Button><Button kind="ghost" onClick={()=>show('support')}><FIcon name="help" size={17}/>Support</Button></div>
              <details className={`${softTile} px-4 py-2`}><summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md text-sm font-bold"><FIcon name="clock" size={17}/>Job timeline</summary><Timeline flow={active.flow!}/></details>
            </>:<>
              <Card index={0} className="flex flex-wrap items-center justify-between gap-2 p-3">{offline?<p className="text-sm text-copy">Reconnect to change availability.</p>:<Toggle checked={driver.available} onChange={available=>{setDriver({...driver,available});setError('')}}>{driver.available?'Available for jobs':'Go available for jobs'}</Toggle>}<Chip tone={driver.available?'good':'warn'}>{driver.available?'On shift':'Off shift'}</Chip></Card>
              {error&&<Notice>{error}</Notice>}
              {!driver.available?<Panel title="Your shift is paused" index={1}><Blank title="You’re not accepting jobs" text="Turn on availability to see orders ready for pickup." icon="truck"/></Panel>
              :!offer?<Panel title="Job offers" index={1}><Blank title="No offers right now" text="Orders appear here after the store marks them ready for pickup." icon="truck"/></Panel>
              :<Panel title="Delivery offer" index={1}>
                {liveOffers.length>1&&<Dropdown label="Choose ready delivery offer" options={liveOffers.map(o=>`${o.id} · ${storeData[o.cart.store].name[ta?1:0]}`)} selected={Math.max(0,liveOffers.findIndex(o=>o.id===offer.id))} onChange={i=>setOfferId(liveOffers[i].id)}/>}
                <div className="flex flex-wrap justify-between gap-2"><b>{offer.id}</b><Chip tone={expired?'error':'warn'} icon="clock">{expired?'Offer expired':`${timerText(remaining(offer.flow!.offerUntil??0,now))} remaining`}</Chip></div>
                <Stop icon="store" title={storeData[offer.cart.store].name[ta?1:0]} body={pickupAddresses[offer.cart.store]}/><Stop icon="pin" title="Drop area" body={offer.address.area}/>
                <div className={`${inset} grid grid-cols-2 gap-3 p-3 text-sm`}><div><p>Trip distance</p><b className="text-xl">{distance(offer)} km</b></div><div><p>Est. earnings</p><b className="text-xl">{money(earnings(offer))}</b></div></div>
                {expired?<Notice tone="warn">Ask the store to reissue this offer. You can’t accept it after the deadline.</Notice>:<><PhoneAction disabled={offline} onClick={()=>{setProof(false);apply(offer,{type:'acceptJob'})}}>Accept delivery <FIcon name="arrow"/></PhoneAction><Button kind="ghost" disabled={offline} onClick={()=>apply(offer,{type:'declineJob'})} className="w-full">Decline offer</Button></>}
              </Panel>}
            </>}
          </div>
        </Page>
      </div>
      {driver.signed&&<nav aria-label="Delivery partner navigation" className={`${softTile} z-10 m-2 grid shrink-0 grid-cols-3 gap-1 p-1 pb-[max(.25rem,env(safe-area-inset-bottom))]`}>
        {([['jobs','truck',t('Jobs','பணிகள்')],['history','money',t('Earnings','வருமானம்')],['account','user',t('Account','கணக்கு')]] as const).map(([v,icon,label])=><Button key={v} kind="ghost" aria-current={tab===v?'page':undefined} onClick={()=>switchTab(v)} className={`min-w-0 flex-col gap-1 px-1! py-1.5 leading-normal [overflow-wrap:anywhere] ${tab===v?`${inset} text-accent-deep!`:'text-navy!'}`}><FIcon name={icon} size={18}/><span className="min-w-0">{label}</span></Button>)}
      </nav>}
    </div>
    <Modal open={!!modal} onClose={()=>show(null)} title={modal==='fail'?'Report failed delivery':modal==='support'?'Contact support':'Sign out of this shift?'}>
      {modal==='fail'&&active?<form className="space-y-4" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget),note=String(data.get('note')??'').trim();if(apply(active,{type:'fail',reason:`${cancelReasons[reason]}${note?` · ${note}`:''}`})){const id=active.id;show(null);switchTab('history');setJobDetail(id)}}}>
        <p className="text-sm text-copy">This closes the job without delivery confirmation or earnings. Keep the packages and contact the store for return instructions.</p><Dropdown label="Failed delivery reason" options={cancelReasons} selected={reason} onChange={setReason}/><Field label="Short note (optional)"><Textarea className="py-2" name="note" maxLength={160}/></Field>{error&&<Notice>{error}</Notice>}<PhoneAction type="submit" disabled={offline}>Confirm failed delivery</PhoneAction>
      </form>:modal==='support'?<form className="space-y-4" onSubmit={e=>{e.preventDefault();if(offline)return;const note=String(new FormData(e.currentTarget).get('note')).trim();if(!note){setError('Add a short note for support.');return}const ticket=sendSupport(active?.id??partner.id,`Delivery: ${topics[helpTopic]}`,note);setDriver({...driver,ticket:`Demo request saved · ${ticket}`});show(null);switchTab('account')}}><p className="text-sm text-copy">This saves a request in the Platform Admin demo support queue. No external message is sent.</p><Dropdown label="Support topic" options={topics} selected={helpTopic} onChange={setHelpTopic}/><Field label="What happened?"><Textarea name="note" className="py-2" required maxLength={200}/></Field>{error&&<Notice>{error}</Notice>}<PhoneAction type="submit" disabled={offline}>Save support request</PhoneAction></form>:modal==='signout'?<><p className="text-sm text-copy">Signing out pauses new offers. Any active order remains assigned until you sign back in.</p><div className="flex flex-wrap gap-2"><Button onClick={()=>show(null)}>Stay signed in</Button><Button kind="danger" onClick={signOut}>Confirm sign-out</Button></div></>:null}
    </Modal>
  </div>
}

function PickupForm({o,offline,error,apply}:{o:MarketOrder;offline:boolean;error:string;apply:(o:MarketOrder,a:Parameters<Send>[1])=>boolean}) {
  const [code,setCode]=useState(''),[packages,setPackages]=useState(1)
  return <form className="space-y-4" onSubmit={e=>{e.preventDefault();apply(o,{type:'verify',code,packages})}}>
    <Button onClick={()=>setCode(pickupCode(o))} disabled={offline}><FIcon name="scan"/>Simulate QR scan</Button>
    <Field label="Pickup order code"><Input className="h-14 text-base!" value={code} onChange={e=>setCode(e.target.value)} placeholder="PU-1041" autoCapitalize="characters" maxLength={22} required/></Field>
    <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">Packages received</b><div className={`${inset} flex items-center gap-2 p-1`}><Button roundButton aria-label="Decrease package count" disabled={offline||packages<=1} onClick={()=>setPackages(packages-1)}>−</Button><span className="min-w-5 text-center font-extrabold tabular-nums">{packages}</span><Button roundButton aria-label="Increase package count" disabled={offline||packages>=20} onClick={()=>setPackages(packages+1)}>+</Button></div></div>
    {error&&<Notice>{error}</Notice>}<PhoneAction type="submit" disabled={offline}><FIcon name="shield"/>Verify code and packages</PhoneAction>
  </form>
}
