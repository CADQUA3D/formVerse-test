import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw, Download } from 'lucide-react';

interface ModelLoadErrorProps {
  onRetry?: () => void;
  onDownload?: () => void;
  error?: Error;
}

export const ModelLoadError: React.FC<ModelLoadErrorProps> = ({
  onRetry,
  onDownload,
  error
}) => {
  return (
    <Card className="border-red-200 bg-red-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-800">
          <AlertCircle className="h-5 w-5" />
          3D Model Failed to Load
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-red-700">
          <p className="font-medium">The 3D model could not be displayed in the viewer.</p>
          <p className="mt-1 text-red-600">
            This might be due to a corrupted file or an unsupported format.
          </p>
          {error && (
            <p className="mt-2 text-xs text-red-500">
              Error: {error.message}
            </p>
          )}
        </div>
        
        <div className="flex gap-2">
          {onRetry && (
            <Button
              onClick={onRetry}
              variant="outline"
              size="sm"
              className="border-red-300 text-red-700 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          )}
          {onDownload && (
            <Button
              onClick={onDownload}
              variant="outline"
              size="sm"
              className="border-blue-300 text-blue-700 hover:bg-blue-100"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Model
            </Button>
          )}
        </div>

        <div className="text-xs text-red-600 bg-red-100 p-3 rounded">
          <p className="font-medium mb-1">Troubleshooting:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Try refreshing the page</li>
            <li>Check your internet connection</li>
            <li>Download the model and open it in a 3D viewer</li>
            <li>Contact support if the issue persists</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
