import { MESHY_API_CONFIG } from "@/constants/api";

// Types for Meshy API
export interface MeshyGenerationOptions {
  ai_model?: string;
  art_style?: "realistic" | "stylized";
  should_texture?: boolean;
  should_remesh?: boolean;
  enable_pbr?: boolean;
  moderation?: boolean;
  seed?: number;
  wait?: boolean;
  wait_timeout_s?: number;
}

export interface MeshyGenerationResponse {
  job_id: string;
  result_url: string;
  model_urls?: {
    glb?: string;
    fbx?: string;
    usdz?: string;
    obj?: string;
    mtl?: string;
  };
  thumbnail_url?: string;
  texture_urls?: string[];
}

export interface MeshyStatusResponse {
  job_id: string;
  status:
    | "QUEUED"
    | "SUBMITTED"
    | "RUNNING"
    | "DOWNLOADING"
    | "PROCESSING"
    | "SUCCEEDED"
    | "FAILED"
    | "CANCELLED";
  remote_progress?: number;
  error?: string;
  created_at?: string;
  completed_at?: string;
  result_url?: string;
  model_urls?: {
    glb?: string;
    fbx?: string;
    usdz?: string;
    obj?: string;
    mtl?: string;
  };
  thumbnail_url?: string;
  texture_urls?: string[];
  // Modal API specific fields
  download_urls?: {
    glb?: string;
    fbx?: string;
    usdz?: string;
    obj?: string;
  };
  bytes?: number;
  timings?: {
    end_to_end_ms?: number;
  };
  have?: {
    glb?: boolean;
    fbx?: boolean;
    usdz?: boolean;
    obj?: boolean;
  };
}

export interface MeshyEventHandlers {
  onProgress?: (event: {
    step: string;
    progress: number;
    message: string;
  }) => void;
  onError?: (event: { error: Error; step: string }) => void;
  onComplete?: (event: { result: MeshyGenerationResponse }) => void;
}

export class MeshyClient {
  private baseUrl: string;
  private eventHandlers: MeshyEventHandlers = {};

