// API Configuration Constants

// Modal API Configuration (EmbodiedGen)
export const MODAL_API_CONFIG = {
  BASE_URL: 'https://formverse--embodiedgen-api-fastapi-app.modal.run',
  ENDPOINTS: {
    HEALTH: '/health',
    GENERATE: '/generate',
    DOWNLOAD_GLB: '/download/glb',
    DOWNLOAD_URDF: '/download/urdf',
    DOWNLOAD_OBJ: '/download/obj',
    DOWNLOAD_GAUSSIAN: '/download/gaussian',
    DOWNLOAD_VIDEO: '/download/video',
  },
  TIMEOUTS: {
    HEALTH: 5000,
    GENERATE: 300000, // 5 minutes
    DOWNLOAD: 15000,
  }
};

// Meshy API Configuration
export const MESHY_API_CONFIG = {
  BASE_URL: 'https://formverse--meshy-3d-fastapi-app.modal.run',
  ENDPOINTS: {
    HEALTH: '/health',
    GENERATE: '/generate',
    RESULT: '/result',
    DOWNLOAD_GLB: '/download/glb',
    DOWNLOAD_PREVIEW: '/download/preview',
    DOWNLOAD_TEXTURE: '/download/texture',
  },
  TIMEOUTS: {
    HEALTH: 15000,
    GENERATE: 1800000, // 30 minutes
    STATUS: 10000,
    DOWNLOAD: 60000,
  },
  DEFAULTS: {
    AI_MODEL: 'meshy-5',
    ART_STYLE: 'realistic' as const,
    SHOULD_TEXTURE: true,
    MODERATION: true,
  }
};

// API Timeouts for different operations
export const API_TIMEOUTS = {
  HEALTH_CHECK: 5000,
  GENERATION: 1800000, // 30 minutes
  DOWNLOAD: 15000,
  STATUS_POLL: 10000,
};
