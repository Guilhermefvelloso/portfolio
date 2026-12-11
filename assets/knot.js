

const plate = document.querySelector(".plate");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const scheme = matchMedia("(prefers-color-scheme: dark)");

function buildKnot(THREE, canvas, context) {

  const renderer = new THREE.WebGLRenderer({canvas, context, alpha:true, antialias:true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 30);
  camera.position.set(0, .25, 7);
  camera.lookAt(0, 0, 0);

  // A repeating narrow rib follows the tube along its UV coordinates.
  const strip = document.createElement("canvas");
  strip.width = 64; strip.height = 8;
  const pen = strip.getContext("2d");
  pen.fillStyle = "#647fcb";
  pen.fillRect(0, 0, 64, 8);
  pen.fillStyle = "#cadbfa";
  pen.fillRect(0, 0, 3, 8);
  pen.fillStyle = "#455f9e";
  pen.fillRect(3, 0, 2, 8);
  const texture = new THREE.CanvasTexture(strip);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = 94;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const material = new THREE.MeshStandardMaterial({map:texture, bumpMap:texture, bumpScale:.012, roughness:.82, metalness:.035});
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(.99, .32, 224, 36, 2, 3), material);
  knot.rotation.set(.48, -.26, .68);
  knot.castShadow = knot.receiveShadow = true;
  scene.add(knot);
  scene.add(new THREE.HemisphereLight(0xf4f7ff, 0x51658e, 2.05));
  const key = new THREE.DirectionalLight(0xfff9f2, 2.25);
  key.position.set(-1.8, 6, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(512,512);
  Object.assign(key.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,far:15});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .025;
  scene.add(key);
  const edge = new THREE.DirectionalLight(0xc3d7ff, 1.8);
  edge.position.set(3, 1, -2);
  scene.add(edge);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16,16), new THREE.ShadowMaterial({opacity:.065}));
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -1.98;
  ground.receiveShadow = true;
  scene.add(ground);

  let visible = false, frame = 0, last = 0, lost = false;
  let phase = 0, pitch = knot.rotation.x, yaw = knot.rotation.y;
  let held, vx = 0, vy = 0, aimX = 0, aimY = 0;
  function requestDraw() {
    if (!frame && visible && !document.hidden && !lost) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || lost) { last = 0; return; }
    const dt = last ? Math.min(.05,(now-last)/1000) : 0;
    last = now;
    if (!reduced.matches) {
      phase += dt;
      if (!held) {
        yaw += (.16 + vx)*dt;
        pitch += vy*dt;
        vx *= Math.exp(-3*dt); vy *= Math.exp(-3*dt);
      }
      knot.rotation.y = THREE.MathUtils.damp(knot.rotation.y, yaw, 19, dt);
      knot.rotation.x = THREE.MathUtils.damp(knot.rotation.x, pitch, 19, dt);
      knot.position.y = Math.sin(phase * .98) * .055;
      knot.rotation.z = .68 + Math.sin(phase * .63) * .045;
      knot.scale.setScalar(THREE.MathUtils.damp(knot.scale.x, held ? 1.07 : 1, 8, dt));
      scene.rotation.y = THREE.MathUtils.damp(scene.rotation.y, aimX*.25, 6, dt);
      scene.rotation.x = THREE.MathUtils.damp(scene.rotation.x, aimY*.14, 6, dt);
      key.position.x = -1.8 + scene.rotation.y*9;
      key.position.y = 6 - scene.rotation.x*10;
    }
    renderer.render(scene,camera);
    plate.classList.add("has-knot");
    if (!reduced.matches) requestDraw();
  }
  function resize() {
    const {clientWidth:w,clientHeight:h} = plate;
    if (!w || !h) return;
    camera.aspect = w/h;
    camera.position.z = Math.max(6.7,7.25/camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 480 ? 1.35 : 1.65));
    renderer.setSize(w,h,false);
    requestDraw();
  }
  function palette() {
    const dark = (document.documentElement.dataset.theme || (scheme.matches?"dark":"light")) === "dark";
    material.color.set(dark ? 0xedf4ff : 0xd4e0ff);
    requestDraw();
  }
  new MutationObserver(palette).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  scheme.addEventListener("change",palette);
  new ResizeObserver(resize).observe(plate);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;requestDraw()}).observe(plate);
  document.addEventListener("visibilitychange",()=>{last=0;requestDraw()});
  reduced.addEventListener("change",()=>{vx=vy=aimX=aimY=0; knot.scale.setScalar(1); scene.rotation.set(0,0,0);requestDraw()});
  plate.addEventListener("pointerdown",e=>{
    if (reduced.matches || !e.isPrimary || e.button!==0) return;
    held={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}; vx=vy=0;
  });
  plate.addEventListener("pointermove",e=>{
    if (reduced.matches || !e.isPrimary) return;
    const r=plate.getBoundingClientRect();
    aimX=THREE.MathUtils.clamp((e.clientX-r.left)/r.width*2-1,-1,1);
    aimY=THREE.MathUtils.clamp((e.clientY-r.top)/r.height*2-1,-1,1);
    if (held?.id!==e.pointerId) return;
    const dx=(e.clientX-held.x)*5/r.width, dy=(e.clientY-held.y)*4/r.height;
    const seconds=Math.max(.012,(e.timeStamp-held.time)/1000);
    yaw+=dx; pitch+=dy;
    vx=THREE.MathUtils.lerp(vx, THREE.MathUtils.clamp(dx/seconds,-5,5), .55);
    vy=THREE.MathUtils.lerp(vy, THREE.MathUtils.clamp(dy/seconds,-5,5), .55);
    held={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
  });
  function release(){ if (held && performance.now()-held.time>120) vx=vy=0; held=null;aimX=aimY=0; }
  plate.addEventListener("lostpointercapture",release);
  plate.addEventListener("pointerleave",()=>{if(!held) aimX=aimY=0});
  canvas.addEventListener("webglcontextlost",()=>{lost=true;plate.classList.remove("has-knot")});
  canvas.addEventListener("webglcontextrestored",()=>{lost=false;requestDraw()});
  plate.append(canvas);
  palette();resize();
}
// Leave the existing image visible until the scene has painted its first frame.
let inView = false, queued = false, started = false;
function scheduleScene() {
  if (!inView || document.hidden || queued || started) return;
  queued = true;
  const initialize = async () => {
    queued = false;
    if (!inView || document.hidden || started) return;
    started = true;
    visibility.disconnect();
    document.removeEventListener("visibilitychange", scheduleScene);
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", {alpha:true, antialias:true, powerPreference:"low-power"});
      if (context) buildKnot(await import("./vendor/three.js"), canvas, context);
    } catch { plate.classList.remove("has-knot"); }
  };
  if ("requestIdleCallback" in window) requestIdleCallback(initialize,{timeout:650});
  else setTimeout(initialize,32);
}
const visibility = new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  scheduleScene();
});
// Give the hero text, local fonts and fallback image their first paint.
setTimeout(() => visibility.observe(plate), Math.max(0, 850 - performance.now()));
document.addEventListener("visibilitychange",scheduleScene);
