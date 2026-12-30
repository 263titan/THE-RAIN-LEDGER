export interface WorldAsset {
  asset_id: string;
  asset_type: string;
  format: string;
  path: string;
  production_status: string;
  licence: {
    name: string;
    evidence: string;
    permitted_uses: string[];
  };
}

export function isSafeStudioPath(path: string): boolean {
  return path.length > 0
    && !path.startsWith("/")
    && !path.includes("\\")
    && !path.split("/").includes("..")
    && !/^[a-z]+:/i.test(path);
}

export function assertApprovedGlbAsset(asset: unknown): asserts asset is WorldAsset {
  if (!asset || typeof asset !== "object") {
    throw new Error("Asset manifest entry must be an object.");
  }
  const candidate = asset as Partial<WorldAsset>;
  if (candidate.production_status !== "approved_for_production") {
    throw new Error("Asset is not licensed and approved for production.");
  }
  if (candidate.format !== "glb" || typeof candidate.path !== "string"
      || !isSafeStudioPath(candidate.path)) {
    throw new Error("Only safe relative GLB paths are supported.");
  }
  if (!candidate.licence?.name || !candidate.licence?.evidence) {
    throw new Error("Production asset is missing licence evidence.");
  }
}
