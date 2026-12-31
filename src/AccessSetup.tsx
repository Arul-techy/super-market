import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Card, Dropdown, Input, Modal, MotionList, Page, Segments, Skeleton, Toast, Toggle, inset, totalCard } from './UI'
import { Blank, Chip, Field, FIcon, Notice } from './FulfilmentUI'
import { addOns, demoDate, demoRows, downloadSample, invitationRoles, isStoreRole, marketplaceRoles, mayEdit, mockAddress, parseProducts, planAllows, plans, portalRoles, quotas, roles, sampleCsv, setupSteps, type Invite, type LoginRole, type ProductRow, type Role, type SetupState, type Step } from './setup-data'

type Section='access'|'setup'|'plans'|'subscription'
type AccessView='login'|'register'|'otp'|'mfa'|'forgot'|'reset'|'invite'|'expired'
type Props={data:SetupState;update:React.Dispatch<React.SetStateAction<SetupState>>;close:()=>void;launch:(role:Role)=>void;initialSection?:Section}
const areas=['T. Nagar','Mylapore','West Mambalam']
const paymentMethods=['Demo UPI','Demo card','Invoice request']
const billCycles=['Monthly','Annual']
const deck='flex flex-wrap items-center gap-2'
const columns='grid min-w-0 gap-3 sm:grid-cols-2'
const primary='w-full min-h-12 sm:w-auto'
const finishLabel:Partial<Record<Step,string>>={business:'Save business details',location:'Save location',documents:'Save document step',staff:'Mark invitations reviewed',import:'Confirm product import',tax:'Save tax preferences',printer:'Save printer setup',stock:'Save opening stock'}
const descriptions:Record<AccessView,[string,string]> = {
  login:['Sign in to your workspace','Choose a demo role to fill in its credentials, then continue to verification.'],
  register:['Register a supermarket','Create a sample owner account. You can open the setup checklist from the workspace.'],
  otp:['Verify your demo code','No code was sent. Enter the six-digit sample code to continue.'],
  mfa:['Confirm the second factor','This is a separate demo MFA prompt. No authenticator or messaging service is connected.'],
  forgot:['Reset your demo password','Request a simulated reset code for a sample account.'],
  reset:['Choose a demo password','Use a made-up password. This only changes the selected account for this preview session.'],
  invite:['Accept a staff invitation','Enter a demo invite code to preview the assigned staff role.'],
  expired:['Your demo session expired','Sign in again to resume. Your setup progress is still here until you reload.'],
}

function Illustration({local=false}:{local?:boolean}) {
  return <svg aria-hidden="true" viewBox="0 0 440 250" className="block w-full">
    <defs><pattern id={local?'setup-map-grid':'setup-grid'} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0v24" fill="none" stroke="currentColor" strokeOpacity=".16"/></pattern></defs>
    <rect width="440" height="250" fill={`url(#${local?'setup-map-grid':'setup-grid'})`}/>
    {local?<g fill="none" stroke="currentColor"><path d="M-6 68h185l39 40h227M50-5v260m80-255v250m145-250v112l40 40v100m64-250v250M0 192h440" strokeWidth="9" opacity=".32"/><path d="M50 192h80v-78h145l40 40v38h64" strokeWidth="4" strokeLinecap="round" opacity=".85"/></g>:<g fill="none" stroke="currentColor" strokeWidth="2"><circle cx="221" cy="126" r="103" opacity=".25"/><circle cx="221" cy="126" r="88" opacity=".35"/><path d="M342 122h66m-395 0h89m26 75H78m285 0h-51" strokeDasharray="5 7" opacity=".5"/><path d="m129 102 24-48h134l24 48v88H129Zm0 0h182m-164 0 14-32h119l15 32M149 191v-70h143v70m-86 0v-54h34v54m-80-54h32v31h-32Zm94 0h27v31h-27Z"/><path d="M153 70h134m-103 32 9-32m27 32V70m28 32-8-32" opacity=".6"/><circle cx="345" cy="57" r="19"/><path d="m336 57 7 7 12-14M75 159v18m-9-9h18m291-37v17m-8-8h16"/><path d="M127 202h186" opacity=".5"/></g>}
  </svg>
}

export function WorkspaceLogin({data,update,launch,preferredRole}:{data:SetupState;update:Props['update'];launch:(role:LoginRole)=>void;preferredRole:LoginRole}) {
  const [toast,setToast]=useState('')
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3200);return ()=>clearTimeout(timer)},[toast])
  return <Page lang="en" className="mx-auto grid min-h-dvh max-w-6xl content-center gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6">
    <Card index={0} className={`${totalCard} order-2 flex min-w-0 flex-col justify-between gap-5 p-5 sm:p-7 lg:order-0`}>
      <div className="space-y-3"><Chip icon="store">Marudham Market</Chip><p className="max-w-xs text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Your retail workspace</p><p className="max-w-sm text-sm leading-relaxed text-indigo-100">Choose a sample store, supplier, or platform account to open its workspace.</p></div>
      <div className="mx-auto hidden w-full max-w-sm overflow-hidden rounded-md bg-white/7 text-indigo-100 lg:block"><Illustration/></div>
      <p className="text-sm text-indigo-100">Local prototype · No real accounts or messages</p>
    </Card>
    <AccessForm data={data} update={update} done={launch} flash={setToast} preferredRole={preferredRole} standalone/>
    <Toast message={toast} icon={<FIcon name="check" size={16}/>} className="bottom-4"/>
  </Page>
}

