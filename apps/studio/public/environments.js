import * as THREE from "three";

export const locations = [
  ["great-zimbabwe","GREAT ZIMBABWE","Masvingo / stone city","Hill Complex granite outcrop, dry-stone enclosures and the elliptical Great Enclosure. Schematic, not a survey model.","great",[-5,0.2,-3],0xc49b63],
  ["victoria-falls","VICTORIA FALLS","Zambezi / basalt gorge","The Zambezi approaches a basalt cleft, drops into the gorge and throws spray into river-fed rainforest. Water volume varies seasonally.","falls",[-1.7,0.3,-4],0x76b8c0],
  ["harare-cbd","HARARE CBD","Capital / commercial core","A dense central-city composition with office towers, retail frontages, busy streets and mature street trees. Nyasha's exact workshop street remains unspecified.","harare",[2.2,0.2,-3.4],0xc49b63],
  ["masvingo-cbd","MASVINGO CBD","Southern region / town centre","A lower-rise regional centre with a compact commercial spine, civic blocks and the open south-central plateau.","masvingo",[5.5,0.2,-2.5],0xb9a27b],
  ["mutare-cbd","MUTARE CBD","Manicaland / Eastern Highlands","A compact urban centre framed by rising, greener Eastern Highlands terrain and a wetter highland atmosphere.","mutare",[-5.2,0.2,2.1],0x83a995],
  ["gweru","GWERU","Midlands / urban centre","A Midlands city scene with broad road corridors, mixed commercial and civic buildings and open plateau horizons.","gweru",[-1.7,0.2,2.5],0xc1a36d],
  ["bulawayo","BULAWAYO","South-west / broad avenues","A broad-avenue urban composition with a strong street grid, mature trees and a warmer, drier south-western setting.","bulawayo",[2.1,0.2,2.8],0xb7a078],
  ["chivhu","CHIVHU","Road town / Part I","A road-oriented small-town setting for Nyasha's Chapter 6 journey: service yards, roadside commerce and open countryside.","chivhu",[5.7,0.2,3.2],0xb88b5e],
  ["kariba","LAKE KARIBA","Zambezi basin / Part II","A broad inland-water horizon, rocky shoreline, ridges and a small working jetty for the Chapter 13 investigation.","kariba",[-5.3,0.2,6.2],0x6da9b0],
  ["gokwe","GOKWE REGION","Settlement / Part II–III","A lived-in rural settlement edge with cultivated plots, paths, homesteads and a shared water point. Exact settlement remains unnamed.","gokwe",[-0.9,0.2,6.1],0x9caa72],
  ["floodplain","THE FLOODPLAIN","Fictional / water route","A fictional lowland crossed by old water routes and newer boundaries; not mapped to a real settlement.","floodplain",[3.5,0.2,6.2],0x9b8060]
].map(([id,name,short,description,kind,position,color])=>({id,name,short,description,environment:kind,environmentLabel:name+" / SCHEMATIC VIEW — NOT TO SCALE",position,color,size:0.95}));

