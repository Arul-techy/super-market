import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { softTile as dataSurface, inset as dataWell } from './UI'

const indigo = 'neo-accent'
const raisedFill = 'shadow-[2px_3px_6px_#3730a340,inset_1px_1px_2px_#ffffff8f,inset_-1px_-1px_3px_#1e1b4b40]'
const morph = 'neo-morph'
const pct = (value: number) => Math.max(0,Math.min(100,value))

type BarPoint = { label:string; detail?:string; current:number; previous:number }
type BarLabels = { chart:string; current:string; previous:string; difference:string; hint:string }
export function CapsuleComparison({points,max,format,formatAxis,labels,selectionKey}:{points:BarPoint[];max:number;format:(value:number)=>string;formatAxis:(value:number)=>string;labels:BarLabels;selectionKey?:string|number}) {
  const [hover,setHover]=useState<number|null>(null)
  const [focused,setFocused]=useState<number|null>(null)
  const [pin,setPin]=useState<{index:number;key?:string|number}|null>(null)
  const index=hover??focused??(pin?.key===selectionKey?pin?.index:null)
  const selected=index==null?undefined:points[index]
  const range=Math.max(1,max)
  const delta=(p:BarPoint)=>`${p.current-p.previous<0?'−':p.current-p.previous>0?'+':''}${format(Math.abs(p.current-p.previous))}`
  const previousFill='bg-linear-to-r from-[#a0a7c1] to-[#6b6f8e] shadow-[2px_2px_5px_#54638445,inset_1px_1px_2px_#ffffff85]'
  const [started,setStarted]=useState(false)
  return <figure aria-label={labels.chart} onPointerLeave={()=>setHover(null)} className="relative min-w-0">
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-1 sm:gap-x-3">
      <div className="flex h-[170px] flex-col justify-between py-1 text-xs font-semibold text-muted">{[1,.75,.5,.25,0].map(n=><span key={n}>{formatAxis(n*range)}</span>)}</div>
      <div className="grid min-w-0 items-start gap-x-0.5 sm:gap-x-2" style={{gridTemplateColumns:`repeat(${points.length},minmax(0,1fr))`}}>
        {points.map((p,i)=><button type="button" key={i} aria-pressed={pin?.key===selectionKey&&pin?.index===i}
          aria-label={`${p.detail??p.label}. ${labels.current}: ${format(p.current)}. ${labels.previous}: ${format(p.previous)}. ${labels.difference}: ${delta(p)}.`}
          onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(i)}} onFocus={()=>setFocused(i)} onBlur={()=>setFocused(null)}
          onClick={()=>{if(pin?.index===i&&pin.key===selectionKey){setPin(null);setFocused(null);setHover(null)}else setPin({index:i,key:selectionKey})}}
          onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setHover(null);setFocused(null);setPin(null)}}}
          className="relative flex min-w-0 flex-col items-center rounded-md pb-1 text-navy">
          <span onAnimationEnd={()=>setStarted(true)} className={`flex h-[170px] w-full items-end justify-center gap-0.5 px-0.5 pb-1 transition-[transform,opacity] duration-200 ease-out sm:gap-1 sm:px-1 ${selected?(i===index?'motion-safe:-translate-y-1.5':'opacity-80'):''}`}>
            <span className={`${dataWell} relative block h-full w-full max-w-11 rounded-full`}>
              <span className={`${morph} absolute inset-x-[2px] bottom-[3px] rounded-full ${indigo} ${raisedFill} ${started?'':'origin-bottom neo-grow'}`} style={{height:`${pct(p.current/range*100)*.96}%`}}/>
            </span>
            <span className={`${morph} block w-[30%] max-w-3.5 shrink-0 rounded-full ${previousFill} ${started?'':'origin-bottom neo-grow'}`} style={{height:`${pct(p.previous/range*100)*.96}%`}}/>
          </span>
          <span className="mt-2 w-full text-center text-xs leading-tight font-semibold [overflow-wrap:anywhere]">{p.label}</span>
        </button>)}
      </div>
    </div>
    {selected&&<div className={`${dataSurface} pointer-events-none absolute top-0 z-20 w-[min(15rem,calc(100%-8px))] rounded-md p-3 text-sm text-navy`} style={{left:`clamp(4px, calc(${((index??0)+.5)/points.length*100}% - 7.5rem), max(4px, calc(100% - 15rem)))`}}>
      <p className="mb-1 font-extrabold">{selected.detail??selected.label}</p>
      <dl className="space-y-0.5">{[[labels.current,format(selected.current)],[labels.previous,format(selected.previous)],[labels.difference,delta(selected)]].map(([label,value])=><div key={label} className="flex items-start justify-between gap-2"><dt className="text-muted">{label}</dt><dd className="shrink-0 font-bold">{value}</dd></div>)}</dl>
    </div>}
    <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-navy">
      <span className="flex items-center gap-2"><span className={`h-2.5 w-4 rounded-full ${indigo}`}/>{labels.current}</span>
      <span className="flex items-center gap-2"><span className={`h-2 w-4 rounded-full ${previousFill}`}/>{labels.previous}</span>
    </figcaption>
    <p className="mt-1 text-sm text-muted">{labels.hint}</p>
  </figure>
}

