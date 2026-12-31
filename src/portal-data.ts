import { day, id, round, supplierById, type Data, type Order } from './operations-data'
import type { PortalRole } from './setup-data'

export const supplierAccountId='SR-101'
export type AuditActor=PortalRole|'Store manager'|'Owner'
export type Audit={id:string;at:number;actor:AuditActor;action:string;target:string;note:string}
export type Application={id:string;name:string;area:string;contact:string;documents:string[];status:'Pending review'|'Information requested'|'Approved'|'Rejected';note?:string;submitted:string}
export type StoreRecord={id:string;name:string;area:string;status:'Active'|'Suspended';application?:string;activated:string;plan:number|null;subscription:'Not configured'|'Trial'|'Active'|'Paused'}
export type SupplierDocument={id:string;name:string;reference:string;expiry:string;status:'Pending review'|'Verified'|'Rejected'}
export type SupplierProfile={name:string;contact:string;email:string;area:string;terms:string;docs:SupplierDocument[]}
export type Listing={id:string;supplier:string;sku:string;name:string;category:string;pack:string;status:'Listed'|'Draft'|'Pending review'|'Rejected';rate:number;minimum:number;effective:string;reason?:string}
export type QuoteRequest={id:string;supplier:string;store:string;item:string;qty:number;due:string;branch?:number;product?:string;quote?:{rate:number;lead:number;note:string;at:number}}
export type Invoice={id:string;order:string;supplier:string;ref:string;day:string;due:string;amount:number;settled?:string}
export type Case={id:string;label:string;ref:string;status:'Open'|'In review'|'Resolved';note:string;updated:string}
export type Commission={store:string;rate:number;effective:string;note:string}
export type Settlement={id:string;payee:string;period:string;gross:number;refunds:number;fees:number;commission:number;delivery:number;status:'Pending'|'Settled';settled?:string}
export type Promotion={id:string;label:string;audience:string;from:string;to:string;status:'Draft'|'Published'|'Paused'}
export type PortalState={
  profiles:Record<string,SupplierProfile>; applications:Application[];stores:StoreRecord[];listings:Listing[];requests:QuoteRequest[];invoices:Invoice[];
  suspended:string[];partnerReview:Record<string,'Verified'|'Rejected'>;disputes:Case[];support:Case[];commissions:Commission[];settlements:Settlement[];promotions:Promotion[];
  audit:Audit[];settings:{label:string;email:string;review:boolean}
}
export const withAudit=(d:PortalState,actor:AuditActor,action:string,target:string,note:string):PortalState=>({...d,audit:[{id:id('AUD'),at:Date.now(),actor,action,target,note},...d.audit]})
export const releasedToSupplier=(o:Order)=>['Approved','Part received','Received'].includes(o.stage)||o.stage==='Cancelled'&&(!!o.supplierUpdate||!!o.supplierInvoice||!!o.supplierReleased)
export function invoiceStatus(invoice:Invoice,ops:Data) {
  if(invoice.settled)return 'Settled'
  const linked=ops.receipts.filter(r=>r.order===invoice.order&&r.stage==='Posted'&&r.invoice?.ref.toUpperCase()===invoice.ref.toUpperCase())
  if(!linked.length)return 'Awaiting receipt match'
  const matched=linked.every(r=>r.invoice?.matched)&&round(linked.reduce((n,r)=>n+(r.invoice?.amount??0),0))===invoice.amount
  return matched?'Ready for settlement':'Match discrepancy'
}
export const netSettlement=(s:Settlement)=>round(s.gross-s.refunds-s.fees-s.commission+s.delivery)
export function initialPortal():PortalState {
  const s=supplierById(supplierAccountId)
  return {
    profiles:{[s.id]:{name:s.name,contact:s.contact,email:s.email,area:s.place,terms:s.terms,docs:[
      {id:'DOC-101',name:'Sample business registration',reference:'KAT-DEMO-01',expiry:'',status:'Verified'},
      {id:'DOC-102',name:'Sample product assurance',reference:'KAT-DEMO-02',expiry:day(20),status:'Pending review'},
    ]}},
    applications:[
      {id:'APP-201',name:'Vaigai Fresh Market',area:'Madurai',contact:'K. Malathi · vaigai@example.test',documents:['Sample business profile','Sample premises record'],status:'Pending review',submitted:day(-1)},
      {id:'APP-202',name:'Kurinji Family Stores',area:'Salem',contact:'B. Mani · kurinji@example.test',documents:['Sample business profile'],status:'Pending review',submitted:day(-2)},
      {id:'APP-203',name:'Noyyal Daily Basket',area:'Tiruppur',contact:'J. Krishnan · noyyal@example.test',documents:['Sample premises record'],status:'Information requested',note:'Provide a sample business profile.',submitted:day(-3)},
      {id:'APP-204',name:'Thenral Grocers',area:'Erode',contact:'S. Devi · thenral@example.test',documents:['Sample business profile','Sample premises record'],status:'Pending review',submitted:day(-4)},
      {id:'APP-205',name:'Thamirabarani Mart',area:'Tirunelveli',contact:'R. Anbu · tamira@example.test',documents:[],status:'Pending review',submitted:day(-5)},
    ],
    stores:[
      {id:'STORE-101',name:'Marudham Market',area:'T. Nagar, Chennai',status:'Active',activated:day(-30),plan:null,subscription:'Not configured'},
      {id:'STORE-102',name:'Mylapore Fresh',area:'Mylapore, Chennai',status:'Active',activated:day(-25),plan:2,subscription:'Trial'},
      {id:'STORE-103',name:'West Mambalam Grocers',area:'West Mambalam, Chennai',status:'Active',activated:day(-22),plan:1,subscription:'Active'},
    ],
    listings:[
      {id:'LIST-101',supplier:s.id,sku:'GR-1001',name:'Ponni Boiled Rice',category:'Grocery',pack:'5 kg',status:'Listed',rate:331.50,minimum:6,effective:day(-5)},
      {id:'LIST-102',supplier:s.id,sku:'GR-1018',name:'Aachi Sambar Powder',category:'Grocery',pack:'100 g',status:'Listed',rate:42.12,minimum:12,effective:day(-5)},
      {id:'LIST-103',supplier:s.id,sku:'SN-4003',name:'Britannia Marie Gold',category:'Snacks',pack:'250 g',status:'Listed',rate:35.10,minimum:12,effective:day(-4)},
      {id:'LIST-104',supplier:s.id,sku:'GR-1022',name:'Udhayam Toor Dal',category:'Grocery',pack:'1 kg',status:'Pending review',rate:131.04,minimum:8,effective:day(-2)},
      {id:'LIST-105',supplier:s.id,sku:'GR-KAT-05',name:'Sona Masoori Rice',category:'Grocery',pack:'5 kg',status:'Draft',rate:286,minimum:6,effective:day()},
      {id:'LIST-106',supplier:'SR-102',sku:'DY-2004',name:'Aavin Standardised Milk',category:'Dairy',pack:'500 mL',status:'Pending review',rate:22.14,minimum:12,effective:day(-1)},
    ],
    requests:[
      {id:'RFQ-301',supplier:s.id,store:'Marudham Market · T. Nagar',item:'Ponni Boiled Rice · 5 kg',qty:30,due:day(4)},
      {id:'RFQ-302',supplier:s.id,store:'Mylapore Fresh',item:'Udhayam Toor Dal · 1 kg',qty:20,due:day(6)},
      {id:'RFQ-303',supplier:'SR-102',store:'West Mambalam Grocers',item:'Aavin milk · 500 mL',qty:48,due:day(5)},
    ],
    invoices:[],suspended:[],partnerReview:{},
    disputes:[{id:'DSP-701',label:'Missing item in sample delivery',ref:'MM-1042',status:'Open',note:'Compare the receipt and pack list before recording a resolution.',updated:day(-1)}],
    support:[{id:'TKT-501',label:'Store onboarding question',ref:'APP-202',status:'Open',note:'Applicant asked what sample information is still needed.',updated:day()}],
    commissions:[{store:'STORE-101',rate:3,effective:day(-5),note:'Illustrative sandbox rate only.'}],
    settlements:[{id:'SET-601',payee:'Marudham Market',period:`${day(-7)} to ${day(-1)}`,gross:8240,refunds:240,fees:80,commission:240,delivery:120,status:'Pending'}],
    promotions:[{id:'PRM-801',label:'Weekend pantry essentials',audience:'Chennai demo stores',from:day(1),to:day(3),status:'Draft'}],
    audit:[],settings:{label:'Marudham Market',email:'support@marudham.example',review:true},
  }
}