const mat=(color,roughness=0.9)=>new THREE.MeshStandardMaterial({color,roughness});
function box(g,x,y,z,w,h,d,c){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y+h/2,z);g.add(m);return m;}
function tree(g,x,z,s=1,c=0x58784d){const t=new THREE.Mesh(new THREE.CylinderGeometry(.08*s,.13*s,1*s,7),mat(0x594735));t.position.set(x,.5*s,z);g.add(t);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.62*s,1),mat(c));crown.position.set(x,1.2*s,z);crown.scale.y=.8;g.add(crown);}
function hills(g,c=0x58664c){for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(1.6+(i%3)*.5,2.5+(i%2),8),mat(c));m.position.set(-10+i*3.2,1.2,-7-(i%2));g.add(m);}}
function city(g,kind){
  const p={harare:[0xb4a58d,0x89928f,0x71858a],masvingo:[0xb49b77,0xa68c6b,0x9b927e],mutare:[0xb9b39c,0x969d8d,0x7d9086],gweru:[0xb8aa8d,0xa39880,0x8d918b],bulawayo:[0xc0b49b,0xa99d87,0x92958f]}[kind];
  box(g,0,0,0,22,.05,2.2,0x343936);box(g,0,0,0,2.2,.05,18,0x343936);
  const blocks=kind==="harare"?[[-7,-5,2.2,5,4],[-3,-5,1.8,4,3],[3,-5,2,6,5],[7,-5,2,4,3.5],[-7,4,2.3,5,4.5],[-3,4,1.7,4,3],[3,4,2,5,3.5],[7,4,2.2,4,4]]:[[-7,-5,1.8,5,2.3],[-3,-5,1.5,4,1.9],[3,-5,1.7,5,2.2],[7,-5,1.6,4,2],[-7,4,1.8,5,2.3],[-3,4,1.5,4,2],[3,4,1.8,5,2.2],[7,4,1.5,4,2]];
  blocks.forEach(([x,z,w,d,h],i)=>{box(g,x,0.06,z,w,h,d,kind==="harare"&&h>3.4?p[2]:i%2?p[0]:p[1]);if(kind==="harare"&&h>3.4)box(g,x,h*.55,z+d/2+.02,w*.78,h*.75,.04,0x526d78);else box(g,x,.1,z+d/2+.04,w*.7,.65,.05,0x68756e);});
  for(let i=0;i<8;i++){tree(g,kind==="bulawayo"||kind==="harare"?-6.5:-9.3,-7+i*2,.75);tree(g,kind==="bulawayo"||kind==="harare"?6.5:9.3,-6.5+i*2,.72);}
  if(kind==="mutare")hills(g,0x47734f);if(kind==="masvingo"){const k=new THREE.Mesh(new THREE.IcosahedronGeometry(2,1),mat(0x746b56));k.position.set(10,1,-7);k.scale.set(1.3,.7,.8);g.add(k);}if(kind==="gweru"||kind==="bulawayo")hills(g,0x77775c);
}
function buildGreat(g){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(23,18),mat(0x9b875f));ground.rotation.x=-Math.PI/2;ground.position.y=-.08;g.add(ground);
  const hill=new THREE.Mesh(new THREE.IcosahedronGeometry(4.2,2),mat(0x706b5d));hill.position.set(-6,1.5,-2);hill.scale.set(1.15,.72,.9);g.add(hill);
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2,b=(i+1)/36*Math.PI*2,x=Math.cos(a)*5.2,z=Math.sin(a)*3.5,nx=Math.cos(b)*5.2,nz=Math.sin(b)*3.5;const m=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(nx-x,nz-z)+.06,.82,.48),mat(0x8e8775));m.position.set((x+nx)/2,.42,(z+nz)/2);m.rotation.y=-Math.atan2(nz-z,nx-x);g.add(m);}
  const tower=new THREE.Mesh(new THREE.CylinderGeometry(.42,.78,2.25,12),mat(0x8d826d));tower.position.set(0,1.12,.2);g.add(tower);
  for(let i=0;i<8;i++){const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(.7+(i%3)*.15,1),mat(0x777365));rock.position.set(-9+(i%4)*1.7,.5+(i%2)*.3,-5+Math.floor(i/4)*2);g.add(rock);}
  for(let i=0;i<10;i++)tree(g,-10+(i%5)*5,5+Math.floor(i/5)*2,.65,0x657d48);
}
function buildFalls(g){
  const river=new THREE.Mesh(new THREE.PlaneGeometry(22,5),new THREE.MeshStandardMaterial({color:0x4e9ca2,roughness:.2}));river.rotation.x=-Math.PI/2;river.position.set(0,.02,-4.5);g.add(river);
  for(const s of [-1,1]){const cliff=new THREE.Mesh(new THREE.BoxGeometry(4.2,4.2,14),mat(0x514d45));cliff.position.set(s*5.2,1.9,1);g.add(cliff);for(let i=0;i<8;i++)tree(g,s*(7.5+i%2),-5+i*1.8,.85,0x47784e);}
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(7.3,4.5),new THREE.MeshStandardMaterial({color:0xb9d9d4,transparent:true,opacity:.82,side:THREE.DoubleSide}));sheet.position.set(0,2,-.2);g.add(sheet);
  const gorge=new THREE.Mesh(new THREE.BoxGeometry(8,1.1,3.2),mat(0x292f2e));gorge.position.set(0,0,1.7);g.add(gorge);
  const lower=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshStandardMaterial({color:0x397b83}));lower.rotation.x=-Math.PI/2;lower.position.set(0,-.08,5);g.add(lower);
  for(let i=0;i<22;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.18+(i%3)*.06,7,6),new THREE.MeshBasicMaterial({color:0xc8d9d2,transparent:true,opacity:.2}));m.position.set(Math.sin(i*2)*4,.5+(i%5)*.5,.5+(i%6)*.5);g.add(m);}
}
function buildScene(g,kind){
  if(kind==="great")return buildGreat(g);if(kind==="falls")return buildFalls(g);
  if(["harare","masvingo","mutare","gweru","bulawayo"].includes(kind))return city(g,kind);
  if(kind==="kariba"){const lake=new THREE.Mesh(new THREE.PlaneGeometry(22,10),new THREE.MeshStandardMaterial({color:0x397d88,roughness:.2}));lake.rotation.x=-Math.PI/2;lake.position.set(0,.02,-4);g.add(lake);hills(g,0x6c7550);for(let i=0;i<5;i++)tree(g,5+i*1.4,3+i*.5,.8,0x657d48);box(g,2,.18,1.7,4.2,.22,.38,0x806b4d);return;}
  if(kind==="chivhu"){box(g,0,.02,0,22,.08,2.6,0x393b38);for(let i=0;i<6;i++){box(g,-8+i*3.1,.08,-3.4,2.2,1.4,2.1,i%2?0xb89a70:0x9b8869);box(g,-8+i*3.1,1.5,-3.4,2.35,.12,2.25,0x6c5540);tree(g,-7+i*3.1,6,.7);}hills(g,0x7b815a);return;}
  if(kind==="gokwe"){for(let i=0;i<5;i++)box(g,-8+i*4,.01,5,2.8,.04,4.8,i%2?0x777e42:0x8a8548);for(let i=0;i<6;i++){const x=-7+i%3*6,z=-4+Math.floor(i/3)*3;const body=new THREE.Mesh(new THREE.CylinderGeometry(.7,.78,1.05,10),mat(0xa77c51));body.position.set(x,.52,z);g.add(body);const roof=new THREE.Mesh(new THREE.ConeGeometry(.94,.78,10),mat(0x6e5b3d));roof.position.set(x,1.42,z);g.add(roof);}box(g,3,.04,-1.5,1.4,.8,1.4,0x77766a);const tank=new THREE.Mesh(new THREE.CylinderGeometry(.52,.52,.9,12),mat(0x788c89));tank.position.set(3,1,-1.5);g.add(tank);for(let i=0;i<10;i++)tree(g,-10+i%5*5,7+Math.floor(i/5)*1.4,.65);return;}
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(24,18,48,36),mat(0x293c39));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;g.add(ground);const pts=[];for(let i=0;i<=80;i++){const x=-11+i*.275;pts.push(new THREE.Vector3(x,.02,Math.sin(x*.43)*1.6+Math.cos(x*.18)*.9+2.2));}g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),160,.16,8,false),mat(0x4d8282,.3)));hills(g);
}
export function createEnvironment(kind){const group=new THREE.Group();buildScene(group,kind);const grid=new THREE.GridHelper(24,24,0x49605a,0x354943);grid.position.y=-.09;grid.material.transparent=true;grid.material.opacity=.08;group.add(grid);return group;}
