import * as THREE from "three";

export const locations = [
  ["great-zimbabwe","GREAT ZIMBABWE","Masvingo / stone city","Granite outcrops, dry-stone enclosures and the Great Enclosure. Schematic, not a survey model.","great",[-5,0.2,-3],0xc49b63],
  ["victoria-falls","VICTORIA FALLS","Zambezi / basalt gorge","The Zambezi approaches a basalt cleft, drops into the gorge and throws spray into river-fed rainforest. Water volume varies seasonally.","falls",[-1.7,0.3,-4],0x76b8c0],
  ["harare-cbd","HARARE CBD","Capital / commercial core","A denser high-rise commercial centre with layered glass, concrete and masonry façades. Nyasha's exact workshop street remains unspecified.","harare",[2.2,0.2,-3.4],0xc49b63],
  ["masvingo-cbd","MASVINGO CBD","Southern region / town centre","A lower-rise regional centre with mixed masonry shops, civic buildings, houses and the open south-central plateau.","masvingo",[5.5,0.2,-2.5],0xb9a27b],
  ["mutare-cbd","MUTARE CBD","Manicaland / Eastern Highlands","A compact commercial centre with varied shopfronts, residential roofs and the Eastern Highlands rising behind it.","mutare",[-5.2,0.2,2.1],0x83a995],
  ["gweru","GWERU","Midlands / urban centre","A Midlands city scene with mixed commercial streets, civic forms, residential compounds and open plateau horizons.","gweru",[-1.7,0.2,2.5],0xc1a36d],
  ["bulawayo","BULAWAYO","South-west / broad avenues","A broad-avenue urban composition with varied masonry and civic façades, mature trees and a warmer, drier setting.","bulawayo",[2.1,0.2,2.8],0xb7a078],
  ["chivhu","CHIVHU","Road town / Part I","A road-oriented small-town setting for Nyasha's Chapter 6 journey: service yards, roadside commerce and open countryside.","chivhu",[5.7,0.2,3.2],0xb88b5e],
  ["kariba","LAKE KARIBA","Zambezi basin / Part II","A broad inland-water horizon, rocky shoreline, ridges and a small working jetty for the Chapter 13 investigation.","kariba",[-5.3,0.2,6.2],0x6da9b0],
  ["gokwe","GOKWE REGION","Settlement / Part II–III","A lived-in rural settlement edge with cultivated plots, paths, homesteads and a shared water point. Exact settlement remains unnamed.","gokwe",[-0.9,0.2,6.1],0x9caa72],
  ["floodplain","THE FLOODPLAIN","Fictional / water route","A fictional lowland crossed by old water routes and newer boundaries; not mapped to a real settlement.","floodplain",[3.5,0.2,6.2],0x9b8060]
].map(([id,name,short,description,kind,position,color])=>({id,name,short,description,environment:kind,environmentLabel:name+" / VISUAL STUDY — NOT TO SCALE",position,color,size:0.95}));

