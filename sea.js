import * as THREE from "https://unpkg.com/three@0.170.0/build/three.module.js";
import { Sky } from "https://unpkg.com/three@0.170.0/examples/jsm/objects/Sky.js";
import { Water } from "https://unpkg.com/three@0.170.0/examples/jsm/objects/Water.js";

const host = document.querySelector(".sea");
if (!host) throw new Error("missing sea");

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = window.matchMedia("(pointer: coarse)").matches;
const pixel = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(pixel);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.55;
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 1, 60000);
const sky = new Sky();
sky.scale.setScalar(20000);
sky.renderOrder = -1;
scene.add(sky);
const skyU = sky.material.uniforms;
const sun = new THREE.Vector3();
const look = new THREE.Vector3();
const day = new THREE.Color();
const night = new THREE.Color();

function setSky(name, value) {
  if (skyU[name]) skyU[name].value = value;
}

const normals = new THREE.TextureLoader().load("brand/waternormals.jpg", function (texture) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
});
const water = new Water(new THREE.PlaneGeometry(40000, 40000), {
  textureWidth: 1024,
  textureHeight: 1024,
  waterNormals: normals,
  sunDirection: new THREE.Vector3(),
  sunColor: 0xffffff,
  waterColor: 0x0a2a30,
  distortionScale: 3.4,
  fog: false
});
water.rotation.x = -Math.PI / 2;
scene.add(water);
const waterU = water.material.uniforms;
if (waterU.size) waterU.size.value = 1.6;

const mountainMat = new THREE.MeshBasicMaterial({ color: 0x06090c, depthTest: false });
function mountain(width, height, seed, x, z) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  for (let step = 0; step <= 90; step += 1) {
    const t = step / 90;
    const rise = height * Math.pow(Math.sin(Math.PI * t), 0.7) * (
      0.62 +
      0.22 * Math.sin(7.3 * t + seed) +
      0.1 * Math.sin(17.1 * t + 2.3 * seed) +
      0.06 * Math.sin(41 * t + 5 * seed)
    );
    shape.lineTo(-width / 2 + t * width, rise);
  }
  shape.lineTo(width / 2, 0);
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mountainMat);
  mesh.position.set(x, 0, z);
  mesh.renderOrder = 1;
  scene.add(mesh);
}
mountain(6200, 330, 1.3, -4300, -6400);
mountain(4600, 150, 4.1, 2300, -7600);
mountain(2600, 90, 2.2, -600, -8200);

const boatMat = new THREE.MeshBasicMaterial({ color: 0x050607, depthTest: false });
const boats = [];
function boat(x, z, scale, phase) {
  const group = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 12, 4, 10), boatMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(1, 1, 0.75);
  hull.position.y = 0.3;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.3, 1.9), boatMat);
  cabin.position.set(-0.6, 2, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 23, 6), boatMat);
  mast.position.set(1.2, 12.6, 0);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7.5, 5), boatMat);
  boom.rotation.z = Math.PI / 2 - 0.05;
  boom.position.set(-2.6, 3.9, 0);
  const rig = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(1.2, 24, 0), new THREE.Vector3(8.2, 1.3, 0),
      new THREE.Vector3(1.2, 24, 0), new THREE.Vector3(-7.4, 1.3, 0)
    ]),
    new THREE.LineBasicMaterial({ color: 0x050607, depthTest: false })
  );
  group.add(hull, cabin, mast, boom, rig);
  group.traverse(function (child) { child.renderOrder = 2; });
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  group.rotation.y = phase;
  scene.add(group);
  boats.push({ group: group, phase: phase });
}
boat(150, -330, 1.5, 0.5);
boat(-250, -560, 1.7, -0.9);
boat(330, -900, 2.1, 0.2);
boat(-70, -1500, 2.4, 1.2);

const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
if (!reduce && !coarse) {
  window.addEventListener("pointermove", function (event) {
    pointer.x = event.clientX / window.innerWidth * 2 - 1;
    pointer.y = event.clientY / window.innerHeight * 2 - 1;
  }, { passive: true });
}

