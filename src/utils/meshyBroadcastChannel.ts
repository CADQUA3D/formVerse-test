/**
 * BroadcastChannel utility for synchronizing Meshy generation state across browser tabs
 */

export interface MeshyBroadcastMessage {
  type: 'GENERATION_STARTED' | 'GENERATION_UPDATED' | 'GENERATION_COMPLETED' | 'GENERATION_CANCELLED';
  data: {
    jobId: string;
    status: string;
    progress?: number;
    result?: any;
    timestamp: number;
  };
}

class MeshyBroadcastManager {
  private channel: BroadcastChannel | null = null;
  private listeners: Map<string, (message: MeshyBroadcastMessage) => void> = new Map();

  constructor() {
    // Check if BroadcastChannel is supported
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel('meshy-generation-sync');
      this.channel.addEventListener('message', this.handleMessage.bind(this));
    }
  }

  private handleMessage(event: MessageEvent<MeshyBroadcastMessage>) {
    const message = event.data;
    console.log('📡 Received broadcast message:', message);
    
    // Notify all listeners
    this.listeners.forEach((callback, key) => {
      try {
        callback(message);
      } catch (error) {
        console.error(`Error in broadcast listener ${key}:`, error);
      }
    });
  }

  /**
   * Send a message to all other tabs
   */
  broadcast(message: MeshyBroadcastMessage): void {
    if (this.channel) {
      console.log('📡 Broadcasting message:', message);
      this.channel.postMessage(message);
    }
  }

  /**
   * Add a listener for broadcast messages
   */
  addListener(key: string, callback: (message: MeshyBroadcastMessage) => void): void {
    this.listeners.set(key, callback);
  }

  /**
   * Remove a listener
   */
  removeListener(key: string): void {
    this.listeners.delete(key);
  }

  /**
   * Broadcast generation started
   */
  broadcastGenerationStarted(jobId: string, status: string): void {
    this.broadcast({
      type: 'GENERATION_STARTED',
      data: {
        jobId,
        status,
        timestamp: Date.now(),
      },
    });
  }

  /**
   * Broadcast generation progress update
   */
  broadcastGenerationUpdated(jobId: string, status: string, progress: number): void {
    this.broadcast({
      type: 'GENERATION_UPDATED',
      data: {
        jobId,
        status,
        progress,
        timestamp: Date.now(),
      },
    });
  }

  /**
   * Broadcast generation completed
   */
  broadcastGenerationCompleted(jobId: string, status: string, result?: any): void {
    this.broadcast({
      type: 'GENERATION_COMPLETED',
      data: {
        jobId,
        status,
        result,
        timestamp: Date.now(),
      },
    });
  }

  /**
   * Broadcast generation cancelled
   */
  broadcastGenerationCancelled(jobId: string): void {
    this.broadcast({
      type: 'GENERATION_CANCELLED',
      data: {
        jobId,
        status: 'CANCELLED',
        timestamp: Date.now(),
      },
    });
  }

  /**
   * Cleanup
   */
  destroy(): void {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    this.listeners.clear();
  }
}

// Singleton instance
export const meshyBroadcastManager = new MeshyBroadcastManager();
