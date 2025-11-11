import {
  ASSETS,
  buildEndpoints,
  buildSettings,
  hasRequiredAssets,
} from "@/lib/imagetoCADLow/embodiedGen";
import type {
  AssetKey,
  GenerateOptions,
} from "@/lib/imagetoCADLow/embodiedGen";

export interface GenerateRequestOptions extends GenerateOptions {
  apiBase: string;
  primaryImage: File | null;
  additionalImages: File[];
}

export interface GenerateResponseBody {
  task_id?: string;
  [key: string]: unknown;
}

export interface WaitForAssetsOptions {
  seconds?: number;
  pollEveryMs?: number;
  signal?: AbortSignal;
  onPollUpdate?: (context: {
    ready: Partial<Record<AssetKey, string>>;
    elapsedSeconds: number;
  }) => void;
}

export async function postGenerateAll(
  options: GenerateRequestOptions
): Promise<GenerateResponseBody> {
  if (!options.apiBase) {
    throw new Error("API base is required.");
  }
  if (!options.primaryImage) {
    throw new Error("Primary image must be selected.");
  }

  const formData = new FormData();
  formData.append("image", options.primaryImage, options.primaryImage.name);

  options.additionalImages.forEach((file) => {
    formData.append("multi_images", file, file.name);
  });

  const settingsPayload = buildSettings({
    nRetry: options.nRetry,
    wantUrdf: options.wantUrdf,
    seed: options.seed,
    ssSteps: options.ssSteps,
    slatSteps: options.slatSteps,
    slatCfg: options.slatCfg,
  });

  formData.append("settings", JSON.stringify(settingsPayload));

  const response = await fetch(`${options.apiBase}/generate`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const message = await safeReadErrorMessage(response);
    throw new Error(`Generate request failed (${response.status}): ${message}`);
  }

  return (await response.json()) as GenerateResponseBody;
}

export async function probeAsset(
  url: string,
  timeoutMs = 8000
): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });

    return response.ok;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return false;
    }
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function waitForAssets(
  apiBase: string,
  taskId: string,
  options: WaitForAssetsOptions = {}
): Promise<Partial<Record<AssetKey, string>>> {
  const seconds = options.seconds ?? 900;
  const pollEveryMs = options.pollEveryMs ?? 5000;
  const signal = options.signal;

  const endpoints = buildEndpoints(apiBase, taskId);
  const ready: Partial<Record<AssetKey, string>> = {};
  const start = Date.now();

  while (Date.now() - start < seconds * 1000) {
    if (signal?.aborted) {
      throw new DOMException("Polling aborted", "AbortError");
    }

    for (const descriptor of ASSETS) {
      if (!ready[descriptor.key]) {
        const isReady = await probeAsset(endpoints[descriptor.key]);
        if (isReady) {
          ready[descriptor.key] = endpoints[descriptor.key];
        }
      }
    }

    const elapsedSeconds = Math.floor((Date.now() - start) / 1000);
    options.onPollUpdate?.({ ready: { ...ready }, elapsedSeconds });

    if (hasRequiredAssets(ready)) {
      break;
    }

    await delay(pollEveryMs, signal);
  }

  const elapsedSeconds = Math.floor((Date.now() - start) / 1000);
  options.onPollUpdate?.({ ready: { ...ready }, elapsedSeconds });
  return ready;
}

async function safeReadErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data === "object" && data && "detail" in data) {
      return String((data as Record<string, unknown>).detail);
    }
    return JSON.stringify(data);
  } catch {
    try {
      return await response.text();
    } catch {
      return "no response body";
    }
  }
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException("Aborted", "AbortError"));
  }

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    const cleanup = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    };

    const onAbort = () => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort);
  });
}
