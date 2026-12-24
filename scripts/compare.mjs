import {session,snap} from './browser.mjs'
await session(async open=>{
  const page=await open('?reel&capture')
  for(const f of [0,12,39,60,105,107,113,120,139,162,185,193,201,205,212,233,250,260,274,284,298,309,318,326,341,357,393,420,449])
    await snap(page,f,'captures/frame'+f+'.png')
  await snap(page,318,'captures/reel.png',true)
})
