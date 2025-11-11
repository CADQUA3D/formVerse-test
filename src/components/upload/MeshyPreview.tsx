import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Download, 
  Save, 
  Sparkles, 
  Clock, 
  FileText, 
  Image as ImageIcon,
  Loader2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { UniversalModelViewer } from '@/components/preview/UniversalModelViewer';
import { MeshyStatusResponse } from '@/services/meshyClient';
import { MESHY_API_CONFIG } from '@/constants/api';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ModelLoadError } from './ModelLoadError';

interface MeshyPreviewProps {
  jobId: string;
  result: MeshyStatusResponse;
  glbBlob: Blob | null;
  previewUrl?: string;
  modelName: string;
  onModelNameChange: (name: string) => void;
  onSave: () => void;
  onRefine: () => void;
  isRefining: boolean;
  canRefine: boolean;
  isSaving: boolean;
  isDownloadingGlb?: boolean;
}

export const MeshyPreview: React.FC<MeshyPreviewProps> = ({
  jobId,
  result,
  glbBlob,
  previewUrl,
  modelName,
  onModelNameChange,
  onSave,
  onRefine,
  isRefining,
  canRefine,
  isSaving,
  isDownloadingGlb = false
}) => {
  const [downloadProgress, setDownloadProgress] = useState<{ [key: string]: number }>({});

  // Create object URL for GLB blob
  const glbObjectUrl = React.useMemo(() => {
    console.log('🔄 MeshyPreview: Creating object URL for GLB blob:', {
      glbBlob: glbBlob ? {
        size: glbBlob.size,
        type: glbBlob.type
      } : null,
      isDownloadingGlb
    });
    
    if (!glbBlob) return null;
    const objectUrl = URL.createObjectURL(glbBlob);
    console.log('✅ MeshyPreview: Created object URL:', objectUrl);
    return objectUrl;
  }, [glbBlob, isDownloadingGlb]);

  // Clean up object URL on unmount
  React.useEffect(() => {
    return () => {
      if (glbObjectUrl) {
        URL.revokeObjectURL(glbObjectUrl);
      }
    };
  }, [glbObjectUrl]);

  const handleDownload = async (format: 'glb' | 'fbx' | 'usdz' | 'obj') => {
    const url = result.download_urls[format];
    if (!url) return;

    setDownloadProgress(prev => ({ ...prev, [format]: 0 }));

    try {
      const fullUrl = `${MESHY_API_CONFIG.BASE_URL}${url}`;
      const response = await fetch(fullUrl);
      
      if (!response.ok) {
        throw new Error(`Failed to download ${format} file`);
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `${modelName || 'meshy-model'}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(downloadUrl);
      setDownloadProgress(prev => ({ ...prev, [format]: 100 }));
      
      setTimeout(() => {
        setDownloadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[format];
          return newProgress;
        });
      }, 2000);
    } catch (error) {
      console.error(`Download failed for ${format}:`, error);
      setDownloadProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[format];
        return newProgress;
      });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <CheckCircle className="h-6 w-6 text-green-500" />
          <h2 className="text-2xl font-bold">3D Model Generated Successfully!</h2>
        </div>
        <p className="text-muted-foreground">
          Your model is ready. Review it below and add a name before saving.
        </p>
      </div>

      {/* Preview Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Preview Image & Metadata */}
        <div className="space-y-4">
          {/* Preview Thumbnail */}
          {previewUrl && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  Preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-square bg-muted rounded-lg overflow-hidden">
                  <img
                    src={previewUrl}
                    alt="3D Model Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Generation Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Generation Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-muted-foreground">Job ID</Label>
                  <p className="font-mono text-xs">{jobId}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">File Size</Label>
                  <p>{formatFileSize(result.bytes || 0)}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Generation Time</Label>
                  <p>{result.timings ? formatDuration(result.timings.end_to_end_ms) : 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <Badge variant="secondary">{result.status}</Badge>
                </div>
              </div>

              {/* Available Formats */}
              <div>
                <Label className="text-muted-foreground">Available Formats</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {Object.entries(result.have).map(([format, available]) => (
                    <Badge 
                      key={format} 
                      variant={available ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {format.toUpperCase()}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - 3D Model Viewer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              3D Model Viewer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-square bg-muted rounded-lg overflow-hidden">
              {glbObjectUrl ? (
                <ErrorBoundary
                  fallback={
                    <ModelLoadError
                      onRetry={() => {
                        // Force re-render by clearing and re-setting the blob
                        window.location.reload();
                      }}
                      onDownload={() => {
                        // Trigger download of the GLB file
                        if (result.model_urls?.glb) {
                          const downloadUrl = `${MESHY_API_CONFIG.BASE_URL}${result.model_urls.glb}`;
                          window.open(downloadUrl, '_blank');
                        }
                      }}
                    />
                  }
                >
                  <UniversalModelViewer
                    fileUrl={glbObjectUrl}
                    fileName={`${modelName || 'meshy-model'}.glb`}
                    className="w-full h-full"
                    showGrid={true}
                    showGizmo={true}
                    background="white"
                  />
                </ErrorBoundary>
              ) : isDownloadingGlb ? (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Downloading 3D model...</p>
                    <p className="text-xs text-muted-foreground mt-1">This may take a moment</p>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="text-center">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">3D model not available</p>
                    <p className="text-xs text-muted-foreground mt-1">Try refreshing the page</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Model Name Input */}
      <Card>
        <CardHeader>
          <CardTitle>Model Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="model-name">Model Name *</Label>
              <Input
                id="model-name"
                value={modelName}
                onChange={(e) => onModelNameChange(e.target.value)}
                placeholder="Enter a name for your 3D model"
                className="mt-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Download Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Download Files
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(['glb', 'fbx', 'usdz', 'obj'] as const).map((format) => {
              const isAvailable = result.have[format];
              const isDownloading = downloadProgress[format] !== undefined;
              const isDownloaded = downloadProgress[format] === 100;

              return (
                <div key={format} className="space-y-2">
                  <Button
                    variant={isAvailable ? "default" : "secondary"}
                    size="sm"
                    className="w-full"
                    disabled={!isAvailable || isDownloading}
                    onClick={() => handleDownload(format)}
                  >
                    {isDownloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isDownloaded ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span className="ml-2">{format.toUpperCase()}</span>
                  </Button>
                  
                  {isDownloading && (
                    <Progress value={downloadProgress[format]} className="h-1" />
                  )}
                  
                  {!isAvailable && (
                    <p className="text-xs text-muted-foreground text-center">
                      Not available
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={onSave}
              disabled={!modelName.trim() || isSaving || isRefining}
              className="flex-1"
              size="lg"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving Model...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Model
                </>
              )}
            </Button>
            
            {canRefine && (
              <Button
                onClick={onRefine}
                disabled={!modelName.trim() || isRefining || isSaving}
                variant="outline"
                className="flex-1"
                size="lg"
              >
                {isRefining ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Refining...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Refine Model (2 credits)
                  </>
                )}
              </Button>
            )}
          </div>
          
          {!modelName.trim() && (
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Please enter a model name to continue
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
