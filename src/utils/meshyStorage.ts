import { MeshyStatusResponse } from '@/services/meshyClient';

export interface MeshyGenerationState {
  jobId: string;
  previewJobId?: string;
  status: 'QUEUED' | 'SUBMITTED' | 'RUNNING' | 'DOWNLOADING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';
  prompt: string;
  startedAt: number;
  progress: number;
  isRefining: boolean;
  modelName?: string;
  result?: MeshyStatusResponse;
  lastUpdated: number;
  generationType?: 'text' | 'image';
  imageFileName?: string;
}

const STORAGE_KEY = 'meshy_active_generation';
const STALE_THRESHOLD = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Save generation state to localStorage
 */
export const saveGenerationState = (state: MeshyGenerationState): void => {
  try {
    console.log('💾 meshyStorage.saveGenerationState: Saving state', state);
    const stateWithTimestamp = {
      ...state,
      lastUpdated: Date.now(),
    };
    const serialized = JSON.stringify(stateWithTimestamp);
    localStorage.setItem(STORAGE_KEY, serialized);
    console.log('✅ meshyStorage.saveGenerationState: Successfully saved', serialized.length, 'bytes');
  } catch (error) {
    console.error('❌ meshyStorage.saveGenerationState: Failed to save', error);
  }
};

/**
 * Load generation state from localStorage
 */
export const loadGenerationState = (): MeshyGenerationState | null => {
  try {
    console.log('🔄 meshyStorage.loadGenerationState: Loading from localStorage');
    const saved = localStorage.getItem(STORAGE_KEY);
    console.log('🔄 meshyStorage.loadGenerationState: Raw data', saved ? `${saved.length} bytes` : 'null');
    
    if (!saved) {
      console.log('ℹ️ meshyStorage.loadGenerationState: No saved state found');
      return null;
    }

    const state = JSON.parse(saved) as MeshyGenerationState;
    console.log('✅ meshyStorage.loadGenerationState: Parsed state', state);
    
    // Check if state is stale
    const age = Date.now() - state.startedAt;
    if (age > STALE_THRESHOLD) {
      console.log('⚠️ meshyStorage.loadGenerationState: State is stale, clearing');
      clearGenerationState();
      return null;
    }

    console.log('✅ meshyStorage.loadGenerationState: Returning valid state');
    return state;
  } catch (error) {
    console.error('❌ meshyStorage.loadGenerationState: Failed to load', error);
    clearGenerationState();
    return null;
  }
};

/**
 * Clear generation state from localStorage
 */
export const clearGenerationState = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear generation state:', error);
  }
};

/**
 * Update specific fields in the generation state
 */
export const updateGenerationState = (updates: Partial<MeshyGenerationState>): MeshyGenerationState | null => {
  const current = loadGenerationState();
  if (!current) return null;

  const updated = {
    ...current,
    ...updates,
    lastUpdated: Date.now(),
  };

  saveGenerationState(updated);
  return updated;
};

/**
 * Check if there's an active generation
 */
export const hasActiveGeneration = (): boolean => {
  const state = loadGenerationState();
  return state !== null && !['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(state.status);
};

/**
 * Get the current generation state
 */
export const getCurrentGeneration = (): MeshyGenerationState | null => {
  return loadGenerationState();
};

/**
 * Clean up stale generations on app initialization
 */
export const cleanupStaleGenerations = (): void => {
  const state = loadGenerationState();
  if (state) {
    const age = Date.now() - state.startedAt;
    if (age > STALE_THRESHOLD) {
      console.log('Cleaning up stale generation state');
      clearGenerationState();
    }
  }
};

/**
 * Create a new generation state
 */
export const createGenerationState = (
  jobId: string,
  prompt: string,
  previewJobId?: string,
  generationType: 'text' | 'image' = 'text',
  imageFileName?: string
): MeshyGenerationState => {
  return {
    jobId,
    previewJobId,
    status: 'QUEUED',
    prompt,
    startedAt: Date.now(),
    progress: 0,
    isRefining: false,
    modelName: generationType === 'image' ? (imageFileName || 'Generated Model') : prompt.substring(0, 50),
    lastUpdated: Date.now(),
    generationType,
    imageFileName,
  };
};

/**
 * Format elapsed time for display
 */
export const formatElapsedTime = (startedAt: number): string => {
  const elapsed = Date.now() - startedAt;
  const minutes = Math.floor(elapsed / 60000);
  const seconds = Math.floor((elapsed % 60000) / 1000);
  
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
};

/**
 * Check if generation is in a terminal state
 */
export const isTerminalState = (status: MeshyGenerationState['status']): boolean => {
  return ['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(status);
};

/**
 * Check if generation is in progress
 */
export const isInProgress = (status: MeshyGenerationState['status']): boolean => {
  return ['QUEUED', 'RUNNING'].includes(status);
};
