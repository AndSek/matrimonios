/* La casa en 3D isométrico, 2 pisos. Todo se arma con formas simples de three.js: sin fotos ni modelos externos. */
const H3=(()=>{
const T=THREE,PI=Math.PI,Y2=2.62;
const RB={ // planta, en metros. f = piso
  living:{f:1,x0:-5,x1:.2,z0:.7,z1:4,az:.95,lab:[-2.9,1.3,2.5]},
  cocina:{f:1,x0:-5,x1:.2,z0:-4,z1:.7,az:.78,lab:[-2.6,2.3,-2.2]},
  dorm:{f:1,x0:.2,x1:5,z0:-4,z1:.3,az:.66,lab:[2.9,1.6,-2]},
  pieza:{f:1,x0:.2,x1:5,z0:.3,z1:4,az:.7,lab:[2.8,1.3,2.2]},
  bano:{f:2,x0:-5,x1:.2,z0:-4,z1:-.4,az:.85,lab:[-2.6,1.5,-2.4]},
  estar:{f:2,x0:-5,x1:.2,z0:-.4,z1:4,az:.95,lab:[-2.9,1.3,2]},
  logia:{f:2,x0:.2,x1:5,z0:-4,z1:.3,az:.66,lab:[2.8,1.6,-2.2]},
  terraza:{f:2,x0:.2,x1:5,z0:.3,z1:4,az:.7,lab:[2.8,1.2,2.2]}
};
const ALL={1:{x0:-5.15,x1:5.15,z0:-4.15,z1:4.15,y:0,h:2},2:{x0:-5.15,x1:5.15,z0:-4.15,z1:4.15,y:0,h:Y2+2.5}};
let renderer,scene,cam,stage,labelBox,opts={},ready=false,raf=0,P=null,curF=1;
const gifts={},labels={},tweens=[],picks={1:[],2:[]},F={};
const view={az:PI/4,el:.615,box:{...ALL[1]},pad:1};
let focus=null,floor=1,reduce=false;

const col=h=>new T.Color(h).convertSRGBToLinear();
const mats={};
function mat(c,o={}){const k=c+JSON.stringify(o,(a,b)=>a==="map"?(b?b.uuid:0):b);if(!mats[k])mats[k]=new T.MeshStandardMaterial({color:col(o.map?"#ffffff":c),roughness:o.r??.8,metalness:o.m??0,
  emissive:o.e?col(o.e):undefined,emissiveIntensity:o.ei??1,map:o.map||null,side:o.ds?T.DoubleSide:T.FrontSide});return mats[k]}
function add(geo,c,x,y,z,p,o={}){const m=new T.Mesh(geo,typeof c==="string"?mat(c,o):c);m.position.set(x,y,z);m.castShadow=o.cast!==false;m.receiveShadow=o.recv!==false;
  if(o.ry)m.rotation.y=o.ry;if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;(p||P).add(m);return m}
const gc={};
function gBox(w,h,d){const k="b"+w+"_"+h+"_"+d;if(!gc[k]){const g=new T.BoxGeometry(w,h,d);g.translate(0,h/2,0);gc[k]=g}return gc[k]}
function gCyl(rt,rb,h,s=28){const k="c"+rt+"_"+rb+"_"+h+"_"+s;if(!gc[k]){const g=new T.CylinderGeometry(rt,rb,h,s);g.translate(0,h/2,0);gc[k]=g}return gc[k]}
function gRound(w,h,d,r){const k="r"+w+"_"+h+"_"+d+"_"+r;if(gc[k])return gc[k];
  r=Math.min(r,w/2-.002,d/2-.002,h/2-.002);const b=r*.6,W=w-2*b,D=d-2*b,x=-W/2,y=-D/2,s=new T.Shape();
  s.moveTo(x+r,y);s.lineTo(x+W-r,y);s.quadraticCurveTo(x+W,y,x+W,y+r);s.lineTo(x+W,y+D-r);s.quadraticCurveTo(x+W,y+D,x+W-r,y+D);
  s.lineTo(x+r,y+D);s.quadraticCurveTo(x,y+D,x,y+D-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:8});
  g.rotateX(-PI/2);g.translate(0,b,0);return gc[k]=g}
const B=(w,h,d,c,x,y,z,p,o)=>add(gBox(w,h,d),c,x,y,z,p,o);
const C=(rt,rb,h,c,x,y,z,p,o)=>add(gCyl(rt,rb,h,o&&o.s),c,x,y,z,p,o);
const R=(w,h,d,r,c,x,y,z,p,o)=>add(gRound(w,h,d,r),c,x,y,z,p,o);
function grp(x,y,z,p,ud){const g=new T.Group();g.position.set(x,y,z);if(ud)Object.assign(g.userData,ud);(p||P).add(g);return g}
function rnd(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
const WOOD="#b08a62",WOOD2="#8f5f36",DARK="#26241f",STEEL={m:.85,r:.28},CER="#ece7df";

/* texturas dibujadas */
function ctex(w,h,draw,rx=1,ry=1){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
function shade(hex,l){const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.min(255,v+l*2.2));return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
function woodTex(base,seed,rx,ry){return ctex(512,512,(g,w,h)=>{const r=rnd(seed),rows=9,ph=h/rows;
  for(let i=0;i<rows;i++){let x=-r()*200;while(x<w){const len=170+r()*230,l=(r()-.5)*13;g.fillStyle=shade(base,l);g.fillRect(x,i*ph,len,ph);
    g.globalAlpha=.06;for(let k=0;k<7;k++){g.fillStyle=r()>.5?"#000":"#fff";g.fillRect(x,i*ph+r()*ph,len,1+r()*1.5)}g.globalAlpha=1;
    g.fillStyle="rgba(50,28,10,.35)";g.fillRect(x+len-1.5,i*ph,1.5,ph);x+=len}
    g.fillStyle="rgba(50,28,10,.35)";g.fillRect(0,i*ph,w,1.5)}},rx,ry)}
function tileTex(rx,ry){return ctex(256,256,(g,w,h)=>{g.fillStyle="#b9b3a8";g.fillRect(0,0,w,h);const r=rnd(7);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=shade("#d8d2c7",(r()-.5)*5);g.fillRect(i*64+1.5,j*64+1.5,61,61)}},rx,ry)}
function rugTex(a,b,c){return ctex(512,384,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.strokeStyle=b;g.lineWidth=9;g.strokeRect(24,24,w-48,h-48);
  g.lineWidth=2.5;g.strokeRect(44,44,w-88,h-88);g.strokeStyle=c;g.lineWidth=2;
  for(let x=68;x<w-60;x+=34)for(let y=68;y<h-60;y+=34){g.beginPath();g.moveTo(x,y+10);g.lineTo(x+10,y);g.lineTo(x+20,y+10);g.lineTo(x+10,y+20);g.closePath();g.stroke()}
  const r=rnd(3);g.globalAlpha=.08;for(let i=0;i<4200;i++){g.fillStyle=r()>.5?"#000":"#fff";g.fillRect(r()*w,r()*h,2,2)}})}
function artTex(seed){return ctex(128,160,(g,w,h)=>{const r=rnd(seed);g.fillStyle="#ebe4d8";g.fillRect(0,0,w,h);
  const pal=["#b9966e","#6f8a78","#d2bc9c","#3f5650","#a86548"];for(let i=0;i<4;i++){g.fillStyle=pal[Math.floor(r()*pal.length)];g.beginPath();g.arc(20+r()*88,30+r()*100,14+r()*30,0,7);g.fill()}
  g.fillStyle="#ebe4d8";g.fillRect(0,h*.62,w,h)})}
function fabric(c){return new T.MeshStandardMaterial({color:col(c),roughness:.96,map:FAB})}
let FAB,WOODT;

/* muebles sueltos */
function plant(x,z,p,s=1,kind=0){const g=grp(x,0,z,p);C(.2*s,.15*s,.36*s,CER,0,0,0,g);C(.17*s,.17*s,.03*s,"#3d2f23",0,.34*s,0,g);
  const r=rnd(11+Math.round(Math.abs(x*7+z*13))),gs=["#4f7a52","#40694a","#6a9068","#33583f"];
  if(kind===0){for(let i=0;i<10;i++){const a=r()*6.28,d=.06+r()*.2,m=add(new T.IcosahedronGeometry((.13+r()*.12)*s,1),gs[i%4],Math.cos(a)*d*s,(.55+r()*.6)*s,Math.sin(a)*d*s,g,{r:.9});m.scale.y=1.2}}
  else{C(.035*s,.05*s,1.1*s,"#7a5a3c",0,.3*s,0,g);for(let i=0;i<9;i++){const a=i/9*6.28+r()*.3,leaf=add(new T.SphereGeometry(.5*s,10,6),gs[i%4],0,1.42*s,0,g,{r:.9});
    leaf.scale.set(1,.06,.2);leaf.rotation.y=a;leaf.rotation.z=-.5-r()*.3;leaf.position.x=Math.cos(a)*.34*s;leaf.position.z=-Math.sin(a)*.34*s;leaf.position.y=(1.3+r()*.1)*s}}
  return g}
function frame(x,y,z,w,h,ry,p,seed){const g=grp(x,y,z,p);g.rotation.y=ry;B(w,h,.04,WOOD,0,0,0,g);add(new T.PlaneGeometry(w-.08,h-.08),new T.MeshStandardMaterial({map:artTex(seed),roughness:.9}),0,h/2,.025,g,{cast:false});return g}
function books(x,y,z,len,p,seed){const r=rnd(seed),cs=["#a86548","#3f5650","#d2bc9c","#2a3540","#b9966e","#7f9084","#e6ded0"];let o=0;
  while(o<len-.06){const w=.04+r()*.05,h=.2+r()*.1;B(w,h,.17,cs[Math.floor(r()*cs.length)],x+o+w/2,y,z,p,{r:.7});o+=w+.004}}
function curtain(x,y,z,w,h,p,ry){const g=new T.BoxGeometry(w,h,.06,24,1,1),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+Math.sin(pos.getX(i)*26)*.035);g.computeVertexNormals();g.translate(0,h/2,0);return add(g,"#efe8dc",x,y,z,p,{r:.95,ry})}
function windowAt(x,y,z,w,h,ry,p){const g=grp(x,y,z,p);g.rotation.y=ry;B(w,h,.03,"#dce8ee",0,0,0,g,{e:"#eaf4fa",ei:.6,cast:false});B(w+.1,.06,.1,"#ffffff",0,-.03,0,g);B(w+.1,.06,.08,"#ffffff",0,h-.01,0,g);
  [-w/2,0,w/2].forEach(q=>B(.05,h,.06,"#ffffff",q,0,.01,g));B(w,.04,.06,"#ffffff",0,h/2,.01,g);
  const rod=C(.018,.018,w+.9,DARK,0,0,0,g,{rz:PI/2});rod.position.set((w+.9)/2,h+.14,.13);curtain(-w/2-.2,-.66,.13,.55,h+.78,g);curtain(w/2+.2,-.66,.13,.55,h+.78,g);return g}
