// Geometry and baking use the same unwrapped shells. Repeated figures share
// their geometry and each local set of photographs occupies one square.
import {figure} from './figures.mjs'
import {dragon} from './dragon.mjs'
import {mask} from './mask.mjs'
import {fire} from './earthen.mjs'
import {clayUV} from './clay-uv.mjs'
export const tile=768,width=4*tile
const shapes=new Map()
export function shape(kind,high=false){
 const drake=kind==='dragon',cap=kind==='mask',key=drake&&high?'upper':kind
 if(!shapes.has(key)){
  const mesh=drake?dragon(high).children[0]:cap?mask():figure(kind).children[0]
  const target=drake?1550:cap?1020:kind.startsWith('lead')?1290:kind==='broken'?300:kind==='animal1'?632:532
  const field=fire(mesh.geometry,{resolution:drake?174:cap?158:kind.startsWith('lead')?148:124,passes:drake?8:kind.startsWith('animal')?4:5,target})
  const geo=clayUV(field.geom)
  shapes.set(key,{geo,field})
 }
 return shapes.get(key)
}
