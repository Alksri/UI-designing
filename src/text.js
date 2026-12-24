import { DataTexture, FloatType, RGBAFormat } from 'three'

export const WIDTH=384, HEIGHT=384, COUNT=WIDTH*HEIGHT
export const handle='@techlif_e'
export const keys=[57,61,66,77,85,93,101,112,122,126]

function randomGenerator(seed) {
  return () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296)
}

export function texture(array) {
  const map = new DataTexture(array,WIDTH,HEIGHT,RGBAFormat,FloatType)
  map.needsUpdate=true
  return map
}

export function seeds() {
  const values=new Float32Array(COUNT*4)
  const random=randomGenerator(6278173)
  for(let i=0; i<values.length; i++) values[i]=random()
  return texture(values)
}

const canvas=document.createElement('canvas')
const ctx=canvas.getContext('2d',{willReadFrequently:true})
canvas.width=4096
canvas.height=320
const ink=new Uint32Array(canvas.width*canvas.height)
const random=randomGenerator(1024)
const order=new Float32Array(COUNT)
for(let i=0;i<COUNT;i++) order[i]=random()

// Walk the glyph mask by column. Keeping the quantile of each seed stable
// makes existing strokes slide into the next word without random reassignment.
function sample(value, target) {
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.font='900 190px "Arial Black", Arial, sans-serif'
  ctx.letterSpacing='9px'
  const ratio=Math.min(1,4060/Math.max(1,ctx.measureText(value).width))
  ctx.save()
  ctx.scale(ratio,1)
  ctx.fillStyle=ctx.strokeStyle='#fff'
  ctx.lineWidth=2.5
  ctx.strokeText(value,12,211)
  ctx.fillText(value,12,211)
  ctx.restore()
  const width=Math.min(4096,Math.ceil(ctx.measureText(value).width*ratio)+36)
  const pixels=ctx.getImageData(0,0,width,320).data
  let n=0,left=width,right=0,top=320,bottom=0
  for(let x=0;x<width;x++) for(let y=0;y<320;y++){
    if(pixels[(y*width+x)*4+3]<128)continue
    ink[n++]=x*512+y
    left=Math.min(left,x); right=x
    top=Math.min(top,y); bottom=Math.max(bottom,y)
  }
  const sx=Math.min(.348,387/Math.max(1,right-left))
  const sy=Math.min(.264,sx*1.05)
  const data=target.image.data
  for(let i=0;i<COUNT;i++){
    const p=ink[Math.floor(order[i]*n)]
    data[i*4]=n?((p>>9)-(left+right)*.5)*sx:0
    data[i*4+1]=n?((p&511)-(top+bottom)*.5)*sy:0
    data[i*4+2]=2.8*Math.sin(p*7.76+i*2.51)
    data[i*4+3]=n?1:0
  }
  target.needsUpdate=true
}
export function textMap(value) {
  const t=texture(new Float32Array(COUNT*4))
  sample(value,t)
  return t
}
