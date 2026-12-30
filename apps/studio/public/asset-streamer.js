/* global window */
import { assertApprovedGlbAsset } from "./asset-contracts.ts";
import { SceneLoader } from "@babylonjs/core/Loading/sceneLoader.js";
import "@babylonjs/loaders/glTF/index.js";
const SAFE_ASSET_ID = /^[a-z0-9][a-z0-9-]{1,79}$/;
export function createAssetStreamer(scene, manifestUrl = "./data/asset-catalog.json") {
  let manifestPromise;
  const loaded = new Map();
  async function readManifest() {
    if (!manifestPromise) manifestPromise = fetch(manifestUrl, { cache: "no-cache" }).then((response) => {
      if (!response.ok) throw new Error("Asset catalog unavailable: " + response.status);
      return response.json();
    }).then((catalog) => {
      if (!catalog || catalog.schema_version !== "1.0.0" || !Array.isArray(catalog.assets)) {
        throw new Error("Asset catalog has an unsupported schema.");
      }
      return catalog;
    });
    return manifestPromise;
  }
  async function load(assetId) {
    if (!SAFE_ASSET_ID.test(assetId)) throw new Error("Invalid asset identifier.");
    if (loaded.has(assetId)) return loaded.get(assetId);
    const catalog = await readManifest();
    const asset = catalog.assets.find((item) => item.asset_id === assetId);
    if (!asset) throw new Error("Asset is not registered: " + assetId);
    assertApprovedGlbAsset(asset);
    const base = new URL("./", window.location.href);
    const target = new URL(asset.path, base);
    if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname)) throw new Error("Asset path escaped Studio.");
    const container = await SceneLoader.LoadAssetContainerAsync(
      target.href.substring(0, target.href.lastIndexOf("/") + 1),
      target.href.substring(target.href.lastIndexOf("/") + 1), scene,
    );
    container.addAllToScene();
    loaded.set(assetId, container);
    return container;
  }
  function unload(assetId) {
    const container = loaded.get(assetId);
    if (!container) return false;
    container.removeAllFromScene();
    container.dispose();
    loaded.delete(assetId);
    return true;
  }
  function dispose() { for (const assetId of loaded.keys()) unload(assetId); }
  return { load, unload, dispose, readManifest };
}
