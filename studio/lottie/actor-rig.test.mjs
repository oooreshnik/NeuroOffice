import assert from 'node:assert/strict'
import test from 'node:test'
import {actor,actorCapabilities} from './adapter.mjs'
import {nativeActorIds} from './actor-rig.mjs'
import {transform} from './vector.mjs'
import {validateAnimation} from '../../tools/lottie-studio/lib/exports.mjs'

export const documentFor=(shapes,op=120)=>({v:'5.12.2',nm:'actor-rig QA',w:724,h:724,fr:30,ip:0,op,assets:[],layers:[{ty:4,nm:'actor',ind:1,ip:0,op,st:0,sr:1,ks:transform(),shapes}]})
test('all nine native humans, neutral and authored actions',()=>{
 assert.equal(nativeActorIds.length,9)
 for(const id of nativeActorIds){
   const cap=actorCapabilities(id)
   assert.equal(cap.mode,'native-action');assert.equal(cap.speech,'unsupported');assert.deepEqual(cap.rawPoseChannels,[])
   const neutral=actor(id,{},[])
   validateAnimation(documentFor(neutral))
   for(const action of cap.actions){
     const pose={actions:[{action,start:15,end:105}]}
     const shapes=actor(id,pose,[])
     validateAnimation(documentFor(shapes))
     assert.deepEqual(actor(id,pose,[]),shapes,'deterministic '+id+'/'+action)
     assert.equal(shapes[0].nm,`${id}: ${action}`)
     assert.deepEqual(shapes[0].it.at(-1).o.k.map(k=>[k.t,k.s[0],k.h]),[[0,0,1],[15,100,1],[105,0,1]])
   }
 }
})
test('same action reused, timing holds, adjacent cuts',()=>{
 for(const id of nativeActorIds){
   const shapes=actor(id,{actions:[{action:'nod',start:0,end:30},{action:'nod',start:30,end:60},{action:'nod',start:75,end:105}]},[])
   assert.equal(shapes.length,2,'no duplicated drawing for repeated action')
   validateAnimation(documentFor(shapes))
 }
})
test('unsupported controls and invalid timelines fail loudly',()=>{
 assert.throws(()=>actor('albina',{blink:[[0,100]]},[]),/unsupported independent pose channels/)
 assert.throws(()=>actor('albina',{},[0,.2]),/lip sync unavailable/)
 assert.doesNotThrow(()=>actor('albina',{speechPolicy:'ignore'},[0,.2]))
 assert.throws(()=>actor('albina',{},[NaN]),/speech envelope/)
 assert.throws(()=>actor('albina',{actions:[{action:'walk',start:0,end:90}]},[]),/Invalid authored action/)
 assert.throws(()=>actor('albina',{actions:[{action:'nod',start:0,end:90},{action:'gesture',start:30,end:90}]},[]),/overlapping/)
 assert.throws(()=>actorCapabilities('not-an-actor'),/No vector adapter/)
})
test('old Vera and Chatik are still valid with legacy pose controls',()=>{
 for(const id of ['vera','chatik']){
   assert.equal(actorCapabilities(id).mode,'legacy-rig')
   const shapes=actor(id,{blink:[[0,100],[120,100]],look:[[0,0,0],[120,0,0]],surprise:[[0,0],[120,0]]},[0,0])
   validateAnimation(documentFor(shapes))
 }
})