  constructor(baseUrl: string = MESHY_API_CONFIG.BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setEventHandlers(handlers: MeshyEventHandlers): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  private _emitProgress(step: string, progress: number, message: string): void {
    if (this.eventHandlers.onProgress) {
      this.eventHandlers.onProgress({ step, progress, message });
    }
  }

  private _emitError(error: Error, step: string): void {
    if (this.eventHandlers.onError) {
      this.eventHandlers.onError({ error, step });
    }
  }

  private _emitComplete(result: MeshyGenerationResponse): void {
    if (this.eventHandlers.onComplete) {
      this.eventHandlers.onComplete({ result });
    }
  }

  private async _makeRequest(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<Response> {
    const url = `${this.baseUrl}${endpoint}`;

    const defaultOptions: RequestInit = {
      headers: {
        Accept: "application/json",
        ...options.headers,
      },
    };

    const response = await fetch(url, { ...defaultOptions, ...options });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Meshy API error: ${response.status} ${errorText}`);
    }

    return response;
  }

  /**
   * Check if the Meshy API is healthy
   */
  async healthCheck(): Promise<{ status: string; message?: string }> {
    try {
      this._emitProgress("health", 0, "Checking Meshy API health...");

      const response = await this._makeRequest(
        MESHY_API_CONFIG.ENDPOINTS.HEALTH,
        {
          method: "GET",
        }
      );

      const result = await response.json();
      this._emitProgress("health", 100, "Meshy API is healthy");

      return result;
    } catch (error) {
      this._emitError(error as Error, "health_check");
      throw new Error(`Health check failed: ${(error as Error).message}`);
    }
  }

  /**
   * Generate a text preview (low quality, fast)
   */
  async generatePreview(
    prompt: string,
    options: MeshyGenerationOptions = {}
  ): Promise<MeshyGenerationResponse> {
    try {
      this._emitProgress("preview", 0, "Starting text preview generation...");

      const formData = new FormData();
      formData.append("mode", "text_preview");
      formData.append("prompt", prompt);

      // Add options with defaults
      const defaultOptions: MeshyGenerationOptions = {
        ai_model: MESHY_API_CONFIG.DEFAULTS.AI_MODEL,
        art_style: MESHY_API_CONFIG.DEFAULTS.ART_STYLE,
        should_texture: MESHY_API_CONFIG.DEFAULTS.SHOULD_TEXTURE,
        moderation: MESHY_API_CONFIG.DEFAULTS.MODERATION,
        wait: false,
        ...options,
      };

      Object.entries(defaultOptions).forEach(([key, value]) => {
        if (value !== undefined) {
          formData.append(key, String(value));
        }
      });

      this._emitProgress("preview", 10, "Submitting preview request...");

      const response = await this._makeRequest(
        MESHY_API_CONFIG.ENDPOINTS.GENERATE,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();
      this._emitProgress(
        "preview",
        20,
        `Preview job submitted: ${result.job_id}`
      );

      return result;
    } catch (error) {
      this._emitError(error as Error, "generate_preview");
      throw new Error(`Preview generation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Generate 3D model from image
   */
  async generateFromImage(
    imageFile: File,
    options: MeshyGenerationOptions = {}
  ): Promise<MeshyGenerationResponse> {
    try {
      this._emitProgress("image", 0, "Starting image-to-3D generation...");

      const formData = new FormData();
      formData.append("mode", "image");
      formData.append("image", imageFile);

      // Add options with defaults
      const defaultOptions: MeshyGenerationOptions = {
        ai_model: MESHY_API_CONFIG.DEFAULTS.AI_MODEL,
        art_style: MESHY_API_CONFIG.DEFAULTS.ART_STYLE,
        should_texture: MESHY_API_CONFIG.DEFAULTS.SHOULD_TEXTURE,
        moderation: MESHY_API_CONFIG.DEFAULTS.MODERATION,
        wait: false,
        ...options,
      };

      Object.entries(defaultOptions).forEach(([key, value]) => {
        if (value !== undefined) {
          formData.append(key, String(value));
        }
      });

      this._emitProgress("image", 10, "Submitting image-to-3D request...");

      const response = await this._makeRequest(
        MESHY_API_CONFIG.ENDPOINTS.GENERATE,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();
      this._emitProgress(
        "image",
        20,
        `Image-to-3D job submitted: ${result.job_id}`
      );

      return result;
    } catch (error) {
      this._emitError(error as Error, "generate_from_image");
      throw new Error(
        `Image-to-3D generation failed: ${(error as Error).message}`
      );
    }
  }

  /**
   * Refine a preview into high quality
   */
  async refinePreview(
    previewJobId: string,
    options: MeshyGenerationOptions = {}
  ): Promise<MeshyGenerationResponse> {
    try {
      this._emitProgress("refine", 0, "Starting high quality refinement...");

      const formData = new FormData();
      formData.append("mode", "text_refine");
      formData.append("preview_job_id", previewJobId);

      // Add options with defaults
      const defaultOptions: MeshyGenerationOptions = {
        ai_model: MESHY_API_CONFIG.DEFAULTS.AI_MODEL,
        art_style: MESHY_API_CONFIG.DEFAULTS.ART_STYLE,
        should_texture: MESHY_API_CONFIG.DEFAULTS.SHOULD_TEXTURE,
        moderation: MESHY_API_CONFIG.DEFAULTS.MODERATION,
        wait: false,
        ...options,
      };

      Object.entries(defaultOptions).forEach(([key, value]) => {
        if (value !== undefined) {
          formData.append(key, String(value));
        }
      });

      this._emitProgress("refine", 10, "Submitting refinement request...");

      const response = await this._makeRequest(
        MESHY_API_CONFIG.ENDPOINTS.GENERATE,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();
      this._emitProgress(
        "refine",
        20,
        `Refinement job submitted: ${result.job_id}`
      );

      return result;
    } catch (error) {
      this._emitError(error as Error, "refine_preview");
      throw new Error(`Refinement failed: ${(error as Error).message}`);
    }
  }

  /**
   * Check job status
   */
  async checkStatus(
    jobId: string,
    live: boolean = true
  ): Promise<MeshyStatusResponse> {
    try {
      const endpoint = `${MESHY_API_CONFIG.ENDPOINTS.RESULT}/${jobId}${
        live ? "?live=true" : ""
      }`;

      const response = await this._makeRequest(endpoint, {
        method: "GET",
      });

      const result = await response.json();
      return result;
    } catch (error) {
      this._emitError(error as Error, "check_status");
      throw new Error(`Status check failed: ${(error as Error).message}`);
    }
  }

  /**
   * Manual job status check - useful for debugging
   */
  static async checkJobStatus(jobId: string): Promise<MeshyStatusResponse> {
    const client = new MeshyClient();
    return await client.checkStatus(jobId, true);
  }

  /**
   * Poll until job completion
   */
  async pollUntilComplete(
    jobId: string,
    onProgress?: (status: MeshyStatusResponse) => void
  ): Promise<MeshyStatusResponse> {
    const pollInterval = 120000; // 2 minutes in milliseconds
    const maxAttempts = 15; // 30 minutes total (15 attempts * 2 minutes)
    let attempts = 0;

    console.log(
      `🔄 Starting polling for job: ${jobId} (max ${maxAttempts} attempts, ${
        pollInterval / 1000
      }s intervals)`
    );

    while (attempts < maxAttempts) {
      try {
        const status = await this.checkStatus(jobId, true);

        console.log(`📊 Poll attempt ${attempts + 1}/${maxAttempts}:`, {
          jobId,
          status: status.status,
          progress: status.remote_progress,
          error: status.error,
          nextPollIn: `${pollInterval / 1000}s`,
        });

        if (onProgress) {
          onProgress(status);
        }

        if (status.status === "SUCCEEDED") {
          console.log(`✅ Job ${jobId} completed successfully!`);
          this._emitProgress(
            "polling",
            100,
            "Generation completed successfully"
          );
          return status;
        }

        if (status.status === "FAILED") {
          console.error(`❌ Job ${jobId} failed:`, status.error);
          throw new Error(status.error || "Generation failed");
        }

        // Handle other statuses
        if (status.status === "CANCELLED") {
          console.error(`❌ Job ${jobId} was cancelled`);
          throw new Error("Generation was cancelled");
        }

        // Handle RUNNING status - this is a valid status that means the job is still processing
        if (status.status === "RUNNING") {
          console.log(`🔄 Job ${jobId} is running...`);
          // Continue polling
        }

        // Handle QUEUED status - job is waiting to start
        if (status.status === "QUEUED") {
          console.log(`⏳ Job ${jobId} is queued...`);
          // Continue polling
        }

        // Handle PROCESSING status - job is actively processing
        if (status.status === "PROCESSING") {
          console.log(`⚙️ Job ${jobId} is processing...`);
          // Continue polling
        }

        // Update progress based on remote_progress
        if (status.remote_progress !== undefined) {
          this._emitProgress(
            "generating",
            status.remote_progress,
            `Status: ${status.status}`
          );
        }

        // Wait 2 minutes before next poll
        console.log(
          `⏳ Waiting ${pollInterval / 1000} seconds before next poll...`
        );
        await new Promise((resolve) => setTimeout(resolve, pollInterval));
        attempts++;
      } catch (error) {
        console.error(
          `❌ Poll attempt ${attempts + 1} failed for job ${jobId}:`,
          error
        );

        if (attempts >= maxAttempts - 1) {
          throw error;
        }
        // Wait before retry
        console.log(
          `⏳ Waiting ${pollInterval / 1000} seconds before retry...`
        );
        await new Promise((resolve) => setTimeout(resolve, pollInterval));
        attempts++;
      }
    }

    console.error(
      `⏰ Polling timeout for job ${jobId} after ${maxAttempts} attempts (${
        (maxAttempts * pollInterval) / 1000 / 60
      } minutes)`
    );
    throw new Error(
      `Polling timeout: Job ${jobId} did not complete within expected time (${
        (maxAttempts * pollInterval) / 1000 / 60
      } minutes)`
    );
  }

  /**
   * Download GLB file
   */
  async downloadGLB(jobId: string): Promise<Blob> {
    try {
      this._emitProgress("download", 0, "Downloading GLB file...");
      console.log(`🔄 Starting GLB download for job: ${jobId}`);

      const endpoint = `${MESHY_API_CONFIG.ENDPOINTS.DOWNLOAD_GLB}/${jobId}`;
      console.log(`📥 GLB download endpoint: ${endpoint}`);

      const response = await this._makeRequest(endpoint, {
        method: "GET",
      });

      console.log(`📥 GLB download response status: ${response.status}`);
      console.log(
        `📥 GLB download response headers:`,
        Object.fromEntries(response.headers.entries())
      );

      if (!response.ok) {
        throw new Error(
          `GLB download failed with status ${response.status}: ${response.statusText}`
        );
      }

      const blob = await response.blob();
      console.log(`✅ GLB blob downloaded successfully:`, {
        size: blob.size,
        type: blob.type,
      });

      this._emitProgress("download", 100, "GLB file downloaded");

      return blob;
    } catch (error) {
      console.error(`❌ GLB download failed for job ${jobId}:`, error);
      this._emitError(error as Error, "download_glb");
      throw new Error(`GLB download failed: ${(error as Error).message}`);
    }
  }

  /**
   * Download preview image
   */
  async downloadPreview(jobId: string): Promise<string> {
    try {
      const endpoint = `${MESHY_API_CONFIG.ENDPOINTS.DOWNLOAD_PREVIEW}/${jobId}`;
      return `${this.baseUrl}${endpoint}`;
    } catch (error) {
      this._emitError(error as Error, "download_preview");
      throw new Error(`Preview download failed: ${(error as Error).message}`);
    }
  }

  /**
   * Complete image-to-3D workflow
   */
  async completeImageTo3DWorkflow(
    imageFile: File,
    options: MeshyGenerationOptions = {}
  ): Promise<{
    jobId: string;
    result: MeshyStatusResponse;
    glbBlob: Blob;
    previewUrl?: string;
  }> {
    try {
      // Step 1: Generate 3D model from image
      this._emitProgress("workflow", 0, "Starting image-to-3D generation...");
      console.log(`🎯 Starting Meshy image-to-3D workflow:`, {
        fileName: imageFile.name,
        fileSize: imageFile.size,
        fileType: imageFile.type,
        options,
      });

      const response = await this.generateFromImage(imageFile, options);
      const jobId = response.job_id;
      console.log(`📝 Image-to-3D job started: ${jobId}`);

      this._emitProgress("workflow", 20, "Image-to-3D generation started...");

      // Step 2: Wait for completion
      const result = await this.pollUntilComplete(jobId, (status) => {
        this._emitProgress(
          "workflow",
          20 + (status.remote_progress || 0) * 0.7,
          `Generating: ${status.status}`
        );
      });

      // Step 3: Download GLB file
      this._emitProgress("workflow", 90, "Downloading final model...");
      console.log(`🔄 About to download GLB for job: ${jobId}`);
      console.log(`📊 Final result status:`, result.status);
      console.log(`📊 Final result model_urls:`, result.model_urls);

      const glbBlob = await this.downloadGLB(jobId);
      console.log(`✅ GLB blob received in workflow:`, {
        size: glbBlob.size,
        type: glbBlob.type,
      });

      // Step 4: Get preview URL
      let previewUrl: string | undefined;
      try {
        previewUrl = await this.downloadPreview(jobId);
      } catch (error) {
        console.warn("Could not get preview URL:", error);
      }

      this._emitProgress("workflow", 100, "Image-to-3D generation completed!");

      return {
        jobId,
        result,
        glbBlob,
        previewUrl,
      };
    } catch (error) {
      this._emitError(error as Error, "complete_image_workflow");
      throw error;
    }
  }

  /**
   * Complete text-to-3D workflow
   */
  async completeTextTo3DWorkflow(
    prompt: string,
    quality: "low" | "high",
    options: MeshyGenerationOptions = {}
  ): Promise<{
    jobId: string;
    previewJobId?: string;
    result: MeshyStatusResponse;
    glbBlob: Blob;
    previewUrl?: string;
  }> {
    let previewJobId: string | null = null;
    let finalJobId: string;
    let result: MeshyStatusResponse;

    try {
      // Step 1: Generate preview
      this._emitProgress("workflow", 0, "Starting text-to-3D generation...");
      console.log(`🎯 Starting Meshy text-to-3D workflow:`, {
        prompt,
        quality,
        options,
      });

      const previewResponse = await this.generatePreview(prompt, options);
      previewJobId = previewResponse.job_id;
      console.log(`📝 Preview job started: ${previewJobId}`);

      this._emitProgress("workflow", 20, "Preview generation started...");

      // Step 2: Wait for preview completion
      const previewResult = await this.pollUntilComplete(
        previewJobId,
        (status) => {
          this._emitProgress(
            "workflow",
            20 + (status.remote_progress || 0) * 0.3,
            `Preview: ${status.status}`
          );
        }
      );

      if (quality === "low") {
        // For low quality, we're done after preview
        finalJobId = previewJobId;
        result = previewResult;
      } else {
        // Step 3: Refine to high quality
        this._emitProgress(
          "workflow",
          50,
          "Starting high quality refinement..."
        );

        const refineResponse = await this.refinePreview(previewJobId, options);
        finalJobId = refineResponse.job_id;

        this._emitProgress("workflow", 60, "Refinement started...");

        // Step 4: Wait for refinement completion
        result = await this.pollUntilComplete(finalJobId, (status) => {
          this._emitProgress(
            "workflow",
            60 + (status.remote_progress || 0) * 0.3,
            `Refinement: ${status.status}`
          );
        });
      }

      // Step 5: Download GLB file
      this._emitProgress("workflow", 90, "Downloading final model...");
      console.log(`🔄 About to download GLB for final job: ${finalJobId}`);
      console.log(`📊 Final result status:`, result.status);
      console.log(`📊 Final result model_urls:`, result.model_urls);

      const glbBlob = await this.downloadGLB(finalJobId);
      console.log(`✅ GLB blob received in workflow:`, {
        size: glbBlob.size,
        type: glbBlob.type,
      });

      // Step 6: Get preview URL
      let previewUrl: string | undefined;
      try {
        previewUrl = await this.downloadPreview(finalJobId);
      } catch (error) {
        console.warn("Could not get preview URL:", error);
      }

      this._emitProgress("workflow", 100, "Text-to-3D generation completed!");

      return {
        jobId: finalJobId,
        previewJobId: previewJobId || undefined, // Always return previewJobId for refine capability
        result,
        glbBlob,
        previewUrl,
      };
    } catch (error) {
      this._emitError(error as Error, "complete_workflow");
      throw error;
    }
  }
}

// Utility function to create File from Blob
export function createFileFromBlob(
  blob: Blob,
  filename: string,
  mimeType: string = "model/gltf-binary"
): File {
  return new File([blob], filename, { type: mimeType });
}
