import * as T from 'three'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { motion } from './motion.js'
import { smooth,FPS } from './timing.js'
import { COUNT,WIDTH,HEIGHT,seeds,textMap,handle,keys } from './text.js'
import vertex from './particles.vert?raw'
import fragment from './particles.frag?raw'
import fold from './fold.glsl?raw'
import physics from './physics.glsl?raw'
import composite from './composite.glsl?raw'

const screenVertex='out vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}'
const vec=()=>new T.Vector2()
const clamp=T.MathUtils.clamp

export function engine(canvas,fixed){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
  if(!renderer.extensions.has('EXT_color_buffer_float')) throw Error('WebGL2 floating point buffers required')
  renderer.setClearColor(0,0)
  const cue=motion()
  const atlas=keys.map((_,i)=>textMap(handle.slice(0,i+1)))
  const viewport=vec(), center=vec(), pointer=vec(), pointerSpeed=vec()
  const uniforms={}
  const values={rails:cue.rails,center,viewport,pointer,pointerSpeed,seeds:seeds(),word:atlas[0],prior:atlas[0],
    displacement:null,momentum:null,frame:0,age:0,pose:145,clockTime:0,radius:194,scatter:1,light:1,dt:0,
    demo:0,gesture:0,drive:0,density:1,pointScale:1,user:0,wrap:0,spin:0,flow:0,
    texel:vec(),imageMap:null}
  for(const key in values)uniforms[key]={value:values[key]}
  function material(vertexShader,fragmentShader,points=false){
    return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,glslVersion:T.GLSL3,
      depthTest:false,depthWrite:false,transparent:points,blending:points?T.AdditiveBlending:T.NoBlending})
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(COUNT*3),3))
  const points=new T.Points(geometry,material(fold+vertex,fragment,true))
  points.frustumCulled=false
  const scene=new T.Scene(), camera=new T.Camera()
  scene.add(points)
  const solve=new FullScreenQuad(material(screenVertex,fold+physics))
  const finish=new FullScreenQuad(material(screenVertex,composite))
  const layer=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType})
  const bloom=new UnrealBloomPass(vec().set(512,288),.32,.55,.33)
  const buffers=()=>new T.WebGLRenderTarget(WIDTH,HEIGHT,{
    type:T.HalfFloatType,count:2,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  let front=buffers(),back=buffers()
  let quality=1,average=16,grade=0,lastChange=0
  let lastMove=-100,lastInput=-100
  const u=uniforms
  u.imageMap.value=layer.texture
  function reset(){
    lastMove=lastInput=-100
    u.word.value=u.prior.value=atlas[0]
    pointerSpeed.set(0,0)
    for(const target of [front,back]){
      renderer.setRenderTarget(target)
      renderer.clear()
    }
    renderer.setRenderTarget(null)
    u.displacement.value=front.textures[0]
    u.momentum.value=front.textures[1]
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const factor=fixed?1:Math.min(2,Math.max(1.35,devicePixelRatio),Math.sqrt(3400000/(w*h)))*quality
    const width=Math.round(w*factor),height=Math.round(h*factor)
    renderer.setSize(width,height,false)
    // Resolve four offscreen samples per output pixel for the Reel.
    const ss=fixed?2:1
    layer.setSize(width*ss,height*ss)
    u.texel.value.set(fixed?.5/layer.width:0,fixed?.5/layer.height:0)
    bloom.setSize(Math.round(width*.71),Math.round(height*.71))
    const scale=Math.min(layer.width/530,layer.height/409)
    viewport.set(layer.width/scale,layer.height/scale)
    u.pointScale.value=scale
    const count=grade===2?81920:grade===1?102400:COUNT
    geometry.setDrawRange(0,count)
    u.density.value=122880/count
  }
  function move(x,y,time){
    const bounds=canvas.getBoundingClientRect()
    x=((x-bounds.left)/bounds.width-.5)*viewport.x
    y=((y-bounds.top)/bounds.height-.5)*viewport.y
    const dt=time-lastInput
    if(dt<.2){
      const inv=1/Math.max(dt,.007)
      pointerSpeed.x+=((x-pointer.x)*inv-pointerSpeed.x)*.48
      pointerSpeed.y+=((y-pointer.y)*inv-pointerSpeed.y)*.48
      pointerSpeed.clampLength(0,1750)
    } else pointerSpeed.set(0,0)
    pointer.set(x,y)
    lastInput=time
    if(Math.abs(y)<154 && Math.abs(x)<294){
      lastMove=time

    }
  }
  function draw(f,time,dt,wave,wrap,tick){
    cue.track.time(f,true)
    const since=time-lastMove
    const driven=since<1.55 && f>=127
    const auto=wave*smooth((since-1.55)/.33)
    const pose=driven?clamp(176+pointer.x*.235+pointer.y*.045,145,209):Math.max(145,f)
    cue.fold(pose,center)
    u.clockTime.value=driven?time:tick/FPS
    u.flow.value=tick/FPS
    u.spin.value=tick*.033
    u.wrap.value=wrap
    u.frame.value=f
    u.radius.value=cue.state.radius
    u.light.value=cue.state.light
    u.scatter.value=cue.state.scatter

    u.demo.value=auto
    u.gesture.value=driven?1:0
    u.pose.value=pose
    let n=0
    while(n<keys.length && keys[n]<=f+.0001)n++
    u.word.value=atlas[Math.max(n-1,0)]
    u.prior.value=atlas[Math.max(n-2,0)]
    u.age.value=f-(keys[n-1]??0)
    if(driven){
      u.drive.value=Math.exp(-Math.max(0,since-.09)*7.4)
      const steps=clamp(Math.ceil(dt*90),1,5)
      u.dt.value=Math.min(.05,dt)/steps
      pointerSpeed.multiplyScalar(Math.exp(-dt*6.5))
      for(let step=0;step<steps;step++){
        renderer.setRenderTarget(back)
        solve.render(renderer)
        const swap=front;front=back;back=swap
        u.displacement.value=front.textures[0]
        u.momentum.value=front.textures[1]
      }
    }
    renderer.setRenderTarget(layer)
    renderer.render(scene,camera)
    bloom.strength=f>=56&&f<67?.18:.104
    bloom.render(renderer,null,layer)
    renderer.setRenderTarget(null)
    finish.render(renderer)
    if(!fixed && dt>0 && dt<.15){
      average+=(dt*1000-average)*.05
      if(time-lastChange>1.35){
        const next=clamp(grade+(average>20?1:average<17.3?-1:0),0,2)
        if(grade!==next){
          grade=next;quality=[1,.82,.68][grade]
          resize()
          lastChange=time
        }
      }
    }
    return n
  }
  reset()
  resize()
  return {resize,reset,move,draw,geometry,renderer}
}
