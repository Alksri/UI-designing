import {session,snap} from './browser.mjs'
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {FPS,FRAMES,CUT} from '../src/timing.js'

const file='techlif_e-particles.mp4'
const folder='captures/extended'
mkdirSync(folder,{recursive:true})
await session(async open=>{
  const page=await open('?capture&reel')
  const follow=page.locator('.follow')
  assert.equal(await follow.getAttribute('href'),'https://www.instagram.com/techlif_e/')
  assert.equal(await follow.locator('span').textContent(),'https://www.instagram.com/techlif_e/')
  assert.equal((await follow.locator('strong').textContent()).trim(),'Follow @techlif_e')
  assert.equal(await page.locator('input,textarea,[contenteditable]').count(),0)
  const box=await follow.boundingBox()
  assert.deepEqual(box,{x:0,y:1302,width:1080,height:144})
  await page.screenshot({path:folder+'/follow.png',clip:box})
  for(let n=CUT;n<FRAMES;n++){
    await snap(page,n,folder+'/'+n+'.png',true)
    if(n%60===0)console.log('Rendered '+n+' of '+FRAMES)
  }
})
// The first 41 frames use the exact same visible profile strip as the WebGL scene.
const graph=[
  '[0:v]trim=end_frame='+CUT+',scale=1080:1920:flags=lanczos,setsar=1,setpts=PTS-STARTPTS[laptop]',
  '[laptop][2:v]overlay=0:1302:repeatlast=1[first]',
  '[1:v]scale=1080:1920:out_color_matrix=bt709,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[site]',
  '[first][site]concat=n=2:v=1:a=0[out]'
].join(';')
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i','public/laptop.mp4',
  '-framerate',String(FPS),'-start_number',String(CUT),'-i',folder+'/%d.png','-i',folder+'/follow.png',
  '-filter_complex',graph,'-map','[out]','-an','-r',String(FPS),'-frames:v',String(FRAMES),
  '-c:v','libx264','-preset','medium','-crf','12','-pix_fmt','yuv420p','-colorspace','bt709',
  '-metadata','artist=@techlif_e','-metadata','comment=Follow https://www.instagram.com/techlif_e/',
  '-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',file],{stdio:'inherit'})
await import('./verify.mjs')
