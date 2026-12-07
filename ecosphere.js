"use strict";

// -------------------- 1. WebGL 준비 --------------------
const canvas = document.getElementById("gl-canvas");
const gl = WebGLUtils.setupWebGL(canvas);
const program = initShaders(gl, "vertex-shader", "fragment-shader");
gl.useProgram(program);
gl.enable(gl.DEPTH_TEST);
gl.clearColor(0.03, 0.05, 0.09, 1);

const aPosition = gl.getAttribLocation(program, "aPosition");
const aNormal = gl.getAttribLocation(program, "aNormal");
const aColor = gl.getAttribLocation(program, "aColor");
const uMVP = gl.getUniformLocation(program, "uMVP");
const uPointSize = gl.getUniformLocation(program, "uPointSize");

// -------------------- 2. 기본 입체 만들기 --------------------
function emptyMesh() {
  return { positions: [], normals: [], colors: [] };
}

function triangle(mesh, a, b, c, color) {
  const ab = [b[0]-a[0], b[1]-a[1], b[2]-a[2]];
  const ac = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
  const n = [
    ab[1]*ac[2] - ab[2]*ac[1],
    ab[2]*ac[0] - ab[0]*ac[2],
    ab[0]*ac[1] - ab[1]*ac[0]
  ];
  const length = Math.hypot(...n) || 1;
  for (const p of [a, b, c]) {
    mesh.positions.push(...p);
    mesh.normals.push(n[0]/length, n[1]/length, n[2]/length);
    mesh.colors.push(...color);
  }
}

function box(mesh, x, y, z, width, height, depth, color) {
  const corners = [
    [-1,-1,-1], [1,-1,-1], [1,1,-1], [-1,1,-1],
    [-1,-1,1], [1,-1,1], [1,1,1], [-1,1,1]
  ].map(p => [x + p[0]*width/2, y + p[1]*height/2, z + p[2]*depth/2]);
  const faces = [
    [4,5,6,7], [1,0,3,2], [0,4,7,3],
    [5,1,2,6], [7,6,2,3], [0,1,5,4]
  ];
  for (const [a,b,c,d] of faces) {
    triangle(mesh, corners[a], corners[b], corners[c], color);
    triangle(mesh, corners[a], corners[c], corners[d], color);
  }
}

function pyramid(mesh, x, y, z, size, height, color) {
  const a=[x-size,y,z-size], b=[x+size,y,z-size];
  const c=[x+size,y,z+size], d=[x-size,y,z+size];
  const top=[x,y+height,z];
  triangle(mesh,a,b,top,color);
  triangle(mesh,b,c,top,color);
  triangle(mesh,c,d,top,color);
  triangle(mesh,d,a,top,color);
}

// -------------------- 3. 먹이 피라미드와 생물 --------------------
const LEVEL_Y = [0.2, 1.4, 2.6, 3.8];
const LEVEL_WIDTH = [7.2, 5.6, 4.1, 2.7];
const LEVEL_COLOR = [
  [0.15,0.29,0.18], [0.31,0.27,0.14],
  [0.13,0.28,0.31], [0.32,0.17,0.22]
];
const SPECIES_COLOR = [
  [0.26,0.75,0.30], [0.92,0.73,0.22],
  [0.24,0.75,0.72], [0.89,0.39,0.44]
];

function makePlatforms() {
  const mesh = emptyMesh();
  for (let i=0; i<4; i++) {
    box(mesh,0,LEVEL_Y[i],0,LEVEL_WIDTH[i],0.18,LEVEL_WIDTH[i],LEVEL_COLOR[i]);
  }
  return mesh;
}

