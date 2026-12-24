uniform sampler2D imageMap;
uniform vec2 viewport, center, pointer, texel;
uniform float wrap;
uniform float frame,demo,gesture,user;
in vec2 tex;
out vec4 fragColor;
void main(){
  vec2 p=(tex-.5)*viewport*vec2(1.,-1.);
  vec3 sky=vec3(.026,.012,.061)+vec3(.004,.003,.007)*exp(-dot(p,p)/86000.);
  vec3 light;
  if(texel.x>0.){
    vec2 flip=texel*vec2(-1.,1.);
    light=.25*(texture(imageMap,tex-texel).rgb+texture(imageMap,tex+texel).rgb+
               texture(imageMap,tex-flip).rgb+texture(imageMap,tex+flip).rgb);
  }else light=texture(imageMap,tex).rgb;
  float ice=max(user,smoothstep(54.,57.,frame))*(1.-wrap);
  vec3 hue=mix(vec3(1.),vec3(.692,.889,.943),ice);
  vec2 d=p-mix(center,pointer,gesture);
  float glow=exp(-dot(d,d)/1300.)*max(demo,gesture);
  float core=(1.-smoothstep(62.,72.,frame))*smoothstep(55.,60.,frame)*(1.-user);
  float aura=core*exp(-dot(p,p)/3800.);
  // Soft shoulder keeps the dense energy core blue and retains bright specks.
  light=1.-exp(-1.35*light);
  fragColor=vec4(sky+hue*light+vec3(.086,.097,.12)*glow*(1.-wrap)+vec3(.1,.145,.167)*aura,1.);
}
