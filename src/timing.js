// The source poses are indexed at 30 Hz. The longer cut lingers on the
// sphere and the completed word, then traces the crest in both directions.
export const FPS=30, FRAMES=450, CUT=41, HOLD=204, CAPTION=182
export const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

export function poseAt(n) {
  if(n<CUT)return n
  if(n<105)return CUT+(n-CUT)*14/64
  if(n<125)return 55+(n-105)*13/20
  if(n<HOLD)return 68+(n-125)*62/(HOLD-125)
  if(n<255)return 130+(n-HOLD)*15/(255-HOLD)
  // Cosine deceleration carries the sheet through the turn without a jump.
  if(n<435)return 145+32*(1-Math.cos(Math.PI*(n-255)/90))
  return 145
}

export function waveAt(n){
  return smooth((n-247)/12)*smooth((435-n)/15)
}
