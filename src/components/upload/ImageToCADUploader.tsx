import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Upload, 
  Sparkles, 
  Image as ImageIcon, 
  Lightbulb, 
  Info,
  CheckCircle,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useCredits } from "@/hooks/useCredits";
import { deductCredits, getFeatureCost } from "@/utils/credits";
import { InsufficientCreditsModal } from "@/components/credits/InsufficientCreditsModal";

interface ImageToCADUploaderProps {
  onModelGenerated: (file: File, filePath: string, fileInfo: any, sourceImage?: string, videoUrl?: string) => void;
  uploading: boolean;
  setUploading: (uploading: boolean) => void;
}

type QualityOption = 'standard' | 'high';

export const ImageToCADUploader = ({ 
  onModelGenerated, 
  uploading,
  setUploading 
}: ImageToCADUploaderProps) => {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [selectedQuality, setSelectedQuality] = useState<QualityOption>('high');
  const [caption, setCaption] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [showInsufficientCredits, setShowInsufficientCredits] = useState(false);
  const [examples, setExamples] = useState<any[]>([]);
  const [dragActive, setDragActive] = useState(false);
  
  const { toast } = useToast();
  const { user } = useAuth();
  const { credits } = useCredits();

  // Load example models
  useEffect(() => {
    if (user) {
      loadExamples();
    }
  }, [user]);

  const loadExamples = async () => {
    try {
      const { data, error } = await supabase
        .from('vfusion3d_jobs')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'succeeded')
        .order('created_at', { ascending: false })
        .limit(3);

      if (!error && data) {
        setExamples(data);
      }
    } catch (error) {
      console.error('Error loading examples:', error);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleImageFile = (file: File) => {
    const validationError = validateImageFile(file);
    if (validationError) {
      toast({
        title: "Invalid file",
        description: validationError,
        variant: "destructive"
      });
      return;
    }

    setSelectedImage(file);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const validateImageFile = (file: File): string | null => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return "Invalid file type. Please upload JPG, PNG, or WEBP.";
    }
    
    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      return "Image is too large. Maximum size is 20MB.";
    }
    
    return null;
  };

  const handleGenerate = async () => {
    if (!selectedImage) {
      toast({
        title: "No image selected",
        description: "Please select an image to generate a 3D model",
        variant: "destructive"
      });
      return;
    }

    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to generate models",
        variant: "destructive"
      });
      return;
    }

    const featureKey = selectedQuality === 'high' ? 'IMAGE_TO_CAD_HIGH' : 'IMAGE_TO_CAD_LOW';
    const requiredCredits = getFeatureCost(featureKey);

    if (credits < requiredCredits) {
      setShowInsufficientCredits(true);
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(0);
    setUploading(true);

    try {
      // Deduct credits
      await deductCredits(user.id, featureKey);
      setGenerationProgress(10);

      // Upload image to storage
      const fileExt = selectedImage.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('model-images')
        .upload(fileName, selectedImage);

      if (uploadError) throw uploadError;
      setGenerationProgress(20);

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('model-images')
        .getPublicUrl(fileName);

      setGenerationProgress(30);

      // Call generation API
      const formData = new FormData();
      formData.append('input_image', selectedImage);
      if (caption) {
        formData.append('caption', caption);
      }
      formData.append('quality', selectedQuality);

      setGenerationProgress(40);

      const { data, error } = await supabase.functions.invoke('modal-image-to-cad', {
        body: formData,
      });

      if (error) throw error;

      setGenerationProgress(70);

      // Extract model URL from response
      let modelUrl = null;
      if (data && data.data && data.data[2]) {
        modelUrl = data.data[2];
      }

      if (!modelUrl || typeof modelUrl !== 'string') {
        throw new Error('Invalid response - no model generated');
      }

      setGenerationProgress(90);

      // Download the model
      const modelResponse = await fetch(modelUrl);
      const modelBlob = await modelResponse.blob();
      const modelFile = new File([modelBlob], `${caption || 'model'}.obj`, { type: 'model/obj' });

      setGenerationProgress(100);

      // Trigger success callback
      const fileInfo = {
        name: modelFile.name,
        size: modelFile.size,
        type: modelFile.type,
        extension: 'obj',
        sizeFormatted: formatFileSize(modelFile.size)
      };

      onModelGenerated(modelFile, modelUrl, fileInfo, publicUrl);

      toast({
        title: "Model generated!",
        description: "Your 3D model has been created successfully",
      });

      // Reload examples
      loadExamples();

    } catch (error: any) {
      console.error('Generation error:', error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate model. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
      setUploading(false);
      setGenerationProgress(0);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!user) {
    return (
      <Card className="p-8 bg-card/50 backdrop-blur-sm border-border/50">
        <div className="text-center space-y-4">
          <Sparkles className="h-12 w-12 mx-auto text-primary" />
          <h3 className="text-xl font-semibold">Sign in to Generate Models</h3>
          <p className="text-muted-foreground">
            Create stunning 3D models from images with AI
          </p>
          <Button onClick={() => window.location.href = '/auth'}>
            Sign In
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <InsufficientCreditsModal
        open={showInsufficientCredits}
        onOpenChange={setShowInsufficientCredits}
        requiredCredits={getFeatureCost(selectedQuality === 'high' ? 'IMAGE_TO_CAD_HIGH' : 'IMAGE_TO_CAD_LOW')}
        currentCredits={credits}
        featureName={`Image to CAD (${selectedQuality === 'high' ? 'High Quality' : 'Standard'})`}
      />

      {/* Main Generation Area */}
      <div className="lg:col-span-2 space-y-6">
        {/* Tab-style header */}
        <div className="flex items-center gap-2 border-b border-border/50 pb-2">
          <button className="flex items-center gap-2 px-4 py-2 rounded-t-lg bg-primary/10 border-t border-x border-primary/30">
            <ImageIcon className="h-4 w-4" />
            <span className="text-sm font-medium">Image</span>
          </button>
        </div>

        {/* Image Upload Area */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <Label className="text-base font-medium">Image</Label>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Lightbulb className="h-4 w-4" />
              <Info className="h-4 w-4" />
            </div>
          </div>
          
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-lg p-12 transition-all ${
              dragActive 
                ? 'border-primary bg-primary/5' 
                : 'border-border/50 hover:border-border bg-card/30'
            }`}
          >
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={(e) => e.target.files?.[0] && handleImageFile(e.target.files[0])}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            
            {imagePreview ? (
              <div className="flex flex-col items-center gap-4">
                <img 
                  src={imagePreview} 
                  alt="Preview" 
                  className="max-h-48 rounded-lg object-contain"
                />
                <p className="text-sm text-muted-foreground">{selectedImage?.name}</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="p-4 rounded-full bg-primary/10">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-base font-medium mb-1">Drag and drop/ Paste Image</p>
                  <p className="text-sm text-muted-foreground">
                    .png, .jpg, .jpeg, .webp | Max size : 20 MB
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quality Selection Cards */}
          {selectedImage && (
            <div className="grid grid-cols-2 gap-4 mt-4">
              <Card
                className={`p-4 cursor-pointer transition-all hover:border-primary/50 ${
                  selectedQuality === 'standard'
                    ? 'border-primary bg-primary/5'
                    : 'border-border/50 bg-card/30'
                }`}
                onClick={() => setSelectedQuality('standard')}
              >
                <div className="space-y-3">
                  <div className="aspect-square bg-muted/30 rounded-lg flex items-center justify-center overflow-hidden">
                    {imagePreview && (
                      <img 
                        src={imagePreview} 
                        alt="Standard preview" 
                        className="w-full h-full object-cover opacity-60"
                      />
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Standard</h4>
                    <p className="text-xs text-muted-foreground">
                      Preview your model in a video before confirming
                    </p>
                  </div>
                </div>
              </Card>

              <Card
                className={`p-4 cursor-pointer transition-all hover:border-primary/50 relative ${
                  selectedQuality === 'high'
                    ? 'border-primary bg-primary/5'
                    : 'border-border/50 bg-card/30'
                }`}
                onClick={() => setSelectedQuality('high')}
              >
                <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs">
                  Recommended
                </Badge>
                <div className="space-y-3">
                  <div className="aspect-square bg-muted/30 rounded-lg flex items-center justify-center overflow-hidden">
                    {imagePreview && (
                      <img 
                        src={imagePreview} 
                        alt="High quality preview" 
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">High Quality</h4>
                    <p className="text-xs text-muted-foreground">
                      Directly generate a high quality 3D model
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>

        {/* Caption Input */}
        {selectedImage && (
          <div className="space-y-3">
            <Label className="text-base font-medium">Caption your model</Label>
            <Input
              placeholder="Eg. Elephant in the room"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="bg-card/30 border-border/50"
            />
          </div>
        )}

        {/* Generation Info & Button */}
        {selectedImage && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <span>Video generation</span>
              <span>|</span>
              <span>1 min</span>
              <span>|</span>
              <span>{getFeatureCost(selectedQuality === 'high' ? 'IMAGE_TO_CAD_HIGH' : 'IMAGE_TO_CAD_LOW')} credits</span>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !selectedImage}
              className="w-full h-12 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating... {generationProgress}%
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate
                </>
              )}
            </Button>

            {isGenerating && (
              <Progress value={generationProgress} className="h-2" />
            )}
          </div>
        )}

        {/* Footer Stats */}
        <div className="text-center text-sm text-muted-foreground pt-8 border-t border-border/30">
          <span className="opacity-60">100 models generated today</span>
        </div>
      </div>

      {/* Examples Sidebar */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Examples</h3>
        
        <div className="space-y-4">
          {examples.length > 0 ? (
            examples.map((example) => (
              <Card key={example.id} className="p-3 bg-card/30 border-border/50">
                <div className="space-y-2">
                  <p className="text-sm font-medium truncate">
                    {example.image_url.split('/').pop()?.replace(/\.[^/.]+$/, "")}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="aspect-square bg-muted/30 rounded-lg overflow-hidden">
                      <img 
                        src={example.image_url} 
                        alt="Input" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="aspect-square bg-muted/30 rounded-lg flex items-center justify-center">
                      <CheckCircle className="h-8 w-8 text-primary" />
                    </div>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <p>No examples yet</p>
              <p className="text-xs mt-1">Generate your first model to see it here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
