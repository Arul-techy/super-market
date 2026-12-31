export const ownerRanges = [1, 7, 30] as const
export type OwnerRange = typeof ownerRanges[number]
export type OwnerScenario = 'sample' | 'empty' | 'error'
export type OwnerDecision = { quantity: number; status: 'ready' | 'approved' | 'dismissed' }
export type OwnerEvent = { title: [string, string]; detail: string; time: number }

const DAY = 86_400_000
const IST = 19_800_000
export const ownerDay = (offset = 0) => new Date(Math.floor((Date.now() + IST) / DAY) * DAY + offset * DAY)
export function ownerWindow(days: OwnerRange, ta: boolean, previous = false) {
  const shift = previous ? -days : 0
  const format = new Intl.DateTimeFormat(ta ? 'ta-IN' : 'en-IN', {day:'numeric', month:'short', timeZone:'UTC'})
  const end = format.format(ownerDay(shift))
  return days === 1 ? end : `${format.format(ownerDay(shift-days+1))} – ${end}`
}

export function ownerSnapshot(branch: number, days: OwnerRange, ta: boolean) {
  const branchFactor = [1, .78, 1.15][branch]
  const weights = days === 1 ? [8, 16, 13, 22, 18, 29] : days === 7 ? [34, 49, 43, 62, 51, 66, 79] : [162, 214, 187, 258, 230, 292]
  const fmt = new Intl.DateTimeFormat(ta?'ta-IN':'en-IN', { day:'numeric', month:'short', timeZone:'UTC' })
  const points = weights.map((weight,i) => {
    const end = days === 7 ? i - 6 : i * 5 - 25
    const label = days === 1 ? ['8 AM','10 AM','12 PM','2 PM','4 PM','6 PM'][i] : fmt.format(ownerDay(end))
    const current = Math.round((weight + (i % 3 - 1) * branch * 2) * 420 * branchFactor)
    const previous = Math.round((weight * [.86, .72, 1.04, .79, .91, .83, .88][i]) * 420 * branchFactor)
    return { label, current, previous,
      detail: days === 30 ? `${fmt.format(ownerDay(end-4))} – ${fmt.format(ownerDay(end))}` : label,
      key: `${days}-${i}` }
  })
  const net = points.reduce((s,p)=>s+p.current,0)
  const before = points.reduce((s,p)=>s+p.previous,0)
  const margin = 26.4 + branch * 1.2 + (days===1 ? .8 : days===30 ? -.6 : 0)
  const previousMargin = margin - 1.8 + branch * .3
  const expenses = Math.round(net * (.162 + branch * .018))
  const previousExpenses = Math.round(before * (.187 + branch * .017))
  const orders = Math.round(net / (388 + branch * 28))
  const previousOrders = Math.round(before / (388 + branch * 28))
  const ix = ownerRanges.indexOf(days)
  const queue = [4+branch*2+ix*2, 2+branch+ix, 2+(branch+ix)%3, 5+branch*2+ix*2, 1+(branch+ix)%2]
  const shares = [43-branch*3+ix, 23+branch+ix, 17+branch, 10+branch, 0]
  shares[4] = 100 - shares.slice(0,4).reduce((sum,share)=>sum+share,0)
  const categorySales = shares.map(share=>Math.floor(net*share/100))
  categorySales[4] = net-categorySales.slice(0,4).reduce((sum,value)=>sum+value,0)
  const unitCounts = [91+branch*7, 134-branch*15, 64+branch*22, 19+branch, 34+branch, 8+branch, 48+branch*3, 13+branch, 7+branch]
    .map((n,i)=>Math.max(1,Math.round(n*[.24,1,4.2][ix]*(1+(i%3-1)*ix*.08))))
  return {points,net,before,margin,previousMargin,expenses,previousExpenses,orders,previousOrders,queue,previousAlerts:queue[0]+queue[1]+3-branch,shares,categorySales,unitCounts,
    reorder: { product:6, onHand:12+branch*3, daily:15+ix*2+branch*3, suggested:Math.ceil(((15+ix*2+branch*3)*4-(12+branch*3))/12)*12, confidence:88+ix-branch }}
}
