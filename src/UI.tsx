import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ComponentPropsWithoutRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

export const panel='surface-light rounded-xl bg-surface shadow-raised'
export const softTile='surface-light rounded-md bg-surface shadow-soft'
export const inset='surface-well rounded-md bg-surface shadow-pressed'
export const rowIcon='grid size-9 shrink-0 place-items-center rounded-full shadow-pressed'
export const press='neo-press'
export const variants={
  primary:'neo-accent text-white shadow-gloss enabled:active:shadow-gloss-pressed',
  secondary:'surface-light bg-surface text-navy shadow-soft hover:text-accent-deep aria-pressed:surface-well aria-pressed:text-accent-deep aria-pressed:shadow-pressed enabled:active:surface-well',
  ghost:'text-muted hover:text-accent-deep',danger:'surface-light bg-surface text-error shadow-soft enabled:active:surface-well',
  inset:`${inset} text-navy hover:text-accent-deep`,
}
const field=`${inset} neo-field min-h-11 w-full border border-outline/65 px-3 text-sm text-ink placeholder:text-muted aria-invalid:border-error disabled:opacity-55`
const noMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Button({children,kind='secondary',className='',roundButton=false,...props}:ComponentProps<'button'> & {kind?:keyof typeof variants;roundButton?:boolean}) {
  return <button type="button" {...props} className={`inline-flex min-h-11 items-center justify-center gap-2 px-3 text-sm font-semibold ${press} disabled:cursor-not-allowed disabled:opacity-55 ${variants[kind]} ${roundButton?'size-11 shrink-0 rounded-full px-0':'rounded-md'} ${className}`}>{children}</button>
}
export function Input({className='',...props}:ComponentProps<'input'>) {
  return <input {...props} className={`${field} ${className}`}/>
}
export function Textarea({className='',...props}:ComponentProps<'textarea'>) {
  return <textarea {...props} className={`${field} ${className}`}/>
}
export function Toggle({checked,onChange,children}:{checked:boolean;onChange:(value:boolean)=>void;children:ReactNode}) {
  return <Button kind="ghost" role="switch" aria-checked={checked} onClick={()=>onChange(!checked)} className="justify-start px-0 text-left">
    <span aria-hidden="true" className={`${inset} block h-7 w-12 shrink-0 rounded-full p-1`}><span className={`neo-pill block size-5 rounded-full shadow-soft ${checked?'neo-accent translate-x-5':'bg-surface'}`}/></span>{children}
  </Button>
}
export function Page({instant=false,className='',...props}:ComponentProps<'main'> & {instant?:boolean}) {
  return <main {...props} className={`${instant?'':'neo-page'} ${className}`}/>
}
export function Card({as:Tag='section',className='',index=0,instant=false,clickable=false,children,...props}:ComponentPropsWithoutRef<'section'> & {as?:'section'|'article'|'div'|'li';index?:number;instant?:boolean;clickable?:boolean}) {
  return <Tag {...props} className={`${Tag==='li'?softTile:panel} relative focus-within:z-10 ${!instant&&index<8?'neo-card-entry':''} ${!instant&&clickable?'neo-lift':''} ${className}`} style={{...props.style,'--entry-index':index} as CSSProperties}>{children}</Tag>
}
export const totalCard='neo-total relative isolate overflow-hidden rounded-xl text-white'
export function Skeleton({className=''}:{className?:string}) {
  return <div aria-hidden="true" className={`${inset} ${className}`}><div className="m-3 h-2 w-2/5 rounded-full bg-outline/35"/><div className="m-3 h-3 w-1/3 rounded-full bg-outline/25"/></div>
}
export function TableRow({className='',...props}:ComponentProps<'tr'>) {
  return <tr {...props} className={`bg-surface [&>*]:bg-lavender/55 [&>*:first-child]:rounded-l-md [&>*:last-child]:rounded-r-md ${className}`}/>
}
export function ListRow({className='',...props}:ComponentProps<'li'>) {
  return <li {...props} className={`${softTile} ${className}`}/>
}

