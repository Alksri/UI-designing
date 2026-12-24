uniform sampler2D prior, displacement;
uniform float wrap, spin;
uniform float frame, radius, light, scatter, pointScale, typed, age, user, gesture, demo, density, clockTime;
uniform vec2 viewport;
out vec3 tint;

vec3 spectrum(float p) {
  return .56+.44*cos(6.28318*(p+vec3(0.,.67,.33)));
}
// Share the exact same positions, color and size on both sides of the loop.
vec3 cloud(vec4 s) {
  return (s.xyz-.5)*vec3(viewport*1.33,520.);
}
vec3 cloudColor(vec4 s){
  return mix(spectrum(s.w),vec3(.66,.94,1.),.23);
}
float cloudPower(vec4 s) {
  return .042+.42*pow(s.z,4.);
}
void main(){
  ivec2 i=ivec2(gl_VertexID%384,gl_VertexID/384);
  vec4 s=texelFetch(seeds,i,0);
  float f=frame, randomLight=.48+s.z*.94;
  float size=1., power=1.;
  vec3 p=vec3(0.), color=vec3(1.);
  if(f<68. && user<.5){
    // Neighboring particles lie along very short latitude arcs.
    float j=mod(float(gl_VertexID),4608.);
    float h=1.-2.*(j+.5)/4608.;
    float angle=j*2.39996323+spin+(s.y-.5)*.047;
    float ring=sqrt(1.-h*h);
    vec3 dir=vec3(ring*cos(angle),h,ring*sin(angle));
    dir.y+=.009*sin(8.*angle+12.*h+f*.09)*ring;
    float wobble=1.+.006*sin(angle*6.+h*9.+f*.17);
    float chaos=smoothstep(.0,.64,scatter);
    float twist=sin(scatter*3.14159)*(.8+.5*s.z);
    vec3 dust=cloud(s);
    dust.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*dust.xy;
    p=mix(dir*radius*wobble,dust,scatter);
    vec3 ice=mix(vec3(.45,.39,.89),vec3(.59,.92,1.),.5+.5*dir.x);
    color=mix(mix(ice,spectrum(.67+.44*dir.x-.14*dir.y),.21),cloudColor(s),chaos);
    size=mix(.92,3.45,chaos)*(.72+s.w*.64);
    float shell=(.21+.32*max(0.,dir.z))*(.42+.58*smoothstep(-.7,.8,dir.z));
    power=mix(max(.51,light)*shell,cloudPower(s),chaos);
    if(f>=55.5) {
      float burst=smoothstep(55.5,57.,f);
      float tail=pow(s.x,4.)*max(0.,194.-radius)*exp(-max(0.,f-58.)*.41);
      p=dir*(radius+tail)+burst*(s.yzw-.5)*radius*.16;
      color=vec3(1.);
      power=mix(.94,.52,burst)*(1.-.94*s.x*s.x);
      if(s.y>.048+burst*.32)power*=.004;
      size=1.67+burst*.38;
      if(f>=60.)size*=.8;
    }
    float gather=smoothstep(60.,68.,f);
    p.x+=gather*(s.z>.5?14.:-14.);
    p.y*=1.-.26*gather;
    if(f>63.) {
      float w=smoothstep(63.,68.,f);
      p=mix(p,vec3((s.x+s.y-1.)*49.,(s.z-.5)*22.,s.w*8.),w);
    }
  } else {
    vec4 dest=texelFetch(word,i,0);
    vec3 old=texelFetch(prior,i,0).xyz;
    float t=max(0.,age-.5*s.y);
    float ease=1.-exp(-.48*t)*cos(.49*t);
    p=mix(old,dest.xyz,ease);
    float middle=1.-smoothstep(85.,187.,abs(p.x));
    float blur=exp(-.51*t)*sin(t*.59)*mix(32.,18.,user);
    float pulse=exp(-.47*t);
    if(user<.5){
      if(f<73.) {
        float k=smoothstep(67.,74.,f);
        p=mix(vec3((s.x+s.y-1.)*65.,(s.z-.5)*23.,s.w*8.),p,k);
      }
      float accent=smoothstep(85.,90.,f)*(1.-smoothstep(99.,107.,f));
      accent+=smoothstep(121.,123.,f)*(1.-smoothstep(125.,129.,f));
      blur+=5.*accent;
      pulse=max(pulse,.16*accent);
    }
    p.x+=blur*(s.w+s.y-1.)*(.7+.68*middle);
    p.y+=sin(p.x*.08+clockTime*4.+s.z*6.28)*(.31+2.35*pulse);
    p.z+=(s.x-.5)*pulse*19.;
    p.xy+=(s.zw-.5)*.55;
    float readable=smoothstep(124.,130.,f)*(1.-demo);
    float rest=mix(.026,.14,max(user,readable));
    rest+=.023*smoothstep(70.,80.,f)*(1.-smoothstep(122.,130.,f));
    float driveLight=min(1.,pulse*1.24)*mix(.27,.14,user);
    float weight=mix(.44,1.,smoothstep(65.,119.,f));
    power=(rest+driveLight*weight)*dest.w;
    size=.88+.59*pulse;

    // A narrow moving highlight crosses the settled letters before the wave.
    float gleam=(p.x-(f-136.)*44.)/42.;
    power+=.09*exp(-gleam*gleam)*readable*dest.w;
    if(demo>0. || gesture>0.){
      float shine,diameter;
      vec3 folded=surface(s,shine,diameter);
      float region=mix(1.-smoothstep(-52.,54.,p.x-center.x-85.),smoothstep(-54.,52.,p.x-center.x+85.),smoothstep(164.,182.,pose));
      float activeWave=demo*smoothstep(s.w-.035,s.w+.035,region*.97);
      vec4 d=texelFetch(displacement,i,0)*gesture;
      p=mix(p,folded,activeWave)+d.xyz;
      float strength=max(activeWave,d.w);
      power=mix(power,shine*.72,strength);
      size=mix(size,diameter,strength);
    }
  }
  if(wrap>0.){
    vec3 next=cloud(s);
    float turn=(1.-wrap)*1.1;
    next.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*next.xy;
    p=mix(p,next,wrap);
    power=mix(power,cloudPower(s),wrap);
    color=mix(color,cloudColor(s),wrap);
    size=mix(size,3.45*(.72+s.w*.64),wrap);
  }
  float depth=1060./max(400.,1060.-p.z);
  gl_Position=vec4(p.xy*vec2(2.,-2.)*depth/viewport,0.,1.);
  float diameter=size*pointScale*depth*(.84+.32*s.w);
  gl_PointSize=sqrt(1.5+diameter*diameter);
  tint=color*(power*randomLight*(diameter*diameter)/(1.5+diameter*diameter)*density);
}
