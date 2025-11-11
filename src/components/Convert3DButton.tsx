import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ASSETS,
  hasRequiredAssets,
  resolveApiBase,
} from "@/lib/imagetoCADLow/embodiedGen";
import type {
  AssetKey,
  GenerateOptions,
} from "@/lib/imagetoCADLow/embodiedGen";
import {
  postGenerateAll,
  waitForAssets,
} from "@/lib/imagetoCADLow/embodiedGenClient";

const SESSION_TASK_KEY = "formverse:lastTaskId";
const DEFAULT_OPTIONS: GenerateOptions = {
  nRetry: 1,
  wantUrdf: false,
  seed: 0,
  slatCfg: 3,
  ssSteps: 12,
  slatSteps: 12,
};

type Alert = {
  type: "info" | "success" | "error" | "warning";
  message: string;
};

function useLastTaskId(): [string | null, (taskId: string | null) => void] {
  const [lastTaskId, setLastTaskId] = useState<string | null>(() => {
    return sessionStorage.getItem(SESSION_TASK_KEY);
  });

  const update = (value: string | null) => {
    setLastTaskId(value);
    if (value) {
      sessionStorage.setItem(SESSION_TASK_KEY, value);
    } else {
      sessionStorage.removeItem(SESSION_TASK_KEY);
    }
  };

  return [lastTaskId, update];
}