let running = true;
const watch = new IntersectionObserver(function (entries) {
  running = entries.some(function (entry) { return entry.isIntersecting; });
});
document.querySelectorAll("[data-sea]").forEach(function (node) { watch.observe(node); });

function fit() {
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (!width || !height) return;
  renderer.setSize(width, height);
  const portrait = height > width;
  camera.fov = portrait ? 64 : 50;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
fit();
const observer = new ResizeObserver(fit);
observer.observe(host);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function smooth(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

let last = performance.now();
let time = 0;
let theme = document.documentElement.dataset.theme === "light" ? 1 : 0;

function frame(now) {
  requestAnimationFrame(frame);
  const delta = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!running || document.hidden) return;
  time += reduce ? 0 : delta;
  const height = window.innerHeight;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
  const down = clamp(window.scrollY / maxScroll, 0, 1);
  const unit = clamp(window.scrollY / height, 0, 1);
  const late = smooth(0.82, 1, down);
  const targetTheme = document.documentElement.dataset.theme === "light" ? 1 : 0;
  theme = lerp(theme, targetTheme, 1 - Math.exp(-2.2 * delta));
  const mid = smooth(0.12, 0.9, down);
  const elevation = lerp(1.35 - 1.3 * unit - 4.4 * mid, 6.5 + 4 * unit + 20 * mid, theme);
  const night = (1 - theme) * smooth(-0.4, -4, elevation);
  const portrait = window.innerHeight > window.innerWidth;
  const azimuth = lerp(portrait ? 171 : 162, portrait ? 174 : 170, theme);
  sun.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth));
  if (skyU.sunPosition) skyU.sunPosition.value.copy(sun);
  setSky("turbidity", lerp(lerp(13, 5, night), 3.2, theme));
  setSky("rayleigh", lerp(lerp(3.7, 2.4, night), 1.1, theme));
  setSky("mieCoefficient", lerp(0.0035, 0.004, theme));
  setSky("mieDirectionalG", 0.9);
  const lit = sun.clone();
  lit.y = Math.max(lit.y, 0.035);
  waterU.sunDirection.value.copy(lit.normalize());
  day.set(0xffa64d).lerp(nightColor(0x7f6a38), night);
  waterU.sunColor.value.copy(day.lerp(nightColor(0xfff4dc), theme)).multiplyScalar(lerp(1, 0.35, night));
  day.set(0x0b2c13).lerp(nightColor(0x02080d), night);
  waterU.waterColor.value.copy(day.lerp(nightColor(0x1b5b6b), theme));
  if (waterU.time) waterU.time.value = 0.55 * time;
  boats.forEach(function (boat) {
    boat.group.rotation.z = 0.035 * Math.sin(0.7 * time + 3 * boat.phase);
    boat.group.rotation.x = 0.02 * Math.sin(0.5 * time + boat.phase);
    boat.group.position.y = 0.35 * Math.sin(0.9 * time + 2 * boat.phase);
  });
  pointer.sx = lerp(pointer.sx, pointer.x, 1 - Math.exp(-2.5 * delta));
  pointer.sy = lerp(pointer.sy, pointer.y, 1 - Math.exp(-2.5 * delta));
  const bob = 0.35 * Math.sin(0.45 * time);
  const eye = lerp(lerp(8.5, 30, unit * unit), 7.5, late) + bob - 1.2 * pointer.sy;
  const pitch = lerp(lerp(portrait ? 7.5 : 6, 1.5, unit), portrait ? 15 : 12, late);
  camera.position.set(5 * pointer.sx, eye, 60);
  look.set(16 * pointer.sx, eye + 200 * Math.tan(THREE.MathUtils.degToRad(pitch)), -140);
  camera.lookAt(look);
  camera.rotation.z += -0.006 * pointer.sx;
  renderer.toneMappingExposure = lerp(lerp(0.2, 1, night), 0.3, theme);
  renderer.render(scene, camera);
  if (!host.dataset.ready) host.dataset.ready = "1";
}

function nightColor(hex) {
  return new THREE.Color(hex);
}

requestAnimationFrame(frame);