function stool(x,z,p){const s=grp(x,0,z,p);C(.2,.2,.05,WOOD,0,.62,0,s);for(let i=0;i<4;i++)C(.018,.022,.62,DARK,Math.cos(i*1.57+.78)*.15,0,Math.sin(i*1.57+.78)*.15,s,{s:8});add(new T.TorusGeometry(.16,.012,6,24),DARK,0,.24,0,s,{rx:PI/2})}
function lampShade(x,y,z,p,rt,rb,h){return add(new T.CylinderGeometry(rt,rb,h,28,1,true),new T.MeshStandardMaterial({color:col("#f1e4cb"),emissive:col("#ffd49a"),emissiveIntensity:.9,roughness:.9,side:T.DoubleSide}),x,y,z,p,{cast:false})}
function glow(g,mesh,x,y,z,max=.9,li=.6){const l=new T.PointLight(0xffc78a,0,5,2);l.position.set(x,y,z);g.add(l);(g.userData.glows=g.userData.glows||[]).push({mesh,light:l,max,li})}
function sofa(g,f,c2){R(1.0,.22,2.7,.08,f,0,.1,0,g);[[-.4,-1.2],[.4,-1.2],[-.4,1.2],[.4,1.2]].forEach(q=>B(.06,.1,.06,WOOD2,q[0],0,q[1],g));
  R(.3,.62,2.7,.12,f,-.36,.3,0,g);R(.9,.5,.26,.11,f,.04,.3,-1.24,g);R(.9,.5,.26,.11,f,.04,.3,1.24,g);
  for(let i=-1;i<=1;i++)R(.72,.2,.72,.09,c2,.1,.31,i*.74,g);
  R(.16,.36,.4,.07,"#3f5650",-.14,.52,-.72,g,{rz:.25});R(.16,.34,.38,.07,"#a86548",-.14,.52,.8,g,{rz:.25});R(.14,.3,.34,.06,"#ece3d2",-.1,.52,.42,g,{rz:.3});return 1.1}
function washer(g,c){R(.62,.88,.62,.03,c,0,0,0,g,{r:.35});B(.6,.1,.012,"#2c2c2e",0,.76,.312,g,{cast:false,r:.4});add(new T.TorusGeometry(.19,.035,10,32),"#c9ccd0",0,.4,.315,g,{m:.7,r:.3});
  C(.17,.17,.02,"#1c1f24",0,0,0,g,{r:.15,m:.4}).rotation.x=PI/2;g.children[g.children.length-1].position.set(0,.4,.305);C(.03,.03,.02,"#c9ccd0",.2,.8,.32,g,{rx:PI/2,m:.7});return 1.05}

