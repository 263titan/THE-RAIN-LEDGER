/* global window, document, crypto, EventSource */
import { locations } from "./world-data.js";
import { createWorldRenderer } from "./world-runtime.js";

const LOCAL_HOST = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const API_BASE = (window.RAIN_LEDGER_API || (LOCAL_HOST ? "http://127.0.0.1:8787" : "")).replace(/\/$/, "");
const demoEvents = [
  { event_id: "demo-001", title: "The signal returns", description: "A signal appears in the rain ledger once more.", event_type: "signal", occurred_at: "2038-03-12T08:00:00Z", location_id: "ridge", canon_status: "non_canon", character_ids: [], scene_id: null },
  { event_id: "demo-002", title: "A page out of place", description: "A page is found where the record says none should remain.", event_type: "discovery", occurred_at: "2038-03-13T10:30:00Z", location_id: "archive", canon_status: "non_canon", character_ids: [], scene_id: "S01E01" },
  { event_id: "demo-003", title: "Water changes course", description: "The floodplain reveals a route that the maps no longer show.", event_type: "world", occurred_at: "2038-03-14T06:15:00Z", location_id: "floodplain", canon_status: "non_canon", character_ids: [], scene_id: "S01E02" },
];
let events = [...demoEvents];
let selectedLocation = locations[0];
let showLabels = true;
let seasonMode = "dry";
let worldRenderer;
let timeOfDay = "day";
const canvasHost = document.querySelector("#world-canvas");
const $ = (selector) => document.querySelector(selector);

function toast(message) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.add("show");
  window.setTimeout(() => node.classList.remove("show"), 2600);
}
async function initWorld() {
  const canvas = document.createElement("canvas");
  canvas.id = "rain-ledger-world";
  canvas.setAttribute("aria-label", "Interactive first-person 3D Zimbabwe story world. Use WASD to walk and the mouse to look.");
  canvasHost.replaceChildren(canvas);
  worldRenderer = await createWorldRenderer(canvas, {
    onEngineReady: (engineName) => {
      $("#connection-label").textContent = "WORLD ENGINE / " + engineName;
      $(".live-dot").classList.add("connected");
    },
  });
  worldRenderer.selectLocation(selectedLocation);
  worldRenderer.setSeason(seasonMode);
  worldRenderer.setTimeOfDay(timeOfDay);
  worldRenderer.setLabels(showLabels);
}
function applyEnvironmentAtmosphere() {
  if (!worldRenderer) return;
  worldRenderer.setSeason(seasonMode);
  worldRenderer.setTimeOfDay(timeOfDay);
  $("#world-coordinates").textContent = selectedLocation.environmentLabel + " · " + seasonMode.toUpperCase() + " SEASON · " + timeOfDay.toUpperCase();
}
function selectLocation(id) {
  const location = locations.find((item) => item.id === id);
  if (!location) return;
  selectedLocation = location;
  $("#world-title").textContent = location.name;
  $("#selected-name").textContent = location.name;
  $("#selected-description").textContent = location.description;
  $("#world-coordinates").textContent = location.environmentLabel + " · STREET-LEVEL WORLD";
  worldRenderer?.selectLocation(location);
  applyEnvironmentAtmosphere();
  document.querySelectorAll(".location-item").forEach((item) => item.classList.toggle("active", item.dataset.id === id));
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
  worldRenderer?.reset();
});
$("#zoom-in").addEventListener("click", () => { worldRenderer?.zoom(0.86); });
$("#zoom-out").addEventListener("click", () => { worldRenderer?.zoom(1.16); });
$("#season-toggle").addEventListener("click", (event) => {
  seasonMode = seasonMode === "dry" ? "wet" : "dry";
  event.currentTarget.textContent = `SEASON: ${seasonMode.toUpperCase()}`;
  event.currentTarget.setAttribute("aria-pressed", String(seasonMode === "wet"));
  applyEnvironmentAtmosphere();
});
$("#time-toggle").addEventListener("click", (event) => {
  const cycle = ["day", "dusk", "night", "dawn"];
  timeOfDay = cycle[(cycle.indexOf(timeOfDay) + 1) % cycle.length];
  event.currentTarget.textContent = "TIME: " + timeOfDay.toUpperCase();
  applyEnvironmentAtmosphere();
});
$("#toggle-labels").addEventListener("click", (event) => {
  showLabels = !showLabels;
  worldRenderer?.setLabels(showLabels);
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
renderLocations();
renderEvents();
connectLiveWorld();
initWorld().catch((error) => {
  const detail = error instanceof Error ? error.message : String(error);
  console.error("World renderer initialization failed:", error);
  $("#connection-label").textContent = "WORLD ENGINE / STARTUP FAILED";
  $("#world-canvas").setAttribute("aria-label", "3D renderer unavailable. " + detail);
  toast("3D renderer failed: " + detail.slice(0, 150));
});
