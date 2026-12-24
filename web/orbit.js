(()=>{
 const canvas=document.querySelector('#orbit'),fallback=document.querySelector('#orbit-fallback'),reset=document.querySelector('#orbit-reset');if(!canvas)return;
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true});if(!gl){canvas.hidden=true;fallback.hidden=false;reset.hidden=true;return}
 const vs='attribute vec3 position;attribute vec3 normal;uniform mat4 world;uniform mat4 projection;varying vec3 n;varying vec3 point;void main(){vec4 p=world*vec4(position,1.0);gl_Position=projection*p;n=mat3(world)*normal;point=p.xyz;}';
 const fs='precision mediump float;varying vec3 n;varying vec3 point;void main(){vec3 N=normalize(n);vec3 V=normalize(-point);vec3 l1=normalize(vec3(-1.3,2.0,1.7));vec3 l2=normalize(vec3(2.0,-1.5,1.0));float diff=max(dot(N,l1),0.0)*0.85+max(dot(N,l2),0.0)*0.35;float spec=pow(max(dot(reflect(-l1,N),V),0.0),20.0)*0.85+pow(max(dot(reflect(-l2,N),V),0.0),45.0)*0.56;float fres=pow(1.0-max(dot(N,V),0.0),3.0);float c=0.12+diff*0.38+spec+fres*0.23;gl_FragColor=vec4(vec3(c*0.99,c,c*1.02),1.0);}';
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let program;try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Link failed');gl.useProgram(program)}catch{canvas.hidden=true;fallback.hidden=false;reset.hidden=true;return}
 const norm=v=>{let l=Math.hypot(...v);return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function center(t){const r=1.05+.35*Math.cos(3*t);return[r*Math.cos(2*t),r*Math.sin(2*t),.35*Math.sin(3*t)]}
 const pos=[],nor=[],idx=[],N=180,M=24;
 for(let i=0;i<=N;i++){const t=i/N*2*Math.PI,c=center(t),d=center(t+.001),T=norm(d.map((v,j)=>v-c[j])),B=norm(cross(T,[0,0,1])),U=norm(cross(B,T));for(let j=0;j<=M;j++){const a=j/M*Math.PI*2,s=Math.cos(a),z=Math.sin(a);const normal=B.map((v,k)=>v*s+U[k]*z);pos.push(...c.map((v,k)=>v+.21*normal[k]));nor.push(...normal);if(i<N&&j<M){const x=i*(M+1)+j;idx.push(x,x+1,x+M+1,x+1,x+M+2,x+M+1)}}}
 function bind(name,data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,0,0)}
 bind('position',pos);bind('normal',nor);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
 const wp=gl.getUniformLocation(program,'world'),pp=gl.getUniformLocation(program,'projection');gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 let ax=.6,ay=.38,dragging=false,lastX=0,lastY=0,visible=false,raf=0,prev=0;
 const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function multiply(a,b){let out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out}
 function render(time=0){raf=0;const dt=Math.min((time-prev)/1000,.04);prev=time;if(visible&&!dragging&&!motion)ay+=dt*.18;
 const w=Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.5))),h=Math.max(1,Math.round(canvas.clientHeight*Math.min(devicePixelRatio,1.5)));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 const x=Math.cos(ax),xs=Math.sin(ax),y=Math.cos(ay),ys=Math.sin(ay);const rx=[1,0,0,0,0,x,xs,0,0,-xs,x,0,0,0,0,1],ry=[y,0,-ys,0,0,1,0,0,ys,0,y,0,0,0,0,1];const model=multiply(ry,rx);model[14]=-5.0;
 const f=1/Math.tan(.45),aspect=w/h,p=[f/aspect,0,0,0,0,f,0,0,0,0,-1.02,-1,0,0,-.202,0];gl.uniformMatrix4fv(wp,false,model);gl.uniformMatrix4fv(pp,false,p);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);if(visible&&!motion)raf=requestAnimationFrame(render)}
 function draw(){if(!raf)raf=requestAnimationFrame(render)}
 new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)draw();else if(raf){cancelAnimationFrame(raf);raf=0}},{threshold:.05}).observe(canvas);
 canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!dragging)return;ay+=(e.clientX-lastX)*.012;ax+=(e.clientY-lastY)*.012;lastX=e.clientX;lastY=e.clientY;draw()});
 const stop=()=>{dragging=false};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
 canvas.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')){e.preventDefault();if(e.key==='ArrowLeft')ay-=.13;if(e.key==='ArrowRight')ay+=.13;if(e.key==='ArrowUp')ax-=.13;if(e.key==='ArrowDown')ax+=.13;draw()}});
 reset.addEventListener('click',()=>{ay=.38;ax=.6;draw()});new ResizeObserver(draw).observe(canvas);draw()
})();