/* regalos: cada uno parte en gris y toma su color al completarse */
const BUILD={
sofa(g){return sofa(g,"#cdbda4","#d9ccb6")},
sofacama(g){return sofa(g,"#8d999c","#a3adaf")},
tele(g){R(.42,.42,1.8,.03,WOOD,0,0,0,g,{map:WOODT});B(.3,.03,.5,DARK,0,.42,0,g);B(.05,.74,1.3,"#121214",0,.5,0,g,{r:.18,m:.4});B(.012,.68,1.24,"#1d2026",-.032,.53,0,g,{r:.08,m:.6,cast:false});return 1.4},
centro(g){C(.5,.5,.05,WOOD,0,.36,0,g,{s:40,map:WOODT});C(.05,.05,.36,WOOD2,0,0,0,g);C(.26,.3,.03,WOOD2,0,0,0,g);C(.1,.08,.1,"#3f5650",-.15,.41,.1,g);B(.3,.035,.22,"#ece3d2",.14,.41,-.1,g,{ry:.3});B(.26,.03,.2,"#a86548",.14,.445,-.1,g,{ry:.1});return .6},
librero(g){B(1.3,1.9,.04,WOOD,0,0,-.14,g);B(.04,1.9,.32,WOOD,-.65,0,0,g);B(.04,1.9,.32,WOOD,.65,0,0,g);for(let i=0;i<5;i++)B(1.3,.035,.32,WOOD,0,.02+i*.465,0,g);
  books(-.58,.055,0,.7,g,3);books(-.2,.52,0,.78,g,8);books(-.58,.985,0,.5,g,5);books(-.1,1.45,0,.66,g,12);C(.09,.07,.16,CER,.4,.055,0,g);C(.07,.09,.2,"#3f5650",-.42,.52,0,g);R(.3,.2,.2,.03,"#d2bc9c",.3,.985,0,g);return 2},
librero2(g){B(1.5,.95,.04,WOOD,0,0,-.14,g);B(.04,.95,.32,WOOD,-.75,0,0,g);B(.04,.95,.32,WOOD,.75,0,0,g);for(let i=0;i<3;i++)B(1.5,.035,.32,WOOD,0,.02+i*.455,0,g);
  books(-.68,.055,0,.9,g,21);books(-.2,.51,0,.85,g,27);C(.08,.06,.14,CER,.5,.055,0,g);C(.07,.09,.03,DARK,.45,.95,0,g);C(.012,.012,.2,DARK,.45,.97,0,g);const s=lampShade(.45,1.26,0,g,.1,.15,.2);glow(g,s,.45,1.3,.1,.9,.4);return 1.5},
planta(g){plant(0,0,g,1.3);plant(.55,.35,g,.75);return 1.7},
comedor(g){R(2.0,.06,1.0,.02,WOOD,0,.72,0,g,{map:WOODT});[[-.9,-.4],[.9,-.4],[-.9,.4],[.9,.4]].forEach(q=>B(.07,.72,.07,WOOD2,q[0],0,q[1],g));
  [-.62,0,.62].forEach(x=>[-1,1].forEach(s=>{const c=grp(x,0,s*.78,g);R(.42,.05,.42,.02,"#c39a68",0,.44,0,c);B(.42,.44,.04,"#c39a68",0,.5,s*.19,c);[[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]].forEach(q=>B(.035,.44,.035,WOOD2,q[0],0,q[1],c))}));return 1.15},
florero(g){C(.06,.08,.22,CER,0,0,0,g);const r=rnd(5),cs=["#d9b23f","#c7603a","#e8dfcf","#8aa06a"];for(let i=0;i<7;i++){const a=r()*6.28,d=r()*.1;C(.006,.006,.2,"#4f7a52",Math.cos(a)*d*.5,.2,Math.sin(a)*d*.5,g,{s:6});add(new T.SphereGeometry(.045,10,8),cs[i%4],Math.cos(a)*d,.42+r()*.1,Math.sin(a)*d,g)}return .6},
horno(g){B(.76,.62,.03,"#17171a",0,.12,.325,g,{r:.2,m:.5});B(.5,.3,.012,"#2a2d33",0,.26,.345,g,{r:.08,m:.6,cast:false});C(.014,.014,.6,"#c9ccd0",0,0,0,g,STEEL).rotation.z=PI/2;g.children[g.children.length-1].position.set(.3,.66,.36);
  B(.78,.014,.56,"#17171a",0,.912,0,g,{r:.15,m:.3,cast:false});[[-.18,-.12],[.18,-.12],[-.18,.13],[.18,.13]].forEach(q=>add(new T.TorusGeometry(.085,.006,6,28),"#5a5d63",q[0],.928,q[1],g,{rx:PI/2,cast:false}));return 1.05},
campana(g){B(.72,.1,.5,"#d5d8db",0,0,0,g,STEEL);add(new T.CylinderGeometry(.2,.42,.26,4),mat("#d5d8db",STEEL),0,.23,-.03,g,{ry:PI/4});B(.26,.36,.26,"#d5d8db",0,.34,-.1,g,STEEL);return .8},
vajilla(g){B(1.6,.04,.26,WOOD,0,0,0,g);B(1.6,.04,.26,WOOD,0,.45,0,g);
  [[-.6,.1,"#ffffff"],[-.36,.1,"#ffffff"],[-.05,.07,"#d2bc9c"],[.15,.07,"#3f5650"],[.36,.07,"#a86548"],[.62,.11,CER]].forEach(([x,r,c])=>C(r,r*.8,r>.09?.05:.18,c,x,.04,0,g,{r:.4}));
  [[-.6,"#d2bc9c"],[-.38,CER],[.1,"#ffffff"],[.3,"#ffffff"],[.5,"#ffffff"],[.68,"#3f5650"]].forEach(([x,c])=>C(.06,.045,.16,c,x,.49,0,g,{r:.3}));return .8},
pisos(g){stool(-.48,0,g);stool(.48,0,g);return .85},
tetera(g){const b=add(new T.SphereGeometry(.11,20,14),mat("#c9ccd0",STEEL),0,.09,0,g);b.scale.y=.8;C(.05,.06,.03,"#c9ccd0",0,.16,0,g,STEEL);add(new T.SphereGeometry(.018,8,8),DARK,0,.2,0,g);
  C(.015,.025,.12,"#c9ccd0",.12,.08,0,g,{...STEEL,rz:-1}).position.set(.14,.07,0);add(new T.TorusGeometry(.07,.01,6,16,PI),DARK,0,.17,0,g);return .35},
cama(g){B(2.15,.22,1.75,WOOD,0,.12,0,g);[[-1,-.8],[1,-.8],[-1,.8],[1,.8]].forEach(q=>B(.08,.14,.08,WOOD2,q[0],0,q[1],g));R(.12,1.05,1.9,.05,WOOD2,-1.1,0,0,g);R(2.02,.24,1.66,.09,"#f1ede6",.03,.34,0,g);
  R(1.5,.16,1.74,.08,"#e4ddd0",.32,.5,0,g);R(.5,.17,1.76,.08,"#6e7d78",.78,.51,0,g);R(.42,.16,.66,.08,"#ffffff",-.72,.56,-.42,g,{rz:-.18});R(.42,.16,.66,.08,"#ffffff",-.72,.56,.42,g,{rz:-.18});R(.3,.15,.44,.07,"#3f5650",-.42,.6,0,g,{rz:-.3});return 1.25},
cama2(g){B(2.05,.22,1.05,WOOD,0,.12,0,g);[[-.95,-.45],[.95,-.45],[-.95,.45],[.95,.45]].forEach(q=>B(.08,.14,.08,WOOD2,q[0],0,q[1],g));R(.1,.92,1.15,.04,WOOD2,-1.05,0,0,g);R(1.95,.22,1.0,.08,"#f1ede6",.02,.34,0,g);
  R(1.35,.14,1.06,.07,"#8a8f8a",.34,.5,0,g);R(.4,.15,.62,.07,"#ffffff",-.7,.55,0,g,{rz:-.18});return 1.15},
comoda(g){R(1.3,.82,.48,.03,WOOD,0,0,0,g,{map:WOODT});for(let i=0;i<3;i++){B(1.2,.2,.012,WOOD2,0,.1+i*.24,.245,g,{cast:false});C(.02,.02,.03,DARK,0,.2+i*.24,.25,g,{rx:PI/2,s:10})}
  C(.08,.06,.22,CER,-.4,.82,0,g);for(let i=0;i<5;i++)add(new T.IcosahedronGeometry(.07,1),"#4f7a52",-.4+Math.cos(i*1.3)*.06,1.1+i*.05,Math.sin(i*1.3)*.06,g);B(.3,.04,.22,"#ece3d2",.3,.82,0,g,{ry:.2});return 1.2},
veladores(g){[-1.2,1.2].forEach((x,i)=>{const n=grp(x,0,0,g);R(.5,.5,.46,.03,WOOD,0,0,0,n);B(.4,.18,.012,WOOD2,0,.26,.235,n,{cast:false});C(.09,.11,.03,DARK,0,.5,0,n);C(.012,.012,.2,DARK,0,.52,0,n);
  const s=lampShade(0,.8,0,n,.1,.15,.2);glow(g,s,x,.9,.1,.9,.45)});return 1.05},
alfombra(g){add(new T.BoxGeometry(2.7,.02,1.8),new T.MeshStandardMaterial({map:rugTex("#d6cec0","#7d7263","#bdb19f"),roughness:.96}),0,.012,0,g,{cast:false});return .3},
cuadro(g){frame(0,0,0,1.1,.78,0,g,21);return .95},
escritorio(g){R(.7,.05,1.5,.02,WOOD,0,.72,0,g,{map:WOODT});[[-.3,-.68],[.3,-.68],[-.3,.68],[.3,.68]].forEach(q=>B(.04,.72,.04,DARK,q[0],0,q[1],g));B(.6,.3,.4,WOOD2,0,.4,-.5,g);
  B(.24,.015,.34,"#c9ccd0",.05,.77,.1,g,STEEL);B(.015,.22,.34,"#1d2026",-.08,.78,.1,g,{rz:.2,r:.2});C(.07,.09,.03,DARK,-.18,.77,-.5,g);C(.01,.01,.3,DARK,-.18,.79,-.5,g,{rz:-.4});
  const c=grp(.72,0,.1,g);R(.46,.07,.46,.03,"#2c2a28",0,.44,0,c);R(.07,.5,.44,.03,"#2c2a28",.22,.5,0,c);C(.025,.025,.4,"#8a8f95",0,.06,0,c,STEEL);for(let i=0;i<5;i++)B(.26,.03,.04,"#8a8f95",Math.cos(i*1.256)*.13,.03,Math.sin(i*1.256)*.13,c,{ry:-i*1.256,...STEEL});return 1.15},
espejo(g){C(.4,.4,.035,WOOD,0,0,0,g,{s:48}).rotation.x=PI/2;C(.35,.35,.04,"#d6e2e8",0,0,0,g,{s:48,m:.95,r:.05,cast:false}).rotation.x=PI/2;g.children[1].position.z=.004;return .55},
toallas(g){const w=WOOD;B(.04,1.55,.04,w,0,0,-.26,g,{rz:-.16});B(.04,1.55,.04,w,0,0,.26,g,{rz:-.16});for(let i=0;i<4;i++)B(.03,.03,.52,w,.06+i*.055,.3+i*.36,0,g);
  R(.05,.52,.4,.02,"#7d968a",.2,.86,0,g,{rz:-.16});R(.05,.4,.4,.02,"#ece3d2",.14,.6,0,g,{rz:-.16});
  const s=grp(.55,0,.75,g);C(.2,.2,.04,w,0,.4,0,s);for(let i=0;i<3;i++)C(.016,.016,.4,WOOD2,Math.cos(i*2.1)*.14,0,Math.sin(i*2.1)*.14,s);R(.34,.08,.26,.03,"#ece3d2",0,.44,0,s);R(.34,.08,.26,.03,"#7d968a",0,.52,0,s);R(.34,.08,.26,.03,"#ffffff",0,.6,0,s);return 1.7},
lavadora(g){return washer(g,"#f4f4f2")},secadora(g){return washer(g,"#d3d6d9")},
aspiradora(g){C(.018,.018,1.05,"#8a8f95",0,.06,0,g,STEEL);C(.065,.065,.32,"#a86548",0,.62,.02,g,{r:.4});C(.05,.05,.12,DARK,0,.94,.02,g);B(.28,.06,.13,DARK,0,0,.03,g);B(.03,.14,.03,DARK,0,1.1,0,g);return 1.3},
plancha(g){R(.13,.07,.27,.03,"#c9ccd0",0,0,0,g,STEEL);R(.1,.05,.2,.02,"#3f5650",0,.06,-.02,g);B(.03,.07,.04,"#3f5650",0,.1,-.09,g);B(.03,.07,.04,"#3f5650",0,.1,.05,g);B(.035,.03,.2,"#3f5650",0,.16,-.02,g);return .35},
parlante(g){R(.26,.46,.24,.06,"#2c2a28",0,0,0,g,{r:.9});C(.085,.085,.012,"#55524d",0,0,0,g,{s:32}).rotation.z=PI/2;g.children[1].position.set(.132,.15,0);C(.05,.05,.012,"#55524d",0,0,0,g,{s:24}).rotation.z=PI/2;g.children[2].position.set(.132,.34,0);return .65},
lampara(g){C(.2,.22,.035,DARK,0,0,0,g,{m:.4,r:.5});C(.014,.014,1.5,DARK,0,.03,0,g,{m:.4,r:.5});const s=lampShade(0,1.62,0,g,.17,.27,.34);glow(g,s,0,1.5,0,.9,.7);return 1.9},
parrilla(g){const k=mat("#1a1a1c",{r:.35,m:.3});add(new T.SphereGeometry(.36,28,14,0,6.3,PI/2,PI/2),k,0,.86,0,g);const lid=add(new T.SphereGeometry(.365,28,14,0,6.3,0,PI/2),k,0,.88,0,g);lid.scale.y=.8;
  B(.12,.03,.04,WOOD,0,1.2,0,g);for(let i=0;i<3;i++)C(.015,.015,.62,"#8a8f95",Math.cos(i*2.09)*.24,0,Math.sin(i*2.09)*.24,g,STEEL);C(.05,.05,.03,DARK,Math.cos(0)*.24,0,0,g);add(new T.TorusGeometry(.3,.012,6,28),"#8a8f95",0,.3,0,g,{rx:PI/2});return 1.3},
viaje(g){const a="#a86548",b="#3f5650";R(.5,.92,.72,.08,a,0,.07,0,g);for(let i=0;i<3;i++)B(.51,.02,.74,"#8f5539",0,.3+i*.22,0,g,{cast:false});
  B(.04,.3,.03,DARK,0,.98,-.14,g);B(.04,.3,.03,DARK,0,.98,.14,g);B(.05,.04,.34,DARK,0,1.26,0,g);[[-.18,-.28],[.18,-.28],[-.18,.28],[.18,.28]].forEach(p=>C(.045,.045,.07,DARK,p[0],0,p[1],g));
  const s=grp(.75,0,.25,g);s.rotation.y=.4;R(.38,.6,.5,.07,b,0,.05,0,s);B(.39,.02,.52,"#33463f",0,.34,0,s,{cast:false});B(.04,.06,.2,DARK,0,.65,0,s);
  const h=grp(.75,.66,.25,g);C(.3,.3,.015,"#e0cc9e",0,0,0,h);C(.14,.16,.12,"#e0cc9e",0,.01,0,h);C(.165,.165,.035,a,0,.02,0,h);return 1.5},
caja(g){R(.5,.42,.5,.03,"#ece3d2",0,0,0,g);B(.52,.43,.09,"#3f5650",0,0,0,g,{cast:false});B(.09,.43,.52,"#3f5650",0,0,0,g,{cast:false});return .8}
};
/* id: [pieza, x, z, giro, alto] */
const PLACE={
  sofa:["living",-4.38,2.45,0],tele:["living",-1.25,2.45,PI],centro:["living",-2.85,2.45,0],planta:["living",-3.6,3.72,0],librero:["living",-4.82,.25,PI/2],
  comedor:["cocina",-2.2,-.45,0],florero:["cocina",-2.2,-.45,0,.78],horno:["cocina",-2.5,-3.66,0],campana:["cocina",-2.5,-3.72,0,1.72],vajilla:["cocina",-4.05,-3.86,0,1.45],pisos:["cocina",-2.6,-1.55,0],tetera:["cocina",-3.25,-3.6,0,.912],
  cama:["dorm",2.9,-2.82,-PI/2],comoda:["dorm",.52,-1.3,PI/2],veladores:["dorm",2.9,-3.72,0],alfombra:["dorm",2.9,-1.3,0],cuadro:["dorm",2.9,-3.985,0,1.5],
  escritorio:["pieza",.62,2.5,0],cama2:["pieza",3.7,1.5,-PI/2],librero2:["pieza",1.75,.56,0],
  toallas:["bano",-1.5,-3.86,-PI/2],espejo:["bano",-4.985,-1.7,PI/2,1.45],
  sofacama:["estar",-4.38,2.2,0],parlante:["estar",-4.75,.25,0],lampara:["estar",-4.5,3.75,0],
  lavadora:["logia",1.1,-3.66,0],secadora:["logia",1.8,-3.66,0],aspiradora:["logia",4.6,-3.8,0],plancha:["logia",3.2,-1.6,.4,.9],
  parrilla:["terraza",4.25,1.1,0],viaje:["terraza",1.3,1.5,-.5]};
