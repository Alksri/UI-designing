import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {FPS,FRAMES} from '../src/timing.js'

const file='techlif_e-particles.mp4'
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]))
assert.equal(probe.streams.length,1)
const [video]=probe.streams
assert.deepEqual([video.codec_type,video.width,video.height,video.avg_frame_rate,+video.nb_frames,+video.duration],
  ['video',1080,1920,FPS+'/1',FRAMES,FRAMES/FPS])
assert.equal(probe.format.tags.artist,'@techlif_e')
assert.equal(probe.format.tags.comment,'Follow https://www.instagram.com/techlif_e/')

// Compare both lines against the approved profile artwork, allowing for H.264 compression.
const graph='[0:v]crop=1080:144:0:1302,format=gray[a];[1:v]format=gray[b];[a][b]ssim=stats_file=-:shortest=1'
const stats=execFileSync('ffmpeg',['-v','error','-i',file,'-framerate',String(FPS),'-loop','1',
  '-i','scripts/follow.png','-filter_complex',graph,'-f','null','-'],{encoding:'utf8'})
const scores=Array.from(stats.matchAll(/All:([\d.]+)/g),m=>Number(m[1]))
assert.equal(scores.length,FRAMES)
const lowest=Math.min(...scores)
console.log(file,video.width,video.height,scores.length,'silent frames, minimum profile similarity',lowest)
assert(lowest>.99,'Check Instagram attribution at frame '+scores.indexOf(lowest))
