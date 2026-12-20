// A small, self-contained WebGL renderer for the pendant. All dimensions are local.
(() => {
  const host = document.querySelector('.hero-art');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if (!host || !window.IntersectionObserver) return;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
  if (!gl) return;
  const vertex = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 normal;
  uniform mat3 basis;
  uniform vec3 center;
  uniform vec3 stretch;
  out vec3 N,P,local;
  void main(){
    local=pos;
    P=center + basis*(pos*stretch);
    N=basis*(normal/stretch);
    gl_Position=vec4(P.xy/258.,-P.z/460.,1.-P.z/1450.);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  in vec3 N,P,local;
  uniform int material;
  uniform float clock;
  out vec4 color;
  float light(vec3 r, vec3 source,float power){
    return pow(max(0.,dot(r,normalize(source))),power);
  }
  float noise(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  void main(){
    vec3 n=normalize(N),v=normalize(vec3(0,0,1450)-P);
    vec3 r=reflect(-v,n);
    float rim=1.-abs(dot(n,v));
    float grain=noise(floor((local.xy+local.z*.41)*2.5));
    float key=light(r,vec3(-.73,.82,.65),12.);
    float strip=exp(-100.*pow(abs(r.x+.39*r.y+.48),2.));
    float fill=light(r,vec3(.92,-.28,.45),22.);
    float flash=light(r,vec3(-.7,.83,.74),115.)+light(r,vec3(.9,-.3,.45),90.);
    if(material==2){
      // Thin tinted glass, with reflected softboxes and stronger grazing reflections.
      float edge=pow(rim,2.6);
      float spec=.62*key+.44*flash+.21*fill+.4*strip*smoothstep(.1,.8,r.y);
      float bounce=light(r,vec3(.46,-.8,-.35),9.);
      vec3 glass=mix(vec3(.33,.035,.13),vec3(.99,.66,.5),edge);
      glass+=vec3(.45,.16,.21)*bounce;
      float alpha=clamp(.09+edge*.94+spec+.23*bounce,.0,1.);
      color=vec4(mix(glass,vec3(1.,.89,.85),clamp(spec*1.55,0.,1.)),alpha);
      return;
    }
    if(material==3 || material==4){
      float shine=.28+.6*max(dot(n,normalize(vec3(-.5,1.,.32))),0.)+.5*rim;
      float fleck=pow(grain,13.);
      vec3 sand=vec3(.62,.096,.24)*shine+vec3(.075,.001,.04)+vec3(.63,.44,.28)*fleck;
      if(material==4) sand=vec3(1.,.47,.56)*(.67+.33*sin(P.y*2.+clock*42.));
      color=vec4(sand,1.); return;
    }
    float warm=light(r,vec3(-.6,.35,-.52),6.)+light(r,vec3(.88,.63,-.45),7.);
    float sheen=.10+.19*(n.y+.85)+.19*abs(n.x)+.22*sin(10.*r.y+3.*r.x);
    float level=max(.12,sheen)+.51*warm+1.13*key+.87*fill+.39*strip+.26*rim;
    vec3 metal=vec3(.78,.50,.285)*level+vec3(.034,.009,.014);
    metal+=vec3(.92,.87,.7)*(flash+.6*smoothstep(.78,1.5,level));
    metal+=vec3(.19,.026,.05)*max(0.,-r.y);
    metal*=.93+.10*grain;
    if(material==1){
      // Engraved stars and fine milled edges, in ring-local coordinates.
      float a=atan(local.z,local.x)/6.2831853;
      float y=abs(local.y);
      float x=abs(fract(a*24.+.5)-.5)*36.;
      float star=abs(x)+y+1.2*min(x,y);
      float cut=1.-smoothstep(3.5,4.4,star);
      cut=max(cut,1.-smoothstep(.3,.9,abs(y-6.4)));
      cut=max(cut,1.-smoothstep(.42,1.,length(vec2(x-9.,y))));
      metal*=1.-.78*cut;
    }
    color=vec4(metal,1.);
  }`;
  function shader(type,src) {
    const s=gl.createShader(type);
    gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  const basis=uniform('basis'), center=uniform('center'), stretch=uniform('stretch');
  const material=uniform('material'),clock=uniform('clock');
  const {sin,cos,PI}=Math, tau=2*PI;
  const X=a=>[1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a)];
  const Y=a=>[cos(a),0,-sin(a),0,1,0,sin(a),0,cos(a)];
  const Z=a=>[cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1];
  const mul=(a,b)=>b.map((_,i)=>a[i%3]*b[i-i%3]+a[i%3+3]*b[i-i%3+1]+a[i%3+6]*b[i-i%3+2]);
  const rot=(...args)=>args.reduce(mul);
  const offset=(b,y)=>b.slice(3,6).map(k=>k*y);
  const seq=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count));
  // Revolve a radial cross-section into a smooth indexed mesh.
  function lathe(profile,steps=96) {
    const vertices=[],indices=[],rows=profile.length;
    for(let i=0;i<=steps;i++){
      const a=tau*i/steps;
      profile.forEach(([r,y],j)=>{
        const lo=profile[Math.max(0,j-1)], hi=profile[Math.min(rows-1,j+1)];
        const dr=hi[0]-lo[0],dy=hi[1]-lo[1],len=Math.hypot(dr,dy)||1;
        vertices.push(r*cos(a),y,r*sin(a),dy*cos(a)/len,-dr/len,dy*sin(a)/len);
        if(i && j) {
          const k=i*rows+j;
          indices.push(k-rows-1,k-rows,k,k-rows-1,k,k-1);
        }
      });
    }
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    for(let i=0;i<2;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
    }
    return (b,mode=0,at=[0,0,0],scale=[1,1,1])=>{
      gl.uniformMatrix3fv(basis,false,b); gl.uniform3fv(center,at);
      gl.uniform3fv(stretch,scale); gl.uniform1i(material,mode);
      gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  }
  function band(r,w,h) {
    const profile=[];
    for(const [sx,sy,start] of [[1,-1,-.5],[1,1,0],[-1,1,.5],[-1,-1,1]]){
      profile.push(...seq(5,u=>[r+sx*(w-1.25)+1.25*cos((start+u*.5)*PI),sy*(h-1.25)+1.25*sin((start+u*.5)*PI)]));
    }
    return lathe([...profile,profile[0]],180);
  }
  const outer=band(173,4.5,8.6), equator=band(195,3.4,5), inner=band(134,5.2,9);
  const loop=lathe(seq(16,u=>[7+1.65*cos(u*tau),1.65*sin(u*tau)]),32);
  const knob=lathe([[0,-12],[5,-12],[6,-10],[6,-8],[3.5,-7],[3.5,-4],[5,-3],[5,3],[3.5,4],[3.5,7],[6,8],[6,10],[5,12],[0,12]],40);
  const cap=lathe([[0,-7],[16,-7],[19,-6],[19,-4],[16,-3],[15,1],[11,3],[7,4],[6,7],[0,7]],64);
  const bead=lathe(seq(14,u=>[sin(PI*u),-cos(PI*u)]),28);
  const bulb=lathe([[0,-106],[14,-105],[24,-102],[34,-96],[42,-88],[48,-77],[50,-66],[50,-56],[48,-46],[43,-35],[36,-26],[24,-18],[12,-11],[6,-6],[4,0],[6,6],[12,11],[24,18],[36,26],[43,35],[48,46],[50,56],[50,66],[48,77],[42,88],[34,96],[24,102],[14,105],[0,106]]);
  const sand=lathe([[0,-1],[.45,-.91],[.78,-.65],[.96,-.3],[1,0],[.99,.04],[.84,.08],[.25,.35],[0,.42]]);
  const stream=lathe([[1,-1],[1,1]],12);
  const funnel=lathe([[2,0],[3,6],[9,12],[22,19],[34,27],[41,36],[46,47],[48,58],[48,65],[0,65]]);
  let time=0,frame=0,prev=0,active=false,dx=0,dy=0,px=0,py=0;
  gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function draw(t){
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(clock,t);
    const base=rot(Z(-.21+.045*sin(.48*t)+px*.07),X(.13+py*.12));
    const axle=rot(base,Y(.38+.22*sin(.4*t)+px*.17));
    const dial=rot(base,Y(-.57+.40*sin(.54*t)-px*.25));
    outer(rot(axle,X(PI/2),Y(.08*t)),1);
    inner(rot(dial,X(PI/2),Y(-.19*t)),1);
    equator(rot(base,Y(.54*sin(.32*t)),X(.29+.09*sin(.35*t)),Y(.24*t)));
    for(const sign of [-1,1]){
      knob(base,0,offset(base,sign*153),[1,1.38,1]);
      cap(rot(dial,X(sign===1?0:PI)),0,offset(dial,sign*109));
      knob(dial,0,offset(dial,sign*122),[.72,.65,.72]);
    }
    loop(rot(base,X(PI/2)),0,offset(base,188),[1.85,1.7,1.85]);
    for(let j=0;j<9;j++){
      loop(rot(base,Y(j%2 ? 1.13 : -.28),X(PI/2)),0,offset(base,206+j*13.6),[.67,.85,1.3]);
    }
    // Rippling surface of enchanted sand inside the vial.
    const flow=.48+.12*sin(t*.36);
    funnel(dial,3,[0,0,0],[.975,1-.18*flow,.975]);
    const h=24+flow*12;
    sand(dial,3,offset(dial,h-102),[41+flow*6,h,41+flow*6]);
    stream(dial,4,offset(dial,-37),[.74,38,.74]);
    for(let i=0;i<14;i++){
      const k=(i/14+t*.58)%1;
      const at=offset(dial,-k*k*56);
      at[0]+=sin(i*29)*k*2;
      bead(dial,4,at,[.57,1.15,.57]);
    }
    gl.enable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(false);
    gl.cullFace(gl.FRONT); bulb(dial,2);
    gl.cullFace(gl.BACK); bulb(dial,2);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
  }
  function resize(){
    const n=Math.min(1024,Math.round(host.clientWidth*Math.max(1.65,devicePixelRatio)));
    if(!n) return;
    canvas.width=canvas.height=n;
    gl.viewport(0,0,n,n);
    draw(time);
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    if(now-prev<32) return;
    time+=Math.min(now-prev,80)/1000;
    prev=now;
    px+=(dx-px)*.09; py+=(dy-py)*.09;
    draw(time);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(active && !document.hidden && !still.matches && !gl.isContextLost()){
      prev=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  const hero=host.closest('.hero');
  hero.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse') return;
    const b=hero.getBoundingClientRect();
    dx=2*(event.clientX-b.left)/b.width-1;
    dy=2*(event.clientY-b.top)/b.height-1;
  });
  hero.addEventListener('pointerleave',()=>{dx=dy=0;});
  canvas.addEventListener('webglcontextlost',()=>{canvas.remove();host.classList.remove('ready');sync();});
  host.append(canvas);
  resize();
  if(!gl.isContextLost()) host.classList.add('ready');
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync();}).observe(host);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  still.addEventListener('change',sync);
})();
