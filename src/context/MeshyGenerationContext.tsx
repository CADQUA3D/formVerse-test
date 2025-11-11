import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { MeshyStatusResponse } from '@/services/meshyClient';
import { MeshyGenerationState, saveGenerationState, loadGenerationState, clearGenerationState, updateGenerationState, createGenerationState, cleanupStaleGenerations } from '@/utils/meshyStorage';
import { meshyBackgroundPoller, PollingCallbacks } from '@/services/meshyBackgroundPoller';
import { meshyBroadcastManager, MeshyBroadcastMessage } from '@/utils/meshyBroadcastChannel';

interface MeshyGenerationContextType {
  activeGeneration: MeshyGenerationState | null;
  startGeneration: (jobId: string, prompt: string, previewJobId?: string, generationType?: 'text' | 'image', imageFileName?: string) => void;
  updateProgress: (progress: number, status: string) => void;
  updateJobId: (newJobId: string) => void;
  completeGeneration: (result: MeshyStatusResponse, glbBlob?: Blob) => void;
  cancelGeneration: () => void;
  clearGeneration: () => void;
  resumeGeneration: () => void;
  isPolling: boolean;
}

const MeshyGenerationContext = createContext<MeshyGenerationContextType | undefined>(undefined);

interface MeshyGenerationProviderProps {
  children: ReactNode;
}

