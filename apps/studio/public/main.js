/* global window, document, performance, requestAnimationFrame, crypto, EventSource */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const LOCAL_HOST = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const API_BASE = (window.RAIN_LEDGER_API || (LOCAL_HOST ? "http://127.0.0.1:8787" : "")).replace(/\/$/, "");
const locations = [
  { id: "floodplain", name: "THE FLOODPLAIN", short: "Lowland / water route", description: "A lowland crossed by old water routes and newer boundaries.", position: [-4, 0.3, 1], color: 0x9b8060, size: 1.05 },
  { id: "archive", name: "THE ARCHIVE", short: "Records / memory", description: "A guarded record room where the past is catalogued, not settled.", position: [0.2, 0.45, -1.5], color: 0x9d9a7a, size: 0.82 },
  { id: "ridge", name: "THE RIDGE", short: "High ground / signal", description: "A high point overlooking the valley and the routes below.", position: [3.8, 1.3, -0.5], color: 0x7e9a8d, size: 0.95 },
];
const demoEvents = [
  { event_id: "demo-001", title: "The signal returns", description: "A signal appears in the rain ledger once more.", event_type: "signal", occurred_at: "2038-03-12T08:00:00Z", location_id: "ridge", canon_status: "non_canon", character_ids: [], scene_id: null },
  { event_id: "demo-002", title: "A page out of place", description: "A page is found where the record says none should remain.", event_type: "discovery", occurred_at: "2038-03-13T10:30:00Z", location_id: "archive", canon_status: "non_canon", character_ids: [], scene_id: "S01E01" },
  { event_id: "demo-003", title: "Water changes course", description: "The floodplain reveals a route that the maps no longer show.", event_type: "world", occurred_at: "2038-03-14T06:15:00Z", location_id: "floodplain", canon_status: "non_canon", character_ids: [], scene_id: "S01E02" },
];
let events = [...demoEvents];
let selectedLocation = locations[0];
let showLabels = true;
let scene, camera, renderer, controls, worldGroup, raycaster, pointer;
const markerMeshes = new Map();
const canvasHost = document.querySelector("#world-canvas");
const $ = (selector) => document.querySelector(selector);