export default function AccessSetup({data,update,close,launch,initialSection}:Props) {
  const [section,setSection]=useState<Section>(data.session?initialSection??'setup':'access')
  const [step,setStep]=useState<Step>(setupSteps.find(s=>!data.checklist.includes(s[0]))?.[0]??'business')
  const [scenario,setScenario]=useState(0),[toast,setToast]=useState('')
  const [confirm,setConfirm]=useState<'finish'|'expire'|'signout'|null>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const stepHeading=useRef<HTMLHeadingElement>(null)
  const keys:Section[]=['access','setup','plans','subscription']
  const owner=data.session==='Owner'
  const complete=data.checklist.length
  const selectedStep=setupSteps.find(s=>s[0]===step)!
  const move=(s:Section,focusHeading=true)=>{setSection(s);setScenario(0);if(focusHeading)requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}))}
  const flash=(message:string)=>setToast(message)
  const patch=(next:Partial<SetupState>)=>update(s=>({...s,...next}))
  const saved=(next:Partial<SetupState>,message:string)=>{
    if(!mayEdit(data.session,step))return
    update(s=>({...s,...next,finished:next.checklist?s.finished&&next.checklist.includes('stock'):s.finished,checklist:[...new Set([...(next.checklist??s.checklist),step])]}));flash(message)
  }
  const chooseStep=(next:Step)=>{setStep(next);requestAnimationFrame(()=>stepHeading.current?.focus())}
  const goNext=()=>{const next=setupSteps[setupSteps.findIndex(s=>s[0]===step)+1];if(next)chooseStep(next[0]);else if(owner&&complete===setupSteps.length)setConfirm('finish');else {const first=setupSteps.find(s=>!data.checklist.includes(s[0]));if(first)chooseStep(first[0])}}
  useEffect(()=>{heading.current?.focus({preventScroll:true})},[])
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),2900);return ()=>clearTimeout(timer)},[toast])
  const openWorkspace=()=>{if(data.session)launch(data.session)}
  const accessDone=(role:Role)=>{patch({session:role,expired:false});move('setup');flash(`Demo sign-in confirmed · ${role}`)}
  const nextAction=setupSteps.find(s=>!data.checklist.includes(s[0]))

  return <Page lang="en" className="mx-auto max-w-[1240px] space-y-5 px-4 pt-4 pb-10 sm:px-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Button roundButton aria-label="Back to retail workspace" onClick={close}><FIcon name="arrow" size={18}/></Button>
        <div className="min-w-0"><p className="text-sm font-semibold text-copy">Marudham Market · Demo</p><h1 ref={heading} tabIndex={-1} className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">Access &amp; Setup</h1></div>
      </div>
      <div className={deck}><Chip icon="shield">{data.session??(data.expired?'Session expired':'Signed out')}</Chip>{data.session&&<Button onClick={openWorkspace}>Open workspace <FIcon name="arrow" size={17}/></Button>}</div>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="max-w-full p-1 [&_button]:[overflow-wrap:anywhere]"><Segments label="Access and setup sections" labels={['Access','Setup checklist','Compare plans','Subscription']} selected={keys.indexOf(section)} onChange={i=>move(keys[i],false)}/></div><div className="ml-auto"><Dropdown label="Preview screen state" options={['Live demo','Loading preview','Empty preview','Error preview','Permission preview']} selected={scenario} onChange={setScenario} align="right"/></div></div>
    {scenario>0?<Card index={0} className="p-5">
      {scenario===1?<div role="status" className="space-y-3"><p className="text-sm font-bold">Loading preview · no network request</p><Skeleton className="h-16"/><Skeleton className="h-16"/><Button onClick={()=>setScenario(0)}>Return to live demo</Button></div>:
      <Blank title={['','','No records in this preview','Could not load the preview','Permission denied'][scenario]} text={scenario===2?'Your demo records are unchanged. Switch back to see them.':scenario===3?'This error is simulated. Retry without losing progress.':'Switch back to the demo and sign in with an assigned role to open restricted actions.'} icon={scenario===4?'shield':scenario===3?'alert':'box'} action={<Button onClick={()=>setScenario(0)}>{scenario===3?'Retry':'Return to live demo'}</Button>}/>}
    </Card>:section==='access'?<div className="grid items-stretch gap-5 lg:grid-cols-[1.02fr_1fr]">
      <Card index={0} className={`${totalCard} grid content-between gap-5 p-5 sm:p-7`}>
        <div className="space-y-3"><Chip icon="store">Store workspace</Chip><h2 className="max-w-[13ch] text-3xl font-extrabold leading-tight tracking-tight sm:text-[2.8rem]">Set up your store, one step at a time.</h2><p className="max-w-sm text-sm leading-relaxed text-[#eeebff]">Try staff access, guided onboarding and plan management without sending messages or making payments.</p></div>
        <div className="overflow-hidden rounded-md bg-white/7 text-[#cfc9ff]"><Illustration/></div>
        <div className="flex flex-wrap gap-2 text-sm font-semibold text-[#eeebff]"><span className="rounded-full bg-white/10 px-3 py-1.5">01 · Access</span><span className="rounded-full bg-white/10 px-3 py-1.5">02 · Store setup</span><span className="rounded-full bg-white/10 px-3 py-1.5">03 · Subscription</span></div>
      </Card>
      {data.session?<Card index={1} className="space-y-5 p-5 sm:p-7"><Chip tone="good">Demo session active</Chip><h2 className="text-2xl font-extrabold">Signed in as {data.session}</h2><p className="text-sm text-copy">{data.session==='Owner'?'Owners can configure the store and manage the subscription.':data.session==='Store manager'?'Store managers can import products, test the printer and enter opening stock.':'Cashiers may view the setup checklist but cannot change the store configuration.'}</p>
        <div><Toggle checked={data.accounts[data.session].mfa} onChange={enabled=>{const role=data.session!;update(s=>({...s,accounts:{...s.accounts,[role]:{...s.accounts[role],mfa:enabled}}}));flash(`Demo MFA ${enabled?'enabled':'disabled'}.`)}}>Require demo MFA at next sign-in</Toggle></div>
        <div className={deck}><Button kind="primary" onClick={()=>move('setup')}>Open setup checklist</Button><Button onClick={()=>setConfirm('expire')}>Simulate session expiry</Button><Button kind="ghost" onClick={()=>setConfirm('signout')}>Sign out</Button></div><p className="text-sm text-copy">Role checks are simulated in this prototype. No accounts or sessions are created on a server.</p>
      </Card>:<AccessForm key={String(data.expired)} data={data} update={update} done={role=>{if(isStoreRole(role))accessDone(role)}} flash={flash}/>}
    </div>:section==='setup'?<>
      {!data.session?<Card className="p-5"><Blank title="Sign in to continue setup" text="Use the demo owner account to configure the store, or try a staff account to see its permissions." icon="shield" action={<Button kind="primary" onClick={()=>move('access')}>Go to demo sign-in</Button>}/></Card>:
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(17rem,.8fr)_minmax(0,1.5fr)]">
        <Card index={0} className="min-w-0 space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg font-extrabold">Setup checklist</h2><Chip tone={complete===setupSteps.length?'good':'info'}>{complete}/{setupSteps.length} complete</Chip></div>
          <div role="progressbar" aria-label="Setup completion" aria-valuemin={0} aria-valuemax={setupSteps.length} aria-valuenow={complete} className={`${inset} h-3 overflow-hidden rounded-full`}><div className="neo-accent neo-morph h-full rounded-full" style={{width:`${complete/setupSteps.length*100}%`}}/></div>
          <p className="text-sm text-copy">{nextAction?`Suggested next: ${nextAction[1]}.`:'All steps have been reviewed.'}</p>
          <ol className="max-h-56 space-y-1 overflow-y-auto p-1 lg:max-h-none lg:overflow-visible">{setupSteps.map(([id,title,description,icon],i)=><li key={id}><Button aria-current={id===step?'step':undefined} aria-pressed={id===step} onClick={()=>chooseStep(id)} className={`${step===id?inset:''} w-full justify-start px-2! py-2.5 text-left`} kind="ghost">
            <span className={`${inset} grid size-9 shrink-0 place-items-center rounded-full ${data.checklist.includes(id)?'text-success':'text-accent-deep'}`}><FIcon name={data.checklist.includes(id)?'check':icon} size={16}/></span><span className="min-w-0"><b className="block text-sm text-navy">{i+1}. {title}</b><span className="block text-sm font-medium text-copy">{description}</span></span><span className="sr-only">{data.checklist.includes(id)?'Complete':'Incomplete'}</span>
          </Button></li>)}</ol>
        </Card>
        <Card key={step} index={1} className="min-w-0 space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold text-accent-deep">{`Step ${setupSteps.findIndex(s=>s[0]===step)+1} of ${setupSteps.length}`}</p><h2 ref={stepHeading} tabIndex={-1} className="mt-1 text-2xl font-extrabold tracking-tight">{selectedStep[1]}</h2></div>{data.checklist.includes(step)&&<Chip tone="good">Complete</Chip>}</div>
          {!mayEdit(data.session,step)?<Blank title="Permission denied" text="This step is managed by the demo owner. Your account cannot edit it." icon="shield" action={<Button onClick={()=>move('access')}>Go to account access</Button>}/>:
          step==='plan'?<><p className="text-sm text-copy">{data.plan===null?'Choose a tier that matches your store. Prices and quotas are not configured.':`Selected: ${plans[data.plan].name}. You can compare or change it before finishing setup.`}</p><Button kind="primary" onClick={()=>move('plans')}>Compare five plans <FIcon name="arrow" size={17}/></Button><Entitlements plan={data.plan}/></>:
          step==='payment'?<BillingForm data={data} update={update} flash={flash} changePlan={()=>move('plans')}/>:
          <StepFields step={step} data={data} patch={patch} saved={saved} flash={flash}/>}
          <div className={`${deck} justify-between pt-2`}><Button onClick={goNext} disabled={step==='stock'&&!nextAction&&!owner}>{step==='stock'&&!nextAction&&owner?'Review completion':step==='stock'?'Go to next incomplete step':'Next setup step'} <FIcon name="arrow" size={16}/></Button>{owner&&complete===setupSteps.length&&<Button kind="primary" onClick={()=>data.finished?openWorkspace():setConfirm('finish')}>{data.finished?'Open workspace':'Finish demo setup'}</Button>}</div>
        </Card>
      </div>}
    </>:section==='plans'?<Plans data={data} update={update} flash={flash} goAccess={()=>move('access')} goChecklist={()=>move('setup')} goSubscription={()=>move('subscription')}/>:
      <Subscription data={data} update={update} flash={flash} goPlans={()=>move('plans')} goAccess={()=>move('access')}/>}
    <footer className="px-1 text-sm text-copy">Prototype only · Changes last until reload. No real sign-in, documents, messages or charges.</footer>
    <Toast message={toast} icon={<FIcon name="check" size={16}/>} className="bottom-4"/>
    <Modal open={!!confirm} onClose={()=>setConfirm(null)} title={confirm==='finish'?'Finish demo setup?':confirm==='expire'?'Simulate an expired session?':'End this demo session?'}>
      <p className="text-sm text-copy">{confirm==='finish'?'All ten steps are complete. Continue to the existing store workspace. Setup records are not applied to the POS.':'Account access will end, but the setup checklist and mock records will be retained until reload.'}</p>
      <div className={deck}><Button onClick={()=>setConfirm(null)}>Go back</Button><Button kind="primary" onClick={()=>{if(confirm==='finish'){patch({finished:true});setConfirm(null);openWorkspace()}else{patch({session:null,expired:confirm==='expire'});setConfirm(null);move('access')}}}>{confirm==='finish'?'Finish and open workspace':confirm==='expire'?'Expire demo session':'Sign out'}</Button></div>
    </Modal>
  </Page>
}

