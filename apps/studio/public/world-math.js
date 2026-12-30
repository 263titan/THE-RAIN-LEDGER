/* global WebAssembly */
const fallback = {
  terrainHeight(x, z, seed = 1) {
    const hash = (ix, iz) => {
      const value = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453;
      return (value - Math.floor(value)) * 2 - 1;
    };
    return hash(Math.floor(x * 0.025), Math.floor(z * 0.025)) * 1.6
      + Math.sin(x * 0.009) * 2.4 + Math.cos(z * 0.012) * 1.8;
  },
  distanceMeters(lat1, lon1, lat2, lon2) {
    const radians = Math.PI / 180;
    const dLat = (lat2 - lat1) * radians;
    const dLon = (lon2 - lon1) * radians;
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(lat1 * radians) * Math.cos(lat2 * radians) * Math.sin(dLon / 2) ** 2;
    return 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },
  tileIndex(coordinate, tileSize) { return Math.floor(coordinate / tileSize); },
  lodLevel(distance) { return distance < 80 ? 0 : distance < 220 ? 1 : distance < 600 ? 2 : 3; },
  localEastMeters(originLat, originLon, lat, lon) {
    const radians = Math.PI / 180;
    return (lon - originLon) * radians * Math.cos(originLat * radians) * 6371008.8;
  },
  localNorthMeters(originLat, _originLon, lat) {
    return (lat - originLat) * Math.PI / 180 * 6371008.8;
  },
};

export async function loadWorldMath() {
  try {
    const response = await fetch("./assets/world-math.wasm", { cache: "force-cache" });
    if (!response.ok) throw new Error("WASM unavailable: " + response.status);
    const bytes = await response.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes, {});
    const api = result.instance.exports;
    if (typeof api.terrain_height !== "function") throw new Error("WASM exports are incomplete");
    return {
      backend: "RUST / WEBASSEMBLY",
      terrainHeight: (x, z, seed = 1) => api.terrain_height(x, z, seed),
      distanceMeters: (a, b, c, d) => api.distance_meters(a, b, c, d),
      tileIndex: (coordinate, tileSize) => api.tile_index(coordinate, tileSize),
      lodLevel: (distance) => api.lod_level(distance),
      localEastMeters: (originLat, originLon, lat, lon) => api.local_east_meters(originLat, originLon, lat, lon),
      localNorthMeters: (originLat, originLon, lat) => api.local_north_meters(originLat, originLon, lat),
    };
  } catch {
    return { backend: "DETERMINISTIC JS FALLBACK", ...fallback };
  }
}