const SLOT={living:[[-1.9,1.3],[-2.4,3.7],[-.9,3.6]],cocina:[[-.9,-2.2],[-4.4,-1.6],[-1,-1.2]],dorm:[[4.5,-.9],[1.4,-.6],[4.4,-2]],pieza:[[2.6,3.4],[4.4,3.5],[1.9,2.6]],
  bano:[[-1,-1.3],[-3,-1.2],[-.7,-2.4]],estar:[[-1.8,.6],[-2.3,3.6],[-.9,2.4]],logia:[[4.4,-.6],[1.3,-.8],[2.4,-.5]],terraza:[[3.2,3.3],[4.5,3.5],[2.2,3.4]]},slots={};
const GRAY=col("#cfccc6");
function makeGift(id,kind,room,x,z,ry=0,y=0,p=0){P=F[RB[room].f];const g=grp(x,y,z,P,{gift:id,room});g.rotation.y=ry;const hgt=BUILD[kind](g);
  const parts=[];g.traverse(m=>{if(m.isMesh){m.material=m.material.clone();const b=m.material.color.clone(),lum=.25+.75*(b.r*.3+b.g*.59+b.b*.11);parts.push({m,base:b,gray:GRAY.clone().multiplyScalar(lum/ .62)});picks[RB[room].f].push(m)}});
  gifts[id]={g,parts,room,f:RB[room].f,h:hgt,p:-1,y};setP(id,p);return g}
