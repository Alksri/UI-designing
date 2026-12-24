import {session} from './browser.mjs'
import assert from 'node:assert/strict'

await session(async open=>{
  const page=await open('/?text=alternate',1366,768,{hasTouch:true})
  async function verifyBrand(page){
    const link=page.locator('.follow')
    assert(await link.isVisible())
    assert.equal(await link.getAttribute('href'),'https://www.instagram.com/techlif_e/')
    assert.equal((await link.locator('strong').textContent()).trim(),'Follow @techlif_e')
    assert.equal(await link.locator('span').textContent(),'https://www.instagram.com/techlif_e/')
    assert.equal(await page.locator('input,textarea,[contenteditable]').count(),0)
    assert.equal(await page.evaluate(()=>particleState().phrase),'@techlif_e')
  }
  await verifyBrand(page)
  const state=()=>page.evaluate(()=>window.particleState())
  assert.equal(await page.locator('audio').count(),0)
  const results=await page.evaluate(async()=>{
    let samples=0, last=0,wraps=0,minCount=Infinity
    const start=performance.now()
    const stages=[]
    while(performance.now()-start<36000){
      await new Promise(requestAnimationFrame)
      const {frame,count,cycle,pose}=particleState()
      samples++
      minCount=Math.min(minCount,count)
      if(frame<1 && last>440 || last-frame>430)wraps++
      last=frame
      const seen=stages[cycle]??=new Set()
      seen.add(pose<55?'shell':pose<68?'core':pose<132?'typing':pose<145?'word':'ribbon')
      if(cycle>=2)break
    }
    return {wraps,stages:stages.map(s=>[...s]),minCount,fps:1000*samples/(performance.now()-start)}
  })
  console.log('Playback',results)
  assert.equal(results.wraps,2)
  assert(results.minCount>=80000)
  for(const lap of results.stages.slice(0,2))assert.equal(lap.length,5)
  await page.waitForFunction(()=>particleState().frame>212 && particleState().frame<230)
  await page.keyboard.type('alternate')
  assert.equal(await page.locator('output').textContent(),'@techlif_e')
  await verifyBrand(page)
  const measure=()=>page.evaluate(async()=>{
    await new Promise(requestAnimationFrame)
    const canvas=document.querySelector('canvas')
    const ctx=document.createElement('canvas').getContext('2d')
    ctx.canvas.width=canvas.width
    ctx.canvas.height=canvas.height
    ctx.drawImage(canvas,0,0)
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data
    let spread=0
    for(let i=0;i<data.length;i+=4){
      const y=(i>>2)/canvas.width
      if(Math.abs(y-canvas.height*.5)>canvas.width*.067 && y<canvas.height*.74 && data[i+1]>48)spread++
    }
    return spread
  })
  const baseline=await measure()
  await page.screenshot({path:'captures/desktop.png'})
  await page.mouse.move(350,390)
  await page.mouse.move(780,390,{steps:18})
  const mouse=await measure()
  assert(mouse>baseline+100)
  await page.screenshot({path:'captures/mouse.png'})
  await verifyBrand(page)
  await page.setViewportSize({width:390,height:844})
  await page.touchscreen.tap(143,415)
  await page.waitForTimeout(150)
  const touch=await measure()
  await page.screenshot({path:'captures/touch.png'})
  await page.waitForTimeout(1500)
  const restored=await measure()
  console.log('Pixels outside the lettering',{baseline,mouse,touch,restored})
  assert(touch>restored+50)
  await page.screenshot({path:'captures/restored.png'})
  await page.mouse.dblclick(50,60)
  await page.waitForTimeout(250)
  const reset=await state()
  console.log('Reset',reset)
  assert(reset.phrase==='@techlif_e' && reset.frame<30 && reset.cycle===0)
  await page.close()
  const reel=await open('?reel',450,800)
  assert.equal(await reel.locator('audio').count(),0)
  await verifyBrand(reel)
  await reel.waitForTimeout(750)
  await reel.screenshot({path:'captures/opening.png'})
  await reel.waitForTimeout(1300)
  assert(await reel.locator('video').isHidden())
  await verifyBrand(reel)
  await reel.waitForFunction(()=>particleState().cycle===1 && particleState().frame>10)
  assert(await reel.locator('video').isVisible())
  await verifyBrand(reel)
  const t=await reel.locator('video').evaluate(video=>video.currentTime)
  assert(t>.1 && t<1.36)
  console.log('Reel opening replayed at',t)
  await reel.close()
})