export const atmosphereProfiles = {
  great:{fog:0.014,fogColor:0xc3a77b,lightColor:0xf1d3a0,lightIntensity:2.8,rimColor:0xc18c54,rimIntensity:12,note:"Warm granite, dry-season grass and long late-afternoon shadows."},
  falls:{fog:0.043,fogColor:0x789b91,lightColor:0xc4ddd0,lightIntensity:1.8,rimColor:0x65aaa0,rimIntensity:24,note:"Cool humid air, rainforest greens and drifting waterfall spray."},
  harare:{fog:0.022,fogColor:0x89918c,lightColor:0xe8d4b5,lightIntensity:2.2,rimColor:0x8aa9aa,rimIntensity:17,note:"Layered commercial façades, reflected glass and warm urban haze."},
  masvingo:{fog:0.017,fogColor:0xb1a080,lightColor:0xf0d4a4,lightIntensity:2.5,rimColor:0xb19a70,rimIntensity:13,note:"Open plateau light, dusty ochre ground and textured low-rise streets."},
  mutare:{fog:0.034,fogColor:0x718d7d,lightColor:0xd2dfce,lightIntensity:1.9,rimColor:0x6caa8c,rimIntensity:20,note:"Eastern Highlands greens, layered ridgelines and softer mist-filtered light."},
  gweru:{fog:0.018,fogColor:0x9a927d,lightColor:0xe7d1a8,lightIntensity:2.35,rimColor:0xa79a7b,rimIntensity:14,note:"Midlands plateau openness and varied civic-commercial streets."},
  bulawayo:{fog:0.016,fogColor:0xb09a78,lightColor:0xf0d1a0,lightIntensity:2.55,rimColor:0xb19a70,rimIntensity:14,note:"Broad avenues, masonry façades, mature shade trees and dry-season light."},
  chivhu:{fog:0.015,fogColor:0xb09a72,lightColor:0xf1d2a0,lightIntensity:2.6,rimColor:0xb28b5f,rimIntensity:12,note:"Roadside dust, open sky and a small-town service-corridor feel."},
  kariba:{fog:0.025,fogColor:0x72969a,lightColor:0xd3e0d0,lightIntensity:2.1,rimColor:0x64a8ad,rimIntensity:19,note:"Broad water reflections, rocky shore and humid lakeside light."},
  gokwe:{fog:0.018,fogColor:0xa49a70,lightColor:0xe9d2a2,lightIntensity:2.4,rimColor:0x9ca66c,rimIntensity:13,note:"Cultivated earth, homestead shade and open rural-seasonal light."},
  floodplain:{fog:0.031,fogColor:0x617e78,lightColor:0xc4d2c3,lightIntensity:1.8,rimColor:0x61918c,rimIntensity:18,note:"Fictional wetland atmosphere; not a mapped real-world site."}
};

