const NOISE = `
float randomValue(vec2 p) {
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float noiseValue(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(randomValue(i),randomValue(i+vec2(1,0)),f.x),mix(randomValue(i+vec2(0,1)),randomValue(i+vec2(1,1)),f.x),f.y);
}
`;
const WIND = `
vec3 windOffset(vec3 p,float f) {
  return vec3(sin(uClock*.9+p.x*.7+p.y*.5)+.4*sin(uClock*2.1+p.z),.25*sin(uClock*1.3+p.x),cos(uClock*.7+p.z*.8+p.y*.3))*f*.035;
}
`;
const FOG = `
vec3 addFog(vec3 c,float d) {
  return mix(c,uSkyBottom*.8,smoothstep(uDistance+4.,uDistance+34.,d)*.8);
}
`;
export const shaders = {
  background: {
    fragment: `
in vec2 vPoint;
out vec4 fragmentColor;
uniform vec3 uForward,uRight,uUp,uSkyTop,uSkyBottom,uSunColor;
uniform vec2 uReach;
uniform float uStars,uClock;
uniform vec3 uSunDirection;
${NOISE}
void main() {
  vec3 d=normalize(uForward+uRight*vPoint.x*uReach.x+uUp*vPoint.y*uReach.y);
  float h=clamp(d.y,-1.,1.);
  vec3 c=mix(uSkyBottom,uSkyTop,smoothstep(-.06,.62,h));
  float s=max(0.,dot(d,uSunDirection));
  c+=uSunColor*(pow(s,420.)*1.3+pow(s,24.)*.16+pow(s,5.)*.07);
  if(uStars>0.&&h>-.02) {
    vec2 g=vec2(atan(d.z,d.x)*26.,d.y*34.);
    vec2 i=floor(g);
    float a=randomValue(i);
    vec2 o=vec2(randomValue(i+3.),randomValue(i+7.))*.7+.15;
    float p=1.-smoothstep(.0,.10,length((fract(g)-o)*vec2(sqrt(max(.05,1.-d.y*d.y)),1.)));
    c+=vec3(.85,.92,1.)*p*step(.80,a)*(.35+.65*randomValue(i+11.))*(.65+.35*sin(uClock*(1.+a*2.)+a*40.))*uStars*smoothstep(-.02,.2,h);
  }
  c+=(randomValue(gl_FragCoord.xy)-.5)/255.;
  fragmentColor=vec4(c,1.);
}
`,
    vertex: `
in vec2 aPoint;
out vec2 vPoint;
void main() {
  vPoint=aPoint;
  gl_Position=vec4(aPoint,.9999,1.);
}
`,
  },
  foliage: {
    fragment: `
in vec3 vNormal,vPosition,vColor;
in vec2 vLight;
in float vOcclusion;
out vec4 fragmentColor;
uniform vec3 uAmbientLight,uSunColor,uSunDirection,uEye,uSkyBottom;
uniform float uWarmth,uDistance;
${FOG}
void main() {
  vec3 n=normalize(vNormal),o=normalize(uEye-vPosition);
  if(dot(n,o)<0.)n=-n;
  float d=max(0.,dot(n,uSunDirection)),backLight=pow(max(0.,dot(-o,uSunDirection)),2.)*(.35+.65*max(0.,dot(-n,uSunDirection)));
  vec3 b=vColor*(.86+.22*vLight.y);
  vec3 c=b*(uAmbientLight*vOcclusion*(.8+.2*n.y)+uSunColor*d*.78*mix(.5,1.,vOcclusion))+vColor*vec3(1.25,1.2,.6)*uSunColor*backLight*.75;
  float e=pow(max(0.,dot(reflect(-uSunDirection,n),o)),18.);
  c+=uSunColor*e*.14*vOcclusion;
  c+=(b*.85+.06)*vec3(1.35,.98,.50)*vLight.x*uWarmth*.80;
  fragmentColor=vec4(addFog(c,length(uEye-vPosition)),1.);
}
`,
    vertex: `
in vec3 aLocal,aLocalNormal;
in vec3 iPosition,iSpin,iColor;
in vec4 iTiming;
in vec2 iLight;
uniform mat4 uViewProjection;
uniform float uGrowth,uClock;
out vec3 vNormal,vPosition,vColor;
out vec2 vLight;
out float vOcclusion;
${WIND}
mat3 spinMatrix(vec3 a) {
  float cx=cos(a.y),sx=sin(a.y),cy=cos(a.x),sy=sin(a.x),cz=cos(a.z),sz=sin(a.z);
  return mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.);
}
void main() {
  float q=(uGrowth-iTiming.x)/.7,k=q-1.,g=q<=0.?0.:q>=1.?1.:1.+2.4*k*k*k+1.4*k*k;
  float b=sin(uClock*2.3+iTiming.z*7.)*.16+sin(uClock*1.1+iTiming.z*3.)*.12;
  mat3 m=spinMatrix(iSpin+vec3(b*.4,b,b*.5));
  vec3 p=iPosition+m*(aLocal*iTiming.y*g)+windOffset(iPosition,iTiming.w);
  vNormal=m*aLocalNormal;
  vPosition=p;
  vColor=iColor;
  vLight=vec2(iLight.x,aLocal.y);
  vOcclusion=iLight.y;
  gl_Position=g<=0.?vec4(2.,2.,2.,1.):uViewProjection*vec4(p,1.);
}
`,
  },
  glows: {
    fragment: `
in vec4 vColor;
out vec4 fragmentColor;
void main() {
  float d=length(gl_PointCoord-.5)*2.;
  float a=pow(max(0.,1.-d),2.2)+(1.-smoothstep(.0,.22,d))*.8;
  fragmentColor=vec4(vColor.rgb*a*vColor.a,1.);
}
`,
    vertex: `
in vec3 aPosition;
in vec4 aColor;
in float aSize;
uniform mat4 uViewProjection;
uniform float uHeight;
out vec4 vColor;
void main() {
  vColor=aColor;
  gl_Position=uViewProjection*vec4(aPosition,1.);
  gl_PointSize=min(420.,aSize*uHeight/gl_Position.w);
}
`,
  },
  ground: {
    fragment: `
in vec3 vPosition;
out vec4 fragmentColor;
uniform vec3 uGround,uSkyBottom,uEye;
uniform float uWarmth,uGrown,uShade;
${NOISE}
void main() {
  float r=length(vPosition.xz);
  float n=noiseValue(vPosition.xz*2.2)*.5+noiseValue(vPosition.xz*7.)*.3+noiseValue(vPosition.xz*23.)*.2;
  vec3 c=uGround*(.72+.6*n);
  c*=1.-uShade*(1.-smoothstep(.3,5.2,r))*(.72+.28*noiseValue(vPosition.xz*1.6))*uGrown;
  c+=vec3(1.,.66,.30)*uWarmth*.30*uGrown/(1.+r*r*.32);
  c=mix(c,uSkyBottom,smoothstep(5.,24.,r));
  fragmentColor=vec4(c,1.);
}
`,
    vertex: `
in vec2 aPoint;
out vec3 vPosition;
uniform mat4 uViewProjection;
void main() {
  vPosition=vec3(aPoint.x*34.,-.02,aPoint.y*34.);
  gl_Position=uViewProjection*vec4(vPosition,1.);
}
`,
  },
  wood: {
    fragment: `
in vec3 vNormal,vPosition;
in vec2 vSkin;
in float vLight;
out vec4 fragmentColor;
uniform vec3 uAmbientLight,uSunColor,uSunDirection,uEye,uSkyBottom;
uniform float uWarmth,uClock,uDistance;
${NOISE}
${FOG}
void main() {
  float f=noiseValue(vec2(vSkin.x*9.,vSkin.y*1.4))*.6+noiseValue(vec2(vSkin.x*22.,vSkin.y*4.))*.4;
  vec3 b=mix(vec3(.27,.19,.12),vec3(.60,.46,.31),f);
  vec3 n=normalize(vNormal+(f-.5)*.5);
  vec3 o=normalize(uEye-vPosition);
  float d=max(0.,dot(n,uSunDirection)*.7+.3);
  float edgeLight=pow(1.-max(0.,dot(n,o)),3.);
  vec3 c=b*(uAmbientLight*(.55+.45*n.y*.5+.2)+uSunColor*d*.85)+uSunColor*edgeLight*.16;
  c+=b*vec3(1.25,.84,.50)*vLight*uWarmth*.95;
  fragmentColor=vec4(addFog(c,length(uEye-vPosition)),1.);
}
`,
    vertex: `
in vec3 aCenter,aNormal;
in float aRadius,aBirthTime,aFlexibility,aLight;
in vec2 aSkin;
uniform mat4 uViewProjection;
uniform float uGrowth,uClock;
out vec3 vNormal,vPosition;
out vec2 vSkin;
out float vLight;
${WIND}
void main() {
  float g=smoothstep(0.,1.,(uGrowth-aBirthTime)/.34);
  vec3 p=aCenter+aNormal*aRadius*g;
  p+=windOffset(aCenter,aFlexibility);
  vNormal=aNormal;
  vPosition=p;
  vSkin=aSkin;
  vLight=aLight;
  gl_Position=g<=0.?vec4(2.,2.,2.,1.):uViewProjection*vec4(p,1.);
}
`,
  },
} as const;