type RowItem={id:string;content:ReactNode}
export function MotionList({items,className=''}:{items:RowItem[];className?:string}) {
  const previous=useRef(items.map(i=>i.id))
  const content=useRef(items)
  const [leaving,setLeaving]=useState<{item:RowItem;index:number}[]>([])
  const [arriving,setArriving]=useState<string[]>([])
  const order=items.map(i=>i.id)
  const signature=JSON.stringify(order)
  const entering=new Set(order.filter(id=>!previous.current.includes(id)))
  useLayoutEffect(()=>{
    const gone=content.current.flatMap((item,index)=>order.includes(item.id)?[]:[{item,index}])
    previous.current=order
    if(!noMotion()){
      if(gone.length)setLeaving(old=>[...old.filter(g=>!gone.some(next=>next.item.id===g.item.id)),...gone])
      if(entering.size)setArriving(old=>[...new Set([...old,...entering])])
    }
  // Only membership changes can remove a row; refresh cached content in the effect below.
  },[signature])
  useLayoutEffect(()=>{content.current=items})
  useEffect(()=>{
    if(!leaving.length&&!arriving.length)return
    const timer=window.setTimeout(()=>{setLeaving([]);setArriving([])},240)
    return ()=>window.clearTimeout(timer)
  },[leaving,arriving])
  const layout=items.map(item=>({item,exit:false}))
  leaving.filter(g=>!order.includes(g.item.id)).forEach(({item,index})=>layout.splice(Math.min(index,layout.length),0,{item,exit:true}))
  return <ul className={className}>{layout.map(({item,exit})=><li key={item.id} aria-hidden={exit||undefined} inert={exit||undefined} className={exit?'neo-row-out':entering.has(item.id)||arriving.includes(item.id)?'neo-row-in':''}><div className={exit?'min-h-0 overflow-hidden':''}>{item.content}</div></li>)}</ul>
}

function SlidingMarker({active,vertical=false,instant=false}:{active:string|number;vertical?:boolean;instant?:boolean}) {
  const marker=useRef<HTMLSpanElement>(null)
  const [bounds,setBounds]=useState<{x:number;y:number;w:number;h:number}|null>(null)
  useLayoutEffect(()=>{
    const container=marker.current?.parentElement
    if(!container)return
    const measure=()=>{
      const el=container.querySelector<HTMLElement>('[data-pill-active="true"]')
      if(!el||!el.offsetWidth){setBounds(null);return}
      const a=el.getBoundingClientRect(), b=container.getBoundingClientRect()
      const {left,top,width:w,height:h}=a, x=left-b.left, y=top-b.top
      setBounds(old=>old&&old.x===x&&old.y===y&&old.w===w&&old.h===h?old:{x,y,w,h})
    }
    measure()
    const resize=new ResizeObserver(measure)
    resize.observe(container)
    container.querySelectorAll('button').forEach(el=>resize.observe(el))
    return ()=>resize.disconnect()
  },[active,vertical])
  return <span ref={marker} aria-hidden="true" className={`pointer-events-none absolute top-0 left-0 -z-10 rounded-md ${instant?'':'neo-pill'} ${vertical?inset:'neo-accent shadow-gloss'}`} style={bounds?{width:bounds.w,height:bounds.h,transform:`translate(${bounds.x}px,${bounds.y}px)`}:{opacity:0}}/>
}