function AccessForm({data,update,done,flash,preferredRole='Owner',standalone=false}:{data:SetupState;update:Props['update'];done:(role:LoginRole)=>void;flash:(s:string)=>void;preferredRole?:LoginRole;standalone?:boolean}) {
  const accountRoles=standalone?[...roles,...marketplaceRoles,...portalRoles]:roles
  const [view,setView]=useState<AccessView>(data.expired?'expired':'login'),[role,setRole]=useState<LoginRole>(preferredRole)
  const [email,setEmail]=useState(data.accounts[preferredRole].email),[secret,setSecret]=useState(data.accounts[preferredRole].password),[visible,setVisible]=useState(false),[error,setError]=useState('')
  const [challenge,setChallenge]=useState<'login'|'register'|'reset'|'invite'>('login'),[invite,setInvite]=useState<Invite|null>(null)
  const [code,setCode]=useState(''),[register,setRegister]=useState<{name:string;email:string}|null>(null)
  const ref=useRef<HTMLHeadingElement>(null)
  const change=(next:AccessView)=>{setView(next);setError('');setCode('');setVisible(false)}
  const useAccount=(r:LoginRole)=>{setRole(r);setEmail(data.accounts[r].email);setSecret(data.accounts[r].password);setError('')}
  const sendCode=(reason:typeof challenge)=>{setChallenge(reason);change('otp')}
  useEffect(()=>{ref.current?.focus({preventScroll:true})},[view])
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();setError('')
    const f=new FormData(e.currentTarget), get=(k:string)=>String(f.get(k)??'').trim()
    if(view==='login'){
      const match=accountRoles.find(r=>data.accounts[r].email.toLowerCase()===email.trim().toLowerCase())
      if(!match){setError('That email does not match a demo account. Choose one of the role buttons.');return}
      if(secret!==data.accounts[match].password){setError('Incorrect password. Try again or choose a demo role to refill its credentials.');return}
      setRole(match)
      sendCode('login')
    }else if(view==='register'){
      const name=get('business'),value=get('registerEmail')
      if(!name||!value){setError('Enter a business name and a sample email.');return}
      if([...roles.slice(1),...marketplaceRoles,...portalRoles].some(r=>data.accounts[r].email.toLowerCase()===value.toLowerCase())){setError('Choose an email that is not used by another demo account.');return}
      setRegister({name,email:value});setRole('Owner');sendCode('register')
    }else if(view==='forgot'){
      const match=accountRoles.find(r=>data.accounts[r].email.toLowerCase()===email.trim().toLowerCase())
      if(!match){setError('Choose one of the sample accounts. No real account lookup or delivery is available.');return}
      setRole(match);sendCode('reset')
    }else if(view==='invite'){
      const candidate=data.invites.find(i=>i.code===get('invite').toUpperCase())
      if(!candidate||candidate.accepted){setError('That demo invitation is not available. Use a pending invite from the setup checklist.');return}
      setInvite(candidate);setRole(candidate.role);sendCode('invite')
    }else if(view==='otp'||view==='mfa'){
      if(code.trim()!=='123456'){setError('Code not recognised. Use demo code 123456.');return}
      if(view==='mfa'){done(role);return}
      if(challenge==='reset'){change('reset');return}
      if(challenge==='register'&&register){
        update(s=>({...s,business:{...s.business,name:register.name,email:register.email},accounts:{...s.accounts,Owner:{...s.accounts.Owner,email:register.email}}}));done('Owner');return
      }
      if(challenge==='invite'&&invite){
        update(s=>({...s,invites:s.invites.map(i=>i.code===invite.code?{...i,accepted:true}:i)}));done(invite.role);return
      }
      if(data.accounts[role].mfa){change('mfa');return}
      done(role)
    }else if(view==='reset'){
      if(get('password').length<8){setError('Use at least eight characters for the sample password.');return}
      if(get('password')!==get('repeat')){setError('The sample passwords do not match.');return}
      update(s=>({...s,accounts:{...s.accounts,[role]:{...s.accounts[role],password:get('password')}}}));setSecret(get('password'));setEmail(data.accounts[role].email);change('login');flash('Demo password changed. Sign in to try it.')
    }
  }
  const [title,subtitle]=descriptions[view]
  const pending=data.invites.find(i=>!i.accepted)
  const Heading=standalone?'h1':'h2'
  return <Card index={1} className="min-w-0 space-y-4 p-5 sm:p-7">
    <Chip icon={view==='expired'?'clock':'shield'} tone={view==='expired'?'warn':'info'}>Demo access</Chip>
    <div><Heading ref={ref} tabIndex={-1} className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</Heading><p className="mt-2 text-sm leading-relaxed text-copy">{subtitle}</p></div>
    {view==='expired'?<Button kind="primary" onClick={()=>{useAccount(preferredRole);change('login')}}>Sign in again <FIcon name="arrow" size={17}/></Button>:
    <form onSubmit={submit} className="space-y-4">
      {(view==='login'||view==='forgot')&&<><div className={`${inset} space-y-2 p-3 text-sm`}>
        <p className="font-extrabold text-navy">Demo credentials</p>
        <div role="group" aria-label="Demo roles" className={deck}>{accountRoles.map(r=><Button key={r} aria-pressed={role===r} onClick={()=>useAccount(r)}>{r==='Store manager'?'Manager':r}</Button>)}</div>
        {view==='login'&&<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-copy"><dt>Email</dt><dd className="break-all font-semibold text-navy">{data.accounts[role].email}</dd><dt>Password</dt><dd className="break-all font-mono font-semibold text-navy">{data.accounts[role].password}</dd><dt>OTP</dt><dd className="font-mono font-semibold text-navy">123456</dd></dl>}
      </div><Field label="Demo email"><Input type="email" value={email} onChange={e=>{setEmail(e.target.value);setError('')}} autoComplete="off" required maxLength={100}/></Field></>}
      {view==='login'&&<Field label="Demo password"><Input type={visible?'text':'password'} aria-invalid={error.startsWith('Incorrect password')||undefined} value={secret} onChange={e=>{setSecret(e.target.value);setError('')}} autoComplete="off" required maxLength={100}/></Field>}
      {view==='register'&&<><Field label="Sample store name"><Input name="business" defaultValue={data.business.name} maxLength={80} required/></Field><Field label="Sample owner email"><Input name="registerEmail" type="email" defaultValue={data.accounts.Owner.email} maxLength={100} required/></Field></>}
      {view==='invite'&&<><Field label="Demo invite code"><Input name="invite" defaultValue={pending?.code??''} autoCapitalize="characters" maxLength={24} required/></Field>{pending?<p className="text-sm text-copy">Sample pending invite: <b>{pending.code}</b> · {pending.role}</p>:<Notice tone="info">No pending invites. A demo owner can create one from Staff invitations.</Notice>}</>}
      {(view==='otp'||view==='mfa')&&<><div className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3 text-sm`}><strong>Demo code <span className="ml-1 font-mono tracking-widest">123456</span></strong><Button kind="ghost" onClick={()=>{setCode('');setError('');flash('New demo prompt ready. No message was sent.')}}>Simulate resend</Button></div><Field label={view==='mfa'?'Demo MFA code':'Demo OTP'}><Input type="text" inputMode="numeric" autoComplete="off" className="h-14 font-mono text-lg! tracking-[.4em]" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} maxLength={6} required/></Field></>}
      {view==='reset'&&<><Field label="New demo password"><Input type="password" name="password" autoComplete="off" required minLength={8} maxLength={100}/></Field><Field label="Confirm demo password"><Input type="password" name="repeat" autoComplete="off" required maxLength={100}/></Field></>}
      {error&&<Notice>{error}</Notice>}
      <Button type="submit" kind="primary" className="min-h-12 w-full">{view==='login'?'Continue to demo OTP':view==='register'?'Verify demo registration':view==='forgot'?'Simulate reset request':view==='reset'?'Save demo password':view==='invite'?'Verify invitation':view==='mfa'?'Confirm demo sign-in':'Verify demo OTP'} <FIcon name="arrow" size={17}/></Button>
    </form>}
    {view==='login'?<div className={deck}><Button kind="ghost" onClick={()=>change('forgot')}>Forgot password?</Button><Button kind="ghost" onClick={()=>change('invite')}>Accept invitation</Button><Button kind="ghost" onClick={()=>change('register')}>Register supermarket</Button><Button kind="ghost" aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>{visible?'Hide entered password':'Show entered password'}</Button></div>:view!=='expired'&&<Button kind="ghost" onClick={()=>change('login')}>Back to sign in</Button>}
  </Card>
}

type StepFieldsProps={step:Step;data:SetupState;patch:(data:Partial<SetupState>)=>void;saved:(data:Partial<SetupState>,message:string)=>void;flash:(s:string)=>void}
function StepFields({step,data,patch,saved,flash}:StepFieldsProps) {
  const [error,setError]=useState(''),[pickedArea,setPickedArea]=useState<number|null>(data.location?.area??null)
  const [documentName,setDocumentName]=useState(data.documents?.file??''),[skipDoc,setSkipDoc]=useState(data.documents?.skipped??false)
  const [inviteRole,setInviteRole]=useState(0),[taxMode,setTaxMode]=useState(data.tax?.mode??0)
  const [printer,setPrinter]=useState(data.printer?.model??0),[tested,setTested]=useState(data.printer?.tested??false)
  const [preview,setPreview]=useState<ProductRow[]>(data.products),[fileLabel,setFileLabel]=useState('')
  const [stock,setStock]=useState<ProductRow[]>(()=> (data.products.length?data.products:demoRows).map(p=>({...p,qty:data.stock.find(s=>s.sku===p.sku)?.qty??p.qty})))
  const [inviteEmail,setInviteEmail]=useState('')
  const [reading,setReading]=useState(false)
  const fieldInput=(label:string,name:string,initial:string,required=true)=><Field label={label}><Input name={name} defaultValue={initial} required={required} maxLength={110}/></Field>
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();setError('')
    const f=new FormData(e.currentTarget),get=(k:string)=>String(f.get(k)??'').trim()
    switch(step){
      case 'business':
        if(!get('name')){setError('Enter the sample store name.');return}
        if(get('close')===get('open')){setError('Set different opening and closing times.');return}
        saved({business:{name:get('name'),phone:get('phone'),email:get('email'),open:get('open'),close:get('close')}},'Demo business details saved.');break
      case 'location':
        if(pickedArea===null||!get('address')){setError('Choose a map pin and enter the sample address.');return}
        saved({location:{address:get('address'),area:pickedArea}},'Demo store location saved.');break
      case 'documents':
        if(!skipDoc&&!documentName&&!get('reference')){setError('Add a sample reference or attachment name, or mark this step for later.');return}
        saved({documents:{reference:skipDoc?'':get('reference'),file:skipDoc?'':documentName,skipped:skipDoc}},skipDoc?'Documents marked for later.':'Sample document information saved.');break
      case 'staff':
        if(inviteEmail.trim()){
          const email=inviteEmail.trim().toLowerCase()
          if(data.invites.some(i=>i.email===email&&!i.accepted)){setError('A pending invite already exists for this address.');return}
          const record:Invite={code:`DEMO-${101+data.invites.length}`,email,role:invitationRoles[inviteRole],accepted:false}
          patch({invites:[...data.invites,record]});setInviteEmail('');flash(`Demo invitation ${record.code} created. Nothing was sent.`)
        }else saved({},'Invitation step reviewed.');break
      case 'import':
        if(!preview.length){setError('Load the sample or choose a valid CSV first.');return}
        saved({products:preview,stock:[],checklist:data.checklist.filter(s=>s!=='stock')},'Products imported in this demo. Review opening stock again.');break
      case 'tax':
        if(!/^[A-Z0-9-]{1,15}$/.test(get('prefix').toUpperCase())){setError('Use 1–15 letters, numbers or hyphens for the prefix.');return}
        saved({tax:{mode:taxMode,prefix:get('prefix').toUpperCase(),reference:get('reference')}},'Tax and invoice preferences saved for demo review.');break
      case 'printer':
        if(!tested){setError('Run a successful simulated test or choose No printer to continue.');return}
        saved({printer:{model:printer,tested}},'Demo printer setup saved.');break
      case 'stock':
        if(stock.some(p=>!Number.isFinite(p.qty)||p.qty<0||p.qty>100000)){setError('Enter a quantity from 0 to 100,000 for each product.');return}
        saved({stock},'Demo opening quantities saved.');break
    }
  }
  return <form className="space-y-4" onSubmit={submit}>
    {step==='business'?<>
      <p className="text-sm text-copy">Use made-up store and contact details. This won’t change the existing store workspace.</p>
      <div className={columns}>{fieldInput('Store name','name',data.business.name)}<Field label="Contact email (demo)"><Input type="email" name="email" defaultValue={data.business.email} required maxLength={100}/></Field><Field label="Contact number (optional)"><Input type="tel" name="phone" defaultValue={data.business.phone} maxLength={25}/></Field></div><div className={columns}><Field label="Opens at"><Input name="open" type="time" defaultValue={data.business.open} required/></Field><Field label="Closes at"><Input name="close" type="time" defaultValue={data.business.close} required/></Field></div>
    </>:step==='location'?<>
      <p className="text-sm text-copy">Choose a sample pin on the schematic map, then review the written address. No location permission or map service is used.</p>
      <div className={`${inset} relative isolate overflow-hidden text-accent-deep`}>
        <Illustration local/><div className="absolute inset-0">{areas.map((label,i)=><Button key={label} aria-label={`Pin ${label}`} title={label} aria-pressed={pickedArea===i} kind={pickedArea===i?'primary':'secondary'} className={`absolute ${['top-[56%] left-[15%]','top-[15%] left-[56%]','top-[65%] left-[76%]'][i]}`} roundButton onClick={()=>setPickedArea(i)}><FIcon name="pin" size={19}/></Button>)}</div>
      </div>
      <div className={deck}>{areas.map((name,i)=><Button key={name} aria-pressed={pickedArea===i} onClick={()=>setPickedArea(i)}>{name}</Button>)}</div>
      <p className="text-sm font-semibold text-copy">{pickedArea===null?'No pin chosen':`Selected pin: ${areas[pickedArea]} · sample map`}</p>
      <Field label="Sample street address"><Input key={`${pickedArea}`} name="address" defaultValue={data.location&&data.location.area===pickedArea?data.location.address:pickedArea===0?mockAddress:pickedArea!==null?`Sample shop address, ${areas[pickedArea]}, Chennai`:''} maxLength={180} required/></Field>
    </>:step==='documents'?<>
      <Notice tone="info">Illustrative only. No document or registration is declared legally required. Don’t attach sensitive files; only the sample filename is kept.</Notice>
      <Toggle checked={skipDoc} onChange={setSkipDoc}>Add documents later</Toggle>
      {!skipDoc&&<><Field label="Sample reference (optional)"><Input name="reference" defaultValue={data.documents?.reference} placeholder="Example: Business record — sample" maxLength={100}/></Field><Field label="Sample document file (optional)"><Input type="file" className="py-2" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>setDocumentName(e.target.files?.[0]?.name??'')}/></Field>{documentName&&<p className="break-words text-sm text-copy">Selected filename: <b>{documentName}</b></p>}</>}
    </>:step==='staff'?<>
      <p className="text-sm text-copy">Create an invite code, then use it from <b>Access → Accept invitation</b>. No email or SMS is sent.</p>
      <Field label="Demo invite email"><Input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="staff@example.test" maxLength={100}/></Field>
      <Dropdown label="Invitation role" options={invitationRoles} selected={inviteRole} onChange={setInviteRole}/>
      <MotionList className="space-y-2" items={data.invites.map(i=>({id:i.code,content:<div className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3 text-sm`}><div className="min-w-0"><p className="break-all font-bold">{i.email}</p><p>{i.role} · <b>{i.code}</b></p></div><Chip tone={i.accepted?'good':'info'}>{i.accepted?'Accepted':'Pending demo invite'}</Chip></div>}))}/>
    </>:step==='import'?<>
      <p className="text-sm text-copy">Download the template or try the sample. Review products before importing; existing retail modules are not modified.</p>
      <div className={deck}><Button onClick={()=>downloadSample('demo-products.csv',sampleCsv,'text/csv')}>Download CSV template</Button><Button disabled={reading} onClick={()=>{setPreview(demoRows);setFileLabel('Sample catalogue');setError('')}}>Load sample products</Button></div>
      <Field label="Choose product CSV (optional)"><Input type="file" disabled={reading} accept=".csv,text/csv" className="py-2" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setReading(true);setPreview([]);setFileLabel('');setError('');try{if(file.size>100000)throw Error('Use a CSV smaller than 100 KB.');setPreview(parseProducts(await file.text()));setFileLabel(file.name)}catch(err){setError(err instanceof Error?err.message:'Could not read the CSV.')}finally{setReading(false)}}}/></Field>
      <div aria-live="polite" className={`${inset} space-y-2 p-3 text-sm`}>{reading?<Skeleton className="h-14"/>:preview.length?<><b>{preview.length} products{fileLabel?` · ${fileLabel}`:''}</b><ul className="max-h-48 space-y-1 overflow-y-auto">{preview.map(p=><li key={p.sku} className="flex flex-wrap justify-between gap-2"><span className="break-words">{p.name} · {p.sku}</span><b>{p.qty} opening</b></li>)}</ul></>:<p>No products to preview. Load the sample or choose a CSV.</p>}</div>
    </>:step==='tax'?<>
      <Notice tone="info">Tax settings are placeholders for professional review. This prototype does not calculate or certify statutory tax for the store.</Notice>
      <Dropdown label="Tax configuration" options={['Not configured','Illustrative GST setup','Leave for accountant review']} selected={taxMode} onChange={setTaxMode}/>
      <div className={columns}>{fieldInput('Invoice prefix','prefix',data.tax?.prefix??'MM-')}{fieldInput('Sample tax reference (optional)','reference',data.tax?.reference??'',false)}</div>
    </>:step==='printer'?<>
      <p className="text-sm text-copy">Preview a receipt printer setup. No hardware is contacted and nothing is printed.</p>
      <Dropdown label="Demo printer" options={['Thermal receipt · demo','No printer','Unavailable device · test error']} selected={printer} onChange={i=>{setPrinter(i);setTested(i===1);setError('')}}/>
      <Button onClick={()=>{if(printer===2){setTested(false);setError('Simulated printer unavailable. Select the demo thermal printer or no printer.')}else{setTested(true);setError('');flash(printer===1?'No printer selected.':'Demo test receipt confirmed. Nothing was printed.')}}}>{printer===1?'Confirm no printer':'Run simulated print test'}</Button>{tested&&<div><Chip tone="good">{printer===1?'No printer configured':'Demo test confirmed'}</Chip></div>}
    </>:step==='stock'?<>
      <p className="text-sm text-copy">{data.products.length?'These are the products you imported in this setup.':'No CSV was imported. The example products below are for preview only.'} Quantities do not affect the existing Inventory screen.</p>
      <div className={`${inset} max-h-72 space-y-2 overflow-y-auto p-3`}>{stock.map((p,i)=><Field key={p.sku} label={`${p.name} · ${p.sku}`}><Input type="number" min={0} max={100000} step=".01" value={Number.isFinite(p.qty)?p.qty:''} onChange={e=>{const next=[...stock];next[i]={...p,qty:e.target.valueAsNumber};setStock(next)}} required/></Field>)}</div>
    </>:null}
    {error&&<Notice>{error}</Notice>}
    <Button type="submit" kind="primary" className={primary} disabled={reading}>{step==='staff'&&inviteEmail.trim()?'Create demo invitation':finishLabel[step]}</Button>
  </form>
}

