in vec3 tint;
out vec4 fragColor;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  float r2=dot(uv,uv);
  if(r2>1.) discard;
  fragColor=vec4(tint*(1.-smoothstep(.09,1.,r2)),1.);
}
