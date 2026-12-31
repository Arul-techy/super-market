import { day, id, round, type Data } from './operations-data'

export const modulePages=['customers','finance','staff','compliance'] as const
export type ModulePage=typeof modulePages[number]
export const moduleLabels=['Customers','Finance','Staff','Compliance']
export const tenderNames=['Cash','UPI','Card','Split','Credit'] as const
export const settlementNames=['Cash','UPI','Card'] as const
export type Sale={id:string;branch:number;day:string;customer:string|null;gross:number;discount:number;tax:number;total:number;cost:number;tender:number;cash:number;lines:{name:string;qty:number;amount:number;product?:string;category?:string}[]}
export type Client={id:string;name:string;phone:string;note:string}
export type FinanceEntry={id:string;branch:number;day:string;kind:'Expense'|'Income'|'Payable';label:string;amount:number;status:'Pending'|'Approved'|'Rejected'|'Open'|'Settled'|'Recorded';due?:string}
export type CreditPayment={id:string;sale:string;day:string;amount:number}
export type Feedback={id:string;customer:string;branch:number;day:string;note:string;rating:number;resolved:boolean}
export type Employee={id:string;branch:number;name:string;role:string;active:boolean}
export const staffViews=['Employees','Attendance','Shifts','Leave','Tasks','Payroll inputs','Permissions'] as const
export type StaffKind=typeof staffViews[1|2|3|4|5]
export type StaffEntry={id:string;employee:string;branch:number;kind:StaffKind;day:string;end?:string;label:string;detail:string;amount?:number;status:string}
export const complianceViews=['Licences','Inspections','Temperature logs','Cleaning','Pest control','Product recalls'] as const
export type CheckKind=typeof complianceViews[0|1|2|3|4]
export type Check={id:string;branch:number;kind:CheckKind;label:string;day:string;due?:string;note:string;temperature?:number;complete:boolean}
export type Recall={id:string;branch:number;product:string;code:string;day:string;due:string;reason:string;closed:boolean}
export type ModuleData={
  customers:Client[];sales:Sale[];refunds:Record<string,{day:string;reason:string}>;payments:CreditPayment[];feedback:Feedback[];
  entries:FinanceEntry[];counts:Record<string,number>;employees:Employee[];staff:StaffEntry[];checks:Check[];recalls:Recall[];
}
export const activeRecall=(recalls:Recall[],branch:number,product:string,code:string)=>recalls.find(r=>!r.closed&&r.branch===branch&&r.product===product&&r.code===code)
export const newId=id
export const ledgerBalance=(d:ModuleData,s:Sale)=>round(s.total-d.payments.filter(p=>p.sale===s.id).reduce((n,p)=>n+p.amount,0))
export const clientSales=(d:ModuleData,branch:number,client:string)=>d.sales.filter(s=>s.branch===branch&&s.customer===client)
export const points=(d:ModuleData,sales:Sale[])=>sales.filter(s=>!d.refunds[s.id]).reduce((n,s)=>n+Math.floor(s.total/100),0)
export function financeTotals(d:ModuleData,branch:number,from:string,to:string) {
  const within=(v:string)=>v>=from&&v<=to
  const sales=d.sales.filter(s=>s.branch===branch&&within(s.day))
  const refunds=d.sales.filter(s=>s.branch===branch&&d.refunds[s.id]&&within(d.refunds[s.id].day))
  const entries=d.entries.filter(e=>e.branch===branch&&within(e.day))
  const sum=(items:Sale[],key:'gross'|'discount'|'total'|'tax'|'cost')=>round(items.reduce((n,s)=>n+s[key],0))
  const gross=sum(sales,'gross'), discounts=sum(sales,'discount'), refundNet=round(sum(refunds,'total')-sum(refunds,'tax'))
  const tax=round(sum(sales,'tax')-sum(refunds,'tax')),net=round(gross-discounts-refundNet), costs=round(sum(sales,'cost')-sum(refunds,'cost'))
  const intake=(items:Sale[],i:number)=>items.reduce((n,s)=>n+(s.tender===i?s.total:s.tender===3&&i<2?(i===0?s.cash:s.total-s.cash):0),0)
  const expected=settlementNames.map((_,i)=>round(intake(sales,i)-intake(refunds,i)))
  return {sales,refunds,entries,gross,discounts,refundNet,tax,net,costs,margin:round(net-costs),expected,
    income:round(entries.filter(e=>e.kind==='Income').reduce((n,e)=>n+e.amount,0)),
    expenses:round(entries.filter(e=>e.kind==='Expense'&&e.status==='Approved').reduce((n,e)=>n+e.amount,0))}
}