function BillingForm({data,update,flash,changePlan}:{data:SetupState;update:Props['update'];flash:(s:string)=>void;changePlan:()=>void}) {
  const [pending,setPending]=useState(false)
  const [method,setMethod]=useState(data.paymentMethod)
  const confirmed=(trial:boolean)=>{
    if(data.session!=='Owner'||data.plan===null)return
    update(s=>({...s,paymentMethod:method,payment:trial?'Demo trial':'Simulated payment confirmed',checklist:[...new Set([...s.checklist,'payment' as const])],
      invoices:trial?s.invoices:[{id:`DEMO-INV-${String(s.invoices.length+1).padStart(3,'0')}`,at:Date.now(),plan:data.plan!,cycle:s.cycle},...s.invoices]}))
    setPending(false);flash(trial?'Demo trial activated. No payment method was charged.':'Simulated payment confirmed. A sample invoice is available.')
  }
  if(data.plan===null)return <Blank title="Choose a plan first" text="Pick a demo tier before trying payment or trial activation." action={<Button onClick={changePlan}>Compare plans</Button>}/>
  return <div className="space-y-4"><p className="text-sm text-copy"><b>{plans[data.plan].name}</b> · {billCycles[data.cycle]} · Price not configured. Do not enter payment details.</p>
    <Dropdown label="Mock payment method" options={paymentMethods} selected={method} onChange={setMethod}/>
    {pending?<><Notice tone="warn">Demo payment pending. Choose an outcome; no charge has been made.</Notice><div className={deck}><Button kind="primary" onClick={()=>confirmed(false)}>Confirm simulated success</Button><Button kind="danger" onClick={()=>{update(s=>({...s,payment:'Simulated payment failed',finished:false,checklist:s.checklist.filter(step=>step!=='payment')}));setPending(false)}}>Simulate failure</Button><Button kind="ghost" onClick={()=>setPending(false)}>Cancel simulation</Button></div></>:
    <>{data.payment==='Simulated payment failed'?<Notice>Simulated payment failed. Try again or activate the demo trial.</Notice>:data.payment!=='Not started'&&<Chip tone="good">{data.payment}</Chip>}
      <div className={deck}><Button kind="primary" onClick={()=>setPending(true)}>{data.payment==='Simulated payment failed'?'Retry demo payment':'Start demo payment'}</Button><Button onClick={()=>confirmed(true)}>Activate demo trial</Button></div><p className="text-sm text-copy">The demo trial has no billing terms or automatic conversion.</p></>}
  </div>
}

