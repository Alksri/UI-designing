import { engine } from './engine.js'
import { handle } from './text.js'
import { FPS,FRAMES,CUT,CAPTION,poseAt,waveAt,smooth } from './timing.js'

const $=selector=>document.querySelector(selector)
const params=new URLSearchParams(location.search)
const reel=params.has('reel'), fixed=params.has('capture')
const main=$('main'),canvas=$('canvas')
const output=$('output'),status=$('small')
let laptop
if(reel){
  main.className='reel'
  const caption=new Image()
  caption.src='/caption.png'
  caption.alt='Read caption !'
  main.append(caption)
  if(!fixed){
    laptop=document.createElement('video')
    laptop.muted=true
    laptop.preload='auto'
    laptop.playsInline=true
    laptop.src='/laptop.mp4'
    main.append(laptop)
  }
}
const scene=engine(canvas,fixed)
window.addEventListener('resize',scene.resize)
let start=0,previous=0,lastText=-2,frame=0,pose=0,cycle=0
const seconds=()=>performance.now()/1000

function opening(n){
  if(!laptop)return
  if(n>=CUT){
    if(!laptop.hidden){
      laptop.hidden=true
      laptop.pause()
      laptop.currentTime=0
    }
    return
  }
  laptop.hidden=false
  const t=n/FPS
  if(!laptop.seeking && Math.abs(laptop.currentTime-t)>.055)laptop.currentTime=t
  if(laptop.paused && !laptop.ended)laptop.play().catch(()=>{})
}

function paint(n,time,dt){
  frame=n
  pose=poseAt(n)
  const wave=waveAt(n)
  const scatter=reel?0:smooth((n-435)/15)
  const count=scene.draw(pose,time,dt,wave,scatter,n)
  if(count!==lastText){
    output.value=handle.slice(0,count)
    status.textContent=count?'capturing...':'interactive sphere ready'
    lastText=count
  }
  if(reel){
    main.classList.toggle('caption',n>=CAPTION)
    opening(n)
  }
}

function run(){
  const now=seconds()
  const elapsed=(now-start)*FPS
  const lap=Math.floor(elapsed/FRAMES)
  if(lap!==cycle){
    cycle=lap
    scene.reset()
    lastText=-2
  }
  paint(elapsed%FRAMES,now,Math.max(0,now-previous))
  previous=now
  requestAnimationFrame(run)
}

function restart(){
  start=previous=seconds()
  cycle=0
  lastText=-2
  scene.reset()
  if(laptop)laptop.currentTime=0
  paint(0,start,0)
}

if(!fixed){
  function interact(e){
    if(pose>=127)scene.move(e.clientX,e.clientY,seconds())
  }
  canvas.addEventListener('pointerdown',interact)
  canvas.addEventListener('pointermove',interact)
  window.addEventListener('dblclick',restart)
  let tap=0
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch')return
    const now=seconds()
    if(tap && now-tap<.32)restart()
    tap=now
  })
  restart()
  requestAnimationFrame(run)
} else {
  window.renderFrame=n=>paint(n,n/FPS,1/FPS)
  window.renderFrame(CUT)
}
window.particleState=()=>({frame,pose,cycle,phrase:handle,count:scene.geometry.drawRange.count,
  dimensions:[canvas.width,canvas.height]})
