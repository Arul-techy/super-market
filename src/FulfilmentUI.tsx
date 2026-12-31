import { useEffect, useState, type ReactNode } from 'react'
import { Button, Card, inset } from './UI'
import { phases, timestamp, type Flow, type Phase } from './fulfilment-data'

const paths:Record<string,string>={
  orders:'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5', box:'m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Zm-9 4.5 9 4.5 9-4.5M12 12v9m-5-15 9 4.5',
  clock:'M12 7v5l4 2m5-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', check:'m5 12 4 4L19 6', arrow:'M4 12h16m-6-6 6 6-6 6', alert:'M12 8v5m0 3h.01M12 3 2 21h20Z',
  store:'M3 9l2-5h14l2 5v12H3V9Zm0 0h18m-6 12v-7H9v7', truck:'M2 5h12v12H2Zm12 5h4l4 4v3h-8M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  pin:'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z', shield:'M12 2l8 4v6c0 4-3 8-8 10-5-2-8-6-8-10V6zM8 12l3 3 5-6',
  camera:'M3 7h4l2-3h6l2 3h4v13H3Zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', scan:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M7 8v8m3-8v8m4-8v8m3-8v8',
  money:'M2 6h20v12H2zM8 9h8m-8 3h8m-4-3c3 0 3 6-4 5l6 3', user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  help:'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z', search:'M20 20l-5-5m2-4a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
}
export function FIcon({name,size=20}:{name:string;size?:number}) {return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]??paths.orders}/></svg>}
export function Chip({children,tone='info',icon}:{children:ReactNode;tone?:'info'|'good'|'warn'|'error';icon?:string}) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold ${tone==='error'?'bg-red-100 text-error':tone==='warn'?'bg-amber-100 text-warning':tone==='good'?'bg-green-100 text-success':'bg-lavender text-accent-deep'}`}><FIcon name={icon??(tone==='good'?'check':tone==='info'?'orders':tone==='warn'?'clock':'alert')} size={14}/>{children}</span>
}
export function PhaseChip({phase,ta=false}:{phase:Phase;ta?:boolean}) {
  return <Chip tone={['cancelled','rejected','failed'].includes(phase)?'error':phase==='delivered'?'good':phase==='placed'?'warn':'info'} icon={phase==='dispatched'?'truck':phase==='ready'?'box':undefined}>{phases[phase][ta?1:0]}</Chip>
}
export function Timeline({flow,ta=false}:{flow:Flow;ta?:boolean}) {
  return <ol className="space-y-3">{[...flow.events].reverse().map((e,i)=><li key={`${e.at}-${e.label[0]}`} className="flex items-start gap-3 text-sm"><span className={`${inset} grid size-8 shrink-0 place-items-center rounded-full ${i===0?'text-accent-deep':'text-copy'}`}><FIcon name={i===0?'check':'clock'} size={15}/></span><div className="min-w-0"><p className="font-bold text-navy">{e.label[ta?1:0]}</p><time className="text-copy" dateTime={new Date(e.at).toISOString()}>{timestamp(e.at)}</time>{e.note&&<p className="mt-0.5 break-words text-copy">{e.note}</p>}</div></li>)}</ol>
}
export function Blank({title,text,icon='box',action}:{title:string;text:string;icon?:string;action?:ReactNode}) {return <div className="grid justify-items-center gap-2 px-4 py-8 text-center"><div className={`${inset} grid size-12 place-items-center rounded-full text-accent-deep`}><FIcon name={icon} size={23}/></div><h2 className="text-lg font-extrabold text-navy">{title}</h2><p className="max-w-sm text-sm text-copy">{text}</p>{action}</div>}
export function Field({label,children}:{label:string;children:ReactNode}) {return <label className="grid min-w-0 gap-1.5 text-sm font-bold text-navy">{label}{children}</label>}
export function Notice({children,tone='error'}:{children:ReactNode;tone?:'error'|'warn'|'info'}) {return <div role={tone==='error'?'alert':'status'} className={`flex items-start gap-2 rounded-md p-3 text-sm font-semibold ${tone==='error'?'bg-red-100 text-error':tone==='warn'?'bg-amber-100 text-warning':'bg-lavender text-accent-deep'}`}><FIcon name={tone==='info'?'orders':'alert'} size={17}/><div className="min-w-0 break-words">{children}</div></div>}
export function PhoneAction({children,onClick,disabled,type='button'}:{children:ReactNode;onClick?:()=>void;disabled?:boolean;type?:'button'|'submit'}) {
  return <Button kind="primary" type={type} disabled={disabled} onClick={onClick} className="min-h-14 w-full bg-accent-deep! bg-none! px-4 text-base">{children}</Button>
}
export function Panel({title,children,index=0}:{title:string;children:ReactNode;index?:number}) {return <Card index={index} className="min-w-0 space-y-3 p-4"><h2 className="text-lg font-extrabold text-navy">{title}</h2>{children}</Card>}
export function useClock(enabled:boolean) {
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{if(!enabled)return;setNow(Date.now());const timer=window.setInterval(()=>setNow(Date.now()),1000);return ()=>window.clearInterval(timer)},[enabled])
  return now
}
export function useOffline() {
  const [online,setOnline]=useState(navigator.onLine)
  useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return ()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update)}},[])
  return !online
}
