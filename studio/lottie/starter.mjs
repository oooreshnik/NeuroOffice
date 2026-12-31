// Editable blocking. Replace this beat with the approved script and stage additional actors.
import {actor} from '../lottie/adapter.mjs'
import {keys} from '../lottie/vector.mjs'
export function stage({layer,frames,voice}){
 const n=frames.length
 const background=[{ty:'rc',p:{a:0,k:[270,480]},s:{a:0,k:[800,1300]},r:{a:0,k:0}},
   {ty:'fl',c:{a:0,k:[.08,.14,.21,1]},o:{a:0,k:100},r:1}]
 layer('Фон',background)
 const pose={blink:[[0,100],[n*.68,100],[n*.71,6],[n*.74,100],[n,100]],
    look:[[0,0,0],[n*.45,9,-3],[n,0,0]],gesture:[[0,0],[8,-13],[16,12],[23,-7],[30,0]],
    tilt:[[0,0],[n*.4,-6],[n*.6,3],[n,0]]}
 layer('Чатик',actor('chatik',pose,voice('chatik')),{a:[362,362],s:[62,62],
   p:keys(Array.from({length:Math.ceil(n/30)+1},(_,i)=>[Math.min(n,i*30),270,i%2&&i*30<n?462:480]))})
}
