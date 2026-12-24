uniform vec2 rails[18], center;
uniform float pose, flow;
uniform sampler2D seeds, word;

vec2 rail(float u, int offset) {
  float x=clamp(u,0.,.99999)*8.;
  int i=int(x)+offset;
  float f=fract(x);
  vec2 a=rails[max(i-1,offset)],b=rails[i],c=rails[i+1],d=rails[min(i+2,offset+8)];
  return b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)));
}

// Compress the cross-section into filaments. Bands fan out at the free edge
// and collapse at the moving crease. Perspective is applied after twisting.
vec3 surface(vec4 s, out float shine, out float size) {
  // Fixed material coordinates prevent sparkling as the ribbons change width.
  float u=s.x+.014*sin(6.283*s.x)*sin(10.*s.x+flow*2.8+s.y*2.);
  u+=.0011*sin(s.y*7.+pose*.1);
  float v=s.y*11.;
  float phase=pose*.091+u*9.+flow*1.35;
  float band=clamp((floor(v)+.47+.54*(fract(v)-.5)+.13*sin(phase+v*.2))/11.,0.,1.);
  vec2 a=rail(u,0), b=rail(u,9);
  float turn=smoothstep(160.,180.,pose);
  float fan=smoothstep(186.,199.,pose);
  float axial=sin(phase+band*2.8);
  float z=sin(band*3.14159)*length(a-b)*.32*axial+(s.w-.5)*2.;
  vec2 p=mix(a,b,band);
  vec2 delta=b-a;
  p+=vec2(-delta.y,delta.x)*(.085*sin(band*3.14159)*axial);
  float fringe=pow(s.z,4.);
  p+=(s.zw-.5)*(.35+length(delta)*.009+fringe*1.5);
  // The sheet turns edge-on twice during the sweep.
  float hot=1.-smoothstep(.05,.95,band);
  float left=mix(.32+.65*pow(abs(cos(u*3.14)),2.),1.-smoothstep(.2,.52,u),smoothstep(150.,165.,pose));
  float right=1.-smoothstep(.38,.73,u);
  right=mix(right,smoothstep(.03,.15,u)*(1.-smoothstep(.62,.93,u)),smoothstep(182.,191.,pose));
  right=mix(right,1.-smoothstep(.15,.35,u)+smoothstep(.55,.82,u),fan);
  float edge=exp(-.5*pow(abs(length(delta)-3.)/19.,2.));
  float facing=mix(left,right,turn);
  float reverse=smoothstep(146.,152.,pose)*(1.-smoothstep(162.,171.,pose))*(1.-smoothstep(.35,.55,u));
  float glint=mix(hot,1.-hot,reverse);
  float focus=mix(.16,1.,facing);
  float decay=1.-.37*smoothstep(201.,211.,pose);
  float flash=1.-.46*exp(-pow(abs(pose-167.)*.21,2.));
  float narrow=mix(.24,1.,smoothstep(4.,80.,length(delta)));
  float roll=smoothstep(169.,176.,pose)*(1.-smoothstep(190.,194.,pose));
  float tail=1.-roll*smoothstep(.55,.8,u);
  shine=(.022+.94*glint*glint+.055*edge)*focus*decay*flash*narrow*tail;
  size=(.88+1.09*fringe+.34*glint)*(.96+.08*focus);
  float crest=smoothstep(151.,158.,pose)*(1.-smoothstep(165.,171.,pose));
  shine+=.31*crest*exp(-pow(abs(u-.25)*10.,2.))*pow(1.-band,4.);
  shine+=.22*fan*smoothstep(.64,.9,u)*decay;
  float hem=(1.-smoothstep(.09,.23,u))*smoothstep(188.,195.,pose);
  shine+=hem*.55*decay;
  shine+=.19*roll*(1.-smoothstep(.18,.42,u))*(1.-band);
  shine+=.16*(1.-turn)*exp(-pow(abs(u-.26)*7.,2.))*(1.-glint);
  float bead=(1.-smoothstep(.1,.3,facing))*smoothstep(.975,1.,s.w);
  bead+=smoothstep(.96,1.,s.z)*(1.-smoothstep(.18,.5,roll));
  size*=1.+.65*bead;
  shine+=.32*bead*decay*flash;
  shine*=1.-smoothstep(.62,.94,u)*roll;
  // A diffuse layer behind the crest softens the edge without filling the gaps.
  if(s.z<.18) {
    p+=(s.yw-.5)*23.;
    size=3.7;
    shine*=.048;
  }
  return vec3(p,z);
}
