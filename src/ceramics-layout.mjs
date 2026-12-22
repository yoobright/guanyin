// Each piece has a profile (shared by the two sides), front, rear,
// and separate crown and underside. Pixel gutters keep filtered edges clean.
export const tile=768, width=4*tile, padding=10
export const charts=[
 [0,0,512,480], [512,0,256,384], [512,384,256,384],
 [0,480,512,144], [0,624,512,144]
]
export function project(k,x,y,z){
 if(k===0)return [z,1-y,-x]
 if(k===1)return [x,1-y,z]
 if(k===2)return [x,1-y,-z]
 return [z,x,k===3?y:-y]
}
export function unproject(k,u,v,d){
 if(k===0)return [-d,1-v,u]
 if(k===1)return [u,1-v,d]
 if(k===2)return [u,1-v,-d]
 return [v,k===3?d:-d,u]
}
export function uvFor(plate,k,x,y,z){
 const [u,v]=project(k,x,y,z),[left,top,w,h]=charts[k]
 return [((plate%4)*tile+left+padding+.5+(w-2*padding-1)*u)/width,
   ((plate>>2)*tile+top+padding+.5+(h-2*padding-1)*v)/width]
}