export const MeshyGenerationProvider: React.FC<MeshyGenerationProviderProps> = ({ children }) => {
  const [activeGeneration, setActiveGeneration] = useState<MeshyGenerationState | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Initialize context on mount
  useEffect(() => {
    console.log('🔄 MeshyGenerationContext: Initializing context');
    
    // Clean up stale generations
    cleanupStaleGenerations();
    
    // Load any existing generation state
    const saved = loadGenerationState();
    console.log('🔄 MeshyGenerationContext: Loaded from localStorage', saved);
    
    if (saved) {
      console.log('✅ MeshyGenerationContext: Found saved generation, setting active state');
      setActiveGeneration(saved);
      
      // Resume polling if generation is still in progress
      if (saved.status === 'QUEUED' || saved.status === 'RUNNING') {
        console.log('🔄 MeshyGenerationContext: Resuming polling for job', saved.jobId);
        resumePolling(saved.jobId);
      } else {
        console.log('ℹ️ MeshyGenerationContext: Generation is in terminal state, not resuming polling');
      }
    } else {
      console.log('ℹ️ MeshyGenerationContext: No saved generation found');
    }

    // Set up broadcast channel listener
    const broadcastListener = (message: MeshyBroadcastMessage) => {
      console.log('📡 Received broadcast in context:', message);
      
      // Only process messages from other tabs (not our own)
      if (message.data.timestamp !== Date.now()) {
        switch (message.type) {
          case 'GENERATION_STARTED':
            // Another tab started a generation - show warning
            console.warn('⚠️ Another tab started a generation:', message.data.jobId);
            break;
          case 'GENERATION_UPDATED':
            // Update our state if it's the same job
            if (activeGeneration?.jobId === message.data.jobId) {
              setActiveGeneration(prev => {
                if (!prev) return null;
                return {
                  ...prev,
                  status: message.data.status as any,
                  progress: message.data.progress || prev.progress,
                };
              });
            }
            break;
          case 'GENERATION_COMPLETED':
            // Update completion status
            if (activeGeneration?.jobId === message.data.jobId) {
              setActiveGeneration(prev => {
                if (!prev) return null;
                return {
                  ...prev,
                  status: message.data.status as any,
                  progress: 100,
                  result: message.data.result,
                };
              });
            }
            break;
          case 'GENERATION_CANCELLED':
            // Clear state if cancelled in another tab
            if (activeGeneration?.jobId === message.data.jobId) {
              setActiveGeneration(null);
              clearGenerationState();
            }
            break;
        }
      }
    };

    meshyBroadcastManager.addListener('context', broadcastListener);

    return () => {
      meshyBroadcastManager.removeListener('context');
    };
  }, []); // Remove activeGeneration from dependencies to prevent infinite loop

  // Resume polling for a job
  const resumePolling = useCallback((jobId: string) => {
    if (meshyBackgroundPoller.isActive()) {
      console.log('Poller already active, stopping previous poll');
      meshyBackgroundPoller.stop();
    }

    const callbacks: PollingCallbacks = {
      onUpdate: (status: MeshyStatusResponse) => {
        console.log('🔄 Background poll update:', status);
        setActiveGeneration(prev => {
          if (!prev) return null;
          return {
            ...prev,
            status: status.status as any,
            progress: status.remote_progress || 0,
            result: status,
          };
        });
      },
      onComplete: (status: MeshyStatusResponse) => {
        console.log('✅ Background poll complete:', status);
        setActiveGeneration(prev => {
          if (!prev) return null;
          return {
            ...prev,
            status: status.status as any,
            progress: 100,
            result: status,
          };
        });
        setIsPolling(false);
      },
      onError: (error: Error) => {
        console.error('❌ Background poll error:', error);
        setActiveGeneration(prev => {
          if (!prev) return null;
          return {
            ...prev,
            status: 'FAILED',
          };
        });
        setIsPolling(false);
      },
    };

    meshyBackgroundPoller.resume(jobId, callbacks);
    setIsPolling(true);
  }, []);

  // Start a new generation
  const startGeneration = useCallback((jobId: string, prompt: string, previewJobId?: string, generationType: 'text' | 'image' = 'text', imageFileName?: string) => {
    console.log('🚀 Starting new generation:', { jobId, prompt, previewJobId, generationType, imageFileName });
    
    const newState = createGenerationState(jobId, prompt, previewJobId, generationType, imageFileName);
    setActiveGeneration(newState);
    saveGenerationState(newState);

    // Broadcast to other tabs
    meshyBroadcastManager.broadcastGenerationStarted(jobId, 'QUEUED');

    // Start background polling
    const callbacks: PollingCallbacks = {
      onUpdate: (status: MeshyStatusResponse) => {
        console.log('🔄 Generation update:', status);
        setActiveGeneration(prev => {
          if (!prev) return null;
          const updated = {
            ...prev,
            status: status.status as any,
            progress: status.remote_progress || 0,
            result: status,
          };
          saveGenerationState(updated);
          
          // Broadcast update to other tabs
          meshyBroadcastManager.broadcastGenerationUpdated(
            prev.jobId, 
            status.status, 
            status.remote_progress || 0
          );
          
          return updated;
        });
      },
      onComplete: (status: MeshyStatusResponse) => {
        console.log('✅ Generation complete:', status);
        setActiveGeneration(prev => {
          if (!prev) return null;
          const updated = {
            ...prev,
            status: status.status as any,
            progress: 100,
            result: status,
          };
          saveGenerationState(updated);
          
          // Broadcast completion to other tabs
          meshyBroadcastManager.broadcastGenerationCompleted(
            prev.jobId, 
            status.status, 
            status
          );
          
          return updated;
        });
        setIsPolling(false);
      },
      onError: (error: Error) => {
        console.error('❌ Generation error:', error);
        setActiveGeneration(prev => {
          if (!prev) return null;
          const updated: MeshyGenerationState = {
            ...prev,
            status: 'FAILED',
          };
          saveGenerationState(updated);
          return updated;
        });
        setIsPolling(false);
      },
    };

    meshyBackgroundPoller.start(jobId, callbacks);
    setIsPolling(true);
  }, []);

  // Update generation progress
  const updateProgress = useCallback((progress: number, status: string) => {
    setActiveGeneration(prev => {
      if (!prev) return null;
      const updated: MeshyGenerationState = {
        ...prev,
        progress,
        status: status as MeshyGenerationState['status'],
      };
      saveGenerationState(updated);
      return updated;
    });
  }, []);

  // Update job ID (for when we get the real ID after starting with a temp one)
  const updateJobId = useCallback((newJobId: string) => {
    console.log('🔄 Updating job ID to:', newJobId);
    setActiveGeneration(prev => {
      if (!prev) return null;
      const updated: MeshyGenerationState = {
        ...prev,
        jobId: newJobId,
      };
      saveGenerationState(updated);
      
      // Stop polling old job ID and start with new one
      meshyBackgroundPoller.stop();
      resumePolling(newJobId);
      
      return updated;
    });
  }, [resumePolling]);

  // Complete generation with result
  const completeGeneration = useCallback((result: MeshyStatusResponse, glbBlob?: Blob) => {
    setActiveGeneration(prev => {
      if (!prev) return null;
      
      const updated: MeshyGenerationState = {
        ...prev,
        status: result.status,
        progress: 100,
        result,
        // Don't store blob URL in localStorage as it becomes invalid
        // The blob will be re-downloaded when restoring state
      };
      saveGenerationState(updated);
      return updated;
    });
    
    setIsPolling(false);
  }, []);

  // Cancel generation
  const cancelGeneration = useCallback(() => {
    console.log('🛑 Cancelling generation');
    
    setActiveGeneration(prev => {
      if (!prev) return null;
      const updated: MeshyGenerationState = {
        ...prev,
        status: 'CANCELLED',
      };
      saveGenerationState(updated);
      
      // Broadcast cancellation to other tabs
      meshyBroadcastManager.broadcastGenerationCancelled(prev.jobId);
      
      return updated;
    });
    
    meshyBackgroundPoller.stop();
    setIsPolling(false);
  }, []);

  // Clear generation state
  const clearGeneration = useCallback(() => {
    console.log('🧹 Clearing generation state');
    
    setActiveGeneration(null);
    clearGenerationState();
    meshyBackgroundPoller.stop();
    setIsPolling(false);
  }, []);

  // Resume generation (for when user returns to the app)
  const resumeGeneration = useCallback(() => {
    if (activeGeneration && (activeGeneration.status === 'QUEUED' || activeGeneration.status === 'RUNNING')) {
      console.log('🔄 Resuming generation:', activeGeneration.jobId);
      resumePolling(activeGeneration.jobId);
    }
  }, [activeGeneration, resumePolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Don't stop polling on unmount - let it continue in background
      // The polling will be resumed when the context is recreated
    };
  }, []);

  const value: MeshyGenerationContextType = {
    activeGeneration,
    startGeneration,
    updateProgress,
    updateJobId,
    completeGeneration,
    cancelGeneration,
    clearGeneration,
    resumeGeneration,
    isPolling,
  };

  return (
    <MeshyGenerationContext.Provider value={value}>
      {children}
    </MeshyGenerationContext.Provider>
  );
};

// Hook to use the context
export const useMeshyGeneration = (): MeshyGenerationContextType => {
  const context = useContext(MeshyGenerationContext);
  if (context === undefined) {
    throw new Error('useMeshyGeneration must be used within a MeshyGenerationProvider');
  }
  return context;
};
