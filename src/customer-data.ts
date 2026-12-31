export type Bilingual = readonly [string,string]
export type Product = {id:number; name:Bilingual; pack:string; brand:string; category:number; price:number; mrp:number; gst:number; keywords:string}
export type Listing = {product:Product; store:number; price:number; qty:number; updated:number}
export type Address = {id:number; label:string; line:string; area:string; pin:string}
export type CartLine = {id:number; qty:number; substitute:boolean}
export type Cart = {store:number; lines:CartLine[]}
export type Order = {id:string; at:number; cart:Cart; address:Address; slot:Bilingual; total:number; method:number; stage:number; rating?:number; issue?:string}
export const catalog:Product[] = [
  {id:2,name:['Nendran Banana','நேந்திரன் வாழைப்பழம்'],pack:'1 kg',brand:'Local farm',category:0,price:68,mrp:80,gst:0,keywords:'fruit banana வாழை பழம் produce'},
  {id:1,name:['Aavin Milk','ஆவின் பால்'],pack:'500 mL',brand:'Aavin',category:1,price:27,mrp:30,gst:0,keywords:'milk dairy milk packet பால்'},
  {id:0,name:['Ponni Boiled Rice','பொன்னி புழுங்கல் அரிசி'],pack:'5 kg',brand:'Ponni',category:2,price:425,mrp:460,gst:5,keywords:'rice grains staples அரிசி'},
  {id:4,name:['Marie Gold Biscuits','மேரி கோல்ட் பிஸ்கட்'],pack:'250 g',brand:'Britannia',category:3,price:45,mrp:50,gst:18,keywords:'biscuits snack bakery பிஸ்கட்'},
  {id:8,name:['Tender Coconut','இளநீர்'],pack:'1 pc',brand:'Local farm',category:4,price:55,mrp:65,gst:0,keywords:'coconut produce fruits drinks tender coconut தேங்காய்'},
  {id:7,name:['Aavin Curd','ஆவின் தயிர்'],pack:'500 g',brand:'Aavin',category:1,price:42,mrp:45,gst:5,keywords:'yogurt yoghurt curd dairy தயிர்'},
  {id:3,name:['Aachi Sambar Powder','ஆச்சி சாம்பார் பொடி'],pack:'100 g',brand:'Aachi',category:2,price:54,mrp:60,gst:5,keywords:'sambar spice masala சாம்பார் மசாலா'},
  {id:6,name:['Udhayam Toor Dal','உதயம் துவரம் பருப்பு'],pack:'1 kg',brand:'Udhayam',category:2,price:168,mrp:190,gst:5,keywords:'lentils dal pulses பருப்பு'},
  {id:5,name:['Sakthi Filter Coffee','சக்தி ஃபில்டர் காபி'],pack:'200 g',brand:'Sakthi',category:4,price:139,mrp:150,gst:5,keywords:'coffee beverage காபி'},
]
export const storeData = [
  {name:['Marudham Fresh','மருதம் ஃப்ரெஷ்'] as Bilingual, area:['T. Nagar','தி. நகர்'] as Bilingual, km:1.2, eta:[20,30], fee:29, packaging:8, minimum:99, rating:4.8, mark:'shop', pins:['600017','600018','600024','600033'], stocking:[18,32,9,12,10,24,14,8,0]},
  {name:['Mylapore Daily','மயிலாப்பூர் டெய்லி'] as Bilingual, area:['Mylapore','மயிலாப்பூர்'] as Bilingual, km:2.8, eta:[35,45], fee:39, packaging:6, minimum:149, rating:4.6, mark:'basket', pins:['600017','600004','600018','600028'], stocking:[8,15,5,0,12,7,0,5,11]},
  {name:['Green Basket','கிரீன் பாஸ்கெட்'] as Bilingual, area:['West Mambalam','மேற்கு மாம்பலம்'] as Bilingual, km:2.1, eta:[25,40], fee:35, packaging:10, minimum:120, rating:4.7, mark:'leaf', pins:['600017','600033','600024','600083'], stocking:[15,5,8,18,0,22,8,9,3]},
]
export const categories:Bilingual[]=[['Fruits & veg','பழம் & காய்'],['Dairy','பால் பொருட்கள்'],['Staples','மளிகை'],['Snacks','சிற்றுண்டி'],['Drinks','பானங்கள்']]
export const categoryIcons=['fruit','milk','grain','biscuit','drink']
export const categoryTones=['bg-[#dcece0] text-[#22553d]','bg-[#dce8fb] text-[#244a81]','bg-[#f5e8d2] text-[#754319]','bg-[#f5dfe6] text-[#822d48]','bg-[#e8ddf8] text-[#583385]']
export const slots:Bilingual[]=[['As soon as possible','கூடிய விரைவில்'],['Today · 5–7 pm','இன்று · மாலை 5–7'],['Tomorrow · 8–10 am','நாளை · காலை 8–10']]
export const methods:Bilingual[]=[['UPI','UPI'],['Card','அட்டை'],['Cash on delivery','விநியோகத்தில் ரொக்கம்']]
export const status:Bilingual[]=[['Order placed','ஆர்டர் பெறப்பட்டது'],['Store accepted','கடை ஏற்றது'],['Packed','பொதி தயார்'],['Out for delivery','விநியோகத்தில்'],['Delivered','வழங்கப்பட்டது']]
export const defaultAddress:Address={id:1,label:'Home',line:'14, South Boag Road',area:'T. Nagar, Chennai',pin:'600017'}
export const initialOrder:Order={id:'MM-1036',at:Date.now()-8*86400000,cart:{store:0,lines:[{id:2,qty:1,substitute:false},{id:1,qty:2,substitute:false}]},address:defaultAddress,slot:slots[0],total:159,method:0,stage:4}
const stockSnapshot=Date.now()
export const listed=(id:number,store:number):Listing=>{
  const index=catalog.findIndex(p=>p.id===id), product=catalog[index]
  return {product,store,price:Math.min(product.mrp,product.price+(store===1?index%3+2:store===2?index%4:0)),qty:storeData[store].stocking[index],updated:stockSnapshot-[4,8,12][store]*60000}
}
export const listings=storeData.flatMap((_,s)=>catalog.map(p=>listed(p.id,s)))
export const availableStores=(a:Address)=>storeData.flatMap((s,i)=>s.pins.includes(a.pin)?[i]:[])
const rupee=new Intl.NumberFormat('en-IN',{currency:'INR',style:'currency',minimumFractionDigits:0,maximumFractionDigits:2})
export const money=(v:number)=>rupee.format(v)
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100
export function totals(cart:Cart|null,coupon=false) {
  const amounts=cart?.lines.map(l=>{
    const q=listed(l.id,cart.store), gross=q.price*l.qty, net=gross/(1+q.product.gst/100)
    return [gross,net]
  })??[]
  const gross=round(amounts.reduce((n,[g])=>n+g,0))
  const base=amounts.reduce((n,[,b])=>n+b,0)
  const rate=coupon&&gross>=199?.05:0
  const subtotal=round(base), discount=round(base*rate), tax=round(gross*(1-rate)-(subtotal-discount))
  const store=cart?storeData[cart.store]:null
  const fee=cart?.lines.length?(store?.fee??0):0, pack=cart?.lines.length?(store?.packaging??0):0
  return {subtotal,discount,tax,fee,pack,gross,total:round(subtotal-discount+tax+fee+pack)}
}