export function initialModules():ModuleData {
  const customers=[
    {id:'CUS-101',name:'Meena Rajan',phone:'9840012604',note:'Prefers paper receipts.'},
    {id:'CUS-102',name:'Karthik Kumar',phone:'9444021806',note:'Weekly pantry shopping.'},
    {id:'CUS-103',name:'Selvi Murugan',phone:'9884012317',note:''},
  ]
  const sales:Sale[]=[
    {id:'0:POS-1039',day:day(-1),branch:0,customer:customers[0].id,gross:425,discount:25,tax:20,total:420,cost:320,tender:1,cash:0,lines:[{name:'Ponni Boiled Rice',qty:1,amount:425}]},
    {id:'0:POS-1040',day:day(-2),branch:0,customer:customers[1].id,gross:270,discount:0,tax:0,total:270,cost:218,tender:4,cash:0,lines:[{name:'Aavin Standardised Milk',qty:10,amount:270}]},
    {id:'0:POS-1041',day:day(),branch:0,customer:null,gross:136,discount:0,tax:0,total:136,cost:98,tender:0,cash:136,lines:[{name:'Nendran Banana',qty:2,amount:136}]},
    {id:'1:POS-0997',day:day(-1),branch:1,customer:customers[2].id,gross:425,discount:0,tax:21.25,total:446.25,cost:344.25,tender:1,cash:0,lines:[{name:'Ponni Boiled Rice',qty:1,amount:425,product:'P-1',category:'Grocery'}]},
    {id:'2:POS-0998',day:day(),branch:2,customer:null,gross:135,discount:0,tax:0,total:135,cost:109.35,tender:0,cash:135,lines:[{name:'Aavin Standardised Milk',qty:5,amount:135,product:'P-2',category:'Dairy'}]},
  ]
  return {customers,sales,refunds:{},payments:[{id:'CR-01',sale:sales[1].id,day:day(-1),amount:100}],
    feedback:[{id:'FB-01',customer:customers[0].id,branch:0,day:day(-1),rating:4,note:'A clearer sign for the pickup counter would help.',resolved:false}],
    entries:[
      {id:'EXP-101',branch:0,day:day(),kind:'Expense',label:'Billing roll supplies',amount:480,status:'Pending'},
      {id:'EXP-100',branch:0,day:day(-1),kind:'Expense',label:'Display repair',amount:950,status:'Approved'},
      {id:'INC-101',branch:0,day:day(-1),kind:'Income',label:'Reusable crate deposit returned',amount:150,status:'Recorded'},
      {id:'PAY-101',branch:0,day:day(-2),due:day(3),kind:'Payable',label:'Kaveri Agro Traders · sample invoice',amount:2300,status:'Open'},
    ],counts:{},
    employees:[{id:'EMP-101',branch:0,name:'Anitha Kumar',role:'Cashier',active:true},{id:'EMP-102',branch:0,name:'S. Revathi',role:'Store manager',active:true},{id:'EMP-103',branch:1,name:'Devi Mani',role:'Cashier',active:true},{id:'EMP-104',branch:2,name:'V. Priya',role:'Store manager',active:true}],
    staff:[
      {id:'ATT-01',employee:'EMP-101',branch:0,kind:'Attendance',day:day(),label:'Present',detail:'08:55',status:'Recorded'},
      {id:'SFT-01',employee:'EMP-101',branch:0,kind:'Shifts',day:day(1),label:'09:00',detail:'17:00',status:'Scheduled'},
      {id:'LEV-01',employee:'EMP-102',branch:0,kind:'Leave',day:day(4),end:day(5),label:'Personal leave',detail:'Sample request',status:'Pending'},
      {id:'TSK-01',employee:'EMP-101',branch:0,kind:'Tasks',day:day(1),label:'Count receipt roll stock',detail:'Front checkout',status:'Open'},
      {id:'PRL-01',employee:'EMP-101',branch:0,kind:'Payroll inputs',day:day(-1),label:'Demo allowance',detail:'Reviewed at month end',amount:250,status:'Draft'},
    ],
    checks:[
      {id:'LIC-01',branch:0,kind:'Licences',label:'Store licence · sample reference',day:day(-10),due:day(5),note:'Illustrative expiry only.',complete:false},
      {id:'INS-01',branch:0,kind:'Inspections',label:'Internal receiving bay review',day:day(-3),due:day(0),note:'Review separation of totes.',complete:false},
      {id:'TMP-01',branch:0,kind:'Temperature logs',label:'Dairy display',day:day(),note:'Sample observation, not a regulatory threshold.',temperature:4.1,complete:true},
      {id:'CLN-01',branch:0,kind:'Cleaning',label:'Produce prep area',day:day(-2),due:day(-1),note:'Check work surfaces.',complete:false},
      {id:'PST-01',branch:0,kind:'Pest control',label:'Receiving door observation',day:day(-1),due:day(6),note:'Review door seal.',complete:false},
    ],
    recalls:[{id:'RCL-101',branch:0,product:'P-8',code:'OPEN-107',day:day(-1),due:day(1),reason:'Sample supplier label mismatch.',closed:false}],
  }
}

export const receiptRef=(sale:Sale)=>sale.id.split(':')[1]
export const recallBatches=(d:Data,branch:number)=>d.batches.filter((b,i,all)=>b.branch===branch&&b.qty>0&&all.findIndex(x=>x.branch===branch&&x.qty>0&&x.product===b.product&&x.code===b.code)===i)
