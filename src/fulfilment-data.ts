import { catalog, defaultAddress, initialOrder, listed, slots, totals, type Bilingual, type CartLine, type Order } from './customer-data'

export type Phase = 'placed'|'picking'|'packing'|'ready'|'assigned'|'dispatched'|'delivered'|'rejected'|'cancelled'|'failed'
export const phases:Record<Phase,Bilingual>={
  placed:['Awaiting acceptance','ஏற்புக்காக காத்திருக்கிறது'],picking:['Picking','பொருட்கள் சேகரிப்பு'],packing:['Packing','பொதி செய்கிறது'],ready:['Ready for pickup','பெறுவதற்குத் தயார்'],assigned:['Partner assigned','விநியோக நபர் நியமிக்கப்பட்டார்'],dispatched:['Out for delivery','விநியோகத்தில்'],delivered:['Delivered','வழங்கப்பட்டது'],rejected:['Rejected','நிராகரிக்கப்பட்டது'],cancelled:['Cancelled','ரத்து செய்யப்பட்டது'],failed:['Delivery failed','விநியோகம் தோல்வியடைந்தது'],
}
export const aisleNames=['01 · Fresh produce','02 · Chilled dairy','03 · Rice & pantry','04 · Snacks & biscuits','05 · Beverages']
export const partner={id:'DP-207',name:'Arun Kumar',vehicle:'TN 09 BX 2047'}
export type Revision={line:number;replacement:number;qty:number;reason:string;revised:number;state:'pending'|'accepted'|'declined'}
type Event={label:Bilingual;at:number;note?:string}
export type Flow = {
  phase:Phase; deadline:number; picked:number[]; packages:number; events:Event[]; offerUntil?:number; declined?:boolean
  partnerId?:string; pickupVerified?:boolean; revision?:Revision; refund:number; original:number; reason?:string
  proof?:{kind:'OTP'|'Photo';image?:string}; coupon?:boolean; customer:string
}
export type MarketOrder=Order & {flow?:Flow}
export type Driver={signed:boolean;kyc:'not-started'|'in-review'|'verified';available:boolean; ticket?:string}
export const initialDriver:Driver={signed:false,kyc:'not-started',available:false}
const min=60_000
const windowMs=12*min
export const pickupCode=(o:MarketOrder)=>`PU-${o.id.split('-').at(-1)}`
export const deliveryCode=(o:MarketOrder)=>String(410000+Number(o.id.split('-').at(-1)))
export const distance=(o:MarketOrder)=>o.cart.store===0?2.4:o.cart.store===1?3.1:4.2
export const earnings=(o:MarketOrder)=>Math.round(36+distance(o)*6)
export const quantity=(o:MarketOrder)=>o.cart.lines.reduce((n,l)=>n+l.qty,0)
export const remaining=(until:number,now:number)=>Math.max(0,Math.ceil((until-now)/1000))
export const timerText=(seconds:number)=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
export const timestamp=(n:number)=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short'}).format(n)
export const isTerminal=(p:Phase)=>['delivered','cancelled','rejected','failed'].includes(p)
export const activeJob=(o:MarketOrder)=>o.flow?.partnerId===partner.id&&(o.flow.phase==='assigned'||o.flow.phase==='dispatched')
export const holdsStock=(o:MarketOrder)=>o.id!==initialOrder.id&&(o.stage>=0||o.flow?.phase==='failed')
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100