function Entitlements({plan}:{plan:SetupState['plan']}) {
  return <div className={`${inset} space-y-3 p-3 text-sm`}>
    <h3 className="font-extrabold">Module access preview</h3>
    <p className="text-copy">These tier gates are for comparison only. They don’t lock any existing workspace screen.</p>
    <ul className="space-y-2">{['POS and catalogue','Inventory and purchasing','Online orders and fulfilment','AI recommendations','Multi-branch controls'].map((module,i)=><li key={module} className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{module}</span><Chip tone={planAllows(plan,i)?'good':'warn'}>{planAllows(plan,i)?'Included':`Requires ${plans[i].name}`}</Chip></li>)}</ul>
  </div>
}

function Plans({data,update,flash,goAccess,goChecklist,goSubscription}:{data:SetupState;update:Props['update'];flash:(s:string)=>void;goAccess:()=>void;goChecklist:()=>void;goSubscription:()=>void}) {
  const [cycle,setCycle]=useState(data.cycle),[candidate,setCandidate]=useState<number|null>(null),[limits,setLimits]=useState<number|null>(null)
  const downgrade=candidate!==null&&data.plan!==null&&candidate<data.plan
  const confirm=()=>{
    if(candidate===null||data.session!=='Owner')return
    const changed=data.plan!==candidate||data.cycle!==cycle
    update(s=>({...s,plan:candidate,cycle,checklist:[...new Set([...s.checklist.filter(step=>!changed||step!=='payment'),'plan' as const])],payment:changed?'Not started':s.payment,renew:changed?false:s.renew,finished:changed?false:s.finished}))
    setCandidate(null);flash(`${plans[candidate].name} selected in the demo.`)
  }
  return <div className="space-y-4">
    <Card index={0} className="flex flex-wrap items-center justify-between gap-3 p-5"><div><Chip icon="box">Plan comparison · Demo</Chip><h2 className="mt-2 text-2xl font-extrabold tracking-tight">Choose the tools your store needs</h2><p className="mt-1 text-sm text-copy">No published prices or quotas are configured. This comparison does not create a subscription.</p></div><Segments label="Billing period" labels={billCycles} selected={cycle} onChange={setCycle}/></Card>
    {data.session!=='Owner'&&<Notice tone="info">Anyone can compare plans. Only the demo owner can select or change a plan. <Button kind="ghost" onClick={goAccess}>Go to account access</Button></Notice>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{plans.map((p,i)=><Card as="article" index={i+1} key={p.name} className="flex min-w-0 flex-col gap-3 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><Chip icon="box">Tier 0{i+1}</Chip>{data.plan===i&&<Chip tone="good">Current plan</Chip>}</div><h3 className="text-xl font-extrabold">{p.name}</h3><p className="text-sm leading-relaxed text-copy">{p.description}</p><div className={`${inset} p-3 text-sm`}><b>Price not configured</b><p className="text-copy">{billCycles[cycle]} billing · placeholder</p></div><p className="text-sm font-bold">{i===0?'Included features':`Includes ${plans[i-1].name}, plus`}</p><ul className="flex-1 space-y-2 text-sm text-copy">{p.features.map(feature=><li key={feature} className="flex items-start gap-2"><FIcon name="check" size={15}/><span>{feature}</span></li>)}</ul>
      <div className={deck}><Button kind={data.plan===i?'secondary':'primary'} onClick={()=>setCandidate(i)}>{data.plan===i?'Review selection':`Choose ${p.name}`}</Button><Button kind="ghost" onClick={()=>setLimits(i)}>{p.name} limits</Button></div>
    </Card>)}</div>
    <Card index={6} className="space-y-3 p-5"><h3 className="text-lg font-extrabold">Optional add-ons</h3><p className="text-sm text-copy">Additional capacity and services are subject to plan and commercial agreement. Pricing and eligibility are not configured.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{addOns.map(a=><div className={`${inset} p-3 text-sm font-bold`} key={a}>{a}</div>)}</div><div className={deck}><Button onClick={goSubscription}>Manage demo subscription</Button><Button kind="ghost" onClick={goChecklist}>Back to setup checklist</Button></div></Card>
    <Modal open={candidate!==null||limits!==null} onClose={()=>{setCandidate(null);setLimits(null)}} title={limits!==null?`${plans[limits].name} limits`:candidate!==null?`${downgrade?'Downgrade to':data.plan!==null&&candidate>data.plan?'Upgrade to':'Review'} ${plans[candidate].name}`:''}>
      {limits!==null?<div className="space-y-2 text-sm"><p className="text-copy">Allowances are placeholders for {billCycles[cycle].toLowerCase()} billing. No quota values or prices have been published.</p>{quotas.map(q=><div key={q} className={`${inset} flex flex-wrap justify-between gap-2 p-2.5`}><b>{q}</b><span className="text-copy">Not configured</span></div>)}</div>:
      data.session!=='Owner'?<Blank title="Permission denied" icon="shield" text="Selecting or changing a plan requires the demo Owner role." action={<Button onClick={goAccess}>Go to account access</Button>}/>:candidate!==null?<div className="space-y-3 text-sm"><p>{billCycles[cycle]} billing. Price and renewal terms are not configured. No charge or live subscription change will occur.</p>{downgrade&&<Notice tone="warn">The lower demo tier won’t include the features shown below. Existing records and invoices stay in this preview.</Notice>}{downgrade&&<ul className="list-inside list-disc space-y-1">{plans.slice(candidate+1,data.plan!+1).map(p=><li key={p.name}>{p.name}: {p.features.join('; ')}</li>)}</ul>}{data.plan!==null&&(data.plan!==candidate||data.cycle!==cycle)&&<p>Changing the plan or billing period resets demo billing and switches renewal off.</p>}<div className={deck}><Button onClick={()=>setCandidate(null)}>Keep current selection</Button><Button kind="primary" onClick={confirm}>Confirm demo selection</Button></div></div>:null}
    </Modal>
  </div>
}

function Subscription({data,update,flash,goPlans,goAccess}:{data:SetupState;update:Props['update'];flash:(s:string)=>void;goPlans:()=>void;goAccess:()=>void}) {
  const [tab,setTab]=useState(0),[change,setChange]=useState<'renew'|'cancel'|null>(null)
  const [invoice,setInvoice]=useState<SetupState['invoices'][number]|null>(null)
  const count:Record<string,string|number>={
    Stores:Number(data.checklist.includes('business')),Branches:Number(data.checklist.includes('location')),
    'Staff seats':roles.length+data.invites.filter(i=>i.accepted).length,'POS terminals':'Not tracked',
    Bills:'Not tracked','Online orders':'Not tracked',Storage:'Not tracked',Integrations:0,'AI allowance':'Not tracked',
  }
  if(data.session!=='Owner')return <Card className="p-5"><Blank icon="shield" title="Permission denied" text="Subscription management is available only to the demo Owner." action={<Button onClick={goAccess}>Go to account access</Button>}/></Card>
  return <div className="space-y-4">
    <Card index={0} className="space-y-4 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><Chip icon="money">Subscription · Demo</Chip><h2 className="mt-2 text-2xl font-extrabold">{data.plan===null?'No plan selected':plans[data.plan].name}</h2><p className="mt-1 text-sm text-copy">{data.plan===null?'Compare the five tiers to get started.':`${billCycles[data.cycle]} · ${data.payment} · Price not configured`}</p></div><Button kind="primary" onClick={goPlans}>{data.plan===null?'Compare plans':'Upgrade or downgrade'} <FIcon name="arrow" size={17}/></Button></div>
      {data.plan!==null&&<div className={`${inset} flex flex-wrap justify-between gap-2 p-3 text-sm`}><span>Renewal date: <b>Not scheduled</b></span><span>Demo renewal: <b>{data.renew?'On':'Off'}</b></span></div>}
    </Card>
    <div className="max-w-full p-1 [&_button]:[overflow-wrap:anywhere]"><Segments label="Subscription details" labels={['Usage','Invoices','Payment & renewal','Add-ons']} selected={tab} onChange={setTab}/></div>
    {tab===0?<Card index={1} className="space-y-3 p-5"><h3 className="text-lg font-extrabold">Usage and allowances</h3><p className="text-sm text-copy">Counts are for this setup demo only. Contract limits and overages are not configured.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{quotas.map((q,i)=><div key={q} className={`${inset} p-3 text-sm`}><p className="font-bold">{q}</p><p className="text-base font-extrabold">{(i===4&&data.plan===null)||(i===5&&!planAllows(data.plan,2))||(i===8&&!planAllows(data.plan,3))?'Unavailable for selection':count[q]}</p><p className="text-copy">Limit: not configured</p></div>)}</div></Card>
    :tab===1?<Card index={1} className="space-y-3 p-5"><h3 className="text-lg font-extrabold">Demo invoices</h3>{!data.invoices.length?<Blank title="No invoices yet" text="Confirm a simulated payment in Billing setup to create a sample invoice." icon="orders"/>:<MotionList className="space-y-2" items={data.invoices.map(r=>({id:r.id,content:<div className={`${inset} flex flex-wrap items-center justify-between gap-2 p-3 text-sm`}><div><b>{r.id} · {plans[r.plan].name}</b><p className="text-copy">{demoDate(r.at)} · Simulated · No amount charged</p></div><Button onClick={()=>setInvoice(r)} aria-label={`Open ${r.id}`}>View sample</Button></div>}))}/>}</Card>
    :tab===2?<Card index={1} className="space-y-4 p-5"><h3 className="text-lg font-extrabold">Payment and renewal preferences</h3><p className="text-sm text-copy">Selecting a method saves a label only. Renewal is a UI flag, not a scheduled payment.</p><Dropdown label="Preferred demo payment method" options={paymentMethods} selected={data.paymentMethod} onChange={i=>{update(s=>({...s,paymentMethod:i}));flash('Demo payment preference saved.')}}/>
      {data.plan===null?<p className="text-sm text-copy">Choose a plan to preview renewal or end-of-plan actions.</p>:<div className={deck}><Button onClick={()=>setChange('renew')}>{data.renew?'Pause demo renewal':'Enable demo renewal'}</Button><Button kind="danger" onClick={()=>setChange('cancel')}>End demo plan</Button></div>}</Card>
    :<Card index={1} className="space-y-4 p-5"><h3 className="text-lg font-extrabold">Add-on interests</h3><p className="text-sm text-copy">Mark add-ons to discuss. No add-on is activated or billed; allowances and prices are placeholders.</p><div className="grid gap-2 sm:grid-cols-2">{addOns.map(a=><Toggle key={a} checked={data.addOns.includes(a)} onChange={v=>update(s=>({...s,addOns:v?[...s.addOns,a]:s.addOns.filter(x=>x!==a)}))}>{a}</Toggle>)}</div>{!!data.addOns.length&&<Chip>{data.addOns.length} interests saved in demo</Chip>}</Card>}
    <Modal open={!!change||!!invoice} title={invoice?invoice.id:change==='cancel'?'End this demo plan?':data.renew?'Pause demo renewal?':'Enable demo renewal?'} onClose={()=>{setChange(null);setInvoice(null)}}>
      {invoice?<div className="space-y-3 text-sm"><Chip icon="orders">Sample invoice · Not a tax document</Chip><p>{plans[invoice.plan].name} · {billCycles[invoice.cycle]} · {demoDate(invoice.at)}</p><p>Amount: not configured. No payment was collected.</p><Button onClick={()=>downloadSample(`${invoice.id}.txt`,`${invoice.id}\nMarudham Market — SAMPLE ONLY\n${plans[invoice.plan].name} · ${billCycles[invoice.cycle]} · ${demoDate(invoice.at)}\nNo payment collected. Not a tax invoice.`)}>Download sample invoice</Button></div>:
      <><p className="text-sm text-copy">{change==='cancel'?'This clears the demo plan and billing steps. Your other setup records and sample invoices stay available. No live subscription will be cancelled.':'This updates a demo preference only. There is no scheduled renewal or automatic charge.'}</p><div className={deck}><Button onClick={()=>setChange(null)}>Keep settings</Button><Button kind={change==='cancel'?'danger':'primary'} onClick={()=>{if(change==='cancel'){update(s=>({...s,plan:null,payment:'Not started',renew:false,finished:false,checklist:s.checklist.filter(k=>k!=='plan'&&k!=='payment')}));flash('Demo plan ended. Other records were retained.')}else{update(s=>({...s,renew:!s.renew}));flash('Demo renewal preference saved.')}setChange(null)}}>{change==='cancel'?'Confirm end demo plan':'Confirm renewal preference'}</Button></div></>}
    </Modal>
  </div>
}
