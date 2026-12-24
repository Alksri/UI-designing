uniform sampler2D displacement, momentum;
uniform float dt, drive, clockTime;
uniform vec2 pointer, pointerSpeed;
layout(location=0) out vec4 offsetOut;
layout(location=1) out vec4 speedOut;

// Curl of A=(sin(y+t),sin(z+x),cos(x-y+t)). Divergence-free force field.
vec3 curl(vec3 p) {
  float a=sin(p.x-p.y+clockTime*2.);
  float b=cos(p.z+p.x);
  return vec3(a-b,a,b-cos(p.y+clockTime*2.));
}
void main() {
  ivec2 i=ivec2(gl_FragCoord.xy);
  vec4 s=texelFetch(seeds,i,0);
  vec3 base=texelFetch(word,i,0).xyz;
  vec4 old=texelFetch(displacement,i,0);
  vec3 v=texelFetch(momentum,i,0).xyz;
  vec2 r=base.xy-pointer;
  float speed=min(length(pointerSpeed),1600.);
  float distanceToText=length(r*vec2(.79,1.));
  float influence=drive*(1.-smoothstep(100.,128.+.016*speed,distanceToText));
  float gloss,diameter;
  vec3 ribbon=surface(s,gloss,diameter);
  vec2 radial=normalize(r+vec2(.0001));
  vec2 vortex=vec2(-radial.y,radial.x);
  vec3 goal=ribbon+vec3(pointer-center,0.);
  goal.xy+=radial*(4.+.003*speed)+vortex*(4.+speed*.004);
  goal.z+=sin(s.x*8.+clockTime*2.)*44.;
  goal+=curl(ribbon*.017+old.xyz*.001)*(2.+speed*.003);
  goal.xy+=pointerSpeed*(s.y-.48)*.056;
  vec3 target=(goal-base)*influence;
  float k=mix(105.,660.,influence)*(.97+.06*s.z);
  float drag=mix(13.5,37.,influence);
  v+=(target-old.xyz)*k*dt;
  v*=exp(-drag*dt);
  vec3 pos=old.xyz+v*dt;
  offsetOut=vec4(pos,mix(old.w,influence,1.-exp(-dt*14.)));
  speedOut=vec4(v,1.);
}
