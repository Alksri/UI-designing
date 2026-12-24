import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdirSync} from 'node:fs'

export async function session(action){
  mkdirSync('captures',{recursive:true})
  const server=await createServer({server:{host:'127.0.0.1',port:5213,strictPort:false,hmr:false},logLevel:'error'})
  await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force_high_performance_gpu']})
  const errors=[]
  try{
    const open=async(query, width=1080,height=1920,options={})=>{
      const page=await browser.newPage({viewport:{width,height},...options})
      page.on('pageerror',e=>{console.error(e);errors.push(e)})
      page.on('console',m=>{
        if(m.type()==='error'){console.error(m.text());errors.push(m.text())}
        if(m.type()==='warning')console.log(m.text())
      })
      await page.goto(server.resolvedUrls.local[0]+query,{waitUntil:'load'})
      await page.waitForFunction(()=>window.particleState,{},{timeout:15000})
      console.log(await page.evaluate(()=>{
        const gl=document.querySelector('canvas').getContext('webgl2')
        return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),particleState()]
      }))
      return page
    }
    await action(open)
    if(errors.length)throw Error('Browser reported '+errors.length+' errors')
  } finally{
    await browser.close()
    await server.close()
  }
}
export async function snap(page,f,path,full=false){
  await page.evaluate(f=>window.renderFrame(f),f)
  return page.screenshot({path,clip:full?undefined:{x:0,y:686,width:1080,height:614}})
}
