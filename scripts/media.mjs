import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

mkdirSync('public',{recursive:true})
const reference = process.argv[2]
if(!reference)throw Error('Provide the path of the source Reel as an argument to npm run media -- <file>')
function extract(file, ...args) {
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',reference,...args,'public/'+file],{stdio:'inherit'})
}

// Only the opening shot is a video. The two static plates never include the website content.
extract('laptop.mp4','-an','-frames:v','41','-c:v','libx264','-crf','12','-movflags','+faststart')
extract('header.png','-ss','2','-vf','crop=720:457:0:0:exact=1','-frames:v','1')
extract('caption.png','-ss','6','-vf','crop=720:414:0:866','-frames:v','1')