function makeAnimals(counts) {
  const mesh = emptyMesh();
  const columns = [16,10,7,5];
  for (let level=0; level<4; level++) {
    const count = counts[level];
    const cols = columns[level];
    const rows = Math.ceil(MAXIMUM[level] / cols);
    const area = LEVEL_WIDTH[level] - 0.4;
    const floorY = LEVEL_Y[level] + 0.09;
    const color = SPECIES_COLOR[level];
    for (let j=0; j<count; j++) {
      const col = j % cols;
      const row = Math.floor(j / cols);
      const x = ((col+0.5)/cols-0.5)*area;
      const z = ((row+0.5)/rows-0.5)*area;

      if (level===0) { // 풀: 줄기 + 삼각형 잎
        box(mesh,x,floorY+0.06,z,0.035,0.12,0.035,[0.35,0.45,0.18]);
        pyramid(mesh,x,floorY+0.08,z,0.12,0.25,color);
      } else if (level===1) { // 메뚜기: 몸통 + 머리
        box(mesh,x,floorY+0.12,z,0.22,0.12,0.13,color);
        box(mesh,x+0.13,floorY+0.14,z,0.09,0.10,0.10,[0.95,0.85,0.40]);
      } else if (level===2) { // 개구리: 몸통 + 눈
        box(mesh,x,floorY+0.13,z,0.26,0.16,0.24,color);
        box(mesh,x-0.08,floorY+0.23,z+0.08,0.055,0.055,0.055,[0.92,0.95,0.95]);
        box(mesh,x+0.08,floorY+0.23,z+0.08,0.055,0.055,0.055,[0.92,0.95,0.95]);
      } else { // 뱀: 이어 붙인 세 몸통 조각
        for (let k=0; k<3; k++) {
          box(mesh,x-0.11+k*0.11,floorY+0.10,z+Math.sin(k)*0.05,
              0.13,0.12,0.13,color);
        }
      }
    }
  }
  return mesh;
}

// -------------------- 4. 정점 버퍼 --------------------
function makeBuffers() {
  return {
    position: gl.createBuffer(), normal: gl.createBuffer(),
    color: gl.createBuffer(), count: 0
  };
}

function upload(buffers, mesh) {
  const parts = [
    [buffers.position, mesh.positions],
    [buffers.normal, mesh.normals],
    [buffers.color, mesh.colors]
  ];
  for (const [buffer, values] of parts) {
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);
  }
  buffers.count = mesh.positions.length/3;
}

function draw(buffers, mode, size) {
  const attributes = [
    [buffers.position,aPosition], [buffers.normal,aNormal], [buffers.color,aColor]
  ];
  for (const [buffer, attribute] of attributes) {
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.vertexAttribPointer(attribute,3,gl.FLOAT,false,0,0);
    gl.enableVertexAttribArray(attribute);
  }
  gl.uniform1f(uPointSize,size);
  gl.drawArrays(mode,0,buffers.count);
}

const platformBuffers = makeBuffers();
const animalBuffers = makeBuffers();
const particleBuffers = makeBuffers();
upload(platformBuffers,makePlatforms());
let displayedCounts = [];

function updateAnimals() {
  const counts = getCounts();
  if (counts.every((count,i) => count===displayedCounts[i])) return;
  displayedCounts = counts.slice();
  upload(animalBuffers,makeAnimals(counts));
}

// -------------------- 5. 카메라 조작 --------------------
let cameraAngle = 0.55;
let cameraHeight = 0.30;
let cameraDistance = 12;
let dragging = false;
let lastX = 0, lastY = 0;

canvas.addEventListener("pointerdown",event => {
  dragging = true;
  lastX = event.clientX; lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove",event => {
  if (!dragging) return;
  cameraAngle += (event.clientX-lastX)*0.007;
  cameraHeight -= (event.clientY-lastY)*0.007;
  cameraHeight = Math.max(-0.25,Math.min(1.0,cameraHeight));
  lastX=event.clientX; lastY=event.clientY;
});
canvas.addEventListener("pointerup",() => dragging=false);
canvas.addEventListener("pointercancel",() => dragging=false);
canvas.addEventListener("wheel",event => {
  event.preventDefault();
  cameraDistance += event.deltaY*0.012;
  cameraDistance = Math.max(7,Math.min(22,cameraDistance));
},{passive:false});
document.getElementById("camera-reset").onclick = () => {
  cameraAngle=0.55; cameraHeight=0.30; cameraDistance=12;
};

function cameraMatrix() {
  const eye = vec3(
    Math.sin(cameraAngle)*Math.cos(cameraHeight)*cameraDistance,
    2 + Math.sin(cameraHeight)*cameraDistance,
    Math.cos(cameraAngle)*Math.cos(cameraHeight)*cameraDistance
  );
  const view = lookAt(eye,vec3(0,2,0),vec3(0,1,0));
  const projection = perspective(45,canvas.width/canvas.height,0.1,50);
  return flatten(mult(projection,view));
}

// -------------------- 6. 에너지 파티클 --------------------
function makeParticles(clock) {
  const mesh = emptyMesh();
  const energy = getEnergy();
  for (let level=0; level<3; level++) {
    if (energy[level+1]===0) continue;
    const x = LEVEL_WIDTH[level+1]/2 + 0.25;
    const bottom = LEVEL_Y[level] + 0.15;
    const top = LEVEL_Y[level+1] - 0.12;
    for (let j=0; j<10; j++) {
      const t = (j/10+clock*0.2)%1;
      mesh.positions.push(x,bottom+(top-bottom)*t,0.1);
      mesh.normals.push(0,1,0);
      mesh.colors.push(...SPECIES_COLOR[level]);
    }
  }
  return mesh;
}

