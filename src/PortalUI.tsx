import { useState, type ReactNode } from 'react'
import { Button, Card, Dropdown, Input, Modal, Textarea, inset } from './UI'
import { Blank, Chip, Field, Notice } from './FulfilmentUI'

export const row='flex flex-wrap items-center gap-2'
export const copy='text-sm leading-relaxed text-copy'
export const metricsGrid='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
export function H({children,level=2,className=''}:{children:ReactNode;level?:1|2|3;className?:string}) {
  return <div role="heading" aria-level={level} className={`font-extrabold tracking-tight text-navy ${className}`}>{children}</div>
}
export function Panel({title,description,action,children,index=1}:{title:string;description?:string;action?:ReactNode;children:ReactNode;index?:number}) {
  return <Card index={index} className="min-w-0 space-y-4 p-4 sm:p-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><H className="text-xl">{title}</H>{description&&<p className={`mt-1 ${copy}`}>{description}</p>}</div>{action}</header>
    {children}
  </Card>
}
export function Metric({label,value,note,index=1}:{label:string;value:ReactNode;note?:string;index?:number}) {
  return <Card index={index} className="min-w-0 space-y-1 p-4"><p className="text-sm font-bold text-copy">{label}</p><p className="break-words text-2xl font-extrabold tracking-tight tabular-nums text-navy">{value}</p>{note&&<p className={copy}>{note}</p>}</Card>
}
export function Status({value}:{value:string}) {
  const tone=/^(Active|Approved|Listed|Verified|Settled|Published|Resolved|Received|Submitted)$/.test(value)?'good':/Rejected|Declined|Suspended|Discrepancy|Cancelled/i.test(value)?'error':/Pending|Awaiting|Open|Requested|Packing|Paused|In review/i.test(value)?'warn':'info'
  return <Chip tone={tone} icon={tone==='good'?'check':tone==='error'||tone==='warn'?'alert':'orders'}>{value}</Chip>
}
export function Facts({pairs}:{pairs:[string,ReactNode][]}) {
  return <dl className={`${inset} grid gap-3 p-3 text-sm sm:grid-cols-2`}>{pairs.map(([label,value])=><div key={label} className="min-w-0"><dt className="font-bold text-copy">{label}</dt><dd className="mt-1 break-words font-semibold text-navy">{value}</dd></div>)}</dl>
}
export type TableRow={id:string;status:string;search:string;cells:ReactNode[]}
export const entry=(id:string,status:string,search:string,...cells:ReactNode[]):TableRow=>({id,status,search,cells})
export function Open({label,action,text='Open'}:{label:string;action:()=>void;text?:string}) {
  return <Button aria-label={`${text} ${label}`} onClick={action}>{text}</Button>
}
export function Grid({label,heads,rows,empty='No records yet'}:{label:string;heads:string[];rows:TableRow[];empty?:string}) {
  const [query,setQuery]=useState(''),[filter,setFilter]=useState('All statuses'),[page,setPage]=useState(0)
  const filters=['All statuses',...new Set(rows.map(r=>r.status))],activeFilter=filters.includes(filter)?filter:'All statuses'
  const filtered=rows.filter(r=>(activeFilter==='All statuses'||r.status===activeFilter)&&`${r.id} ${r.search} ${r.status}`.toLowerCase().includes(query.trim().toLowerCase()))
  const size=4,last=Math.max(0,Math.ceil(filtered.length/size)-1),i=Math.min(page,last)
  const clear=()=>{setQuery('');setFilter('All statuses');setPage(0)}
  return <div className="min-w-0 space-y-3">
    <div className={row}><Input type="search" className="sm:max-w-xs" aria-label={`Search ${label}`} placeholder={`Search ${label.toLowerCase()}`} value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/><Dropdown label={`Filter ${label} by status`} options={filters} selected={filters.indexOf(activeFilter)} onChange={n=>{setFilter(filters[n]);setPage(0)}}/>{(query||activeFilter!=='All statuses')&&<Button kind="ghost" onClick={clear}>Clear filters</Button>}</div>
    {!filtered.length?<Blank title={rows.length?'No matching records':empty} text={rows.length?'Try another search or status filter.':'Records will appear here when there is activity in this demo.'}/>:<>
      <div role="region" aria-label={label} tabIndex={0} className="max-w-full overflow-x-auto rounded-md p-0.5 focus-visible:outline-2 focus-visible:outline-accent-deep"><table className="w-full min-w-max text-left text-sm tabular-nums"><caption className="sr-only">{label}</caption><thead className={inset}><tr>{heads.map(h=><th key={h} scope="col" className="px-3 py-3">{h}</th>)}</tr></thead><tbody>{filtered.slice(i*size,(i+1)*size).map(r=><tr key={r.id} className="neo-row-in even:bg-lavender/30">{r.cells.map((c,j)=><td key={j} className="max-w-xs px-3 py-2 align-middle text-copy [overflow-wrap:anywhere]">{c}</td>)}</tr>)}</tbody></table></div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-copy"><p aria-live="polite">{i*size+1}–{Math.min(filtered.length,(i+1)*size)} of {filtered.length} records</p><div className={row}><Button disabled={i===0} onClick={()=>setPage(i-1)}>Previous</Button><Button disabled={i>=last} onClick={()=>setPage(i+1)}>Next</Button></div></div>
    </>}
  </div>
}
export type FieldModel={key:string;label:string;type?:'note'|'email'|'date'|'number';initial?:string|number;optional?:boolean;choices?:string[];min?:number;max?:number;step?:string}
export type DialogModel={title:string;body?:ReactNode;message?:string;fields?:FieldModel[];submit?:string;danger?:boolean;save?:(v:Record<string,string>)=>void|string}
export const field=(key:string,label:string,options:Partial<FieldModel>={}):FieldModel=>({key,label,...options})
export const note=(label='Reason',optional=false,initial='')=>field('note',label,{type:'note',optional,initial})
export const dateField=(key:string,label:string,initial:string)=>field(key,label,{type:'date',initial})
export function PortalDialog({model,close}:{model:DialogModel|null;close:()=>void}) {
  return <Modal open={!!model} onClose={close} title={model?.title??''}>{model&&<Editor key={model.title} model={model} close={close}/>}</Modal>
}
function Editor({model,close}:{model:DialogModel;close:()=>void}) {
  const [selected,setSelected]=useState<Record<string,string>>(()=>Object.fromEntries((model.fields??[]).filter(f=>f.choices).map(f=>[f.key,String(f.initial??f.choices![0]??'')])))
  const [error,setError]=useState('')
  return <>{model.body}{!model.save?null:<form className="space-y-3" onSubmit={e=>{
    e.preventDefault()
    const v={...Object.fromEntries([...new FormData(e.currentTarget)].map(([k,x])=>[k,String(x).trim()])),...selected}
    if(model.fields?.some(f=>!f.optional&&!v[f.key])){setError('Complete the required fields.');return}
    const message=model.save!(v);if(message)setError(message);else close()
  }}>
    {model.message&&<p className={copy}>{model.message}</p>}
    {model.fields?.map(f=>f.choices?<div className="space-y-1.5" key={f.key}><p className="text-sm font-bold">{f.label}</p><Dropdown label={f.label} options={f.choices} selected={Math.max(0,f.choices.indexOf(selected[f.key]))} onChange={i=>setSelected(v=>({...v,[f.key]:f.choices![i]}))}/></div>:
      <Field key={f.key} label={f.label}>{f.type==='note'?<Textarea name={f.key} className="min-h-24 py-2" maxLength={260} defaultValue={f.initial} required={!f.optional}/>:<Input name={f.key} type={f.type??'text'} maxLength={100} defaultValue={f.initial} min={f.min} max={f.max} step={f.step} required={!f.optional}/>}</Field>)}
    {error&&<Notice>{error}</Notice>}<div className={`${row} justify-end`}><Button onClick={close}>Cancel</Button><Button kind={model.danger?'danger':'primary'} type="submit">{model.submit??'Save demo record'}</Button></div>
  </form>}</>
}