export default function Convert3DButton() {
  const envApiBase = useMemo(
    () => resolveApiBase(import.meta.env.VITE_EMBODIEDGEN_API_BASE),
    []
  );
  const [apiBase, setApiBase] = useState<string>(envApiBase);
  const [primaryImage, setPrimaryImage] = useState<File | null>(null);
  const [additionalImages, setAdditionalImages] = useState<File[]>([]);
  const [options, setOptions] = useState<GenerateOptions>(DEFAULT_OPTIONS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [alert, setAlert] = useState<Alert | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [lastTaskId, setLastTaskId] = useLastTaskId();
  const [availableAssets, setAvailableAssets] = useState<
    Partial<Record<AssetKey, string>>
  >({});

  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const canSubmit = Boolean(primaryImage && !isGenerating);
  const handlePrimaryChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    setPrimaryImage(files && files.length > 0 ? files[0] : null);
  };

  const handleMultiChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    setAdditionalImages(files ? Array.from(files) : []);
  };

  const handleOptionChange =
    <K extends keyof GenerateOptions>(key: K) =>
    (value: GenerateOptions[K]) => {
      setOptions((prev) => ({
        ...prev,
        [key]: value,
      }));
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!apiBase) {
      setAlert({
        type: "error",
        message:
          "API base URL is not configured. Set VITE_EMBODIEDGEN_API_BASE or enter a base URL.",
      });
      return;
    }
    if (!primaryImage) {
      setAlert({ type: "error", message: "Please upload a primary image." });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setAlert({ type: "info", message: "Running full pipeline (phase=all)…" });
    setStatusMessage(null);
    setProgress(0);
    setAvailableAssets({});

    try {
      const response = await postGenerateAll({
        apiBase,
        primaryImage,
        additionalImages,
        nRetry: options.nRetry,
        wantUrdf: options.wantUrdf,
        seed: options.seed,
        ssSteps: options.ssSteps,
        slatSteps: options.slatSteps,
        slatCfg: options.slatCfg,
      });

      const receivedTaskId = response.task_id;
      if (!receivedTaskId) {
        throw new Error(`No task_id in response: ${JSON.stringify(response)}`);
      }

      if (!mountedRef.current) {
        return;
      }

      setTaskId(receivedTaskId);
      setLastTaskId(receivedTaskId);
      setAlert({
        type: "success",
        message: `Started one-shot pipeline · task_id=${receivedTaskId}`,
      });

      const waitResult = await waitForAssets(apiBase, receivedTaskId, {
        signal: controller.signal,
        seconds: 900,
        pollEveryMs: 5000,
        onPollUpdate: ({ ready, elapsedSeconds }) => {
          if (!mountedRef.current) {
            return;
          }
          setAvailableAssets(ready);
          const readyCount = ASSETS.filter((asset) => ready[asset.key]).length;
          const normalizedProgress = Math.min(readyCount / ASSETS.length, 0.99);
          setProgress(normalizedProgress);
          setStatusMessage(
            `Waiting for assets… ${elapsedSeconds}s elapsed (timeout 900s).`
          );
        },
      });

      if (!mountedRef.current) {
        return;
      }

      setAvailableAssets(waitResult);
      setProgress(1);
      setStatusMessage(null);

      if (hasRequiredAssets(waitResult)) {
        setAlert({
          type: "success",
          message: "Assets available. Download links are ready below.",
        });
      } else {
        setAlert({
          type: "warning",
          message:
            "Timed out waiting for GLB/OBJ. Keep this page open, check Logs, or retry.",
        });
      }
    } catch (error) {
      if (!mountedRef.current) {
        return;
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        setAlert({ type: "warning", message: "Polling was cancelled." });
      } else {
        setAlert({
          type: "error",
          message: `One-shot run failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        });
      }
    } finally {
      if (mountedRef.current) {
        setIsGenerating(false);
        setStatusMessage(null);
        abortRef.current = null;
      }
    }
  };

  const handleAbort = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Formverse — Image → 3D (One-Shot)</h1>
        <p className="caption">
          Runs the full pipeline with phase=&quot;all&quot; and surfaces final
          downloads.
        </p>
        <div className="api-banner">
          <label htmlFor="api-base">API Base:</label>
          <input
            id="api-base"
            className="api-input"
            type="url"
            placeholder="https://formverse--embodiedgen-api-fastapi-app.modal.run"
            value={apiBase}
            onChange={(event) => setApiBase(resolveApiBase(event.target.value))}
          />
        </div>
        {!apiBase && (
          <p className="warning">
            Set VITE_EMBODIEDGEN_API_BASE or enter your API root (e.g.,
            https://…modal.run). Do not use /docs URLs.
          </p>
        )}
      </header>

      <main>
        <form className="panel" onSubmit={handleSubmit}>
          <section>
            <h2>1) Upload image(s)</h2>
            <label className="input-group">
              Primary image (PNG/JPG/WebP)
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                required
                disabled={isGenerating}
                onChange={handlePrimaryChange}
              />
            </label>
            <label className="input-group">
              Additional views (optional)
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                multiple
                disabled={isGenerating}
                onChange={handleMultiChange}
              />
            </label>
          </section>

          <section>
            <h2>2) Options</h2>
            <div className="grid">
              <label className="input-group checkbox">
                <input
                  type="checkbox"
                  checked={options.wantUrdf}
                  onChange={(event) =>
                    handleOptionChange("wantUrdf")(event.target.checked)
                  }
                  disabled={isGenerating}
                />
                Also export URDF
              </label>
              <label className="input-group">
                Retries on failure (n_retry)
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={options.nRetry}
                  onChange={(event) =>
                    handleOptionChange("nRetry")(Number(event.target.value))
                  }
                  disabled={isGenerating}
                />
              </label>
            </div>

            <details className="advanced">
              <summary>Advanced (safe to leave default)</summary>
              <div className="grid">
                <label className="input-group">
                  Seed
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={options.seed}
                    onChange={(event) =>
                      handleOptionChange("seed")(Number(event.target.value))
                    }
                    disabled={isGenerating}
                  />
                </label>
                <label className="input-group">
                  SLAT cfg strength ({options.slatCfg.toFixed(1)})
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={options.slatCfg}
                    onChange={(event) =>
                      handleOptionChange("slatCfg")(Number(event.target.value))
                    }
                    disabled={isGenerating}
                  />
                </label>
                <label className="input-group">
                  Sparse structure steps
                  <input
                    type="range"
                    min={6}
                    max={24}
                    step={1}
                    value={options.ssSteps}
                    onChange={(event) =>
                      handleOptionChange("ssSteps")(Number(event.target.value))
                    }
                    disabled={isGenerating}
                  />
                </label>
                <label className="input-group">
                  SLAT steps
                  <input
                    type="range"
                    min={6}
                    max={24}
                    step={1}
                    value={options.slatSteps}
                    onChange={(event) =>
                      handleOptionChange("slatSteps")(
                        Number(event.target.value)
                      )
                    }
                    disabled={isGenerating}
                  />
                </label>
              </div>
            </details>
          </section>

          <div className="actions">
            <button type="submit" className="primary" disabled={!canSubmit}>
              🚀 Generate 3D (one-shot)
            </button>
            {isGenerating && (
              <button
                type="button"
                className="secondary"
                onClick={handleAbort}
                title="Cancel polling"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="panel">
          {alert && <AlertBanner alert={alert} />}

          {isGenerating && (
            <div className="status">
              <div className="spinner" aria-hidden="true" />
              <span>Running full pipeline (phase=&quot;all&quot;)…</span>
            </div>
          )}

          {statusMessage && <p className="status-text">{statusMessage}</p>}

          {isGenerating || Object.keys(availableAssets).length > 0 ? (
            <progress
              className="progress"
              max={1}
              value={progress}
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={progress}
            />
          ) : null}

          {taskId && (
            <div className="links">
              <a
                className="link-button"
                href={`${apiBase}/logs/${taskId}`}
                target="_blank"
                rel="noreferrer"
              >
                View logs
              </a>
            </div>
          )}

          {renderAssetButtons(availableAssets)}
        </section>

        {lastTaskId && !isGenerating && (
          <section className="panel">
            <h2>Last task</h2>
            <p className="caption">Last task_id: {lastTaskId}</p>
            {apiBase ? (
              <div className="links">
                <a
                  className="link-button"
                  href={`${apiBase}/download/glb/${lastTaskId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  ⬇️ GLB
                </a>
                <a
                  className="link-button"
                  href={`${apiBase}/download/obj/${lastTaskId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  ⬇️ OBJ
                </a>
                <a
                  className="link-button"
                  href={`${apiBase}/logs/${lastTaskId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Logs
                </a>
              </div>
            ) : (
              <p className="warning">
                Enter the API base URL to enable quick download links for the
                last task.
              </p>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        Tip: set VITE_EMBODIEDGEN_API_BASE to your API root (e.g.,
        https://…modal.run). Don’t use /docs URLs.
      </footer>
    </div>
  );
}

function renderAssetButtons(
  ready: Partial<Record<AssetKey, string>>
): JSX.Element | null {
  if (!ready || Object.keys(ready).length === 0) {
    return null;
  }

  return (
    <div className="asset-grid">
      {ASSETS.map((asset) => {
        const href = ready[asset.key];
        if (!href) {
          return (
            <button
              key={asset.key}
              className="link-button disabled"
              type="button"
              disabled
            >
              {asset.label}
            </button>
          );
        }
        return (
          <a
            key={asset.key}
            className="link-button"
            href={href}
            target="_blank"
            rel="noreferrer"
          >
            ⬇️ Download {asset.label}
          </a>
        );
      })}
    </div>
  );
}

function AlertBanner({ alert }: { alert: Alert }): JSX.Element {
  return <div className={`alert alert-${alert.type}`}>{alert.message}</div>;
}