type PillProps={label:string;labels:string[];selected:number;onChange:(index:number)=>void;tabsId?:string;instant?:boolean}
export function Segments({label,labels,selected,onChange,tabsId,instant=false}:PillProps) {
  function keyDown(e:KeyboardEvent<HTMLButtonElement>,i:number){
    const n=labels.length
    const next=e.key==='ArrowRight'?(i+1)%n:e.key==='ArrowLeft'?(i+n-1)%n:e.key==='Home'?0:e.key==='End'?n-1:null
    if(next===null)return
    e.preventDefault()
    const group=e.currentTarget.parentElement
    onChange(next);group?.querySelectorAll('button')[next]?.focus()
  }
  return <div role={tabsId?'tablist':'group'} aria-label={label} className={`${inset} relative isolate inline-flex max-w-full gap-0.5 p-1`}>
    <SlidingMarker active={`${selected}-${labels.join('|')}`} instant={instant}/>
    {labels.map((label,i)=><Button key={i} kind="ghost" role={tabsId?'tab':undefined} id={tabsId?`${tabsId}-tab-${i}`:undefined} aria-controls={tabsId?`${tabsId}-panel`:undefined}
      aria-selected={tabsId?selected===i:undefined} aria-pressed={tabsId?undefined:selected===i} data-pill-active={selected===i} tabIndex={tabsId&&selected!==i?-1:undefined} onKeyDown={e=>keyDown(e,i)}
      onClick={()=>onChange(i)} className={`min-w-0 px-2.5 text-center ${selected===i?'text-white!':''}`}>{label}</Button>)}
  </div>
}
export function Sidebar({label,active,instant=false,children}:{label:string;active:string;instant?:boolean;children:ReactNode}) {
  return <nav aria-label={label} className="relative isolate space-y-1.5"><SlidingMarker active={active} vertical instant={instant}/>{children}</nav>
}
export function NavAction({active,children,...props}:ComponentProps<'button'> & {active:boolean}) {
  return <Button {...props} kind="ghost" aria-current={active?'page':undefined} data-pill-active={active} className={`min-h-12 w-full justify-start gap-3 text-left font-bold ${active?'text-accent-deep!':''}`}>{children}</Button>
}

function Overlay({open,onClose,labelledBy,label,className='',instant=false,children}:{open:boolean;onClose:()=>void;labelledBy?:string;label?:string;className?:string;instant?:boolean;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  const lastContent=useRef<ReactNode>(null)
  const lastInstant=useRef(instant)
  const sourceFocus=useRef<HTMLElement|null>(null)
  const [session,setSession]=useState({open,count:0})
  if(session.open!==open)setSession({open,count:session.count+Number(open)})
  useLayoutEffect(()=>{if(open){lastContent.current=children;lastInstant.current=instant}},[open,children,instant])
  useLayoutEffect(()=>{
    const el=ref.current
    if(!el)return
    if(open&&!el.open){sourceFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;el.showModal()}
    else if(!open&&el.open){el.close();if(sourceFocus.current?.isConnected)sourceFocus.current.focus({preventScroll:true})}
  },[open])
  return <dialog ref={ref} aria-label={label} aria-labelledby={labelledBy} inert={!open||undefined}
    onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}
    className={`${panel} ${(open?instant:lastInstant.current)?'':'neo-overlay'} overflow-y-auto p-0 text-ink backdrop:bg-navy/55 backdrop:backdrop-blur-xs ${className}`}>
    <Fragment key={session.count}>{open?children:lastContent.current}</Fragment>
  </dialog>
}
export function Modal({open,title,onClose,children,instant=false,closeLabel='Close'}:{open:boolean;title:string;onClose:()=>void;children:ReactNode;instant?:boolean;closeLabel?:string}) {
  const id=useId()
  return <Overlay open={open} onClose={onClose} labelledBy={id} instant={instant} className="m-auto max-h-[90dvh] w-[calc(100%-32px)] max-w-lg">
    <div className="flex items-center justify-between gap-3 px-6 pt-5"><h2 id={id} className="text-xl font-extrabold">{title}</h2><Button roundButton aria-label={closeLabel} onClick={onClose}><span aria-hidden="true" className="text-xl">×</span></Button></div>
    <div className="space-y-5 p-6">{children}</div>
  </Overlay>
}
export const sidebarPanel=`${panel} flex w-52 flex-col p-3`
export function Drawer({open,onClose,label,closeLabel,children}:{open:boolean;onClose:()=>void;label:string;closeLabel:string;children:ReactNode}) {
  useEffect(()=>{
    if(!open)return
    const mq=window.matchMedia('(min-width: 1280px)')
    const resize=()=>{if(mq.matches)onClose()}
    mq.addEventListener('change',resize)
    return ()=>mq.removeEventListener('change',resize)
  },[open,onClose])
  return <Overlay open={open} onClose={onClose} label={label} className="neo-drawer fixed inset-y-4 left-4 h-[calc(100dvh-32px)] max-h-none w-52 xl:hidden">
    <div className="relative flex min-h-full flex-col p-3"><Button roundButton className="absolute right-3 top-3" onClick={onClose} aria-label={closeLabel}><span aria-hidden="true" className="text-xl">×</span></Button>{children}</div>
  </Overlay>
}

