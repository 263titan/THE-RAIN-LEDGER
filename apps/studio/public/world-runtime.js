/* global document, navigator, window */
import {
  Color3, DirectionalLight, Engine, HemisphericLight, MeshBuilder,
  PBRMaterial, PointLight, Scene, ShadowGenerator, StandardMaterial,
  Texture, TransformNode, UniversalCamera, Vector3,
} from "@babylonjs/core";
import { WebGPUEngine } from "@babylonjs/core/Engines/webgpuEngine.js";
import { loadWorldMath } from "./world-math.js";
import { createAssetStreamer } from "./asset-streamer.js";

const PROFILES = {
  "harare-cbd": { road: 18, floors: [5, 15], towers: 0.72, trees: 4, style: "capital" },
  "masvingo-cbd": { road: 15, floors: [2, 6], towers: 0.06, trees: 9, style: "regional" },
  "mutare-cbd": { road: 15, floors: [2, 7], towers: 0.1, trees: 12, style: "highlands" },
  gweru: { road: 16, floors: [2, 8], towers: 0.14, trees: 7, style: "midlands" },
  bulawayo: { road: 22, floors: [2, 9], towers: 0.16, trees: 15, style: "avenues" },
  chivhu: { road: 13, floors: [1, 4], towers: 0, trees: 5, style: "road-town" },
};
const TIMES = {
  dawn: [new Color3(0.38, 0.27, 0.25), new Color3(1, 0.55, 0.34), 0.85, 0.2],
  day: [new Color3(0.42, 0.58, 0.68), new Color3(1, 0.86, 0.68), 2.1, 0.02],
  dusk: [new Color3(0.3, 0.2, 0.29), new Color3(1, 0.4, 0.22), 0.65, 0.6],
  night: [new Color3(0.025, 0.04, 0.085), new Color3(0.2, 0.28, 0.45), 0.12, 1.4],
};
const randomFor = (seed) => {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function makeTexture(scene, kind, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  const random = randomFor(seed);
  const palette = {
    brick: ["#75432f", "#914f38", "#a76348", "#623728"],
    stone: ["#777165", "#938b7b", "#a59b89", "#5d5a52"],
    concrete: ["#777d79", "#91958f", "#696f6b", "#a3a49c"],
    plaster: ["#c2b69f", "#d7cbb5", "#aa9d87", "#e0d5c2"],
    asphalt: ["#24292a", "#303637", "#3b4140", "#1c2223"],
    roof: ["#303a39", "#47514f", "#59605c", "#343a39"],
    glass: ["#1c3542", "#2b4d5b", "#426574", "#172d39"],
  };
  const colors = palette[kind] || palette.concrete;
  context.fillStyle = colors[0];
  context.fillRect(0, 0, 512, 512);
  if (kind === "brick") {
    for (let row = 0; row < 16; row += 1) {
      const offset = row % 2 ? 0 : 42;
      for (let x = -84; x < 560; x += 84) {
        context.fillStyle = "#30231e";
        context.fillRect(x + offset, row * 32, 82, 30);
        context.fillStyle = colors[Math.floor(random() * colors.length)];
        context.fillRect(x + offset + 3, row * 32 + 3, 76, 24);
        context.fillStyle = "rgba(255,220,185,.13)";
        context.fillRect(x + offset + 5, row * 32 + 5, 70, 2);
      }
    }
  } else if (kind === "stone") {
    for (let y = 0; y < 512; y += 50) {
      let x = (Math.floor(y / 50) % 2) * -35;
      while (x < 512) {
        const width = 55 + random() * 90;
        context.fillStyle = "#393832";
        context.fillRect(x + 2, y + 2, width - 3, 45);
        context.fillStyle = colors[Math.floor(random() * colors.length)];
        context.fillRect(x + 5, y + 5, width - 9, 39);
        context.fillStyle = "rgba(255,255,255,.1)";
        context.fillRect(x + 8, y + 8, width - 16, 2);
        x += width;
      }
    }
  }
  for (let index = 0; index < 13000; index += 1) {
    const alpha = 0.025 + random() * 0.09;
    context.fillStyle = random() > 0.5 ? "rgba(255,255,255," + alpha + ")" : "rgba(0,0,0," + alpha + ")";
    const size = 1 + random() * (kind === "asphalt" ? 3 : 2);
    context.fillRect(random() * 512, random() * 512, size, size);
  }
  const map = new Texture(canvas, scene, false, false, Texture.TRILINEAR_SAMPLINGMODE);
  map.wrapU = Texture.WRAP_ADDRESSMODE;
  map.wrapV = Texture.WRAP_ADDRESSMODE;
  map.anisotropicFilteringLevel = 8;
  return map;
}

function material(scene, name, kind, color, roughness, metallic, seed) {
  const result = new PBRMaterial(name, scene);
  result.albedoColor = Color3.FromHexString(color);
  result.roughness = roughness;
  result.metallic = metallic;
  result.albedoTexture = makeTexture(scene, kind, seed);
  result.usePhysicalLightFalloff = true;
  return result;
}

function box(scene, root, shadows, name, size, position, mat, collision = false) {
  const mesh = MeshBuilder.CreateBox(name, { width: size[0], height: size[1], depth: size[2] }, scene);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.material = mat;
  mesh.parent = root;
  mesh.receiveShadows = true;
  if (collision) mesh.checkCollisions = true;
  if (shadows) shadows.addShadowCaster(mesh);
  return mesh;
}

function cylinder(scene, root, shadows, name, diameter, height, position, mat) {
  const mesh = MeshBuilder.CreateCylinder(name, { diameter, height, tessellation: 16 }, scene);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.material = mat;
  mesh.parent = root;
  mesh.receiveShadows = true;
  if (shadows) shadows.addShadowCaster(mesh);
  return mesh;
}

function createMaterials(scene, wet) {
  const glass = [
    material(scene, "blue-reflective-glass", "glass", "#315767", 0.16, 0.72, 41),
    material(scene, "smoked-window-glass", "glass", "#213c4b", 0.2, 0.68, 42),
    material(scene, "green-tinted-glass", "glass", "#476c70", 0.18, 0.65, 43),
  ];
  const lamp = new StandardMaterial("warm-emissive-lamp", scene);
  lamp.emissiveColor = new Color3(1, 0.72, 0.39);
  const leaves = ["#3c6246", "#55764e", "#6c8552"].map((color, index) => {
    const mat = new StandardMaterial("canopy-" + index, scene);
    mat.diffuseColor = Color3.FromHexString(color);
    mat.specularColor = new Color3(0.08, 0.1, 0.07);
    return mat;
  });
  return {
    brick: material(scene, "fired-clay-brick", "brick", "#9b654d", 0.94, 0.02, 12),
    stone: material(scene, "local-cut-stone", "stone", "#989080", 0.9, 0.02, 24),
    concrete: material(scene, "weathered-concrete", "concrete", "#a5aaa4", 0.88, 0.03, 31),
    plaster: material(scene, "lime-plaster", "plaster", "#d2c5ad", 0.92, 0, 42),
    asphalt: material(scene, "wet-road-asphalt", "asphalt", wet ? "#222a2b" : "#343a39", wet ? 0.28 : 0.92, 0.04, 56),
    roof: material(scene, "corrugated-metal-roof", "roof", "#49514f", 0.48, 0.5, 63),
    glass,
    metal: material(scene, "painted-metal", "concrete", "#515c5a", 0.36, 0.72, 81),
    rubber: material(scene, "tyre-rubber", "asphalt", "#151819", 0.98, 0, 89),
    sign: material(scene, "unbranded-shop-signage", "concrete", "#35494b", 0.56, 0.2, 91),
    awning: material(scene, "canvas-awning", "plaster", "#8d5f42", 0.9, 0, 97),
    wood: material(scene, "tree-bark", "stone", "#554438", 0.98, 0, 102),
    leaves,
    lamp,
  };
}

function addWindow(scene, root, shadows, mats, x, y, z, side, width, height, seed) {
  box(scene, root, shadows, "deep-window-reveal", [0.16, height + 0.22, width + 0.2], [x, y, z], mats.concrete);
  box(scene, root, shadows, "recessed-glazing", [0.06, height, width], [x + side * 0.1, y, z], mats.glass[seed % 3]);
  box(scene, root, shadows, "vertical-mullion", [0.08, height, 0.055], [x + side * 0.14, y, z], mats.metal);
  box(scene, root, shadows, "projecting-stone-sill", [0.3, 0.08, width + 0.26], [x + side * 0.1, y - height / 2 - 0.06, z], mats.stone);
}

function addShopfront(scene, root, shadows, mats, x, z, side, width) {
  const face = x + side * 0.2;
  box(scene, root, shadows, "recessed-retail-bay", [0.42, 3, width - 0.45], [face, 1.65, z], mats.concrete);
  box(scene, root, shadows, "full-height-shop-glass", [0.1, 2.3, width - 1], [face + side * 0.24, 1.65, z], mats.glass[1]);
  box(scene, root, shadows, "shop-entry-door", [0.15, 2.2, 0.9], [face + side * 0.33, 1.6, z + width * 0.31], mats.metal);
  box(scene, root, shadows, "unbranded-sign-panel", [0.34, 0.52, width - 0.25], [face + side * 0.12, 3.28, z], mats.sign);
  box(scene, root, shadows, "fabric-awning", [1.3, 0.12, width + 0.3], [x + side * 0.85, 3.0, z], mats.awning);
  for (const offset of [-1, 1]) {
    box(scene, root, shadows, "shopfront-metal-frame", [0.16, 2.5, 0.12], [face + side * 0.28, 1.65, z + offset * width * 0.36], mats.metal);
  }
}

function createBuilding(scene, root, shadows, mats, data, random) {
  const { x, z, width, depth, floors, side, style } = data;
  const floorHeight = style === "capital" ? 3.25 : 3.05;
  const height = floors * floorHeight;
  const facade = x + side * (width / 2 + 0.05);
  const wall = style === "capital" ? mats.concrete : style === "regional" ? mats.plaster : mats.brick;
  box(scene, root, shadows, "articulated-building-shell", [depth, height, width], [x, height / 2, z], wall, true);
  box(scene, root, shadows, "stone-street-plinth", [depth + 0.45, 0.42, width + 0.2], [x, 0.22, z], mats.stone);
  if (floors < 4) addShopfront(scene, root, shadows, mats, x, z - depth / 2 + 0.2, side, width);
  const bays = Math.max(2, Math.floor(width / 2.35));
  const bayWidth = (width - 1) / bays;
  for (let floor = 1; floor < floors; floor += 1) {
    const y = floor * floorHeight + floorHeight * 0.52;
    box(scene, root, shadows, "projecting-floor-slab", [0.22, 0.16, depth + 0.34], [facade + side * 0.06, floor * floorHeight, z], mats.stone);
    for (let bay = 0; bay < bays; bay += 1) {
      const windowZ = z - width / 2 + bayWidth * (bay + 0.5) + 0.5;
      addWindow(scene, root, shadows, mats, facade + side * 0.1, y, windowZ, side, bayWidth * 0.66, floorHeight * 0.58, floor + bay);
      if (style === "capital" && (floor + bay) % 3 === 0) {
        box(scene, root, shadows, "vertical-solar-fin", [0.16, floorHeight * 0.9, 0.12], [facade + side * 0.24, y, windowZ - bayWidth * 0.42], mats.metal);
      }
    }
    if (style === "avenues" || style === "highlands") {
      box(scene, root, shadows, "balcony-projection", [1.0, 0.12, width * 0.7], [facade + side * 0.8, floor * floorHeight + 0.3, z], mats.stone);
      box(scene, root, shadows, "balcony-glass-balustrade", [0.08, 0.76, width * 0.68], [facade + side * 1.18, floor * floorHeight + 0.72, z], mats.glass[0]);
    }
  }
  box(scene, root, shadows, "roof-parapet", [width + 0.3, 0.78, depth + 0.3], [x, height + 0.3, z], mats.stone);
  if (floors >= 5) {
    for (let unit = 0; unit < 3; unit += 1) {
      box(scene, root, shadows, "rooftop-mechanical-plant", [1.4, 1.2 + random(), 1.25], [x - depth * 0.28 + unit * depth * 0.27, height + 1.15, z - depth * 0.18], mats.metal);
    }
  } else {
    const left = box(scene, root, shadows, "pitched-roof-plane", [depth * 0.6, 0.2, width + 0.5], [x - depth * 0.22, height + 0.42, z], mats.roof);
    left.rotation.z = -0.34;
    const right = box(scene, root, shadows, "pitched-roof-plane", [width * 0.6, 0.2, depth + 0.5], [x + depth * 0.22, height + 0.42, z], mats.roof);
    right.rotation.z = 0.34;
    for (let column = -1; column <= 1; column += 1) {
      box(scene, root, shadows, "veranda-column", [0.18, 2.7, 0.18], [x + side * (depth / 2 + 0.75), 1.35, z + column * width * 0.28], mats.plaster);
    }
  }
}

function createVehicle(scene, root, shadows, mats, x, z, paintColor, direction) {
  const carRoot = new TransformNode("traffic-vehicle", scene);
  carRoot.parent = root;
  carRoot.position.set(x, 0, z);
  const paint = new PBRMaterial("automotive-clearcoat", scene);
  paint.albedoColor = Color3.FromHexString(paintColor);
  paint.metallic = 0.66;
  paint.roughness = 0.22;
  box(scene, carRoot, shadows, "vehicle-body", [2.05, 0.64, 4.3], [0, 0.75, 0], paint);
  box(scene, carRoot, shadows, "vehicle-cabin", [1.72, 0.8, 2.15], [0, 1.42, -0.12], mats.glass[1]);
  box(scene, carRoot, shadows, "vehicle-bonnet", [1.94, 0.22, 1.05], [0, 1, 1.45], paint);
  box(scene, carRoot, shadows, "front-windscreen", [1.58, 0.62, 0.08], [0, 1.46, 0.98], mats.glass[0]);
  box(scene, carRoot, shadows, "rear-windscreen", [1.55, 0.58, 0.08], [0, 1.46, -1.18], mats.glass[0]);
  for (const wheelZ of [-1.35, 1.35]) {
    for (const wheelX of [-0.98, 0.98]) {
      const wheel = cylinder(scene, carRoot, shadows, "rubber-wheel", 0.74, 0.26, [wheelX, 0.48, wheelZ], mats.rubber);
      wheel.rotation.z = Math.PI / 2;
    }
  }
  const headlamp = new StandardMaterial("vehicle-headlamp", scene);
  headlamp.emissiveColor = new Color3(0.95, 0.78, 0.42);
  box(scene, carRoot, shadows, "left-headlamp", [0.08, 0.2, 0.34], [-0.72, 0.82, 2.16], headlamp);
  box(scene, carRoot, shadows, "right-headlamp", [0.08, 0.2, 0.34], [0.72, 0.82, 2.16], headlamp);
  carRoot.metadata = { direction, traffic: true };
  return carRoot;
}

function buildCity(scene, root, shadows, location, wet) {
  const profile = PROFILES[location.id];
  const seed = location.id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const random = randomFor(seed);
  const mats = createMaterials(scene, wet);
  box(scene, root, shadows, "district-ground-collision-surface", [260, 0.32, 260], [0, -0.34, 0], mats.stone, true);
  box(scene, root, shadows, "asphalt-carriageway", [profile.road, 0.18, 190], [0, -0.1, 8], mats.asphalt, true);
  for (const side of [-1, 1]) {
    box(scene, root, shadows, "granite-kerb", [0.42, 0.32, 190], [side * (profile.road / 2 + 0.2), 0.04, 8], mats.stone);
    box(scene, root, shadows, "paved-footpath", [4.2, 0.16, 190], [side * (profile.road / 2 + 2.35), -0.02, 8], mats.stone);
    for (let z = -82; z <= 98; z += 12) {
      box(scene, root, shadows, "lane-dash", [0.14, 0.025, 4.6], [0, 0.01, z], mats.plaster);
    }
    for (let index = 0; index < 7; index += 1) {
      const width = 9 + random() * 5;
      const floors = Math.max(1, Math.round(profile.floors[0] + random() * (profile.floors[1] - profile.floors[0])));
      const depth = 12 + random() * 7;
      const x = side * (profile.road / 2 + 12 + random() * 5);
      const z = -54 + index * 23 + (random() - 0.5) * 5;
      const style = profile.towers > random() ? "capital" : profile.style === "avenues" || profile.style === "highlands" ? profile.style : "regional";
      createBuilding(scene, root, shadows, mats, { x, z, width, depth, floors, side: -side, style }, random);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = -65; z <= 85; z += 25) {
      const x = side * (profile.road / 2 + 3.2);
      cylinder(scene, root, shadows, "streetlight-column", 0.13, 7.8, [x, 3.9, z], mats.metal);
      box(scene, root, shadows, "streetlight-overhang", [1.3, 0.12, 0.14], [x - side * 0.5, 7.55, z], mats.metal);
      const lamp = new PointLight("streetlight-emitter", new Vector3(x - side, 7.3, z), scene);
      lamp.diffuse = new Color3(1, 0.72, 0.4);
      lamp.intensity = 0.08;
      lamp.range = 18;
      lamp.parent = root;
      lamp.metadata = { nightIntensity: 4.2 };
    }
  }
  for (let index = 0; index < profile.trees; index += 1) {
    const side = index % 2 ? 1 : -1;
    const x = side * (14 + random() * 7);
    const z = -62 + random() * 145;
    const height = 4.5 + random() * 4;
    cylinder(scene, root, shadows, "mature-tree-trunk", 0.48, height, [x, height / 2, z], mats.wood);
    for (let crown = 0; crown < 4; crown += 1) {
      const canopy = MeshBuilder.CreateSphere("layered-tree-canopy", { diameter: 3 + random() * 2, segments: 8 }, scene);
      canopy.position.set(x + (random() - 0.5) * 2, height + 1 + random() * 2, z + (random() - 0.5) * 2);
      canopy.material = mats.leaves[crown % mats.leaves.length];
      canopy.parent = root;
      shadows.addShadowCaster(canopy);
    }
  }
  const traffic = [];
  const colors = ["#7d3028", "#b5b7b1", "#313a40", "#d2c8ad", "#385e66", "#8b8b80"];
  for (let index = 0; index < 8; index += 1) {
    const direction = index % 2 ? 1 : -1;
    traffic.push(createVehicle(scene, root, shadows, mats, direction * profile.road * 0.24, -58 + index * 19, colors[index % colors.length], direction));
  }
  if (location.id === "mutare-cbd") {
    for (let ridge = 0; ridge < 8; ridge += 1) {
      const mountain = MeshBuilder.CreateSphere("eastern-highlands-ridge", { diameter: 1, segments: 14 }, scene);
      mountain.scaling.set(18 + ridge * 2, 10 + random() * 8, 8 + random() * 6);
      mountain.position.set(-85 + ridge * 26, 11 + random() * 4, 112 + random() * 16);
      mountain.material = mats.leaves[ridge % mats.leaves.length];
      mountain.parent = root;
    }
  }
  return { traffic, materials: mats };
}

function buildLandscape(scene, root, shadows, location, math) {
  const groundMat = new PBRMaterial("Zimbabwe-land-surface", scene);
  groundMat.albedoColor = new Color3(0.48, 0.38, 0.25);
  groundMat.roughness = 1;
  groundMat.albedoTexture = makeTexture(scene, "stone", 441);
  const ground = MeshBuilder.CreateGround("terrain-mesh", { width: 420, height: 420, subdivisions: 100, updatable: true }, scene);
  const positions = ground.getVerticesData("position");
  for (let index = 0; index < positions.length; index += 3) {
    positions[index + 1] = math.terrainHeight(positions[index], positions[index + 2], 37) * 0.38;
  }
  ground.updateVerticesData("position", positions);
  ground.createNormals(true);
  ground.material = groundMat;
  ground.parent = root;
  ground.checkCollisions = true;
  ground.receiveShadows = true;
  shadows.addShadowCaster(ground);
  const stone = material(scene, "granite-and-masonry", "stone", "#8c8270", 0.9, 0.02, 334);
  if (location.id === "great-zimbabwe") {
    for (let course = 0; course < 5; course += 1) {
      const radius = 16 - course * 0.5;
      for (let segment = 0; segment < 56; segment += 1) {
        const angle = segment / 56 * Math.PI * 2;
        const block = box(scene, root, shadows, "dry-stone-wall-course", [2.2, 0.9, 1.15],
          [Math.cos(angle) * radius, course * 0.9 + 0.45, Math.sin(angle) * radius], stone);
        block.rotation.y = -angle;
      }
    }
    cylinder(scene, root, shadows, "conical-tower-mass", 5.8, 9, [0, 4.5, 0], stone);
  } else if (location.id === "victoria-falls") {
    const basalt = material(scene, "basalt-gorge-rock", "stone", "#393d3a", 0.95, 0.02, 333);
    box(scene, root, shadows, "gorge-west-wall", [26, 18, 120], [-24, 4, 20], basalt);
    box(scene, root, shadows, "gorge-east-wall", [26, 18, 120], [24, 4, 20], basalt);
    const water = new PBRMaterial("Zambezi-water", scene);
    water.albedoColor = new Color3(0.12, 0.38, 0.43);
    water.metallic = 0.28;
    water.roughness = 0.12;
    const river = MeshBuilder.CreateGround("Zambezi-river", { width: 42, height: 150, subdivisions: 48 }, scene);
    river.position.set(0, 1.1, 20);
    river.material = water;
    river.parent = root;
  } else {
    const track = material(scene, "rural-earth-road", "asphalt", "#806a4a", 1, 0, 111);
    box(scene, root, shadows, "rural-track", [8, 0.1, 180], [0, 0, 0], track);
  }
}

export async function createWorldRenderer(canvas, callbacks = {}) {
  let engine;
  let renderCanvas = canvas;
  let engineName = "WEBGL 2";
  let webgpuError;

  if (navigator.gpu) {
    try {
      const webgpu = new WebGPUEngine(renderCanvas, {
        antialias: true,
        adaptToDeviceRatio: true,
      });
      await webgpu.initAsync();
      engine = webgpu;
      engineName = "WEBGPU";
    } catch (error) {
      webgpuError = error;
      console.warn("WebGPU unavailable; creating a fresh canvas for WebGL 2 fallback.", error);

      // A canvas can only own one graphics context type. WebGPUEngine may
      // already have acquired its WebGPU context before initAsync rejects,
      // making WebGL context creation on that same canvas impossible.
      // Replace it before asking Babylon for a WebGL 2 context.
      const fallbackCanvas = renderCanvas.cloneNode(false);
      renderCanvas.replaceWith(fallbackCanvas);
      renderCanvas = fallbackCanvas;
    }
  }

  if (!engine) {
    try {
      engine = new Engine(renderCanvas, true, {
        antialias: true,
        stencil: true,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      });
    } catch (error) {
      const webgpuMessage = webgpuError instanceof Error
        ? webgpuError.message
        : webgpuError ? String(webgpuError) : "not available";
      const webglMessage = error instanceof Error ? error.message : String(error);
      throw new Error(
        "3D graphics could not start. WebGPU: " + webgpuMessage
        + ". WebGL 2: " + webglMessage,
        { cause: error },
      );
    }
  }
  const scene = new Scene(engine);
  const assetStreamer = createAssetStreamer(scene);
  scene.collisionsEnabled = true;
  scene.gravity = new Vector3(0, -0.22, 0);
  scene.clearColor = new Color3(0.06, 0.09, 0.11).toColor4(1);
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.toneMappingType = 1;
  scene.imageProcessingConfiguration.exposure = 1.15;
  scene.imageProcessingConfiguration.contrast = 1.18;
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0018;
  const ambient = new HemisphericLight("sky-ambient", new Vector3(0, 1, 0), scene);
  ambient.intensity = 0.72;
  const sun = new DirectionalLight("sun-directional", new Vector3(-0.5, -1, 0.35), scene);
  sun.position = new Vector3(-65, 90, -30);
  sun.intensity = 2.1;
  const shadows = new ShadowGenerator(2048, sun);
  shadows.useBlurExponentialShadowMap = true;
  shadows.blurKernel = 24;
  shadows.setDarkness(0.28);
  const camera = new UniversalCamera("player-camera", new Vector3(0, 1.75, -48), scene);
  camera.setTarget(new Vector3(0, 1.7, 0));
  camera.attachControl(renderCanvas, true);
  camera.speed = 0.34;
  camera.angularSensibility = 3000;
  camera.inertia = 0.76;
  camera.keysUp = [87, 38];
  camera.keysDown = [83, 40];
  camera.keysLeft = [65, 37];
  camera.keysRight = [68, 39];
  camera.applyGravity = true;
  camera.checkCollisions = true;
  camera.ellipsoid = new Vector3(0.42, 0.9, 0.42);
  camera.ellipsoidOffset = new Vector3(0, -0.85, 0);
  camera.minZ = 0.12;
  camera.fov = 0.92;
  scene.activeCamera = camera;
  const math = await loadWorldMath();
  callbacks.onEngineReady?.(engineName + " · " + math.backend);
  const root = new TransformNode("active-world-root", scene);
  let selected = null;
  let season = "dry";
  let time = "day";
  let district = null;
  const resize = () => engine.resize();
  window.addEventListener("resize", resize);
  function updateLighting() {
    const state = TIMES[time];
    scene.clearColor = new Color3(state[0].r * (season === "wet" ? 0.88 : 1), state[0].g * (season === "wet" ? 0.94 : 1), state[0].b).toColor4(1);
    sun.diffuse = state[1];
    sun.intensity = state[2];
    ambient.intensity = time === "night" ? 0.12 : 0.72;
    scene.fogDensity = season === "wet" ? 0.004 : time === "night" ? 0.0028 : 0.0014;
    if (district) {
      district.materials.glass.forEach((mat) => {
        mat.emissiveColor = new Color3(0.1, 0.19, 0.24);
        mat.emissiveIntensity = state[3];
      });
      scene.lights.filter((light) => light.metadata?.nightIntensity).forEach((light) => {
        light.intensity = time === "night" ? light.metadata.nightIntensity : 0.08;
      });
    }
  }
  function clearWorld() {
    scene.lights.filter((light) => light.parent === root).forEach((light) => light.dispose());
    root.getChildren().forEach((node) => node.dispose(false, false));
    if (district) {
      const materials = Object.values(district.materials).flat();
      [...new Set(materials)].forEach((mat) => mat.dispose(true, true));
    }
    district = null;
  }
  function build(location) {
    clearWorld();
    selected = location;
    if (PROFILES[location.id]) district = buildCity(scene, root, shadows, location, season === "wet");
    else buildLandscape(scene, root, shadows, location, math);
    camera.position.set(0, 1.75, -48);
    camera.setTarget(new Vector3(0, 1.7, 0));
    updateLighting();
  }
  engine.runRenderLoop(() => {
    if (district) {
      district.traffic.forEach((car) => {
        car.position.z += car.metadata.direction * (time === "night" ? 0.012 : 0.026);
        if (car.position.z > 104) car.position.z = -86;
        if (car.position.z < -86) car.position.z = 104;
      });
    }
    scene.render();
  });
  return {
    selectLocation: build,
    setSeason(value) { season = value; if (selected && PROFILES[selected.id]) build(selected); updateLighting(); },
    setTimeOfDay(value) { time = TIMES[value] ? value : "day"; updateLighting(); },
    setLabels(value) {
      const visible = Boolean(value);
      [".world-label", ".world-coordinates"].forEach((selector) => {
        const element = document.querySelector(selector);
        if (element) element.style.opacity = visible ? "1" : "0";
      });
    },
    zoom(factor) { camera.fov = clamp(camera.fov * factor, 0.38, 1.3); },
    reset() { camera.position.set(0, 1.75, -48); camera.setTarget(new Vector3(0, 1.7, 0)); camera.fov = 0.92; },
    loadApprovedAsset: assetStreamer.load,
    unloadAsset: assetStreamer.unload,
    dispose() { assetStreamer.dispose(); window.removeEventListener("resize", resize); scene.dispose(); engine.dispose(); },
  };
}
