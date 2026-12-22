// Keep the original sampling on the weather boards and hanging scrolls.
// Reserve the central atlas area for the inscription itself.
function strip(px,lo,hi){return px+3*Math.min(hi-lo,Math.max(0,px-lo))}
function unstrip(px,lo,hi){return px-.75*Math.min(4*(hi-lo),Math.max(0,px-lo))}
export const upperU=u=>strip(u,134,622),upperV=v=>strip(v,152,724)
export const oldU=u=>unstrip(u,134,622),oldV=v=>unstrip(v,152,724)
export const lowerScale=5