// -------------------- 7. 개체 수 그래프 (Canvas 2D) --------------------
const chartCanvas = document.getElementById("chart");
const ctx = chartCanvas.getContext("2d");
const graphColors = ["#168429","#bd8500","#078eae","#d13c53"];

function drawChart() {
  const w=chartCanvas.width, h=chartCanvas.height;
  const left=52, right=w-20, top=15, bottom=h-30;
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle="#666";
  ctx.beginPath(); ctx.moveTo(left,top); ctx.lineTo(left,bottom);
  ctx.lineTo(right,bottom); ctx.stroke();
  ctx.font="13px sans-serif";
  for (let percent=0; percent<=100; percent+=25) {
    const y=bottom-(bottom-top)*percent/100;
    ctx.fillStyle="#333";
    ctx.fillText(percent+"%",10,y+4);
    ctx.strokeStyle="#ddd";
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
  }
  if (history.length===0) return;
  const first=history[0].time;
  const duration=Math.max(10,history[history.length-1].time-first);
  for (let level=0; level<4; level++) {
    ctx.beginPath();
    ctx.strokeStyle=graphColors[level];
    ctx.lineWidth=2;
    for (let j=0; j<history.length; j++) {
      const item=history[j];
      const x=left+(right-left)*(item.time-first)/duration;
      const y=bottom-(bottom-top)*(item.values[level]/MAXIMUM[level]);
      if (j===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.lineWidth=1;
  ctx.fillStyle="#333";
  ctx.fillText(first.toFixed(0)+"일",left,bottom+20);
  ctx.fillText((first+duration).toFixed(0)+"일",right-35,bottom+20);
}

// -------------------- 8. HTML 조작 --------------------
let running=false;
let speed=1;
const sliders=[];
for (let i=0; i<4; i++) {
  const slider=document.getElementById("slider-"+i);
  sliders.push(slider);
  slider.oninput = () => {
    setPopulation(i,Number(slider.value));
    updateUI();
  };
}

document.getElementById("start").onclick = () => running=true;
document.getElementById("pause").onclick = () => running=false;
document.getElementById("reset").onclick = () => {
  resetSimulation(); running=false; speed=1;
  document.getElementById("speed").value="1";
  updateUI();
};
document.getElementById("speed").onchange = event => speed=Number(event.target.value);
document.getElementById("low-producer").onclick = () => {
  setPopulation(0,30); running=true; updateUI();
};
document.getElementById("high-predator").onclick = () => {
  setPopulation(3,15); running=true; updateUI();
};

function updateUI() {
  const counts = getCounts();
  for (let i=0; i<4; i++) {
    document.getElementById("count-"+i).textContent=counts[i];
    sliders[i].value=counts[i];
  }
  const energy=getEnergy().map(n => n.toFixed(1));
  document.getElementById("energy").textContent =
    `생산자 ${energy[0]} → 1차 ${energy[1]} → 2차 ${energy[2]} → 3차 ${energy[3]} (상대 단위)`;
  document.getElementById("time").textContent=simTime.toFixed(1);
  document.getElementById("status").textContent=
    running ? "시뮬레이션 진행 중" : "일시 정지";
  document.getElementById("message").textContent=
    `3D 장면에 총 ${counts.reduce((a,b)=>a+b,0)}개 개체 표시`;
  updateAnimals();
  drawChart();
}

// -------------------- 9. 렌더링 반복 --------------------
let lastFrame=0;
let accumulator=0;
let visualTime=0;
let lastUI=0;

function render(time) {
  const dt=lastFrame ? Math.min((time-lastFrame)/1000,0.1) : 0;
  lastFrame=time;
  if (running) {
    visualTime+=dt*speed;
    accumulator+=dt*speed;
    let count=0;
    while (accumulator>=0.05 && count<20) {
      stepSimulation(0.05);
      accumulator-=0.05;
      count++;
    }
    if (time-lastUI>150) {updateUI();lastUI=time;}
  }

  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uMVP,false,cameraMatrix());
  draw(platformBuffers,gl.TRIANGLES,1);
  draw(animalBuffers,gl.TRIANGLES,1);
  upload(particleBuffers,makeParticles(visualTime));
  draw(particleBuffers,gl.POINTS,6);
  requestAnimationFrame(render);
}

updateUI();
requestAnimationFrame(render);