const materialCache=new Map();
function proceduralTexture(type,base,detail){
  const key=type+base+detail;if(materialCache.has(key))return materialCache.get(key);
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext("2d");ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
  if(type==="brick"){
    const brickH=34,brickW=82;
    for(let row=0;row<16;row++){
      const offset=row%2?0:brickW/2;
      for(let x=-brickW;x<560;x+=brickW){
        const xx=x+offset,yy=row*brickH;
        ctx.fillStyle="rgba(25,18,13,.28)";ctx.fillRect(xx,yy,brickW-2,brickH-2);
        ctx.fillStyle=detail;ctx.fillRect(xx+2,yy+2,brickW-5,brickH-5);
        ctx.fillStyle="rgba(255,224,190,.12)";ctx.fillRect(xx+3,yy+3,brickW-8,3);
        ctx.fillStyle="rgba(20,16,13,.12)";ctx.fillRect(xx+4,yy+brickH-7,brickW-8,4);
      }
    }
  }else if(type==="stone"){
    for(let y=0;y<512;y+=52){let x=(Math.floor(y/52)%2)*-45;while(x<512){const w=65+((x*x+y*3)%80);ctx.fillStyle="rgba(20,18,15,.32)";ctx.fillRect(x+2,y+2,w-3,47);ctx.fillStyle=detail;ctx.fillRect(x+4,y+4,w-7,41);ctx.fillStyle="rgba(255,255,255,.08)";ctx.fillRect(x+6,y+6,w-12,3);x+=w;}}
  }else if(type==="concrete"||type==="plaster"){
    for(let i=0;i<8500;i++){const v=Math.random();ctx.fillStyle=v>.5?"rgba(255,255,255,.045)":"rgba(0,0,0,.055)";ctx.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*3,1+Math.random()*3);}
    if(type==="concrete"){for(let y=40;y<512;y+=118){ctx.fillStyle="rgba(25,28,27,.18)";ctx.fillRect(0,y,512,2);}}
  }else if(type==="roof"){
    for(let y=0;y<512;y+=28){ctx.fillStyle="rgba(15,18,18,.32)";ctx.fillRect(0,y,512,3);for(let x=0;x<512;x+=22){ctx.fillStyle="rgba(255,255,255,.08)";ctx.fillRect(x,y+3,2,24);}}
  }else if(type==="glass"){
    const grad=ctx.createLinearGradient(0,0,512,512);grad.addColorStop(0,"#b8d1d1");grad.addColorStop(.45,base);grad.addColorStop(1,"#233f50");ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);
    for(let i=0;i<12;i++){ctx.fillStyle="rgba(255,255,255,.12)";ctx.fillRect(i*48,0,2,512);}
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;
  materialCache.set(key,texture);return texture;
}
function surface(type,base,detail,roughness=.82,metalness=0){
  const map=proceduralTexture(type,base,detail);
  return new THREE.MeshStandardMaterial({map,roughness,metalness,bumpMap:map,bumpScale:type==="brick"?.075:type==="stone"?.12:.025});
}
const mats={
  asphalt:surface("concrete","#303536","#3b4140",.96),
  pavement:surface("stone","#77766c","#9a9587",.94),
  brickRed:surface("brick","#6c4635","#a66c4c"),
  brickEarth:surface("brick","#76604b","#b28a68"),
  stone:surface("stone","#67665e","#999183"),
  plaster:surface("plaster","#a99d87","#c8bba4"),
  white:surface("plaster","#aaa99c","#d4d0c2"),
  concrete:surface("concrete","#777c79","#9b9e96"),
  glass:surface("glass","#29434e","#63818b",.19,.52),
  roof:surface("roof","#393b39","#68706b",.78,.28),
  redRoof:surface("roof","#653f32","#a45c43",.8,.12)
};
function addMesh(g,geometry,material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);g.add(m);return m;}
function box(g,x,y,z,w,h,d,material){return addMesh(g,new THREE.BoxGeometry(w,h,d),material,x,y+h/2,z);}
function tree(g,x,z,s=1,c=0x58784d){
  const trunk=addMesh(g,new THREE.CylinderGeometry(.075*s,.13*s,1.1*s,9),new THREE.MeshStandardMaterial({color:0x594735,roughness:1}),x,.55*s,z);
  trunk.castShadow=true;
  for(let i=0;i<4;i++){const crown=addMesh(g,new THREE.IcosahedronGeometry(.48*s,2),new THREE.MeshStandardMaterial({color:c,roughness:.94}),x+Math.sin(i*1.7)*.24*s,1.18*s+(i%2)*.18*s,z+Math.cos(i*1.7)*.22*s);crown.scale.set(1.05,.88,.98);}
}
function hills(g,c=0x58664c){for(let i=0;i<7;i++){const m=addMesh(g,new THREE.ConeGeometry(1.6+(i%3)*.5,2.5+(i%2),9),new THREE.MeshStandardMaterial({color:c,roughness:1}),-10+i*3.2,1.2,-7-(i%2));m.rotation.z=(i%2?.12:-.08);}}
function windowUnit(g,x,y,z,width,height,rotation=0,lit=false){
  const frame=new THREE.MeshStandardMaterial({color:0x343a3a,roughness:.58,metalness:.48});
  const glass=new THREE.MeshStandardMaterial({color:lit?0xd8bd83:0x31505b,roughness:.18,metalness:.58,emissive:lit?0xb78b48:0x0b1c25,emissiveIntensity:lit?.22:.06});
  const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=rotation;
  box(group,0,0,0,width+.12,height+.12,.075,frame);
  box(group,0,.06,.045,width,height,.035,glass);
  box(group,0,.06,.07,.035,height,.025,frame);
  box(group,0,.06,.075,width,.035,.025,frame);
  g.add(group);return group;
}
function addFacadeWindows(g,x,z,w,d,h,floors,cols,kind){
  const frontZ=z+d/2+.045,sideX=x+w/2+.045;
  const windowW=Math.min(.34,w/(cols*2.15)),windowH=kind==="tower"?.42:.34;
  for(let floor=0;floor<floors;floor++){
    const y=.28+floor*(h-.4)/floors;
    for(let col=0;col<cols;col++){
      const xx=x-w/2+(col+.5)*w/cols;
      windowUnit(g,xx,y,frontZ,windowW,windowH,0,(floor+col)%7===0);
    }
    if(d>1.5){for(let col=0;col<Math.max(2,Math.floor(d/.72));col++){
      const zz=z-d/2+(col+.5)*d/Math.max(2,Math.floor(d/.72));
      windowUnit(g,sideX,y,zz,windowW,windowH,Math.PI/2,(floor+col)%9===0);
    }}
  }
}
function addRoof(g,x,z,w,d,y,kind){
  if(kind==="flat"){
    box(g,x,y,z,w+.14,.12,d+.14,mats.concrete);
    box(g,x,y+.12,z,w*.94,.12,d*.94,mats.plaster);
    return;
  }
  const rise=Math.min(1.05,w*.28);
  const left=addMesh(g,new THREE.BoxGeometry(w/2+0.12,.09,d+.28),kind==="metal"?mats.roof:mats.redRoof,x-w/4,y+rise/2,z);
  left.rotation.z=-Math.atan2(rise,w/2);
  const right=addMesh(g,new THREE.BoxGeometry(w/2+0.12,.09,d+.28),kind==="metal"?mats.roof:mats.redRoof,x+w/4,y+rise/2,z);
  right.rotation.z=Math.atan2(rise,w/2);
  box(g,x,y+rise,z,w+.18,.1,.13,kind==="metal"?mats.roof:mats.redRoof);
}
function addHighRise(g,x,z,w,d,floors,style,index){
  const h=floors*.52,body=style==="glass"?mats.concrete:style==="brick"?mats.brickRed:style==="stone"?mats.stone:mats.plaster;
  const tower=new THREE.Group();tower.position.set(x,0,z);g.add(tower);
  const core=box(tower,0,.08,0,w,h,d,body);core.castShadow=true;core.receiveShadow=true;
  const cols=Math.max(3,Math.floor(w/.42));
  addFacadeWindows(tower,0,0,w,d,h,floors,cols,"tower");
  for(let floor=0;floor<floors;floor++){
    const y=.14+floor*.52;
    box(tower,0,y,0,w+.05,.045,d+.05,mats.concrete);
  }
  if(style==="glass"){
    const skin=box(tower,0,.12,0,w+.025,h-.08,d+.025,mats.glass);skin.material=new THREE.MeshStandardMaterial({color:0x55727a,roughness:.2,metalness:.52,transparent:true,opacity:.28});skin.material.depthWrite=false;
    tower.add(skin);
  }
  for(let side of [-1,1])box(tower,side*(w/2+.02),.15,0,.07,h-.1,d+.04,mats.concrete);
  box(tower,0,h+.08,0,w+.16,.2,d+.16,mats.concrete);
  if(index%2===0){box(tower,0,h+.2,0,w*.42,.18,d*.42,mats.concrete);}
  // Recessed ground-floor lobby and a projecting entrance canopy.
  box(tower,0,.08,d/2+.04,w*.72,.86,.08,mats.glass);
  box(tower,0,.98,d/2+.32,w*.78,.09,.62,mats.concrete);
  for(let i=0;i<3;i++)box(tower,-w*.3+i*w*.3,.12,d/2+.12,.045,.84,.08,mats.concrete);
}
function addShop(g,x,z,w,d,h,style,index){
  const body=style==="brick"?mats.brickEarth:style==="stone"?mats.stone:mats.plaster;
  const b=box(g,x,.06,z,w,h,d,body);b.castShadow=true;
  // Recessed glazed shopfront, lintel, piers and roller shutter.
  box(g,x-w*.23,.08,z+d/2+.055,w*.43,h*.58,.07,mats.glass);
  box(g,x+w*.28,.08,z+d/2+.06,w*.42,h*.58,.08,mats.roof);
  box(g,x,.08+h*.62,z+d/2+.1,w+.12,.12,.18,mats.concrete);
  box(g,x,.08+h*.7,z+d/2+.12,w*.78,.24,.05,mats.white);
  for(let k=0;k<5;k++)box(g,x+w*.28,.14+k*.075,z+d/2+.11,w*.39,.025,.025,mats.concrete);
  box(g,x-w*.23,.08,z+d/2+.12,.045,h*.58,.08,mats.concrete);
  const canopy=box(g,x,.08+h*.72,z+d/2+.42,w+.42,.09,.62,index%2?mats.redRoof:mats.roof);
  canopy.rotation.x=-.04;
  for(let i=0;i<4;i++)box(g,x-w*.36+i*w*.24,.08+h*.72,z+d/2+.42,.025,.1,.62,mats.concrete);
  box(g,x,.1,z-d/2-.03,w*.72,.12,.18,mats.concrete);
}
function addHouse(g,x,z,w,d,style,index){
  const body=style==="brick"?mats.brickEarth:style==="stone"?mats.stone:mats.plaster;
  const h=1.35+(index%3)*.12;
  const home=new THREE.Group();home.position.set(x,0,z);g.add(home);
  box(home,0,.05,0,w,h,d,body);
  addRoof(home,0,0,w,d,h,style==="metal"?"metal":"pitched");
  const front=d/2+.05;
  windowUnit(home,-w*.27,.58,front,.38,.48,0,index%4===0);
  windowUnit(home,w*.24,.58,front,.38,.48,0,index%3===0);
  box(home,0,.05,front+.035,.38,.92,.08,mats.roof);
  box(home,0,.05,front+.08,.08,.88,.04,mats.concrete);
  // Veranda slab and two modest columns.
  box(home,0,.06,front+.42,w*.72,.12,.78,mats.concrete);
  for(const dx of [-w*.3,w*.3])box(home,dx,.16,front+.67,.08,.92,.08,mats.white);
  box(home,0,1.05,front+.67,w*.82,.1,.1,mats.concrete);
  if(index%2===0){const tank=addMesh(home,new THREE.CylinderGeometry(.22,.22,.42,12),mats.roof,w*.32,h+.45,-d*.18);tank.position.y=h+.45;}
}
function addStreetLight(g,x,z){
  const poleMat=new THREE.MeshStandardMaterial({color:0x3c4442,metalness:.72,roughness:.35});
  const pole=addMesh(g,new THREE.CylinderGeometry(.035,.055,2.8,8),poleMat,x,1.4,z);
  const arm=box(g,x+.28,2.72,z,.58,.055,.06,poleMat);
  const lamp=addMesh(g,new THREE.BoxGeometry(.25,.09,.16),new THREE.MeshStandardMaterial({color:0xffe4a6,emissive:0xffbd63,emissiveIntensity:.6}),x+.53,2.68,z);
  lamp.castShadow=false;
}
function addVehicle(g,x,z,angle,color,type="car"){
  const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=angle;g.add(group);
  const paint=new THREE.MeshStandardMaterial({color,metalness:.58,roughness:.3});
  const tire=new THREE.MeshStandardMaterial({color:0x161a1b,roughness:.94});
  const glass=new THREE.MeshStandardMaterial({color:0x263f48,metalness:.35,roughness:.2});
  const length=type==="bus"?1.8:1.15,width=type==="bus"?.62:.52;
  box(group,0,.18,0,width,.34,length,paint);
  box(group,0,.51,-.02,width*.82,.32,length*.48,glass);
  for(const side of [-1,1])for(const end of [-1,1]){
    const wheel=addMesh(group,new THREE.CylinderGeometry(.12,.12,.07,12),tire,side*(width/2+.015),.16,end*length*.32);wheel.rotation.z=Math.PI/2;
  }
  box(group,0,.23,length/2+.015,width*.7,.08,.025,new THREE.MeshStandardMaterial({color:0xe5d6a5,emissive:0x8a6a3c,emissiveIntensity:.2}));
}
function city(g,kind){
  const configs={
    harare:{towerCount:7,shopCount:4,houseCount:2,road:2.7,styles:["glass","concrete","stone","brick"],heights:[8,11,7,10,6,9,12]},
    masvingo:{towerCount:1,shopCount:7,houseCount:4,road:2.45,styles:["brick","plaster","stone"],heights:[3,2.5,3.5]},
    mutare:{towerCount:2,shopCount:6,houseCount:4,road:2.5,styles:["brick","plaster","stone"],heights:[4,3,5]},
    gweru:{towerCount:2,shopCount:6,houseCount:4,road:2.7,styles:["brick","concrete","plaster"],heights:[4,3,5]},
    bulawayo:{towerCount:3,shopCount:5,houseCount:4,road:3.2,styles:["stone","brick","concrete"],heights:[5,4,6]}
  }[kind];
  const ground=addMesh(g,new THREE.PlaneGeometry(26,22),surface("plaster","#8d806a","#a99a80",1),0,-.16,0);ground.rotation.x=-Math.PI/2;
  const roadW=configs.road;
  box(g,0,-.06,0,24,.12,roadW,mats.asphalt);
  box(g,0,-.05,0,roadW,.13,20,mats.asphalt);
  for(const side of [-1,1]){
    box(g,0,.015,side*(roadW/2+.42),24,.12,.78,mats.pavement);
    box(g,side*(roadW/2+.42),.015,0,.78,.12,20,mats.pavement);
    box(g,0,.09,side*(roadW/2+.04),24,.12,.08,mats.concrete);
    box(g,side*(roadW/2+.04),.09,0,.08,.12,20,mats.concrete);
  }
  for(let x=-10;x<11;x+=2.3)box(g,x,.012,0,.92,.018,.07,new THREE.MeshStandardMaterial({color:0xd4cba8,roughness:.8}));
  for(let z=-8;z<9;z+=2.3)box(g,0,.012,z,.07,.018,.92,new THREE.MeshStandardMaterial({color:0xd4cba8,roughness:.8}));
  // Curbs, drainage slots and textured footpaths.
  for(let i=-10;i<11;i+=.8){box(g,i,.08,roadW/2+.86,.42,.035,.035,mats.concrete);box(g,i,.08,-roadW/2-.86,.42,.035,.035,mats.concrete);}
  const positions=[[-8,-5],[-4.5,-5],[4.4,-5],[8,-5],[-8,5],[-4.5,5],[4.4,5],[8,5]];
  positions.forEach(([x,z],i)=>{
    if(kind==="harare"&&i<configs.towerCount){const floors=configs.heights[i%configs.heights.length];addHighRise(g,x,z,1.75+(i%3)*.25,1.9,floors,configs.styles[i%configs.styles.length],i);}
    else if(i<configs.towerCount){addHighRise(g,x,z,1.8,1.75,configs.heights[i%configs.heights.length],configs.styles[i%configs.styles.length],i);}
    else if(i<configs.towerCount+configs.shopCount){addShop(g,x,z,1.9,1.55,1.65+(i%2)*.2,configs.styles[i%configs.styles.length],i);}
    else addHouse(g,x,z,1.9,1.65,["brick","plaster","metal"][i%3],i);
  });
  if(kind==="harare"){
    // Distinct stepped skyline, rooftop plant, setbacks and glass curtain-wall accents.
    addHighRise(g,-1.8,-6.6,1.5,1.6,13,"glass",9);
    addHighRise(g,1.2,6.4,1.65,1.75,9,"concrete",10);
  }
  if(kind==="bulawayo"){
    for(let i=0;i<7;i++){tree(g,-10+i*3.2,-8,.92,0x55764c);tree(g,-10+i*3.2,8,.92,0x55764c);}
  }else if(kind==="mutare"){
    for(let i=0;i<3;i++)hills(g,[0x66836a,0x54765e,0x466650][i]);
    for(let i=0;i<9;i++)tree(g,-10+i*2.5,8+(i%2)*.5,.85,0x557d50);
  }else{
    for(let i=0;i<5;i++){tree(g,-10+i*4,8,.72,kind==="harare"?0x4c704b:0x65764c);tree(g,-10+i*4,-8,.72,0x65764c);}
  }
  for(let i=-1;i<=1;i++)addStreetLight(g,i*5,kind==="bulawayo"?-2.4:2.35);
  addVehicle(g,-4,-.58,0,0x9caaa7,"car");
  addVehicle(g,4,.58,Math.PI,0x8b9b86,"car");
  addVehicle(g,.58,-5,Math.PI/2,0x8c9c78,kind==="harare"?"bus":"car");
  if(kind==="harare"){addVehicle(g,-7,2.1,0,0xb0a27e,"bus");addVehicle(g,7,-2.1,Math.PI,0x7b9a88,"car");}
}
function buildGreat(g){
  const ground=addMesh(g,new THREE.PlaneGeometry(23,18),surface("plaster","#82745c","#a18e6b"),0,-.08,0);ground.rotation.x=-Math.PI/2;
  const hill=addMesh(g,new THREE.IcosahedronGeometry(4.2,3),mats.stone,-6,1.5,-2);hill.scale.set(1.15,.72,.9);
  for(let course=0;course<4;course++)for(let i=0;i<64;i++){
    const a=(i+(course%2)*.5)/64*Math.PI*2,b=(i+1+(course%2)*.5)/64*Math.PI*2;
    const x=Math.cos(a)*5.2,z=Math.sin(a)*3.5,nx=Math.cos(b)*5.2,nz=Math.sin(b)*3.5;
    const stone=addMesh(g,new THREE.BoxGeometry(Math.hypot(nx-x,nz-z)+.035,.25,.52),mats.stone,(x+nx)/2,.14+course*.255,(z+nz)/2);
    stone.rotation.y=-Math.atan2(nz-z,nx-x);
  }
  for(let i=0;i<40;i++){const a=i/40*Math.PI*2,b=(i+1)/40*Math.PI*2,x=Math.cos(a)*3.75,z=Math.sin(a)*2.35,nx=Math.cos(b)*3.75,nz=Math.sin(b)*2.35;const s=addMesh(g,new THREE.BoxGeometry(Math.hypot(nx-x,nz-z)+.04,.34,.42),mats.stone,(x+nx)/2,.18,(z+nz)/2);s.rotation.y=-Math.atan2(nz-z,nx-x);}
  const tower=addMesh(g,new THREE.CylinderGeometry(.42,.78,2.25,16),mats.stone,0,1.12,.2);
  for(let i=0;i<10;i++){const rock=addMesh(g,new THREE.IcosahedronGeometry(.7+(i%3)*.15,2),mats.stone,-9+(i%4)*1.7,.5+(i%2)*.3,-5+Math.floor(i/4)*2);rock.scale.set(1.2,.85,1);}
  for(let i=0;i<10;i++)tree(g,-10+(i%5)*5,5+Math.floor(i/5)*2,.65,0x657d48);
}
function buildFalls(g){
  const river=addMesh(g,new THREE.PlaneGeometry(22,5),new THREE.MeshStandardMaterial({color:0x4e9ca2,roughness:.18,metalness:.2}),0,.02,-4.5);river.rotation.x=-Math.PI/2;
  for(const side of [-1,1]){const cliff=addMesh(g,new THREE.BoxGeometry(4.2,4.2,14),mats.stone,side*5.2,1.9,1);
    for(let i=0;i<10;i++){const z=-6+i*1.45;tree(g,side*(7.35+(i%2)*.55),z,1.05+(i%3)*.12,[0x3e7048,0x47784e,0x568456][i%3]);tree(g,side*(6.7+(i%3)*.42),z+.48,.56,0x527e50);const shrub=addMesh(g,new THREE.IcosahedronGeometry(.48+(i%2)*.12,2),new THREE.MeshStandardMaterial({color:i%2?0x4e794c:0x63834e,roughness:1}),side*(5.1+(i%3)*.38),.36,z+.3);shrub.scale.y=.62;}
  }
  const sheet=addMesh(g,new THREE.PlaneGeometry(7.3,4.5),new THREE.MeshStandardMaterial({color:0xb9d9d4,transparent:true,opacity:.82,side:THREE.DoubleSide,roughness:.2}),0,2,-.2);
  const gorge=addMesh(g,new THREE.BoxGeometry(8,1.1,3.2),mats.stone,0,0,1.7);
  addMesh(g,new THREE.PlaneGeometry(8,8),new THREE.MeshStandardMaterial({color:0x397b83,roughness:.2}),0,-.08,5).rotation.x=-Math.PI/2;
  for(let i=0;i<22;i++){const spray=addMesh(g,new THREE.SphereGeometry(.18+(i%3)*.06,10,8),new THREE.MeshBasicMaterial({color:0xc8d9d2,transparent:true,opacity:.2}),Math.sin(i*2)*4,.5+(i%5)*.5,.5+(i%6)*.5);}
}
function buildScene(g,kind){
  if(kind==="great")return buildGreat(g);
  if(kind==="falls")return buildFalls(g);
  if(["harare","masvingo","mutare","gweru","bulawayo"].includes(kind))return city(g,kind);
  if(kind==="kariba"){const lake=addMesh(g,new THREE.PlaneGeometry(22,10),new THREE.MeshStandardMaterial({color:0x397d88,roughness:.18,metalness:.18}),0,.02,-4);lake.rotation.x=-Math.PI/2;hills(g,0x6c7550);for(let i=0;i<5;i++)tree(g,5+i*1.4,3+i*.5,.8,0x657d48);box(g,2,.18,1.7,4.2,.22,.38,mats.stone);return;}
  if(kind==="chivhu"){box(g,0,.02,0,22,.08,2.6,mats.asphalt);for(let i=0;i<6;i++){addShop(g,-8+i*3.1,-3.4,2.2,2.1,1.4,i%2?"brick":"stone",i);tree(g,-7+i*3.1,6,.7);}hills(g,0x7b815a);return;}
  if(kind==="gokwe"){for(let i=0;i<5;i++)box(g,-8+i*4,.01,5,2.8,.04,4.8,i%2?mats.brickEarth:mats.plaster);for(let i=0;i<6;i++)addHouse(g,-7+i%3*6,-4+Math.floor(i/3)*3,1.8,1.8,["brick","metal","plaster"][i%3],i);box(g,3,.04,-1.5,1.4,.8,1.4,mats.stone);const tank=addMesh(g,new THREE.CylinderGeometry(.52,.52,.9,16),mats.roof,3,1,-1.5);for(let i=0;i<10;i++)tree(g,-10+i%5*5,7+Math.floor(i/5)*1.4,.65);return;}
  const ground=addMesh(g,new THREE.PlaneGeometry(24,18,48,36),mats.pavement,0,-.12,0);ground.rotation.x=-Math.PI/2;const pts=[];for(let i=0;i<=80;i++){const x=-11+i*.275;pts.push(new THREE.Vector3(x,.02,Math.sin(x*.43)*1.6+Math.cos(x*.18)*.9+2.2));}g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),160,.16,8,false),mats.glass));hills(g);
}
export function createEnvironment(kind){const group=new THREE.Group();buildScene(group,kind);const grid=new THREE.GridHelper(24,24,0x49605a,0x354943);grid.position.y=-.09;grid.material.transparent=true;grid.material.opacity=.025;group.add(grid);return group;}