function setP(id,p){const G=gifts[id];if(!G)return;G.p=p;const done=p>=1,k=done?1:p*.3;
  G.parts.forEach(({m,base,gray})=>{m.material.color.copy(gray).lerp(base,k)});
  (G.g.userData.glows||[]).forEach(gl=>{gl.mesh.material.emissiveIntensity=done?gl.max:0;gl.light.intensity=done?gl.li:0});kick()}

/* la casa */
function shell(f,rooms,floors){
  R(10.5,f===1?.34:.14,8.5,.05,"#e4ded4",0,f===1?-.34:-.14,0);
  rooms.forEach(([k,m])=>{const r=RB[k],fl=add(new T.PlaneGeometry(r.x1-r.x0,r.z1-r.z0),m,(r.x0+r.x1)/2,.004,(r.z0+r.z1)/2,P,{cast:false,rx:-PI/2});fl.userData.room=k;picks[f].push(fl)});
}
function W(x0,z0,x1,z1,h,t=.16){const w=Math.abs(x1-x0)+t,d=Math.abs(z1-z0)+t,cx=(x0+x1)/2,cz=(z0+z1)/2;B(w,h,d,"#e6ddcf",cx,0,cz);B(w+.001,.012,d+.001,"#f4efe6",cx,h,cz,P,{cast:false});B(w+.03,.09,d+.03,"#ddd6ca",cx,0,cz,P,{cast:false})}
function build(){
  WOODT=woodTex("#b07a48",17,1,1);FAB=ctex(128,128,(g,w,h)=>{g.fillStyle="#fff";g.fillRect(0,0,w,h);const r=rnd(9);for(let i=0;i<3000;i++){g.fillStyle=`rgba(0,0,0,${r()*.09})`;g.fillRect(r()*w,r()*h,2,1)}},4,4);
  const woodM=new T.MeshStandardMaterial({map:woodTex("#9c6a3c",5,2.4,2.4),roughness:.55}),deckT=woodTex("#a59c8e",9,1.6,2.6);deckT.rotation=PI/2;
  const deckM=new T.MeshStandardMaterial({map:deckT,roughness:.8}),tileM=new T.MeshStandardMaterial({map:tileTex(5,4),roughness:.3}),ih=1.25;
  /* ===== piso 1 ===== */
  P=F[1]=grp(0,0,0,scene);curF=1;
  shell(1,[["living",woodM],["cocina",woodM],["dorm",woodM],["pieza",woodM]]);
  W(-5.08,-4.08,-5.08,4,2.5);W(-5.08,-4.08,5,-4.08,2.5);
  W(.2,-4,.2,-2.3,ih,.12);W(.2,-1.3,.2,1.2,ih,.12);W(.2,2.2,.2,4,ih,.12);W(.2,.3,3.2,.3,ih,.12);W(4.2,.3,5,.3,ih,.12);
  B(10.1,.07,.1,"#ddd6ca",0,0,4.05);B(.1,.07,8.1,"#ddd6ca",5.05,0,0);
  const L=grp(0,0,0,P,{room:"living"});
  add(new T.PlaneGeometry(2.8,2.2),new T.MeshStandardMaterial({map:rugTex("#e2d9c9","#3f5650","#c2b197"),roughness:.96}),-2.85,.012,2.45,L,{cast:false,rx:-PI/2,rz:PI/2});
  windowAt(-4.99,.95,2.45,2.3,1.25,PI/2,L);frame(-4.99,1.3,.95,.5,.62,PI/2,L,9);
  const K=grp(0,0,0,P,{room:"cocina"});
  B(3.9,.86,.64,"#f4f1ec",-2.95,0,-3.66,K);B(3.94,.05,.68,"#d9d3c8",-2.95,.86,-3.66,K,{r:.25});
  for(let i=0;i<5;i++){if(i===3)continue;B(.7,.72,.012,"#fbf9f5",-4.5+i*.77,.08,-3.335,K,{cast:false});B(.14,.02,.02,WOOD,-4.5+i*.77,.7,-3.32,K,{cast:false})}
  B(.6,.02,.44,"#c9ccd0",-1.5,.905,-3.66,K,{...STEEL,cast:false});const tap=grp(-1.5,.91,-3.9,K);C(.018,.018,.3,"#c9ccd0",0,0,0,tap,STEEL);B(.03,.03,.2,"#c9ccd0",0,.29,.09,tap,STEEL);
  R(.72,1.95,.68,.04,"#d9dcdf",-.45,0,-3.62,K,{m:.6,r:.3});B(.02,.7,.03,"#9da2a8",-.66,.9,-3.27,K,STEEL);B(.7,.012,.01,"#b9bec4",-.45,.72,-3.275,K);
  const is=grp(-2.6,0,-2.25,K);B(1.9,.86,.9,"#f4f1ec",0,0,0,is);B(2.02,.05,1.02,WOOD,0,.86,0,is,{map:WOODT});C(.2,.14,.07,CER,.45,.91,0,is);
  [["#d6a43a",-.05,0],["#c9562f",.06,.05],["#7d9a4f",.02,-.07]].forEach(([c,x,z])=>add(new T.SphereGeometry(.06,12,10),c,.45+x,1,z,is));B(.42,.025,.28,WOOD2,-.45,.91,.1,is,{ry:.2});
  add(new T.PlaneGeometry(2.6,1.7),new T.MeshStandardMaterial({map:rugTex("#d9d0c0","#8a7f70","#c4b9a8"),roughness:.96}),-2.2,.011,-.45,K,{cast:false,rx:-PI/2});
  const D=grp(0,0,0,P,{room:"dorm"});windowAt(.9,.95,-3.99,1.1,1.25,0,D);plant(4.55,-.25,D,1.1);
  const Pz=grp(0,0,0,P,{room:"pieza"});add(new T.PlaneGeometry(2.3,1.7),new T.MeshStandardMaterial({map:rugTex("#d6cec0","#6e7d78","#bdb19f"),roughness:.96}),3.5,.012,2.4,Pz,{cast:false,rx:-PI/2});plant(4.6,3.65,Pz,1);
  const ns=grp(4.62,0,.72,Pz);R(.46,.48,.42,.03,WOOD,0,0,0,ns);C(.08,.1,.03,DARK,0,.48,0,ns);C(.012,.012,.18,DARK,0,.5,0,ns);lampShade(0,.76,0,ns,.09,.14,.18);const pl=new T.PointLight(0xffc78a,.4,3,2);pl.position.set(0,.9,.1);ns.add(pl);
  [L,K,D,Pz].forEach(g=>g.traverse(m=>{if(m.isMesh)picks[1].push(m)}));
  [[-5.75,4.6,.9],[5.6,-3.3,1],[5.65,4.3,.8]].forEach(([x,z,s])=>{const b=grp(x,-.34,z,P);for(let i=0;i<4;i++)add(new T.IcosahedronGeometry(.32*s,1),["#4f7a52","#40694a","#6a9068"][i%3],Math.cos(i*1.7)*.22*s,.28*s+(i%2)*.1,Math.sin(i*1.7)*.22*s,b,{r:.95})});
  /* ===== piso 2 ===== */
  P=F[2]=grp(0,Y2,0,scene);curF=2;
  shell(2,[["bano",tileM],["estar",woodM],["logia",tileM],["terraza",deckM]]);
  W(-5.08,-4.08,-5.08,4,2.5);W(-5.08,-4.08,5,-4.08,2.5);
  W(.2,-4,.2,-2.6,ih,.12);W(.2,-1.6,.2,.3,ih,.12);W(-5,-.4,-2.6,-.4,ih,.12);W(-1.6,-.4,.2,-.4,ih,.12);
  W(.2,.3,2.2,.3,.6,.1);W(3.2,.3,5,.3,.6,.1);W(.2,.3,.2,1.4,.6,.1);W(.2,2.4,.2,4,.6,.1);
  B(4.9,.5,.04,"#c9ccd0",2.6,0,4.02,P,{m:.2,r:.1,cast:false}).material=new T.MeshStandardMaterial({color:col("#dfe9ee"),transparent:true,opacity:.35,roughness:.05});
  B(.04,.5,3.7,"#dfe9ee",5.02,0,2.15,P,{cast:false}).material=P.children[P.children.length-2].material;
  B(5.2,.07,.1,"#ddd6ca",-2.4,0,4.05);
  const Bn=grp(0,0,0,P,{room:"bano"});
  const tub=grp(-3.6,0,-3.45,Bn);R(1.8,.56,.8,.2,"#ffffff",0,0,0,tub,{r:.2});R(1.6,.06,.6,.14,"#d9ebf0",0,.5,0,tub,{r:.08,cast:false});C(.018,.018,.26,"#c9ccd0",.78,.56,-.2,tub,STEEL);B(.14,.025,.03,"#c9ccd0",.72,.8,-.2,tub,STEEL);
  const vn=grp(-4.68,0,-1.7,Bn);R(.5,.78,1.1,.03,WOOD,0,0,0,vn,{map:WOODT});B(.54,.04,1.14,"#ffffff",0,.78,0,vn,{r:.2});C(.17,.13,.09,"#ffffff",0,.82,0,vn,{r:.2});C(.014,.014,.2,"#c9ccd0",-.18,.82,0,vn,STEEL);
  const wc=grp(-.45,0,-3.5,Bn);R(.4,.4,.5,.1,"#ffffff",0,0,.05,wc,{r:.2});R(.42,.5,.2,.05,"#ffffff",0,.3,-.27,wc,{r:.2});R(.38,.04,.44,.1,"#f4f4f2",0,.4,.05,wc);
  add(new T.PlaneGeometry(.9,.6),mat("#7d968a",{r:.95}),-3.5,.012,-2.6,Bn,{cast:false,rx:-PI/2});plant(-.5,-.95,Bn,.8);windowAt(-2.2,1.1,-3.99,.9,1,0,Bn);
  const E=grp(0,0,0,P,{room:"estar"});add(new T.PlaneGeometry(2.8,2.2),new T.MeshStandardMaterial({map:rugTex("#d9d2c6","#6e7d78","#b9b0a0"),roughness:.96}),-2.85,.012,2.2,E,{cast:false,rx:-PI/2,rz:PI/2});
  windowAt(-4.99,.95,2.2,2.3,1.25,PI/2,E);const ot=grp(-2.8,0,2.2,E);R(.9,.36,.9,.12,"#c9b79c",0,0,0,ot);B(.4,.03,.3,WOOD2,0,.36,0,ot,{ry:.3});C(.05,.04,.08,"#ffffff",.1,.39,.05,ot);
  plant(-.4,3.6,E,1.2);frame(-4.99,1.35,.3,.5,.62,PI/2,E,31);
  const Lg=grp(0,0,0,P,{room:"logia"});B(1.5,.86,.62,"#f4f1ec",3.0,0,-3.67,Lg);B(1.54,.05,.66,"#d9d3c8",3.0,.86,-3.67,Lg);C(.22,.18,.3,"#c9a172",2.8,.91,-3.67,Lg,{r:.9});R(.3,.1,.22,.03,"#ffffff",3.35,.91,-3.67,Lg);
  B(1.5,.04,.26,WOOD,1.45,1.6,-3.86,Lg);[["#ffffff",1],["#7d968a",1.25],["#d2bc9c",1.5],["#3f5650",1.9]].forEach(([c,x])=>C(.07,.07,.2,c,x,1.64,-3.86,Lg));
  const ib=grp(3.2,0,-1.6,Lg);ib.rotation.y=.4;R(.36,.04,1.25,.02,"#9fb0a8",0,.86,0,ib);B(.03,1.0,.03,"#c9ccd0",0,0,-.3,ib,{...STEEL,rx:.5});B(.03,1.0,.03,"#c9ccd0",0,0,.3,ib,{...STEEL,rx:-.5});
  const bk=grp(4.4,0,-1.2,Lg);C(.26,.2,.4,"#c9a172",0,0,0,bk,{r:.95});R(.3,.12,.3,.05,"#ffffff",0,.36,0,bk);
  const Tz=grp(0,0,0,P,{room:"terraza"});const ch=grp(3.7,0,2.9,Tz);ch.rotation.y=-.35;R(.7,.1,1.5,.04,"#ece3d2",0,.28,0,ch);R(.7,.1,.7,.04,"#ece3d2",0,.34,-.95,ch,{rx:.6});
  [[-.3,-.6],[.3,-.6],[-.3,.6],[.3,.6]].forEach(p=>B(.05,.28,.05,WOOD,p[0],0,p[1],ch));R(.4,.08,.3,.03,"#3f5650",0,.42,-.7,ch,{rx:.6});
  const st=grp(2.75,0,3.3,Tz);C(.24,.24,.04,WOOD,0,.42,0,st);C(.03,.03,.42,WOOD2,0,0,0,st);C(.16,.18,.025,WOOD2,0,0,0,st);C(.05,.04,.11,"#ffffff",.05,.46,.02,st);
  plant(4.6,3.6,Tz,1.25,1);plant(.75,3.6,Tz,.9);plant(4.6,.75,Tz,.8);
  [Bn,E,Lg,Tz].forEach(g=>g.traverse(m=>{if(m.isMesh)picks[2].push(m)}));
  Object.entries(PLACE).forEach(([id,[room,x,z,ry,y]])=>makeGift(id,id,room,x,z,ry,y||0,0));
  F[2].visible=false;F[2].position.y=Y2+13;
}

