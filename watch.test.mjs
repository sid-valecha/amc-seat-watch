import {test} from 'node:test'
import assert from 'node:assert/strict'
import {matches,changes} from './watch.mjs'
const s={sortableTitleName:'Dune: Part Three',attributes:[{name:'IMAX 70mm'}],showDateTimeUtc:'2026-12-29T03:00:00Z',isSoldOut:false,purchaseUrl:'https://www.amctheatres.com/order/example'}
test('only future film screenings with a purchase link',()=>{
  assert.ok(matches(s,0))
  for(const patch of [{isSoldOut:true},{isCanceled:true},{attributes:['IMAX']},{sortableTitleName:'Dune: Part Two'},{purchaseUrl:''},{isOnSale:false},{isSoldOut:undefined}]) assert.ok(!matches({...s,...patch},0))
  assert.ok(!matches(s,Date.parse(s.showDateTimeUtc)))
})
test('alert again only after reopening',()=>{
  assert.equal(changes([s],[s.purchaseUrl],0).alerts.length,0)
  const closed=changes([{...s,isSoldOut:true}],[s.purchaseUrl],0)
  assert.equal(changes([s],closed.open,0).alerts.length,1)
})
