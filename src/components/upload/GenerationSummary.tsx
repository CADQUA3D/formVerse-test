import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Clock, 
  Sparkles, 
  RotateCcw,
  FileText,
  Coins
} from 'lucide-react';

interface GenerationSummaryProps {
  prompt: string;
  generationType: 'preview' | 'refined';
  creditsUsed: number;
  generationTime?: string;
  onReset: () => void;
}

export const GenerationSummary: React.FC<GenerationSummaryProps> = ({
  prompt,
  generationType,
  creditsUsed,
  generationTime,
  onReset
}) => {
  const getGenerationTypeLabel = () => {
    switch (generationType) {
      case 'preview':
        return 'Preview (Low Quality)';
      case 'refined':
        return 'Refined (High Quality)';
      default:
        return 'Generated';
    }
  };

  const getGenerationTypeColor = () => {
    switch (generationType) {
      case 'preview':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'refined':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-green-100 text-green-800 border-green-200';
    }
  };

  return (
    <Card className="border-green-200 bg-green-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-green-800">
          <CheckCircle className="h-5 w-5" />
          Model Generated Successfully!
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Generation Details */}
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <FileText className="h-4 w-4 mt-0.5 text-green-700" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800">Prompt:</p>
              <p className="text-sm text-green-700 mt-1 italic">"{prompt}"</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-green-700" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800">Type:</p>
              <Badge variant="outline" className={`text-xs mt-1 ${getGenerationTypeColor()}`}>
                {getGenerationTypeLabel()}
              </Badge>
            </div>
          </div>

          {generationTime && (
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-green-700" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800">Generated:</p>
                <p className="text-sm text-green-700 mt-1">{generationTime}</p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <Coins className="h-4 w-4 text-green-700" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800">Credits Used:</p>
              <p className="text-sm text-green-700 mt-1">{creditsUsed} credit{creditsUsed !== 1 ? 's' : ''}</p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <Button
            onClick={onReset}
            variant="outline"
            className="w-full border-green-300 text-green-700 hover:bg-green-100"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Generate New Model
          </Button>
        </div>

        {/* Help Text */}
        <div className="text-xs text-green-600 bg-green-100 p-3 rounded">
          <p className="font-medium mb-1">What's next?</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Review your 3D model in the viewer above</li>
            <li>Add a name and save it to your library</li>
            <li>Or refine it to high quality for better results</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