export function RingGauge({value,half=false,label,children}:{value:number;half?:boolean;label?:string;children?:ReactNode}) {
  const d=half?'M7 49a43 43 0 0 1 86 0':'M50 7a43 43 0 1 1 0 86a43 43 0 1 1 0-86'
  const id=useId()
  return <div className={`relative shrink-0 ${half?'w-28':'size-10'}`} aria-hidden={label?undefined:true} role={label?'img':undefined} aria-label={label}>
    <svg aria-hidden="true" viewBox={half?'0 0 100 57':'0 0 100 100'} className="block w-full overflow-visible">
      <defs><linearGradient id={id}><stop stopColor="#4f5df5"/><stop offset="1" stopColor="#3730a3"/></linearGradient></defs>
      <path d={d} fill="none" stroke="#bec3d9" strokeWidth="11" strokeLinecap="round" className="drop-shadow-[0_1px_1px_#ffffff]"/>
      <path d={d} fill="none" stroke={`url(#${id})`} strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100-pct(value)} className={`${morph} neo-sweep drop-shadow-[1px_2px_2px_#3730a350]`} opacity={value>0?1:0}/>
    </svg>
    {children&&<span aria-hidden="true" className="absolute inset-x-0 bottom-0 text-center text-base leading-tight font-extrabold">{children}</span>}
  </div>
}

export function DataDonut({segments,total,totalLabel}:{segments:{label:string;share:number;value:string;color:string}[];total:string;totalLabel:string}) {
  const mask=useId()
  const path="M80 16a64 64 0 1 1 0 128a64 64 0 1 1 0-128"
  return <div className="flex flex-wrap items-center justify-center gap-4">
    <div className="relative size-40 shrink-0">
      <svg aria-hidden="true" viewBox="0 0 160 160" className="size-full overflow-visible drop-shadow-[3px_5px_6px_#bec3d9]">
        <defs><mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="160" height="160"><path d={path} pathLength="100" fill="none" stroke="white" strokeWidth="28" strokeDasharray="100" className="neo-sweep"/></mask></defs>
        <path d={path} fill="none" stroke="#bec3d9" strokeWidth="23"/>
        <g mask={`url(#${mask})`}>{segments.map((s,i)=>{
          const offset=segments.slice(0,i).reduce((sum,p)=>sum+p.share,0)
          return <g key={i}><path d={path} pathLength="100" fill="none" stroke={s.color} strokeWidth="23" strokeDasharray={`${Math.max(0,s.share-1.1)} 100`} strokeDashoffset={-offset} className={morph}/><path d="M80 20a60 60 0 1 1 0 120a60 60 0 1 1 0-120" pathLength="100" fill="none" stroke="white" strokeOpacity=".24" strokeWidth="4" strokeDasharray={`${Math.max(0,s.share-1.1)} 100`} strokeDashoffset={-offset} className={morph}/></g>
        })}</g>
      </svg>
      <div className={`${dataSurface} absolute inset-[29px] grid place-content-center rounded-full text-center`}><span className="text-sm text-muted">{totalLabel}</span><strong className="text-sm tracking-tight text-navy">{total}</strong></div>
    </div>
    <ul className="min-w-[185px] flex-1 space-y-2.5">{segments.map(s=><li key={s.label} className="flex items-center gap-2 text-sm"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full shadow-soft" style={{backgroundColor:s.color}}/><span className="min-w-0 flex-1 font-semibold">{s.label}</span><span className="text-right">{s.value} <span className="text-muted">· {s.share}%</span></span></li>)}</ul>
  </div>
}

export function DataProgress({value}:{value:number}) {
  return <span aria-hidden="true" className={`${dataWell} block h-2 rounded-full p-[1px]`}><span className={`${indigo} ${raisedFill} ${morph} neo-grow-x block h-full origin-left rounded-full`} style={{width:`${pct(value)}%`}}/></span>
}

export function DataMini({type,values}:{type:'spark'|'ring'|'capsules'|'segments';values:number[]}) {
  if(type==='ring')return <RingGauge value={values[0]??0}/>
  if(type==='spark'){
    const max=Math.max(...values,1)
    const d=Array.from({length:7},(_,i)=>{
      const pos=i/6*Math.max(0,values.length-1), lo=Math.floor(pos), hi=Math.ceil(pos)
      const v=(values[lo]??0)+((values[hi]??0)-(values[lo]??0))*(pos-lo)
      return `${i?'L':'M'}${3+i*74/6} ${33-v/max*27}`
    }).join(' ')
    return <svg viewBox="0 0 80 36" aria-hidden="true" className="neo-grow-x h-9 w-[min(100%,80px)] origin-left overflow-visible"><path fill="none" stroke="#4f5df5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d={d} className="neo-morph" style={{d:`path("${d}")`} as CSSProperties}/></svg>
  }
  if(type==='segments'){
    const count=Math.round(pct(values[0]??0)/20)
    return <span aria-hidden="true" className={`${dataWell} flex h-5 max-w-full items-center gap-[3px] rounded-full px-1.5`}>{Array.from({length:5},(_,i)=><span key={i} className={`h-2.5 w-2 rounded-full transition-colors duration-300 ease-out ${i<count?'bg-[#ad6a3f] shadow-soft':'bg-[#bec3d9]'}`}/>)}</span>
  }
  return <span aria-hidden="true" className="flex h-8 max-w-full items-end gap-1">{values.map((v,i)=><span key={i} className={`${morph} neo-grow w-2.5 origin-bottom rounded-full ${i===0?`${indigo} ${raisedFill}`:'bg-[#a0a7c1] shadow-soft'}`} style={{height:`${pct(v)}%`}}/>)}</span>
}