export function placed(o:Order,customer:string,coupon=false):MarketOrder {
  return {...o,flow:{phase:'placed',deadline:o.at+windowMs,picked:[],packages:1,events:[{label:['Order placed','ஆர்டர் பெறப்பட்டது'],at:o.at}],refund:0,original:o.total,customer,coupon}}
}
export function seedOrders():MarketOrder[] {
  const cart={store:0,lines:[{id:2,qty:2,substitute:true},{id:1,qty:3,substitute:true},{id:0,qty:1,substitute:false}]}
  return [placed({id:'MM-1041',at:Date.now()-40_000,cart,address:defaultAddress,slot:slots[0],total:totals(cart).total,method:0,stage:0},'Meena Rajan'),initialOrder]
}
export function alternatives(order:MarketOrder,l:CartLine) {
  const current=listed(l.id,order.cart.store)
  return catalog.filter(p=>p.id!==l.id&&p.category===current.product.category&&!order.cart.lines.some(row=>row.id===p.id)&&listed(p.id,order.cart.store).price<=current.price&&listed(p.id,order.cart.store).qty>0)
}
function changeCart(o:MarketOrder,r:Pick<Revision,'line'|'replacement'|'qty'>) {
  return {...o.cart,lines:o.cart.lines.flatMap(l=>l.id!==r.line?[l]:r.qty>0?[{...l,id:r.replacement,qty:r.qty}]:[])}
}
export function revisionTotal(o:MarketOrder,r:Pick<Revision,'line'|'replacement'|'qty'>) {
  const cart=changeCart(o,r)
  if(!cart.lines.length)return 0
  // Preserve the original offer even when the remaining basket is below its entry threshold.
  const regular=cart.lines.reduce((n,l)=>n+listed(l.id,cart.store).price*l.qty,0)
  const amounts=totals(cart)
  return round(regular*(o.flow?.coupon?0.95:1)+amounts.fee+amounts.pack)
}
export type Command =
  | {type:'accept'|'pack'|'reoffer'|'acceptJob'|'declineJob'}
  | {type:'reject'|'cancel'|'fail';reason:string}
  | {type:'pick';line:number}
  | {type:'propose';line:number;replacement:number;qty:number;reason:string}
  | {type:'consent';yes:boolean}
  | {type:'ready';packages:number}
  | {type:'verify';code:string;packages:number}
  | {type:'dispatch';partnerId:string}
  | {type:'deliver';otp?:string;image?:string;cod:boolean}
export type Send=(id:string,command:Command)=>string

