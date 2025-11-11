export const ASSETS = [
  { key: "glb", path: "glb", label: "GLB" },
  { key: "obj", path: "obj", label: "OBJ" },
  { key: "urdf", path: "urdf", label: "URDF" },
  { key: "gaussian", path: "gaussian", label: "Gaussian (.ply)" },
  { key: "video", path: "video", label: "Video" },
] as const;

export type AssetDescriptor = (typeof ASSETS)[number];
export type AssetKey = AssetDescriptor["key"];

export const REQUIRED_ASSET_KEYS: ReadonlyArray<AssetKey> = ["glb", "obj"];

export interface GenerateOptions {
  nRetry: number;
  wantUrdf: boolean;
  seed: number;
  slatCfg: number;
  ssSteps: number;
  slatSteps: number;
}

export interface GenerateSettingsPayload extends GenerateOptions {
  phase: "all";
}

const MIME_BY_EXTENSION: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export function resolveApiBase(envValue: string | undefined | null): string {
  const trimmed = (envValue ?? "").trim();
  return trimmed.replace(/\/+$/, "");
}

export function getMimeType(filename: string | undefined | null): string {
  if (!filename) {
    return "application/octet-stream";
  }
  const lower = filename.toLowerCase();
  const entry = Object.entries(MIME_BY_EXTENSION).find(([ext]) =>
    lower.endsWith(ext)
  );
  return entry ? entry[1] : "application/octet-stream";
}

export function buildSettings(
  options: GenerateOptions
): GenerateSettingsPayload {
  return {
    phase: "all",
    nRetry: clampToInt(options.nRetry, 0),
    wantUrdf: Boolean(options.wantUrdf),
    seed: clampToInt(options.seed, 0),
    ssSteps: clampToInt(options.ssSteps, 0),
    slatSteps: clampToInt(options.slatSteps, 0),
    slatCfg: Number.isFinite(options.slatCfg) ? Number(options.slatCfg) : 3,
  };
}

function clampToInt(value: number, floor: number): number {
  if (!Number.isFinite(value)) {
    return floor;
  }
  return Math.max(floor, Math.trunc(value));
}

export function buildEndpoints(
  apiBase: string,
  taskId: string
): Record<AssetKey, string> {
  const normalizedBase = resolveApiBase(apiBase);
  if (!normalizedBase) {
    throw new Error("API base URL is required to build endpoints.");
  }
  if (!taskId) {
    throw new Error("Task ID is required to build endpoints.");
  }
  return ASSETS.reduce<Record<AssetKey, string>>((acc, asset) => {
    acc[asset.key] = `${normalizedBase}/download/${asset.path}/${taskId}`;
    return acc;
  }, {} as Record<AssetKey, string>);
}

export function hasRequiredAssets(
  ready: Partial<Record<AssetKey, string>>
): boolean {
  return REQUIRED_ASSET_KEYS.every((key) => Boolean(ready[key]));
}
