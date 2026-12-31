export const setupSteps=[
  ['business','Business details','Store name, contact and hours','store'],
  ['location','Store location','Address and map pin','pin'],
  ['documents','Documents','Record sample document details','orders'],
  ['plan','Choose a plan','Compare features and limits','box'],
  ['payment','Billing setup','Simulate a payment or trial','money'],
  ['staff','Staff invitations','Assign demo roles','user'],
  ['import','Product import','Preview a sample CSV','orders'],
  ['tax','Tax and invoice','Set preferences for review','orders'],
  ['printer','Receipt printer','Run a simulated print test','check'],
  ['stock','Opening stock','Enter starting quantities','box'],
] as const
export type Step=typeof setupSteps[number][0]
export type Role='Owner'|'Store manager'|'Cashier'|'Inventory staff'
export type PortalRole='Supplier'|'Platform Admin'
export type MarketplaceRole='Customer'|'Delivery Partner'
export type LoginRole=Role|PortalRole|MarketplaceRole
export const plans=[
  {name:'Basic',description:'Start billing and keep your catalogue organised.',features:['POS, receipts and product catalogue','Basic expenses, sales summaries and export','Staff login and basic role permissions']},
  {name:'Growth',description:'Bring stock, purchasing and staff operations together.',features:['Inventory, counts, batches and expiry','Purchasing, receiving and supplier records','Staff scheduling and expense approvals']},
  {name:'Professional',description:'Connect your store to customers and online orders.',features:['Storefront, marketplace and order fulfilment','Customer credit, loyalty and delivery','Advanced finance and food safety records']},
  {name:'AI Advanced',description:'Review evidence-backed recommendations.',features:['AI forecasts and reorder recommendations','Dead-stock and margin alerts','AI assistant and invoice extraction']},
  {name:'Enterprise Complete',description:'Coordinate a larger or multi-branch operation.',features:['Multi-branch controls and consolidated reports','Supplier portal and advanced delivery','White-label options, integrations and agreed support']},
]
export const addOns=['Additional branch','Additional POS terminal or cashier seat','Delivery orchestration','AI invoice document allowance','Data import assistance','Integration support']
export const quotas=['Stores','Branches','Staff seats','POS terminals','Bills','Online orders','Storage','Integrations','AI allowance']
export const roles:Role[]=['Owner','Store manager','Cashier','Inventory staff']
export const invitationRoles=['Store manager','Cashier','Inventory staff'] satisfies Exclude<Role,'Owner'>[]
export const portalRoles:PortalRole[]=['Supplier','Platform Admin']
export const marketplaceRoles:MarketplaceRole[]=['Customer','Delivery Partner']
export const isStoreRole=(role:LoginRole):role is Role=>roles.some(r=>r===role)
export const isPortalRole=(role:LoginRole):role is PortalRole=>role==='Supplier'||role==='Platform Admin'
export const mockAddress='24, South Usman Road, T. Nagar, Chennai 600017'
export type ProductRow={sku:string;name:string;qty:number}
export type Invite={code:string;email:string;role:Exclude<Role,'Owner'>;accepted:boolean}
export type Payment='Not started'|'Demo trial'|'Simulated payment confirmed'|'Simulated payment failed'
export type SetupState={
  session:Role|null; expired:boolean; checklist:Step[]; finished:boolean
  business:{name:string;phone:string;email:string;open:string;close:string}
  location:{address:string;area:number}|null
  documents:{reference:string;file:string;skipped:boolean}|null
  plan:number|null; cycle:number; paymentMethod:number; payment:Payment; renew:boolean; addOns:string[]
  invoices:{id:string;at:number;plan:number;cycle:number}[]
  invites:Invite[]; products:ProductRow[]; stock:ProductRow[]
  tax:{mode:number;prefix:string;reference:string}|null
  printer:{model:number;tested:boolean}|null
  accounts:Record<LoginRole,{email:string;password:string;mfa:boolean}>
}
export const initialSetup=():SetupState=>({
  session:null,expired:false,checklist:[],finished:false,
  business:{name:'Marudham Market',phone:'',email:'owner@marudham.example',open:'08:00',close:'21:00'},
  location:null,documents:null,plan:null,cycle:0,paymentMethod:0,payment:'Not started',renew:false,addOns:[],invoices:[],
  invites:[{code:'DEMO-101',email:'new.manager@marudham.example',role:'Store manager',accepted:false}],products:[],stock:[],tax:null,printer:null,
  accounts:{
    Owner:{email:'owner@marudham.example',password:'MarketDemo',mfa:false},
    'Store manager':{email:'manager@marudham.example',password:'MarketDemo',mfa:false},
    Cashier:{email:'cashier@marudham.example',password:'MarketDemo',mfa:false},
    'Inventory staff':{email:'inventory@marudham.example',password:'MarketDemo',mfa:false},
    Customer:{email:'customer@marudham.example',password:'MarketDemo',mfa:false},
    'Delivery Partner':{email:'delivery@marudham.example',password:'MarketDemo',mfa:false},
    Supplier:{email:'supplier@marudham.example',password:'MarketDemo',mfa:false},
    'Platform Admin':{email:'admin@marudham.example',password:'MarketDemo',mfa:false},
  },
})
export const mayEdit=(role:Role|null,step:Step)=>role==='Owner'||role==='Store manager'&&(['import','printer','stock'] as Step[]).includes(step)
export const planAllows=(selected:number|null,feature:number)=>selected!==null&&selected>=feature
export const sampleCsv='sku,name,opening_stock\nGR-1001,Ponni Boiled Rice,12\nDY-2004,Aavin Milk,15\nPR-3007,Nendran Banana,8\n'
export function parseProducts(text:string):ProductRow[] {
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(l=>l.trim())
  if(lines.shift()?.trim().toLowerCase()!=='sku,name,opening_stock')throw Error('Use the CSV template header: sku,name,opening_stock.')
  if(!lines.length||lines.length>100)throw Error('Include between 1 and 100 product rows in the demo.')
  const keys=new Set<string>()
  return lines.map((line,i)=>{
    const match=line.match(/^\s*([^,"]+),\s*(?:"((?:[^"]|"")*)"|([^,"]+)),\s*(\d+(?:\.\d{1,2})?)\s*$/)
    if(!match)throw Error(`Row ${i+2}: enter SKU, product name and a non-negative quantity.`)
    const sku=match[1].trim().toUpperCase(), name=(match[2]?.replaceAll('""','"')??match[3]).trim(),qty=Number(match[4])
    if(!sku||sku.length>32||!name||name.length>96||qty>100000||keys.has(sku))throw Error(`Row ${i+2}: check the SKU, name, quantity and duplicate SKUs.`)
    keys.add(sku);return {sku,name,qty}
  })
}
export const demoRows=parseProducts(sampleCsv)
export const demoDate=(n:number)=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'}).format(n)
export function downloadSample(name:string,text:string,type='text/plain') {
  const url=URL.createObjectURL(new Blob([text],{type}))
  const a=document.createElement('a');a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
