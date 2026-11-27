/* Model dimensions are in millimeters. The fittings are illustrative. */
function createRackViewer(canvas, viewSelect, onSelect, onZoom) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { update() {}, setZoom() {} };

  const views = {
    perspective: [32, 18], front: [0, 0], back: [180, 0],
    left: [-90, 0], right: [90, 0], top: [0, 90], bottom: [0, -90]
  };
  let yaw, pitch, drag, selected, scene, currentRack, currentHdd, pending;
  let zoom=1;
  const touches=new Map();
  let pinch;
  [yaw, pitch] = views.perspective;

  function rgb(color) {
    const value = parseInt(color.replace('#',''),16);
    return [(value>>16)&255,(value>>8)&255,value&255];
  }

  const pickParts = ['', 'rack', 'display', 'panel', 'switch', 'cables', 'dell', 'pi', 'blank', 'power', 'icy', 'hdd'];
  let frame, depthBuffer, pickBuffer;

  function build(rack, hdd) {
    const large = rack === 't2';
    const height = large ? 534 : 356;
    const depth = large ? 260 : 200;
    const front = depth / 2;
    const back = -front;
    const top = height / 2;
    const bottom = -top;
    const surfaces = [];
    let part = 'rack';

    function face(points, normal, color, glass=false) {
      const light=0.74+Math.max(0,normal[0]*-0.27+normal[1]*0.29+normal[2]*0.18);
      surfaces.push({points,normal,part,glass,color:rgb(color).map(c=>Math.min(255,Math.round(c*light)))});
    }

    function box(x,y,z,w,h,d,color) {
      const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2, k=z-d/2, f=z+d/2;
      face([[l,b,f],[r,b,f],[r,t,f],[l,t,f]], [0,0,1],color);
      face([[r,b,k],[l,b,k],[l,t,k],[r,t,k]], [0,0,-1],color);
      face([[r,b,f],[r,b,k],[r,t,k],[r,t,f]], [1,0,0],color);
      face([[l,b,k],[l,b,f],[l,t,f],[l,t,k]], [-1,0,0],color);
      face([[l,t,f],[r,t,f],[r,t,k],[l,t,k]], [0,1,0],color);
      face([[l,b,k],[r,b,k],[r,b,f],[l,b,f]], [0,-1,0],color);
    }

    function panel(x,y,z,w,h,color,direction=1) {
      face([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]], [0,0,direction], color);
    }

    function circle(x,y,z,r,color) {
      const points=Array.from({length:12},(_,i)=>{
        const a=i*Math.PI/6;
        return [x+r*Math.cos(a),y+r*Math.sin(a),z];
      });
      face(points,[0,0,1],color);
    }

    function ports(y,z,count,width,x=0,direction=1) {
      for (let i=0;i<count;i++) {
        const center=x+(i-(count-1)/2)*width;
        panel(center,y,z,width-2,11,'8795a1',direction);
        panel(center,y,z+direction*0.45,width-4,8,'111720',direction);
        for(let pin=-2;pin<=2;pin++) panel(center+pin*1.15,y+2,z+direction*0.8,0.65,2,'cfaa68',direction);
      }
    }

    for (const x of [-121,121]) {
      for (const z of [front-5,back+5]) box(x,0,z,12,height,11,'303235');
      box(x,top-5,0,12,10,depth,'26282b');
      box(x,bottom+5,0,12,10,depth,'212326');
      for(const z of [front-23,back+23]) box(x,bottom-7,z,23,8,23,'18191b');
      for(let hole=0;hole<(large?36:24);hole++) {
        circle(x,top-10-hole*14.7,front+0.6,2.15,'0d1116');
      }
    }
    for (const y of [top-4,bottom+4]) {
      box(0,y,front-5,242,8,11,'2d3033');
      box(0,y,back+5,242,8,11,'2d3033');
    }
    for(let i=-7;i<=7;i++) box(i*15,top-4,0,12,5,depth-12,'262729');
    box(0,bottom+4,0,231,4,depth-11,'242527');
    for(const y of [top-149,top-204]) box(0,y,0,226,5,depth-18,'303234');

    // Recessed tinted side panels and rear transverse rails.
    for(const sign of [-1,1]){
      const x=sign*125;
      const low=bottom+11, high=top-11;
      face([[x,low,back+10],[x,low,front-10],[x,high,front-10],[x,high,back+10]],
        [sign,0,0],'747b81',true);
      for(const y of [low,high]) box(sign*123,y,0,4,5,depth-16,'383a3e');
    }
    for(const y of [top-148,top-203]){
      box(0,y,back+6,225,9,9,'292c2f');
      for(const x of [-105,105]) box(x,y,back+1,4,4,2,'8997a1');
    }

    part='display';
    const screen=top-48;
    box(0,screen,front-9,231,77,18,'26292c');
    panel(0,screen,front+0.15,204,64,'0b1821');
    panel(0,screen,front+0.4,191,54,'17384c');
    panel(-59,screen+15,front+0.7,55,4,'90c9e1');
    for(let i=-1;i<=1;i++) {
      panel(i*56,screen-4,front+0.7,48,20,'285167');
      panel(i*56,screen+1,front+0.9,32,2,'9cd5dd');
    }
    for(const x of [-110,110]) circle(x,screen,front+0.35,2.6,'a2aeb5');

    part='panel';
    const patch=top-102;
    box(0,patch,front-12,227,20,24,'2a2c2e');
    ports(patch,front+0.5,12,16);
    ports(patch,front-24.5,12,16,0,-1);

    part='switch';
    const net=top-134;
    const switchCenter=-23;
    box(switchCenter,net,front-39,157,25,72,'323437');
    ports(net-1,front-2.5,8,16,switchCenter);
    for(let i=0;i<8;i++) panel(switchCenter+(i-3.5)*16,net+8,front-2.45,2.4,2,'8bde8c');
    panel(-73,net,front-75.5,8,8,'121820',-1);

    part='cables';
    for(let wire=0;wire<5;wire++) {
      const x=-88+16*wire, active=wire<2, z=front+2;
      const endY=active?net-1:patch-15;
      box(x,patch,z,8,7,6,'d2d8d8');
      box(x+6,endY,z-(active?2:0),8,7,6,'d2d8d8');
      const points=Array.from({length:19},(_,i)=>{
        const t=i/18, loop=Math.sin(Math.PI*t);
        return [x+6*t-7*Math.sin(t*2*Math.PI),patch+(endY-patch)*t-17*loop,z+(13+wire)*loop];
      });
      surfaces.push({wire:points,part,color:'f4efe5'});
    }

    part='dell';
    const compute=top-183;
    box(-40,compute,front-91,139,38,164,'242527');
    panel(-67,compute,front-8.7,73,29,'1a2026');
    for(let j=-8;j<=8;j+=4) panel(-67,compute+j,front-8.4,67,1,'51595f');
    circle(20,compute+7,front-8.5,3.3,'d0dddd');
    panel(16,compute-6,front-8.5,13,5,'3c78ad');
    panel(0,compute-6,front-8.5,10,4,'222a31');
    ports(compute,front-173.5,5,15,-37,-1);
    panel(21,compute,front-173.5,9,6,'101419',-1);

    part='pi';
    box(72,compute-7,front-55,70,24,74,'292a2c');
    panel(72,compute-7,front-17.7,57,14,'1d2220');
    for(const x of [52,66,80,94]) panel(x,compute-7,front-17.4,10,8,'8c9eaa');
    ports(compute-7,front-92.5,3,13,72,-1);

    if (!large) {
      part='blank';
      box(0,top-255,front-8,229,49,10,'242628');
      for(let y=-16;y<=16;y+=8) for(let x=-98;x<=98;x+=14) circle(x,top-255+y,front-2.7,1.8,'11171c');
    }

    part='power';
    const power=large?top-253:bottom+25;
    box(0,power,front-32,229,35,59,'282a2d');
    for(const x of [-66,-22,22,66]) {
      circle(x,power,front-2.35,13,'151b21');
      circle(x-4,power,front-2.2,1.75,'87949b');
      circle(x+4,power,front-2.2,1.75,'87949b');
    }
    panel(101,power,front-2.3,8,13,'b94c49');
    box(87,power,front-62,13,11,5,'272d32');
    surfaces.push({part, color:[76,84,93], wire:[
      [87,power,front-65],[92,power,front-75],[103,power-8,back+13],
      [104,bottom+15,back+12],[109,bottom+10,back-7]
    ]});

    part='cables';
    // Rear Ethernet runs are illustrative and sit inside the rear rails.
    for(let run=0;run<2;run++){
      const x=-55+run*86, startZ=front-26, routeZ=back+16+run*6;
      const terminalZ=run?front-93:front-174;
      const terminalY=compute-(run?7:0);
      surfaces.push({part,wire:[
        [x,patch,startZ],[x,patch-8,startZ-9],[x,patch-22,routeZ+10],
        [x,terminalY+12,routeZ],[x,terminalY,routeZ+9],[x,terminalY,terminalZ]
      ]});
    }

    if (large) {
      part='rack';
      box(0,bottom+34,0,224,5,depth-22,'303236');
      part='icy';
      const bay=bottom+109;
      box(0,bay,front-100,155,145,177,'25272a');
      for(const x of [-38,38]) {
        part=x<0?'hdd':'icy';
        panel(x,bay,front-11.25,66,129,x<0&&hdd?'36383b':'1b1c1e');
        for(let i=-4;i<=4;i++) panel(x,bay-i*11,front-10.95,56,2,'151b21');
        circle(x,bay-51,front-10.7,2.4,x<0&&hdd?'82dfa8':'69727a');
      }
      part='icy';
      for(let i=-3;i<=3;i++) panel(i*12,bay+30,front-189,4,48,'171d23',-1);
      panel(47,bay-53,front-189,14,7,'92a4b1',-1);
      surfaces.push({part, color:[87,98,109], wire:[
        [47,bay-53,front-191],[50,bay-55,front-203],[71,bay-42,back+15],
        [87,compute-23,back+18],[52,compute-8,back+31],[23,compute,front-174]
      ]});
    }
    return { surfaces, size:Math.hypot(255,height,depth) };
  }

  function draw() {
    pending=false;
    if(!scene||!canvas.clientWidth||!canvas.clientHeight) return;
    const density=Math.min(window.devicePixelRatio||1,1.5,840/canvas.clientWidth,720/canvas.clientHeight);
    const width=Math.round(canvas.clientWidth*density), height=Math.round(canvas.clientHeight*density);
    if(!frame||canvas.width!==width||canvas.height!==height){
      canvas.width=width;
      canvas.height=height;
      frame=ctx.createImageData(width,height);
      depthBuffer=new Float32Array(width*height);
      pickBuffer=new Uint8Array(width*height);
    }
    frame.data.fill(0);
    depthBuffer.fill(-Infinity);
    pickBuffer.fill(0);
    const a=yaw*Math.PI/180, b=pitch*Math.PI/180;
    const cy=Math.cos(a), sy=Math.sin(a), cp=Math.cos(b), sp=Math.sin(b);
    const camera=[sy*cp,sp,cy*cp];
    const scale=Math.min(width,height)*0.9*zoom/scene.size;
    const accent=rgb(getComputedStyle(canvas).getPropertyValue('--model-accent').trim()||'#91d9ef');

    function project([x,y,z]){
      const horizontal=x*cy-z*sy;
      const depth=x*sy+z*cy;
      return [width/2+horizontal*scale,height/2-(y*cp-depth*sp)*scale,y*sp+depth*cp];
    }

    function pixel(x,y,z,color,pick,glass=false){
      const index=y*width+x;
      if(z<depthBuffer[index]) return;
      const offset=index*4;
      if(glass){
        const under=frame.data[offset+3]/255;
        const opacity=0.22+under*0.78;
        for(let c=0;c<3;c++) frame.data[offset+c]=(color[c]*0.22+frame.data[offset+c]*under*0.78)/opacity;
        frame.data[offset+3]=opacity*255;
      } else {
        depthBuffer[index]=z;
        pickBuffer[index]=pick;
        frame.data[offset]=color[0];
        frame.data[offset+1]=color[1];
        frame.data[offset+2]=color[2];
        frame.data[offset+3]=255;
      }
    }

    function triangle(a,b,c,color,pick,glass){
      const abx=b[0]-a[0], aby=b[1]-a[1], acx=c[0]-a[0], acy=c[1]-a[1];
      const area=abx*acy-aby*acx;
      if(Math.abs(area)<0.0001) return;
      const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
      const right=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
      const bottom=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++){
        const dx=x+0.5-a[0], dy=y+0.5-a[1];
        const u=(dx*acy-dy*acx)/area, v=(abx*dy-aby*dx)/area;
        if(u>=0&&v>=0&&u+v<=1) pixel(x,y,a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),color,pick,glass);
      }
    }

    function cable(points,color,pick){
      const radius=Math.max(0.85,1.85*scale);
      for(let i=1;i<points.length;i++){
        const a=points[i-1], b=points[i];
        const dx=b[0]-a[0],dy=b[1]-a[1], lengthSquared=dx*dx+dy*dy;
        const left=Math.max(0,Math.floor(Math.min(a[0],b[0])-radius));
        const right=Math.min(width-1,Math.ceil(Math.max(a[0],b[0])+radius));
        const top=Math.max(0,Math.floor(Math.min(a[1],b[1])-radius));
        const bottom=Math.min(height-1,Math.ceil(Math.max(a[1],b[1])+radius));
        for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++){
          const t=lengthSquared?Math.max(0,Math.min(1,((x+0.5-a[0])*dx+(y+0.5-a[1])*dy)/lengthSquared)):0;
          const dist=(x+0.5-a[0]-t*dx)**2+(y+0.5-a[1]-t*dy)**2;
          if(dist<=radius*radius) pixel(x,y,a[2]+t*(b[2]-a[2])+Math.sqrt(radius*radius-dist)/scale,color,pick);
        }
      }
    }

    // Opaque geometry writes depth. Tinted side panels are drawn over it only where visible.
    const glass=[];
    for(const mesh of scene.surfaces){
      const pick=pickParts.indexOf(mesh.part);
      const hi=selected===mesh.part||(selected==='icy'&&mesh.part==='hdd');
      if(mesh.wire){
        cable(mesh.wire.map(project),hi?accent:mesh.color??[244,239,229],pick);
        continue;
      }
      if(mesh.normal.reduce((dot,component,i)=>dot+component*camera[i],0)<=0.0001) continue;
      const points=mesh.points.map(project);
      // Keep the matte black cabinet visible even when its whole frame is selected.
      const tint=mesh.part==='rack'?0.09:0.37;
      const color=hi?mesh.color.map((c,i)=>c*(1-tint)+accent[i]*tint):mesh.color;
      if(mesh.glass) glass.push({points,color});
      else for(let i=1;i<points.length-1;i++) triangle(points[0],points[i],points[i+1],color,pick,false);
    }
    for(const {points,color} of glass){
      for(let i=1;i<points.length-1;i++) triangle(points[0],points[i],points[i+1],color,0,true);
    }
    ctx.putImageData(frame,0,0);
  }

  function redraw() {
    if(pending) return;
    pending=true;
    requestAnimationFrame(draw);
  }

  function rotate(dx,dy) {
    yaw=((yaw+dx)%360+360)%360;
    pitch=Math.max(-90,Math.min(90,pitch+dy));
    viewSelect.value='custom';
    redraw();
  }

  function pickAt(event) {
    if(!pickBuffer||pending) return;
    const rect=canvas.getBoundingClientRect();
    const x=Math.floor((event.clientX-rect.left)*canvas.width/rect.width);
    const y=Math.floor((event.clientY-rect.top)*canvas.height/rect.height);
    if(x<0||x>=canvas.width||y<0||y>=canvas.height) return;
    return pickParts[pickBuffer[y*canvas.width+x]];
  }

  viewSelect.addEventListener('change',()=>{
    if (!views[viewSelect.value]) return;
    [yaw,pitch]=views[viewSelect.value];
    redraw();
  });
  canvas.addEventListener('wheel',e=>{
    if(!e.deltaY||e.ctrlKey) return;
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
    onZoom(zoom*100*Math.exp(-delta*0.0016));
  },{passive:false});

  function fingerDistance() {
    const [first,second]=touches.values();
    return Math.hypot(first.clientX-second.clientX,first.clientY-second.clientY);
  }

  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0) return;
    if(e.pointerType==='touch'){
      if(touches.size>=2) return;
      touches.set(e.pointerId,e);
      canvas.setPointerCapture(e.pointerId);
      if(touches.size===2){
        drag=undefined;
        pinch={distance:Math.max(1,fingerDistance()),zoom};
        return;
      }
    } else if(!e.isPrimary||touches.size) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    if(e.pointerType!=='touch') canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(touches.has(e.pointerId)){
      touches.set(e.pointerId,e);
      if(pinch){
        if(touches.size===2) onZoom(pinch.zoom*100*fingerDistance()/pinch.distance);
        return;
      }
    }
    if(!drag){
      if(e.pointerType==='mouse') canvas.classList.toggle('hl-pickable',Boolean(pickAt(e)));
      return;
    }
    if(drag.id!==e.pointerId) return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
    drag.moved=true;
    rotate((drag.x-e.clientX)*0.62,(e.clientY-drag.y)*0.62);
    drag.x=e.clientX;
    drag.y=e.clientY;
  });
  function clearPointer(e) {
    touches.delete(e.pointerId);
    if(!touches.size) pinch=undefined;
    if(drag?.id===e.pointerId) drag=undefined;
  }

  canvas.addEventListener('pointerup',e=>{
    const part=drag?.id===e.pointerId&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6 ? pickAt(e) : null;
    clearPointer(e);
    if(part) onSelect(part);
  });
  canvas.addEventListener('pointercancel',clearPointer);
  canvas.addEventListener('lostpointercapture',clearPointer);
  canvas.addEventListener('keydown',e=>{
    const offsets={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,8],ArrowDown:[0,-8]};
    if(!offsets[e.key]) return;
    e.preventDefault();
    rotate(...offsets[e.key]);
  });
  new ResizeObserver(redraw).observe(canvas);

  return {
    setZoom(value) {
      zoom=value;
      redraw();
    },
    update(rack,id,hdd) {
      if(rack!==currentRack||hdd!==currentHdd){
        scene=build(rack,hdd);
        currentRack=rack;
        currentHdd=hdd;
      }
      selected=id==='t1'||id==='t2'?'rack':id;
      redraw();
    }
  };
}
