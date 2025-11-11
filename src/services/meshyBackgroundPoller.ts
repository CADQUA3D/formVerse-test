import { MeshyClient } from "./meshyClient";
import { MeshyStatusResponse } from "./meshyClient";
import {
  updateGenerationState,
  isTerminalState,
  isInProgress,
} from "@/utils/meshyStorage";

export interface PollingCallbacks {
  onUpdate: (status: MeshyStatusResponse) => void;
  onComplete: (status: MeshyStatusResponse) => void;
  onError: (error: Error) => void;
}

export class MeshyBackgroundPoller {
  private intervalId: NodeJS.Timeout | null = null;
  private jobId: string | null = null;
  private meshyClient: MeshyClient;
  private callbacks: PollingCallbacks | null = null;
  private isPolling = false;
  private pollInterval = 120000; // 2 minutes
  private maxAttempts = 15; // 30 minutes total
  private attempts = 0;

  constructor() {
    this.meshyClient = new MeshyClient();
  }

  /**
   * Start polling for a job
   */
  start(jobId: string, callbacks: PollingCallbacks): void {
    if (this.isPolling) {
      console.warn("Poller is already running, stopping previous poll");
      this.stop();
    }

    this.jobId = jobId;
    this.callbacks = callbacks;
    this.isPolling = true;
    this.attempts = 0;

    console.log(`🔄 Starting background polling for job: ${jobId}`);

    // Start immediate poll
    this.poll();

    // Set up interval for subsequent polls
    this.intervalId = setInterval(() => {
      this.poll();
    }, this.pollInterval);
  }

  /**
   * Stop polling
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isPolling = false;
    this.jobId = null;
    this.callbacks = null;
    this.attempts = 0;

    console.log("🛑 Background polling stopped");
  }

  /**
   * Resume polling for an existing job
   */
  resume(jobId: string, callbacks: PollingCallbacks): void {
    console.log(`🔄 Resuming background polling for job: ${jobId}`);
    this.start(jobId, callbacks);
  }

  /**
   * Check if currently polling
   */
  isActive(): boolean {
    return this.isPolling && this.jobId !== null;
  }

  /**
   * Get current job ID
   */
  getCurrentJobId(): string | null {
    return this.jobId;
  }

  /**
   * Perform a single poll
   */
  private async poll(): Promise<void> {
    if (!this.jobId || !this.callbacks || !this.isPolling) {
      return;
    }

    // Capture values to avoid race conditions if stop() is called
    const jobId = this.jobId;
    const callbacks = this.callbacks;

    this.attempts++;

    try {
      console.log(
        `📊 Background poll attempt ${this.attempts}/${this.maxAttempts} for job: ${jobId}`
      );

      const status = await this.meshyClient.checkStatus(jobId, true);

      console.log(`📊 Background poll result:`, {
        jobId: jobId,
        status: status.status,
        progress: status.remote_progress,
        error: status.error,
      });

      // Update localStorage with latest status
      const updated = updateGenerationState({
        status: status.status as any,
        progress: status.remote_progress || 0,
        result: status,
      });

      if (updated && callbacks) {
        // Call the update callback
        callbacks.onUpdate(status);

        // Check if job is complete
        if (isTerminalState(status.status as any)) {
          console.log(
            `✅ Job ${jobId} completed with status: ${status.status}`
          );
          callbacks.onComplete(status);
          this.stop();
        } else if (this.attempts >= this.maxAttempts) {
          console.error(
            `⏰ Polling timeout for job ${jobId} after ${this.maxAttempts} attempts`
          );
          const timeoutError = new Error(
            `Polling timeout: Job ${jobId} did not complete within expected time`
          );
          callbacks.onError(timeoutError);
          this.stop();
        }
      }
    } catch (error) {
      console.error(`❌ Background poll failed for job ${jobId}:`, error);

      if (callbacks) {
        callbacks.onError(error as Error);
      }

      // If we've exceeded max attempts, stop polling
      if (this.attempts >= this.maxAttempts) {
        console.error(`⏰ Max polling attempts reached for job ${jobId}`);
        this.stop();
      }
    }
  }

  /**
   * Force a poll immediately (useful for testing)
   */
  async forcePoll(): Promise<void> {
    if (this.jobId && this.callbacks) {
      await this.poll();
    }
  }

  /**
   * Update polling interval
   */
  setPollInterval(interval: number): void {
    this.pollInterval = interval;

    // Restart polling with new interval if currently active
    if (this.isPolling && this.jobId && this.callbacks) {
      this.stop();
      this.start(this.jobId, this.callbacks);
    }
  }

  /**
   * Update max attempts
   */
  setMaxAttempts(attempts: number): void {
    this.maxAttempts = attempts;
  }
}

// Singleton instance for global use
export const meshyBackgroundPoller = new MeshyBackgroundPoller();