function toast(message) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.add("show");
  window.setTimeout(() => node.classList.remove("show"), 2600);
}
function makeLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const context = canvas.getContext("2d");
  context.fillStyle = "#e8e6df";
  context.font = "500 28px monospace";
  context.fillText(text, 10, 56);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(3.1, 0.58, 1);
  return sprite;
}
function addTerrain() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 18, 64, 48), new THREE.MeshStandardMaterial({ color: 0x293c39, roughness: 0.96, metalness: 0.02 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  worldGroup.add(ground);
  const positions = ground.geometry.attributes.position;
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const z = positions.getY(i);
    positions.setZ(i, Math.sin(x * 0.55) * 0.12 + Math.cos(z * 0.4) * 0.1);
  }
  ground.geometry.computeVertexNormals();

  const riverPoints = [];
  for (let i = 0; i <= 80; i += 1) {
    const x = -11 + i * 0.275;
    riverPoints.push(new THREE.Vector3(x, 0.02, Math.sin(x * 0.43) * 1.6 + Math.cos(x * 0.18) * 0.9 + 2.2));
  }
  const river = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPoints), 160, 0.16, 8, false), new THREE.MeshStandardMaterial({ color: 0x4d8282, roughness: 0.32, metalness: 0.25 }));
  worldGroup.add(river);

  const grid = new THREE.GridHelper(24, 36, 0x49605a, 0x354943);
  grid.position.y = -0.1;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  worldGroup.add(grid);

  const hillMaterial = new THREE.MeshStandardMaterial({ color: 0x40564b, roughness: 1 });
  [[-7, -2, 2.3], [-5, -4, 1.6], [6, -4, 2.8], [8, 1, 1.8], [0, 5, 2.2]].forEach(([x, z, size]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(size, size * 1.8, 7), hillMaterial);
    hill.position.set(x, size * 0.75 - 0.1, z);
    hill.rotation.y = x * 0.2;
    worldGroup.add(hill);
  });
}
function addLocations() {
  locations.forEach((location) => {
    const group = new THREE.Group();
    group.position.set(...location.position);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(location.size * 0.7, location.size, 0.32, 7), new THREE.MeshStandardMaterial({ color: 0x46534a, roughness: 0.82 }));
    base.position.y = 0.16;
    group.add(base);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(location.size * 0.42, 0), new THREE.MeshStandardMaterial({ color: location.color, emissive: location.color, emissiveIntensity: 0.24, roughness: 0.36, metalness: 0.2 }));
    beacon.position.y = location.size * 0.9;
    beacon.userData.locationId = location.id;
    group.add(beacon);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(location.size * 0.72, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: location.color, transparent: true, opacity: 0.62 }));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.38;
    group.add(halo);
    const label = makeLabel(location.name);
    label.position.y = location.size * 1.8;
    label.visible = showLabels;
    group.add(label);
    markerMeshes.set(location.id, { group, beacon, halo, label });
    worldGroup.add(group);
  });
}
function initWorld() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x101b20, 0.027);
  camera = new THREE.PerspectiveCamera(42, canvasHost.clientWidth / canvasHost.clientHeight, 0.1, 100);
  camera.position.set(10, 9, 13);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvasHost.clientWidth, canvasHost.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasHost.appendChild(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 5;
  controls.maxDistance = 28;
  worldGroup = new THREE.Group();
  scene.add(worldGroup);
  scene.add(new THREE.HemisphereLight(0xa9c6c0, 0x1b211c, 2.0));
  const keyLight = new THREE.DirectionalLight(0xe4c69a, 2.4);
  keyLight.position.set(-5, 12, 8);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x6e9c9a, 22, 22);
  rimLight.position.set(5, 5, -5);
  scene.add(rimLight);
  addTerrain();
  addLocations();
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  renderer.domElement.addEventListener("pointerdown", onWorldClick);
  window.addEventListener("resize", resizeWorld);
  animate();
}
function animate() {
  requestAnimationFrame(animate);
  const time = performance.now() * 0.001;
  markerMeshes.forEach(({ beacon, halo }, id) => {
    const selected = selectedLocation.id === id;
    beacon.position.y = locations.find((item) => item.id === id).size * 0.9 + Math.sin(time * 1.5 + id.length) * 0.06;
    halo.scale.setScalar(selected ? 1.18 + Math.sin(time * 2) * 0.04 : 1);
    halo.material.opacity = selected ? 0.95 : 0.42;
  });
  controls.update();
  renderer.render(scene, camera);
}
function resizeWorld() {
  if (!renderer) return;
  const width = canvasHost.clientWidth;
  const height = canvasHost.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
function onWorldClick(event) {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const targets = [...markerMeshes.values()].map((item) => item.beacon);
  const hit = raycaster.intersectObjects(targets)[0];
  if (!hit) return;
  const location = locations.find((item) => item.id === hit.object.userData.locationId);
  if (location) selectLocation(location.id);
}
function selectLocation(id) {
  const location = locations.find((item) => item.id === id);
  if (!location) return;
  selectedLocation = location;
  $("#world-title").textContent = location.name;
  $("#selected-name").textContent = location.name;
  $("#selected-description").textContent = location.description;
  document.querySelectorAll(".location-item").forEach((item) => item.classList.toggle("active", item.dataset.id === id));
  const marker = markerMeshes.get(id);
  if (marker) {
    controls.target.set(...location.position);
    $("#world-coordinates").textContent = "STORY COORDINATES / FICTIONALIZED";
  }
}
function renderLocations() {
  $("#location-count").textContent = String(locations.length).padStart(2, "0");
  $("#location-list").replaceChildren(...locations.map((location, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "location-item";
    button.dataset.id = location.id;
    button.innerHTML = `<span class="location-index">0${index + 1}</span><span><strong></strong><small></small></span>`;
    button.querySelector("strong").textContent = location.name;
    button.querySelector("small").textContent = location.short;
    button.addEventListener("click", () => selectLocation(location.id));
    return button;
  }));
  selectLocation(selectedLocation.id);
}
function renderEvents() {
  $("#event-count").textContent = String(events.length).padStart(2, "0");
  $("#stat-events").textContent = String(events.length).padStart(2, "0");
  $("#stat-characters").textContent = String(new Set(events.flatMap((event) => event.character_ids || [])).size).padStart(2, "0");
  $("#event-list").replaceChildren(...[...events].reverse().map((event) => {
    const item = document.createElement("article");
    item.className = "event-item";
    const meta = document.createElement("div");
    meta.className = "event-meta";
    const type = document.createElement("span");
    type.className = "event-tag";
    type.textContent = (event.canon_status || "proposed").toUpperCase();
    const date = document.createElement("span");
    date.textContent = event.occurred_at ? new Date(event.occurred_at).toLocaleDateString() : "UNDATED";
    meta.append(type, date);
    const title = document.createElement("strong");
    title.textContent = event.title;
    const description = document.createElement("p");
    description.textContent = event.description;
    item.append(meta, title, description);
    item.addEventListener("click", () => {
      if (event.location_id) selectLocation(event.location_id);
      $("#narration-output").textContent = event.description;
      $("#narration-source").textContent = `EVENT / ${event.event_id}`;
    });
    return item;
  }));
  $("#stat-revision").textContent = String(events.length).padStart(2, "0");
}
async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return response;
}
async function connectLiveWorld() {
  try {
    if (!API_BASE) return;
    const response = await request("/api/snapshot");
    const snapshot = await response.json();
    if (Array.isArray(snapshot.events) && snapshot.events.length) {
      events = snapshot.events;
      renderEvents();
    }
    $("#connection-label").textContent = "LIVE WORLD / CONNECTED";
    $(".live-dot").classList.add("connected");
    $("#narrator-mode").textContent = "API CONNECTED";
  } catch {
    $("#connection-label").textContent = "LOCAL WORLD / DEMO MODE";
  }
  if (!("EventSource" in window)) return;
  if (!API_BASE) return;
  const stream = new EventSource(`${API_BASE}/api/events`);
  stream.addEventListener("story-event", (message) => {
    try {
      const event = JSON.parse(message.data);
      if (!events.some((item) => item.event_id === event.event_id)) events.push(event);
      renderEvents();
      toast(`NEW EVENT · ${event.title}`);
    } catch {
      toast("A live event could not be read.");
    }
  });
  stream.onopen = () => {
    $("#connection-label").textContent = "LIVE WORLD / STREAMING";
    $(".live-dot").classList.add("connected");
  };
  stream.onerror = () => {
    $("#connection-label").textContent = "LOCAL WORLD / RECONNECTING";
    $(".live-dot").classList.remove("connected");
  };
}
async function askStoryteller() {
  const question = $("#story-question").value.trim();
  if (!question) {
    toast("Write a question first.");
    return;
  }
  const button = $("#ask-storyteller");
  button.disabled = true;
  button.firstChild.textContent = "LISTENING… ";
  try {
    const response = await request("/api/narrate", {
      method: "POST",
      body: JSON.stringify({
        event: {
          event_type: "question",
          title: question,
          description: question,
          location_id: selectedLocation.id,
          character_ids: [],
          canon_status: "proposed",
        },
        style: "cinematic",
      }),
    });
    const result = await response.json();
    $("#narration-output").textContent = result.narration;
    $("#narration-source").textContent = result.provider === "configured-model" ? "MODEL GENERATED / NOT CANON" : "GROUNDED FALLBACK / NOT CANON";
    $("#narrator-mode").textContent = result.provider ? "MODEL CONNECTED" : "GROUNDED MODE";
  } catch {
    $("#narration-output").textContent = `I can explore the supplied record for ${selectedLocation.name.toLowerCase()}, but the live storyteller API is not connected yet. The current world remains available in demo mode.`;
    $("#narration-source").textContent = "LOCAL DEMO / NO API CONNECTION";
  } finally {
    button.disabled = false;
    button.firstChild.textContent = "ASK THE STORYTELLER ";
  }
}
function createProposal(title, description) {
  const event = {
    event_id: `proposal-${crypto.randomUUID()}`,
    event_type: "alternate",
    title,
    description,
    occurred_at: new Date().toISOString(),
    location_id: selectedLocation.id,
    character_ids: [],
    canon_status: "proposed",
    scene_id: null,
  };
  events.push(event);
  renderEvents();
  if (API_BASE) {
    request("/api/events", { method: "POST", body: JSON.stringify(event) })
      .then(() => toast("Possibility saved as proposed."))
      .catch(() => toast("Saved locally. Live API is not connected."));
  } else {
    toast("Possibility saved locally — not canon.");
  }
}
$("#reset-camera").addEventListener("click", () => {
  camera.position.set(10, 9, 13);
  controls.target.set(0, 0, 0);
});
$("#zoom-in").addEventListener("click", () => { camera.position.multiplyScalar(0.86); });
$("#zoom-out").addEventListener("click", () => { camera.position.multiplyScalar(1.16); });
$("#toggle-labels").addEventListener("click", (event) => {
  showLabels = !showLabels;
  markerMeshes.forEach(({ label }) => { label.visible = showLabels; });
  event.currentTarget.textContent = showLabels ? "LABELS ON" : "LABELS OFF";
  event.currentTarget.setAttribute("aria-pressed", String(showLabels));
});
$("#ask-storyteller").addEventListener("click", askStoryteller);
$("#propose-event").addEventListener("click", () => $("#proposal-dialog").showModal());
$("#proposal-form").addEventListener("submit", (event) => {
  event.preventDefault();
  createProposal($("#proposal-title").value.trim(), $("#proposal-description").value.trim());
  $("#proposal-dialog").close();
  $("#proposal-form").reset();
});
initWorld();
renderLocations();
renderEvents();
connectLiveWorld();