/* cámara */
function applyCam(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const asp=w/h,b=view.box,az=view.az,el=view.el;
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,cy=b.y+b.h/2,dx=(b.x1-b.x0)/2,dz=(b.z1-b.z0)/2;
  const ex=dx*Math.abs(Math.cos(az))+dz*Math.abs(Math.sin(az)),ey=(dx*Math.abs(Math.sin(az))+dz*Math.abs(Math.cos(az)))*Math.sin(el)+b.h/2*Math.cos(el);
  const size=Math.max(ey,ex/asp)*view.pad;cam.left=-size*asp;cam.right=size*asp;cam.top=size;cam.bottom=-size;
  const d=new T.Vector3(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az));cam.position.set(cx,cy,cz).addScaledVector(d,40);cam.lookAt(cx,cy,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()}
const v3=new T.Vector3();
function place(){const w=stage.clientWidth,h=stage.clientHeight,put=[];
  const ks=Object.keys(labels).filter(k=>labels[k].el.classList.contains("on")).map(k=>{const L=labels[k];v3.set(L.p[0],L.p[1],L.p[2]).project(cam);L.sx=(v3.x+1)/2*w;L.sy=(1-v3.y)/2*h;return L}).sort((a,b)=>a.sy-b.sy);
  for(const L of ks){if(!L.w){L.w=L.el.offsetWidth;L.h=L.el.offsetHeight||30}const hw=L.w/2+6;let y=Math.max(40,Math.min(h-8,L.sy)),x=Math.max(hw,Math.min(w-hw,L.sx));
    if(y<66){if(focus)x=Math.max(x,150+hw);x=Math.min(x,w-150-hw);x=Math.max(hw,x)}
    if(y>h-58){if(x-hw<130)y=h-58}
    for(let n=0;n<8;n++){const hit=put.find(p=>Math.abs(p.x-x)<p.hw+hw-4&&Math.abs(p.y-y)<L.h+3);if(!hit)break;y=hit.y+L.h+4}
    y=Math.min(h-6,y);put.push({x,y,hw});
    L.el.style.transform=`translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}
function frame_(t){raf=0;let live=false;
  for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];let k=Math.min(1,(t-w.t0)/w.ms);if(k<0)k=0;w.fn(w.ease(k),k);if(k>=1){tweens.splice(i,1);w.done&&w.done()}else live=true}
  applyCam();renderer.render(scene,cam);place();if(live||tweens.length)kick()}
function kick(){if(!raf&&ready)raf=requestAnimationFrame(frame_)}
const eOut=k=>1-Math.pow(1-k,4),eBack=k=>{const c=1.6;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)};
function tween(ms,fn,o={}){if(reduce){fn(1,1);o.done&&o.done();return kick()}tweens.push({t0:performance.now()+(o.delay||0),ms,fn,ease:o.ease||eOut,done:o.done});kick()}
let camTw=0;
function flyTo(box,az,pad,ms=950){const a={...view.box},a0=view.az,p0=view.pad,e0=view.el,id=++camTw;
  tween(ms,k=>{if(id!==camTw)return;for(const q in a)view.box[q]=a[q]+(box[q]-a[q])*k;view.az=a0+(az-a0)*k;view.pad=p0+(pad-p0)*k;view.el=e0+(.615-e0)*k})}

/* etiquetas */
function label(id,pos,html,cls,data){let L=labels[id];if(!L){const el=document.createElement("button");el.type="button";labelBox.appendChild(el);L=labels[id]={el}}
  L.p=pos;L.w=0;const on=L.el.classList.contains("on");L.el.className="tag "+cls;L.el.innerHTML=html;if(on)L.el.classList.add("on");for(const k in data)L.el.dataset[k]=data[k];return L}
function showLabels(){for(const k in labels){const L=labels[k],isRoom=k[0]==="r",id=k.slice(2);
  L.el.classList.toggle("on",isRoom?(!focus&&RB[id].f===floor):(!!focus&&gifts[id]&&gifts[id].room===focus))}kick()}

/* toques */
const ray=new T.Raycaster(),ndc=new T.Vector2();
function pick(e){const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(ndc,cam);
  const hits=ray.intersectObjects(picks[floor],false);for(const h of hits){let o=h.object,gift=null,room=null;while(o){if(o.userData.gift&&!gift){gift=o.userData.gift;room=o.userData.room}if(o.userData.room&&!room)room=o.userData.room;o=o.parent}
    if(room)return{gift,room}}return null}
function bind(){const c=renderer.domElement;let down=null,drag=false,hover=null;
  c.addEventListener("pointerdown",e=>{down={x:e.clientX,y:e.clientY,az:view.az,el:view.el};drag=false});
  c.addEventListener("pointermove",e=>{if(down){const dx=e.clientX-down.x,dy=e.clientY-down.y;if(!drag&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)*.8){drag=true;c.setPointerCapture(e.pointerId);camTw++;stage.classList.add("drag")}
      if(drag){view.az=Math.max(.3,Math.min(1.27,down.az-dx*.006));if(e.pointerType==="mouse")view.el=Math.max(.48,Math.min(.85,down.el+dy*.004));kick()}return}
    if(e.pointerType!=="mouse")return;const h=pick(e),id=h&&(focus===h.room?h.gift:null);c.style.cursor=h?"pointer":"grab";
    if(id!==hover){if(hover&&gifts[hover])lift(hover,0);hover=id;if(id)lift(id,1)}});
  const up=e=>{if(!down)return;const was=drag;down=null;drag=false;stage.classList.remove("drag");if(was)return;const h=pick(e);if(!h){if(focus)opts.onRoom(null);return}
    if(h.gift&&focus===h.room)opts.onGift(h.gift);else if(focus!==h.room)opts.onRoom(h.room)};
  c.addEventListener("pointerup",up);c.addEventListener("pointercancel",()=>{down=null;drag=false;stage.classList.remove("drag")});
  new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);kick()}).observe(stage)}
function lift(id,on){const G=gifts[id],y0=G.g.position.y,y1=G.y+(on?.07:0);tween(180,k=>{G.g.position.y=y0+(y1-y0)*k})}
let flTw=0;
function setFloor(n,quick){if(n===floor&&!quick)return;floor=n;const f2=F[2],id=++flTw,y0=f2.position.y,y1=n===2?Y2:Y2+13;if(n===2)f2.visible=true;
  tween(quick?1:900,k=>{if(id!==flTw)return;f2.position.y=y0+(y1-y0)*k},{done:()=>{if(id===flTw&&n===1)f2.visible=false;kick()}})}

return{
  ok:true,RB,
  init(el,o){opts=o;stage=el;reduce=o.reduce;
    try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance",preserveDrawingBuffer:!!o.keep})}catch(e){this.ok=false;return false}
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setClearColor(0,0);
    el.appendChild(renderer.domElement);renderer.domElement.addEventListener("webglcontextlost",e=>e.preventDefault());renderer.domElement.addEventListener("webglcontextrestored",()=>kick());
    labelBox=document.createElement("div");labelBox.className="tags";el.appendChild(labelBox);
    scene=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,.1,140);
    const ec=document.createElement("canvas");ec.width=256;ec.height=128;const eg=ec.getContext("2d"),gr=eg.createLinearGradient(0,0,0,128);gr.addColorStop(0,"#a99b88");gr.addColorStop(.5,"#8a7a66");gr.addColorStop(1,"#2e251d");eg.fillStyle=gr;eg.fillRect(0,0,256,128);eg.fillStyle="#fff4e0";eg.fillRect(150,14,50,26);
    const et=new T.CanvasTexture(ec);et.mapping=T.EquirectangularReflectionMapping;et.encoding=T.sRGBEncoding;try{scene.environment=new T.PMREMGenerator(renderer).fromEquirectangular(et).texture}catch(e){}
    scene.add(new T.HemisphereLight(0xfff1dc,0xa98a66,.3));
    const sun=new T.DirectionalLight(0xffeedd,2.5);sun.position.set(7,14,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:60});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=4;scene.add(sun);
    const gnd=add(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.24}),0,-.34,0,scene,{rx:-PI/2,cast:false});gnd.renderOrder=-1;
    build();bind();ready=true;renderer.setSize(el.clientWidth||300,el.clientHeight||300,false);
    if(!reduce){view.pad=1.45;view.az=PI/4-.5;view.el=.8;flyTo({...ALL[1]},PI/4,1,1400)}
    kick();return true},
  focus(room){focus=room;if(!ready)return;if(room){const r=RB[room];if(r.f!==floor)setFloor(r.f);flyTo({x0:r.x0,x1:r.x1,z0:r.z0,z1:r.z1,y:r.f===2?Y2:0,h:1.5},r.az,1.18)}else flyTo({...ALL[floor]},PI/4,1);showLabels()},
  floor(n){focus=null;setFloor(n);flyTo({...ALL[n]},PI/4,1);showLabels()},
  roomLabel(k,html){const r=RB[k];label("r:"+k,[r.lab[0],r.lab[1]+(r.f===2?Y2:0),r.lab[2]],html,"troom",{room:k})},
  giftLabel(id,html,done){const G=gifts[id];if(!G)return;const p=G.g.position;label("g:"+id,[p.x,G.y+G.h+.12+(G.f===2?Y2:0),p.z],html,"tgift"+(done?" done":""),{gift:id})},
  refreshLabels:showLabels,
  set(id,p){setP(id,p)},
  fill(id,from,to){const G=gifts[id];if(!G)return;tween(900,k=>setP(id,from+(to-from)*k),{done:()=>{setP(id,to);if(to>=1){const g=G.g;tween(520,k=>{const s=.92+.08*k;g.scale.set(s,s,s)},{ease:eBack})}}})},
  addBox(id,room,p){const n=slots[room]=(slots[room]||0),s=SLOT[room][n%3];slots[room]++;makeGift(id,"caja",room,s[0],s[1],.3,0,p)},
  has:id=>!!gifts[id],roomOf:id=>gifts[id]&&gifts[id].room,
  nudge(){kick()}
}})();