export function Dropdown({label,options,selected,onChange,icon,align='left'}:{label:string;options:string[];selected:number;onChange:(index:number)=>void;icon?:ReactNode;align?:'left'|'right'}) {
  const id=useId()
  const root=useRef<HTMLDivElement>(null)
  const button=useRef<HTMLButtonElement>(null)
  const [open,setOpen]=useState(false),[active,setActive]=useState(selected)
  const show=()=>{setActive(selected);setOpen(true)}
  const choose=(i:number)=>{onChange(i);setOpen(false)}
  useEffect(()=>{
    if(!open)return
    const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))setOpen(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function keys(e:KeyboardEvent<HTMLButtonElement>){
    if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false);return}
    if(e.key==='Tab'&&open){setOpen(false);return}
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(open)choose(active);else show();return}
    if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
      e.preventDefault()
      if(!open){show();return}
      setActive(i=>e.key==='Home'?0:e.key==='End'?options.length-1:Math.max(0,Math.min(options.length-1,i+(e.key==='ArrowDown'?1:-1))))
    }else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){
      const next=options.findIndex(o=>o.toLocaleLowerCase().startsWith(e.key.toLocaleLowerCase()))
      if(next>=0){e.preventDefault();setOpen(true);setActive(next)}
    }
  }
  return <div className="relative min-w-0" ref={root}>
    <Button ref={button} kind="inset" role="combobox" aria-label={label} aria-controls={id} aria-expanded={open} aria-haspopup="listbox" aria-activedescendant={open?`${id}-${active}`:undefined}
      onBlur={()=>setOpen(false)} onKeyDown={keys} onClick={()=>open?setOpen(false):show()} className="neo-field min-w-0 max-w-full justify-between border border-outline/65 text-left">
      {icon}<span className="min-w-0">{options[selected]}</span><svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor"><path d="m4 6 4 4 4-4"/></svg>
    </Button>
    <ul id={id} role="listbox" aria-label={label} aria-hidden={!open||undefined} inert={!open||undefined} data-open={open} className={`${panel} neo-popover absolute top-full z-40 mt-2 min-w-full w-max max-w-[min(18rem,calc(100vw-32px))] p-2 ${align==='right'?'right-0':'left-0'}`}>
      {options.map((name,i)=><li key={i} id={`${id}-${i}`} role="option" aria-selected={selected===i} onPointerMove={()=>setActive(i)} onMouseDown={e=>e.preventDefault()} onClick={()=>{choose(i);button.current?.focus()}} className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-3 text-sm font-semibold ${active===i?inset:''}`}>{name}{selected===i&&<span aria-hidden="true">✓</span>}</li>)}
    </ul>
  </div>
}

export function Toast({message,icon,instant=false,className=''}:{message:string;icon?:ReactNode;instant?:boolean;className?:string}) {
  const last=useRef('')
  useLayoutEffect(()=>{if(message)last.current=message},[message])
  return <div role="status" className={`pointer-events-none fixed right-4 z-40 max-w-[calc(100%-32px)] ${className}`}>
    <div aria-hidden="true" data-open={!!message} className={`${softTile} ${instant?'data-[open=false]:hidden':'neo-toast'} flex items-center gap-2 p-3 text-sm font-semibold text-success`}>{icon}{message||last.current}</div><span className="sr-only">{message}</span>
  </div>
}