export function transition(o:MarketOrder,a:Command,now:number,orders:MarketOrder[],driver:Driver):MarketOrder|string {
  const f=o.flow
  if(!f)return 'This archived order is read-only.'
  const {phase}=f
  const event=(label:Bilingual,patch:Partial<Flow>={},props:Partial<Order>={},note?:string):MarketOrder=>
    ({...o,...props,flow:{...f,...patch,events:[...f.events,{label,at:now,note}]}})
  const invalid='This action is no longer available for the order’s current status.'
  if(isTerminal(phase))return invalid
  switch(a.type){
    case 'accept':
      if(phase!=='placed')return invalid
      if(now>=f.deadline)return 'The acceptance deadline expired. Close the order with a reason.'
      return event(['Accepted · picking started','ஏற்கப்பட்டது · சேகரிப்பு தொடங்கியது'],{phase:'picking'},{stage:1})
    case 'reject':
    case 'cancel': {
      if(a.type==='reject'?phase!=='placed':phase==='dispatched')return invalid
      const reason=a.reason.trim()
      if(!reason)return 'Enter a reason before closing the order.'
      const next=a.type==='reject'?'rejected':'cancelled'
      return event(phases[next],{phase:next,reason,refund:o.method===2?0:f.original},{stage:-1},reason)
    }
    case 'pick':
      if(phase!=='picking'||!o.cart.lines.some(l=>l.id===a.line)||f.revision?.state==='pending'&&f.revision.line===a.line)return invalid
      return {...o,flow:{...f,picked:f.picked.includes(a.line)?f.picked.filter(id=>id!==a.line):[...f.picked,a.line]}}
    case 'propose': {
      if(phase!=='picking'||f.revision?.state==='pending')return invalid
      const l=o.cart.lines.find(l=>l.id===a.line), reason=a.reason.trim()
      if(!l||!reason||!Number.isInteger(a.qty)||a.qty<0||a.qty>l.qty)return 'Enter a valid available quantity and a reason.'
      const isReplacement=a.replacement!==a.line
      if(!isReplacement&&a.qty===l.qty)return 'Choose a smaller quantity or a substitute.'
      if(isReplacement){
        if(!l.substitute||a.qty===0||!alternatives(o,l).some(p=>p.id===a.replacement))return 'Choose an eligible replacement for this line.'
        const reserved=orders.filter(x=>holdsStock(x)&&x.cart.store===o.cart.store).reduce((n,x)=>n+(x.cart.lines.find(row=>row.id===a.replacement)?.qty??0),0)
        if(a.qty+reserved>listed(a.replacement,o.cart.store).qty)return 'Not enough stock for the replacement. Lower the quantity.'
      }
      const revised=revisionTotal(o,a)
      if(revised>o.total)return 'A substitution cannot raise the amount payable.'
      return event(['Change sent for customer approval','வாடிக்கையாளர் ஒப்புதலுக்கு மாற்றம் அனுப்பப்பட்டது'],{revision:{line:a.line,replacement:a.replacement,qty:a.qty,reason,revised,state:'pending'},picked:f.picked.filter(id=>id!==a.line)}, {},reason)
    }
    case 'consent': {
      const r=f.revision
      if(phase!=='picking'||!r||r.state!=='pending')return invalid
      if(!a.yes)return event(['Customer declined change','மாற்றத்தை வாடிக்கையாளர் மறுத்தார்'],{revision:{...r,state:'declined'}})
      const cart=changeCart(o,r), refund=o.method===2?0:round(f.original-r.revised)
      const flags:Partial<Flow>={revision:{...r,state:'accepted'},refund}
      if(!cart.lines.length)return event(['Customer approved removal · order cancelled','பொருள் நீக்கம் ஏற்கப்பட்டது · ஆர்டர் ரத்து'],{...flags,phase:'cancelled',reason:'No items available'},{cart,total:0,stage:-1})
      return event(['Customer approved change','மாற்றத்தை வாடிக்கையாளர் ஏற்றார்'],flags,{cart,total:r.revised})
    }
    case 'pack':
      if(phase!=='picking'||(f.revision?.state==='pending'||f.revision?.state==='declined')||!o.cart.lines.length||o.cart.lines.some(l=>!f.picked.includes(l.id)))return 'Resolve any changes and check off every line first.'
      return event(['Picking confirmed · packing started','சேகரிப்பு முடிந்தது · பொதி தொடங்கியது'],{phase:'packing'})
    case 'ready':
      if(phase!=='packing')return invalid
      if(!Number.isInteger(a.packages)||a.packages<1||a.packages>20)return 'Enter a package count from 1 to 20.'
      return event(phases.ready,{phase:'ready',packages:a.packages,offerUntil:now+3*min},{stage:2})
    case 'reoffer':
      if(phase!=='ready'||(!f.declined&&(f.offerUntil??0)>now))return invalid
      return event(['Delivery offer sent again','விநியோக வாய்ப்பு மீண்டும் அனுப்பப்பட்டது'],{offerUntil:now+3*min,declined:false})
    case 'acceptJob':
    case 'declineJob':
      if(phase!=='ready'||f.declined||(f.offerUntil??0)<=now)return 'This offer has expired or is no longer available.'
      if(!driver.available||driver.kyc!=='verified'||!driver.signed)return 'Verify your demo profile and go available first.'
      if(a.type==='declineJob')return event(['Partner declined offer','விநியோக வாய்ப்பு மறுக்கப்பட்டது'],{declined:true})
      if(orders.some(activeJob))return 'Finish the current job before taking another.'
      return event(phases.assigned,{phase:'assigned',partnerId:partner.id}, {},partner.name)
    case 'verify':
      if(phase!=='assigned'||f.partnerId!==partner.id||f.pickupVerified)return invalid
      if(a.code.trim().toUpperCase()!==pickupCode(o))return 'That order code does not match this pickup.'
      if(a.packages!==f.packages)return 'Package count differs from the packing slip. Check with the store.'
      return event(['Partner verified pickup code and package count','விநியோக நபர் குறியீட்டையும் பொதி எண்ணிக்கையையும் சரிபார்த்தார்'],{pickupVerified:true})
    case 'dispatch':
      if(phase!=='assigned'||!f.pickupVerified)return 'Wait for the partner to verify the pickup code and packages.'
      if(a.partnerId.trim().toUpperCase()!==f.partnerId)return 'Partner ID does not match the assigned partner.'
      return event(['Handed over · dispatched','ஒப்படைக்கப்பட்டது · அனுப்பப்பட்டது'],{phase:'dispatched'},{stage:3},`${f.packages} package(s) · ${partner.id}`)
    case 'deliver':
      if(phase!=='dispatched')return invalid
      if(o.method===2&&!a.cod)return 'Confirm the demo cash collection first.'
      if(a.image?!/^data:image\/(jpeg|png|webp);base64,/.test(a.image):a.otp?.trim()!==deliveryCode(o))return a.image?'Use a valid JPEG, PNG or WebP photo.':'The delivery OTP does not match. Ask the customer to check it.'
      return event(phases.delivered,{phase:'delivered',proof:{kind:a.image?'Photo':'OTP',image:a.image}},{stage:4},a.image?'Photo proof confirmed':'OTP verified')
    case 'fail':
      if(phase!=='dispatched')return invalid
      if(!a.reason.trim())return 'Choose why delivery failed.'
      return event(phases.failed,{phase:'failed',reason:a.reason,refund:o.method===2?0:f.original},{stage:-1},a.reason)
  }
}
