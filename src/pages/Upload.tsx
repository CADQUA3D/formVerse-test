import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Navbar } from "@/components/navbar";
import { useToast } from "@/components/ui/use-toast";
import {
  Type,
  Image as ImageIcon,
  Upload as UploadIcon,
  History as HistoryIcon,
  Lightbulb,
  Info,
  Sparkles,
  Loader2,
  CheckCircle,
  Box,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FormIQAnalysisResult } from "@/services/formiq";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useMeshyGeneration } from "@/context/MeshyGenerationContext";
import { ModelInsightsService } from "@/services/modelInsights";
import { useCredits } from "@/hooks/useCredits";
import { deductCredits, getFeatureCost } from "@/utils/credits";
import { InsufficientCreditsModal } from "@/components/credits/InsufficientCreditsModal";
import { MeshyClient, createFileFromBlob } from "@/services/meshyClient";
import { MeshyPreview } from "@/components/upload/MeshyPreview";
import { GenerationSummary } from "@/components/upload/GenerationSummary";
import { isTerminalState, isInProgress } from "@/utils/meshyStorage";

// Global debug function for checking Meshy job status
declare global {
  interface Window {
    checkMeshyJob: (jobId: string) => Promise<any>;
    checkLocalStorage: () => void;
    clearMeshyState: () => void;
  }
}

// Import refactored components
import { FileUploader } from "@/components/upload/FileUploader";
import { FormIQAnalyzer } from "@/components/upload/FormIQAnalyzer";
import { Stepper } from "@/components/upload/Stepper";
import { DetailsForm } from "@/components/upload/DetailsForm";
import { MetadataForm, ModelMetadata } from "@/components/upload/MetadataForm";
import { PricingForm } from "@/components/upload/PricingForm";
import { ReviewForm } from "@/components/upload/ReviewForm";
import { UnifiedCADViewer } from "@/components/preview/UnifiedCADViewer";
import { useThumbnailGenerator } from "@/hooks/useThumbnailGenerator";

type TabType = "text" | "image" | "upload" | "history";
type QualityOption = "low" | "high";

const Upload = () => {
  const [searchParams] = useSearchParams();
  const defaultTab = (searchParams.get("tab") || "image") as TabType;

  const [activeTab, setActiveTab] = useState<TabType>(defaultTab);
  const [currentStep, setCurrentStep] = useState(1);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [modelPath, setModelPath] = useState<string | undefined>(undefined);
  const [fileInfo, setFileInfo] = useState<any>(null);
  const [modelMetadata, setModelMetadata] = useState<ModelMetadata | null>(
    null
  );
  const [aiGeneratedTags, setAiGeneratedTags] = useState<string[]>([]);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [suggestedPrice, setSuggestedPrice] = useState(1999);
  const [actualPrice, setActualPrice] = useState(1999);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [licenseType, setLicenseType] = useState<string>("commercial");

  const [modelName, setModelName] = useState<string>("");
  const [modelDescription, setModelDescription] = useState<string>("");
  const [qualityStatus, setQualityStatus] = useState<
    "approved" | "declined" | "reviewing"
  >("reviewing");
  const [qualityNotes, setQualityNotes] = useState<string>("");

  const [background, setBackground] = useState<
    "white" | "grey" | "black" | "custom"
  >("white");
  const [backgroundImage, setBackgroundImage] = useState<string | undefined>(
    undefined
  );

  const [uploadMethod, setUploadMethod] = useState<"file" | "image">("file");
  const [sourceImagePath, setSourceImagePath] = useState<string>("");
  const [imageUploading, setImageUploading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);

  // Generation states
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [selectedQuality, setSelectedQuality] = useState<QualityOption>("high");
  const [caption, setCaption] = useState("");
  const [textPrompt, setTextPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [showInsufficientCredits, setShowInsufficientCredits] = useState(false);
  const [examples, setExamples] = useState<any[]>([]);
  const [dragActive, setDragActive] = useState(false);

  // Meshy API states
  const [meshyJobId, setMeshyJobId] = useState<string | null>(null);
  const [meshyPreviewJobId, setMeshyPreviewJobId] = useState<string | null>(
    null
  );
  const [meshyStatus, setMeshyStatus] = useState<
    "idle" | "preview" | "refining" | "complete"
  >("idle");
  const [meshyApiStatus, setMeshyApiStatus] = useState<string>("idle");
  const [meshyPreviewUrl, setMeshyPreviewUrl] = useState<string | null>(null);

  // New Meshy preview workflow states
  const [showMeshyPreview, setShowMeshyPreview] = useState(false);
  const [failedImageIds, setFailedImageIds] = useState<Set<string>>(new Set());
  const [meshyResult, setMeshyResult] = useState<any>(null);
  const [meshyGlbBlob, setMeshyGlbBlob] = useState<Blob | null>(null);
  const [isRefining, setIsRefining] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [canRefine, setCanRefine] = useState(true);
  const [isDownloadingGlb, setIsDownloadingGlb] = useState(false);

  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { credits } = useCredits();
  const {
    activeGeneration,
    startGeneration,
    updateProgress,
    updateJobId,
    completeGeneration,
    clearGeneration,
    cancelGeneration,
    resumeGeneration,
  } = useMeshyGeneration();

  // FormIQ Analysis Results
  const [printabilityScore, setPrintabilityScore] = useState(0);
  const [materialRecommendations, setMaterialRecommendations] = useState<
    string[]
  >([]);
  const [printingTechniques, setPrintingTechniques] = useState<string[]>([]);
  const [designIssues, setDesignIssues] = useState<
    { issue: string; severity: string }[]
  >([]);
  const [oemCompatibility, setOemCompatibility] = useState<
    { name: string; score: number }[]
  >([]);

  const {
    isGenerating: thumbnailGenerating,
    thumbnailUrl,
    generateThumbnail,
    setThumbnailUrl,
  } = useThumbnailGenerator();

  // Load examples
  useEffect(() => {
    if (user && activeTab === "history") {
      loadExamples();
    }
  }, [user, activeTab]);

  // Resume from saved generation state on mount
  useEffect(() => {
    console.log("🔄 Upload.tsx: Checking for activeGeneration", {
      activeGeneration,
      activeTab,
    });

    if (activeGeneration) {
      // Clear failed generations - they shouldn't persist
      if (activeGeneration.status === "FAILED") {
        console.log("❌ Clearing failed generation from localStorage");
        clearGeneration();
        return;
      }

      // Check if we should restore this generation on current tab
      const shouldRestore =
        (activeTab === "text" && activeGeneration.generationType === "text") ||
        (activeTab === "image" && activeGeneration.generationType === "image");

      if (shouldRestore) {
        console.log(
          "✅ Found active generation, restoring state:",
          activeGeneration
        );

        // Update local state to match saved state
        setMeshyJobId(activeGeneration.jobId);
        setMeshyPreviewJobId(activeGeneration.previewJobId);
        setMeshyResult(activeGeneration.result);
        setModelName(activeGeneration.modelName || "");

        // For image-to-CAD, restore the image preview if available
        if (
          activeGeneration.generationType === "image" &&
          activeGeneration.imageFileName
        ) {
          console.log("🔄 Restoring image-to-CAD image preview...");
          // Note: We can't restore the actual image file, but we can show the filename
          // The image preview will be lost on refresh, but that's acceptable
        }

        // Re-download GLB file from Meshy API if we have a result
        if (activeGeneration.result?.model_urls?.glb) {
          console.log("🔄 Re-downloading GLB file for restored generation...");
          setIsDownloadingGlb(true);
          const glbUrl = `https://formverse--meshy-3d-fastapi-app.modal.run${activeGeneration.result.model_urls.glb}`;
          fetch(glbUrl)
            .then((response) => {
              if (!response.ok) throw new Error("Failed to download GLB");
              return response.blob();
            })
            .then((blob) => {
              console.log("✅ GLB file restored successfully");
              setMeshyGlbBlob(blob);
              setIsDownloadingGlb(false);
            })
            .catch((error) => {
              console.error("❌ Failed to restore GLB blob:", error);
              setIsDownloadingGlb(false);
              toast({
                title: "Failed to restore model",
                description:
                  "Could not download the generated model. Please try generating again.",
                variant: "destructive",
              });
            });
        }

        if (activeGeneration.result?.thumbnail_url) {
          setMeshyPreviewUrl(activeGeneration.result.thumbnail_url);
        }

        // Update UI state based on generation status
        if (isTerminalState(activeGeneration.status)) {
          // Generation is complete, show preview
          setIsGenerating(false);
          setGenerationProgress(100);
          setMeshyStatus("complete");
          setMeshyApiStatus(activeGeneration.status);
          setCanRefine(
            activeGeneration.status === "SUCCEEDED" &&
              !activeGeneration.isRefining &&
              activeGeneration.generationType !== "image"
          );
          setShowMeshyPreview(true);
        } else if (isInProgress(activeGeneration.status)) {
          // Generation is still in progress, show progress UI
          console.log("🔄 Restoring in-progress generation UI...");
          setIsGenerating(true);
          setGenerationProgress(activeGeneration.progress);
          setMeshyStatus("preview");
          setMeshyApiStatus(activeGeneration.status);
          setShowMeshyPreview(false);

          // Resume polling if not already active
          if (
            activeGeneration.status === "QUEUED" ||
            activeGeneration.status === "RUNNING"
          ) {
            console.log("🔄 Resuming polling for generation...");
            resumeGeneration();
          }
        }
      }
    }
  }, [activeGeneration, activeTab, resumeGeneration, toast, clearGeneration]);

  // Add global debug function for checking Meshy job status
  useEffect(() => {
    window.checkMeshyJob = async (jobId: string) => {
      try {
        console.log(`🔍 Checking Meshy job status for: ${jobId}`);
        const status = await MeshyClient.checkJobStatus(jobId);
        console.log(`📊 Job ${jobId} status:`, status);
        console.log(`🎯 Current UI Status:`, {
          meshyStatus,
          meshyApiStatus,
          isGenerating,
          showMeshyPreview,
        });
        return status;
      } catch (error) {
        console.error(`❌ Failed to check job ${jobId}:`, error);
        throw error;
      }
    };

    // Debug helpers for localStorage
    window.checkLocalStorage = () => {
      const data = localStorage.getItem("meshy_active_generation");
      console.log("📦 localStorage data:", data);
      if (data) {
        try {
          const parsed = JSON.parse(data);
          console.log("📦 Parsed localStorage:", parsed);
        } catch (e) {
          console.error("❌ Failed to parse localStorage:", e);
        }
      }
    };

    window.clearMeshyState = () => {
      localStorage.removeItem("meshy_active_generation");
      console.log("🗑️ Cleared Meshy state from localStorage");
      window.location.reload();
    };

    console.log("🛠️ Debug function available: window.checkMeshyJob(jobId)");
    console.log(
      "🛠️ Debug helpers available: window.checkLocalStorage(), window.clearMeshyState()"
    );
    console.log("🛠️ Current state:", {
      meshyStatus,
      meshyApiStatus,
      isGenerating,
      showMeshyPreview,
    });
  }, [meshyStatus, meshyApiStatus, isGenerating, showMeshyPreview]);

  const loadExamples = async () => {
    try {
      const { data, error } = await supabase
        .from("meshy_generations")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (!error && data) {
        setExamples(data);
      }
    } catch (error) {
      console.error("Error loading examples:", error);
    }
  };

  const getFileUrl = () => {
    if (!modelPath) return undefined;
    const isBlobUrl = modelPath.startsWith("blob:");
    const isModalUrl = modelPath.includes(
      "formversedude--cadqua-3d-api-fastapi-app.modal.run/download/"
    );
    const isCompleteUrl =
      modelPath.startsWith("http://") ||
      modelPath.startsWith("https://") ||
      isBlobUrl;

    if (isBlobUrl || isModalUrl || isCompleteUrl) {
      return modelPath;
    } else {
      const { data } = supabase.storage
        .from("3d-models")
        .getPublicUrl(modelPath);
      return data.publicUrl;
    }
  };

  const handleFileSelected = async (
    file: File,
    filePath: string,
    extractedFileInfo: any,
    sourceImage?: string,
    videoUrl?: string
  ) => {
    setModelFile(file);
    setModelPath(filePath);
    setFileInfo(extractedFileInfo);
    setModelName(file.name.split(".")[0]);
    setAnalyzing(true);

    if (sourceImage) {
      setSourceImagePath(sourceImage);
      setUploadMethod("image");
    } else {
      setUploadMethod("file");
    }

    if (videoUrl) {
      setVideoUrl(videoUrl);
    }

    setThumbnailUrl(null);
    setCurrentStep(2);
  };

  const handleAnalysisComplete = (result: FormIQAnalysisResult) => {
    setPrintabilityScore(result.printabilityScore);
    setMaterialRecommendations(result.materialRecommendations);
    setPrintingTechniques(result.printingTechniques);
    setDesignIssues(result.designIssues);
    setOemCompatibility(result.oemCompatibility);
    setQualityStatus(result.qualityStatus);
    setQualityNotes(result.qualityNotes || "");

    const insights = ModelInsightsService.generateInsights(
      modelName,
      modelDescription
    );
    setAiGeneratedTags(insights.tags);
    setMaterialRecommendations([
      ...result.materialRecommendations,
      ...insights.materialRecommendations,
    ]);
    setPrintingTechniques([
      ...result.printingTechniques,
      ...insights.printingTechniques,
    ]);

    const newPrice =
      Math.floor((1500 + result.printabilityScore * 25) / 100) * 100;
    setSuggestedPrice(newPrice);
    setActualPrice(newPrice);

    setAnalyzing(false);
    setAnalysisComplete(true);

    if (result.qualityStatus === "approved") {
      setCurrentStep(2);
    }
  };

  const handleMetadataSubmit = (metadata: ModelMetadata) => {
    setModelMetadata(metadata);
    setCurrentStep(4);
  };

  const handleDetailsSubmit = (
    name: string,
    description: string,
    tags: string[]
  ) => {
    setModelName(name);
    setModelDescription(description);
    setCustomTags(tags);

    const insights = ModelInsightsService.generateInsights(name, description);
    setAiGeneratedTags(insights.tags);

    setCurrentStep(3);
  };

  const handlePricingSubmit = (price: number, license: string) => {
    setActualPrice(price);
    setLicenseType(license);
    setCurrentStep(5);
  };

  const handleSubmit = async () => {
    if (!modelPath || !modelMetadata || !modelFile) {
      toast({
        title: "Error",
        description: "Missing required model data",
        variant: "destructive",
      });
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to save your model.",
          variant: "destructive",
        });
        return;
      }

      const category = modelMetadata.industry.toLowerCase();
      const insights = ModelInsightsService.generateInsights(
        modelName,
        modelDescription
      );
      const allTags = [...insights.tags, ...customTags];

      const { data: modelData, error: modelError } = await supabase
        .from("models")
        .insert({
          user_id: user.id,
          name: modelName,
          description: modelDescription,
          file_path: modelPath,
          file_size: modelFile.size,
          file_type: modelFile.type || fileInfo?.type,
          tags: allTags,
          price: actualPrice / 100,
          license_type: licenseType,
          printability_score: printabilityScore,
          material_recommendations: materialRecommendations,
          printing_techniques: printingTechniques,
          design_issues: designIssues,
          oem_compatibility: oemCompatibility,
          preview_image: thumbnailUrl,
          status: "draft",
          category: category,
          difficulty_level: modelMetadata.complexity,
          view_count: 0,
          downloads: 0,
          quality_status: qualityStatus,
          quality_checked_at: new Date().toISOString(),
          quality_notes: qualityNotes,
        })
        .select()
        .single();

      if (modelError) {
        console.error("Error creating model:", modelError);
        toast({
          title: "Upload failed",
          description:
            modelError.message || "An error occurred while saving your model.",
          variant: "destructive",
        });
        return;
      }

      const { error: analysisError } = await supabase
        .from("formiq_analyses")
        .insert({
          model_id: modelData.id,
          printability_score: printabilityScore,
          material_recommendations: materialRecommendations,
          printing_techniques: printingTechniques,
          design_issues: designIssues,
          oem_compatibility: oemCompatibility,
        });

      if (analysisError) {
        console.error("Error saving analysis:", analysisError);
      }

      toast({
        title: "Model uploaded successfully!",
        description: "Your model has been uploaded and is now available.",
      });

      setTimeout(() => {
        navigate("/dashboard");
      }, 2000);
    } catch (error) {
      console.error("Error publishing model:", error);
      toast({
        title: "Upload failed",
        description: "An error occurred. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      if (activeTab === "image") {
        handleImageFile(e.dataTransfer.files[0]);
      } else if (activeTab === "upload") {
        // Handle 3D model file
      }
    }
  };

  const handleImageFile = (file: File) => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file",
        description: "Please upload JPG, PNG, or WEBP",
        variant: "destructive",
      });
      return;
    }

    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Maximum size is 20MB",
        variant: "destructive",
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

  const handleGenerate = async () => {
    if (activeTab === "text" && !textPrompt) {
      toast({
        title: "No prompt provided",
        description: "Please enter a text prompt",
        variant: "destructive",
      });
      return;
    }

    if (activeTab === "image" && !selectedImage) {
      toast({
        title: "No image selected",
        description: "Please select an image",
        variant: "destructive",
      });
      return;
    }

    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to generate models",
        variant: "destructive",
      });
      return;
    }

    // For text-to-CAD, always start with preview (1 credit)
    const featureKey =
      activeTab === "text"
        ? "TEXT_TO_CAD_PREVIEW"
        : selectedQuality === "high"
        ? "IMAGE_TO_CAD_HIGH"
        : "IMAGE_TO_CAD_LOW";
    const requiredCredits = getFeatureCost(featureKey);

    if (credits < requiredCredits) {
      setShowInsufficientCredits(true);
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(0);
    setMeshyStatus("idle");
    setMeshyApiStatus("idle");
    setMeshyJobId(null);
    setMeshyPreviewJobId(null);
    setMeshyPreviewUrl(null);
    setShowMeshyPreview(false);
    setMeshyResult(null);
    setMeshyGlbBlob(null);

    try {
      await deductCredits(user.id, featureKey);
      setGenerationProgress(10);

      if (activeTab === "text") {
        // Text to CAD using Meshy API - always start with preview
        const meshyClient = new MeshyClient();

        // Set up event handlers
        meshyClient.setEventHandlers({
          onProgress: (event) => {
            setGenerationProgress(event.progress);
            setMeshyStatus("preview");
            // Update API status based on the event
            if (event.step === "preview") {
              setMeshyApiStatus("RUNNING");
            } else if (event.step === "refine") {
              setMeshyApiStatus("RUNNING");
            }
            // Update context with progress
            updateProgress(event.progress, "RUNNING");
          },
          onError: (event) => {
            console.error("Meshy Error:", event.error);
            setMeshyApiStatus("FAILED");
            toast({
              title: "Generation Error",
              description: event.error.message,
              variant: "destructive",
            });
          },
          onComplete: (event) => {
            console.log("Meshy Complete:", event);
            setMeshyStatus("complete");
            setMeshyApiStatus("SUCCEEDED");
            // Note: Context completion will be handled after we get the full result
            // The event here doesn't have the full status response yet
          },
        });

        toast({
          title: "Text-to-3D Preview Started",
          description: "Generating preview model...",
        });

        // Generate preview only (low quality)
        const result = await meshyClient.completeTextTo3DWorkflow(
          textPrompt,
          "low", // Always start with low quality (preview)
          {
            ai_model: "meshy-5",
            art_style: "realistic",
            should_texture: true,
            moderation: true,
          }
        );

        // Store the results for preview display
        console.log("🎯 Storing Meshy results:", {
          jobId: result.jobId,
          previewJobId: result.previewJobId,
          result: result.result,
          glbBlob: result.glbBlob
            ? {
                size: result.glbBlob.size,
                type: result.glbBlob.type,
              }
            : null,
          previewUrl: result.previewUrl,
        });

        setMeshyJobId(result.jobId);
        setMeshyPreviewJobId(result.previewJobId);
        setMeshyResult(result.result);
        setMeshyGlbBlob(result.glbBlob);
        setMeshyPreviewUrl(result.previewUrl);

        // Set initial model name
        const initialModelName = textPrompt.substring(0, 50);
        setModelName(initialModelName);

        // Save to database immediately for history
        try {
          const { error: saveError } = await supabase
            .from("meshy_generations")
            .insert({
              user_id: user.id,
              job_id: result.jobId,
              preview_job_id: result.previewJobId,
              generation_type: "text",
              prompt: textPrompt,
              model_name: initialModelName,
              status: "succeeded",
              preview_url: result.previewUrl,
              result_data: result.result,
            } as any);

          if (saveError) {
            console.error("Failed to save generation to database:", saveError);
          } else {
            console.log("✅ Generation saved to database");
          }
        } catch (error) {
          console.error("Error saving to database:", error);
        }

        // Start generation in context (this will start background polling)
        startGeneration(result.jobId, textPrompt, result.previewJobId);

        // Complete generation in context with the result
        completeGeneration(result.result, result.glbBlob);

        // Show the preview instead of proceeding to upload flow
        setShowMeshyPreview(true);
        setCanRefine(true);

        // Reload examples to show the new generation
        loadExamples();

        toast({
          title: "Preview Generated Successfully!",
          description: "Review your model and choose to save or refine.",
        });
      } else if (activeTab === "image" && selectedQuality === "high") {
        // Image to CAD using Meshy API

        // Set initial model name from image filename
        const initialModelName = selectedImage.name.replace(/\.[^/.]+$/, "");

        const meshyClient = new MeshyClient();

        // Start with a temporary job ID - will be updated when we get the real one
        const tempJobId = `temp_${Date.now()}`;

        // Start generation in context immediately so state is saved
        startGeneration(
          tempJobId,
          initialModelName,
          undefined,
          "image",
          selectedImage.name
        );

        // Set up event handlers with context updates
        meshyClient.setEventHandlers({
          onProgress: (event) => {
            console.log("📊 Image-to-CAD progress:", event.progress);
            setGenerationProgress(event.progress);
            setMeshyStatus("preview");
            setMeshyApiStatus("RUNNING");

            // Update progress in context
            updateProgress(event.progress, "RUNNING");
          },
          onError: (event) => {
            console.error("Meshy Error:", event.error);
            setMeshyApiStatus("FAILED");

            // Cancel generation in context
            cancelGeneration();

            toast({
              title: "Generation Error",
              description: event.error.message,
              variant: "destructive",
            });
          },
          onComplete: (event) => {
            console.log("Meshy Complete:", event);
            setMeshyStatus("complete");
            setMeshyApiStatus("SUCCEEDED");
          },
        });

        toast({
          title: "Image-to-3D Generation Started",
          description: "Generating 3D model from your image...",
        });

        // Generate 3D model from image
        const result = await meshyClient.completeImageTo3DWorkflow(
          selectedImage,
          {
            ai_model: "meshy-5",
            art_style: "realistic",
            should_texture: true,
            moderation: true,
          }
        );

        // Store the results for preview display
        console.log("🎯 Storing Meshy image results:", {
          jobId: result.jobId,
          result: result.result,
          glbBlob: result.glbBlob
            ? {
                size: result.glbBlob.size,
                type: result.glbBlob.type,
              }
            : null,
          previewUrl: result.previewUrl,
        });

        // Update the context with the real job ID now that we have it
        console.log("🔄 Updating context with real job ID:", result.jobId);
        updateJobId(result.jobId);

        setMeshyJobId(result.jobId);
        setMeshyResult(result.result);
        setMeshyGlbBlob(result.glbBlob);
        setMeshyPreviewUrl(result.previewUrl);
        setModelName(initialModelName);

        // Upload source image to storage for history
        let sourceImageUrl: string | undefined;
        try {
          const imageFileExt = selectedImage.name.split(".").pop();
          const imageFileName = `${user.id}/${Date.now()}.${imageFileExt}`;

          const { error: uploadImageError } = await supabase.storage
            .from("model-images")
            .upload(imageFileName, selectedImage);

          if (!uploadImageError) {
            const {
              data: { publicUrl },
            } = supabase.storage
              .from("model-images")
              .getPublicUrl(imageFileName);
            sourceImageUrl = publicUrl;
          }
        } catch (error) {
          console.error("Failed to upload source image:", error);
        }

        // Save to database immediately for history
        try {
          const { error: saveError } = await supabase
            .from("meshy_generations")
            .insert({
              user_id: user.id,
              job_id: result.jobId,
              generation_type: "image",
              source_image_url: sourceImageUrl,
              model_name: initialModelName,
              status: "succeeded",
              preview_url: result.previewUrl,
              result_data: result.result,
              glb_url: result.result?.model_urls?.glb,
            } as any);

          if (saveError) {
            console.error("Failed to save generation to database:", saveError);
          } else {
            console.log("✅ Generation saved to database");
          }
        } catch (error) {
          console.error("Error saving to database:", error);
        }

        // Complete generation in context with the result (keeps it in activeGeneration until user dismisses)
        completeGeneration(result.result, result.glbBlob);

        // Show the preview
        setShowMeshyPreview(true);
        setCanRefine(false); // Image-to-CAD doesn't have refine option

        // Reload examples to show the new generation
        loadExamples();

        toast({
          title: "3D Model Generated Successfully!",
          description: "Your image has been converted to a 3D model.",
        });
      } else {
        // Low quality image-to-CAD (deferred - will use Trellis/Embodigen later)
        toast({
          title: "Generation started",
          description: "Your model is being generated",
        });

        // TODO: Implement low quality image-to-CAD with Trellis/Embodigen
        setGenerationProgress(100);
      }
    } catch (error: any) {
      console.error("Generation error:", error);

      // Clear failed generation from context
      cancelGeneration();

      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate model",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      if (activeTab !== "text") {
        setGenerationProgress(0);
      }
    }
  };

  const handleRefine = async () => {
    if (!user || !meshyPreviewJobId) {
      toast({
        title: "Error",
        description: "No preview job found to refine",
        variant: "destructive",
      });
      return;
    }

    const requiredCredits = getFeatureCost("TEXT_TO_CAD_REFINE");
    if (credits < requiredCredits) {
      setShowInsufficientCredits(true);
      return;
    }

    setIsRefining(true);
    setMeshyStatus("refining");

    try {
      await deductCredits(user.id, "TEXT_TO_CAD_REFINE");

      const meshyClient = new MeshyClient();

      // Set up event handlers for refinement
      meshyClient.setEventHandlers({
        onProgress: (event) => {
          setGenerationProgress(event.progress);
          setMeshyStatus("refining");
          setMeshyApiStatus("RUNNING");
        },
        onError: (event) => {
          console.error("Refinement Error:", event.error);
          setMeshyApiStatus("FAILED");
          toast({
            title: "Refinement Error",
            description: event.error.message,
            variant: "destructive",
          });
        },
        onComplete: (event) => {
          console.log("Refinement Complete:", event.result);
          setMeshyStatus("complete");
          setMeshyApiStatus("SUCCEEDED");
        },
      });

      toast({
        title: "Model Refinement Started",
        description: "Enhancing your model to high quality...",
      });

      // Refine the preview
      const refineResponse = await meshyClient.refinePreview(
        meshyPreviewJobId,
        {
          ai_model: "meshy-5",
          art_style: "realistic",
          should_texture: true,
          moderation: true,
        }
      );

      // Poll for refinement completion
      const refinedResult = await meshyClient.pollUntilComplete(
        refineResponse.job_id,
        (status) => {
          setGenerationProgress(50 + (status.remote_progress || 0) * 0.5);
        }
      );

      // Download the refined GLB
      const refinedGlbBlob = await meshyClient.downloadGLB(
        refineResponse.job_id
      );

      // Get refined preview URL
      let refinedPreviewUrl: string | undefined;
      try {
        refinedPreviewUrl = await meshyClient.downloadPreview(
          refineResponse.job_id
        );
      } catch (error) {
        console.warn("Could not get refined preview URL:", error);
      }

      // Update the preview with refined results
      setMeshyJobId(refineResponse.job_id);
      setMeshyResult(refinedResult);
      setMeshyGlbBlob(refinedGlbBlob);
      setMeshyPreviewUrl(refinedPreviewUrl);
      setCanRefine(false); // Can't refine again

      toast({
        title: "Model Refined Successfully!",
        description: "Your high-quality model is ready.",
      });
    } catch (error: any) {
      console.error("Refinement error:", error);
      toast({
        title: "Refinement failed",
        description: error.message || "Failed to refine model",
        variant: "destructive",
      });
    } finally {
      setIsRefining(false);
    }
  };

  const handleSaveModel = async () => {
    if (!user || !meshyGlbBlob || !modelName.trim()) {
      toast({
        title: "Error",
        description: "Missing required information to save model",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);

    try {
      // Create File object from GLB blob
      const filename = `meshy-model-${meshyJobId}.glb`;
      const modelFile = createFileFromBlob(meshyGlbBlob, filename);

      // Set the model file to trigger the upload flow
      setModelFile(modelFile);

      toast({
        title: "Model Saved Successfully!",
        description: "Your model is ready for analysis and upload.",
      });

      // Proceed to FormIQ analysis
      setCurrentStep(2);
      setAnalysisComplete(false);
      setShowMeshyPreview(false);

      // Clear the generation state since model is now saved
      clearGeneration();
    } catch (error: any) {
      console.error("Save error:", error);
      toast({
        title: "Save failed",
        description: error.message || "Failed to save model",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    console.log("🔄 Resetting generation state...");

    // Clear all Meshy-related state
    setShowMeshyPreview(false);
    setMeshyResult(null);
    setMeshyGlbBlob(null);
    setMeshyJobId(null);
    setMeshyPreviewJobId(null);
    setMeshyPreviewUrl(null);
    setModelName("");
    setTextPrompt("");
    setIsDownloadingGlb(false);
    setIsRefining(false);
    setIsSaving(false);
    setCanRefine(true);
    setMeshyStatus("idle");
    setMeshyApiStatus("idle");
    setGenerationProgress(0);
    setIsGenerating(false);

    // Clear from context
    clearGeneration();

    toast({
      title: "Reset Complete",
      description: "Ready to generate a new model.",
    });
  };

  const tabs = [
    { id: "text" as TabType, label: "Text to CAD", icon: Type },
    { id: "image" as TabType, label: "Image to CAD", icon: ImageIcon },
    { id: "upload" as TabType, label: "Upload Model", icon: UploadIcon },
    { id: "history" as TabType, label: "History", icon: HistoryIcon },
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <main className="flex-grow container mx-auto py-16 flex items-center justify-center pt-24">
          <Card className="max-w-md bg-card/50 backdrop-blur-sm border-border/50">
            <CardContent className="pt-6 text-center space-y-4">
              <Sparkles className="h-12 w-12 mx-auto text-primary" />
              <h3 className="text-xl font-semibold">
                Sign in to Upload Models
              </h3>
              <p className="text-muted-foreground">
                Create and upload 3D models with AI assistance
              </p>
              <Button onClick={() => (window.location.href = "/auth")}>
                Sign In
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (currentStep > 1 && modelFile) {
    return (
      <div className="min-h-screen flex flex-col bg-muted/30 pt-24">
        <Navbar />

        <div className="container py-8 max-w-5xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-1">Upload New Model</h1>
            <p className="text-muted-foreground">
              Complete the details for your model
            </p>
          </div>

          <div className="mb-8">
            <div className="flex items-center justify-between">
              {[
                { step: 1, label: "Upload & Analysis" },
                { step: 2, label: "Model Details" },
                { step: 3, label: "Metadata" },
                { step: 4, label: "Pricing" },
                { step: 5, label: "Review" },
              ].map((item, index) => (
                <div key={item.step} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      currentStep >= item.step
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {item.step}
                  </div>
                  <span
                    className={`ml-2 text-sm ${
                      currentStep >= item.step
                        ? "text-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {item.label}
                  </span>
                  {index < 4 && (
                    <div
                      className={`w-12 h-px mx-4 ${
                        currentStep > item.step ? "bg-primary" : "bg-muted"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {modelFile && fileInfo && modelPath && (
            <div className="mb-6">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-lg font-semibold mb-4">
                    CAD Model Preview
                  </h3>

                  <UnifiedCADViewer
                    fileUrl={getFileUrl() || ""}
                    fileName={modelFile.name}
                    width={800}
                    height={400}
                    showControls={true}
                    autoRotate={false}
                    onClose={() => {}}
                    videoUrl={videoUrl}
                  />
                </CardContent>
              </Card>
            </div>
          )}

          {currentStep === 2 && (
            <DetailsForm
              aiGeneratedTags={aiGeneratedTags}
              initialName={modelName}
              initialDescription={modelDescription}
              onContinue={handleDetailsSubmit}
              onBack={() => setCurrentStep(1)}
            />
          )}

          {currentStep === 3 && (
            <MetadataForm
              onContinue={handleMetadataSubmit}
              onBack={() => setCurrentStep(2)}
            />
          )}

          {currentStep === 4 && modelMetadata && (
            <PricingForm
              suggestedPrice={suggestedPrice}
              modelName={modelName}
              description={modelDescription}
              printabilityScore={printabilityScore}
              onContinue={handlePricingSubmit}
              onBack={() => setCurrentStep(3)}
            />
          )}

          {currentStep === 5 && modelMetadata && (
            <ReviewForm
              modelName={modelName}
              modelFile={modelFile}
              printabilityScore={printabilityScore}
              materialRecommendations={materialRecommendations}
              printingTechniques={printingTechniques}
              designIssues={designIssues}
              actualPrice={actualPrice}
              onSubmit={handleSubmit}
              onBack={() => setCurrentStep(4)}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <InsufficientCreditsModal
        open={showInsufficientCredits}
        onOpenChange={setShowInsufficientCredits}
        requiredCredits={getFeatureCost(
          activeTab === "text"
            ? "TEXT_TO_CAD_PREVIEW"
            : selectedQuality === "high"
            ? "IMAGE_TO_CAD_HIGH"
            : "IMAGE_TO_CAD_LOW"
        )}
        currentCredits={credits}
        featureName={`${
          activeTab === "text" ? "Text to CAD Preview" : "Image to CAD"
        }`}
      />

      <div className="container py-8 max-w-5xl pt-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tab Navigation */}
            <div className="flex items-center gap-2 border-b border-border/50">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? "border-primary bg-primary/10"
                        : "border-transparent hover:bg-muted/50"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-sm font-medium hidden sm:inline">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <Card className="bg-card/30 border-border/50">
              <CardContent className="pt-6 space-y-6">
                {/* Text to CAD */}
                {activeTab === "text" && (
                  <>
                    {showMeshyPreview && meshyResult ? (
                      <GenerationSummary
                        prompt={textPrompt}
                        generationType={canRefine ? "preview" : "refined"}
                        creditsUsed={canRefine ? 1 : 2}
                        generationTime="Just now"
                        onReset={handleReset}
                      />
                    ) : (
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-base font-medium">
                            Prompt
                          </label>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Lightbulb className="h-4 w-4" />
                            <Info className="h-4 w-4" />
                          </div>
                        </div>
                        <Textarea
                          placeholder="Eg. Elephant in the room of a huge skyscraper of NYC, wearing jeans"
                          value={textPrompt}
                          onChange={(e) => setTextPrompt(e.target.value)}
                          className="min-h-[100px] bg-card/50 border-border/50"
                          disabled={isGenerating}
                        />
                      </div>
                    )}

                    {/* Generation Status Display */}
                    {isGenerating && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                          <div>
                            <h4 className="font-semibold text-blue-800">
                              {meshyApiStatus === "QUEUED" && "Job Queued..."}
                              {meshyApiStatus === "RUNNING" &&
                                (meshyStatus === "preview"
                                  ? "Generating Preview..."
                                  : "Refining to High Quality...")}
                              {meshyApiStatus === "SUCCEEDED" &&
                                "Generation Complete!"}
                              {meshyApiStatus === "FAILED" &&
                                "Generation Failed"}
                              {meshyApiStatus === "idle" &&
                                "Starting Generation..."}
                            </h4>
                            <p className="text-sm text-blue-600">
                              {meshyApiStatus === "QUEUED" &&
                                "Your job is in the queue, waiting to start..."}
                              {meshyApiStatus === "RUNNING" &&
                                (meshyStatus === "preview"
                                  ? "Creating a quick preview of your 3D model (~5-10 min)"
                                  : "Enhancing the model with high-quality details (~5-10 min)")}
                              {meshyApiStatus === "SUCCEEDED" &&
                                "Your 3D model is ready!"}
                              {meshyApiStatus === "FAILED" &&
                                "There was an error generating your model"}
                              {meshyApiStatus === "idle" &&
                                "Initializing generation process..."}
                            </p>
                          </div>
                        </div>
                        <Progress value={generationProgress} className="h-2" />
                        <p className="text-xs text-blue-600 mt-2">
                          {generationProgress}% complete
                        </p>
                      </div>
                    )}

                    {/* Preview Image Display */}
                    {meshyPreviewUrl && !isGenerating && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <h4 className="font-semibold text-green-800 mb-3">
                          Preview Generated
                        </h4>
                        <div className="flex items-start gap-4">
                          <img
                            src={meshyPreviewUrl}
                            alt="3D Model Preview"
                            className="w-24 h-24 object-cover rounded-lg border border-green-300"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="flex-1">
                            <p className="text-sm text-green-700 mb-2">
                              Your 3D model preview is ready! The full model
                              will be available shortly.
                            </p>
                            {selectedQuality === "low" && (
                              <p className="text-xs text-green-600">
                                This is a low-quality preview. For high-quality
                                results, select "High Quality" and generate
                                again.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Generate Preview Button */}
                    {textPrompt && !isGenerating && !showMeshyPreview && (
                      <div className="text-center">
                        <Button
                          onClick={handleGenerate}
                          disabled={isGenerating}
                          size="lg"
                          className="w-full max-w-md"
                        >
                          <Sparkles className="h-4 w-4 mr-2" />
                          Generate Preview (1 credit)
                        </Button>
                        <p className="text-sm text-muted-foreground mt-2">
                          Create a preview model in ~5-10 minutes. You can
                          refine it later for higher quality.
                        </p>
                      </div>
                    )}
                  </>
                )}

                {/* Meshy Preview Display */}
                {showMeshyPreview && meshyResult && meshyGlbBlob && (
                  <MeshyPreview
                    jobId={meshyJobId || ""}
                    result={meshyResult}
                    glbBlob={meshyGlbBlob}
                    previewUrl={meshyPreviewUrl || undefined}
                    modelName={modelName}
                    onModelNameChange={setModelName}
                    onSave={handleSaveModel}
                    onRefine={handleRefine}
                    isRefining={isRefining}
                    canRefine={canRefine}
                    isSaving={isSaving}
                  />
                )}

                {/* Image to CAD */}
                {activeTab === "image" && (
                  <>
                    {/* Show Meshy Preview if available */}
                    {showMeshyPreview && meshyResult && meshyGlbBlob ? (
                      <MeshyPreview
                        jobId={meshyJobId || ""}
                        result={meshyResult}
                        glbBlob={meshyGlbBlob}
                        previewUrl={meshyPreviewUrl || undefined}
                        modelName={modelName}
                        onModelNameChange={setModelName}
                        onSave={handleSaveModel}
                        onRefine={() => {}} // No refine for image-to-CAD
                        isRefining={false}
                        canRefine={false}
                        isSaving={isSaving}
                      />
                    ) : (
                      <>
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <label className="text-base font-medium">
                              Image
                            </label>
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
                                ? "border-primary bg-primary/5"
                                : "border-border/50 hover:border-border bg-card/30"
                            }`}
                          >
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp"
                              onChange={(e) =>
                                e.target.files?.[0] &&
                                handleImageFile(e.target.files[0])
                              }
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              disabled={isGenerating}
                            />

                            {imagePreview ? (
                              <div className="flex flex-col items-center gap-4">
                                <img
                                  src={imagePreview}
                                  alt="Preview"
                                  className="max-h-48 rounded-lg object-contain"
                                />
                                <p className="text-sm text-muted-foreground">
                                  {selectedImage?.name}
                                </p>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center gap-3 text-center">
                                <div className="p-4 rounded-full bg-primary/10">
                                  <ImageIcon className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                  <p className="text-base font-medium mb-1">
                                    Drag and drop/ Paste Image
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    .png, .jpg, .jpeg, .webp | Max size : 20 MB
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Generation Status Display */}
                        {isGenerating && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                              <div>
                                <h4 className="font-semibold text-blue-800">
                                  {meshyApiStatus === "QUEUED" &&
                                    "Job Queued..."}
                                  {meshyApiStatus === "RUNNING" &&
                                    "Generating 3D Model..."}
                                  {meshyApiStatus === "SUCCEEDED" &&
                                    "Generation Complete!"}
                                  {meshyApiStatus === "FAILED" &&
                                    "Generation Failed"}
                                  {meshyApiStatus === "idle" &&
                                    "Starting Generation..."}
                                </h4>
                                <p className="text-sm text-blue-600">
                                  {meshyApiStatus === "QUEUED" &&
                                    "Your job is in the queue, waiting to start..."}
                                  {meshyApiStatus === "RUNNING" &&
                                    "Converting your image to a 3D model (~3-5 min)"}
                                  {meshyApiStatus === "SUCCEEDED" &&
                                    "Your 3D model is ready!"}
                                  {meshyApiStatus === "FAILED" &&
                                    "There was an error generating your model"}
                                  {meshyApiStatus === "idle" &&
                                    "Initializing generation process..."}
                                </p>
                              </div>
                            </div>
                            <Progress
                              value={generationProgress}
                              className="h-2"
                            />
                            <p className="text-xs text-blue-600 mt-2">
                              {generationProgress}% complete
                            </p>
                          </div>
                        )}

                        {/* Quality Selection */}
                        {selectedImage && !isGenerating && (
                          <div className="grid grid-cols-2 gap-4">
                            <Card
                              className={`p-4 cursor-pointer transition-all hover:border-primary/50 ${
                                selectedQuality === "low"
                                  ? "border-primary bg-primary/5"
                                  : "border-border/50 bg-card/30"
                              }`}
                              onClick={() => setSelectedQuality("low")}
                            >
                              <div className="space-y-3">
                                <div className="aspect-square bg-muted/30 rounded-lg flex items-center justify-center overflow-hidden">
                                  {imagePreview && (
                                    <img
                                      src={imagePreview}
                                      alt="Low quality"
                                      className="w-full h-full object-cover opacity-60"
                                    />
                                  )}
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-1">
                                    Low Quality
                                  </h4>
                                  <p className="text-xs text-muted-foreground">
                                    Preview your model in a video before
                                    confirming
                                  </p>
                                </div>
                              </div>
                            </Card>

                            <Card
                              className={`p-4 cursor-pointer transition-all hover:border-primary/50 relative ${
                                selectedQuality === "high"
                                  ? "border-primary bg-primary/5"
                                  : "border-border/50 bg-card/30"
                              }`}
                              onClick={() => setSelectedQuality("high")}
                            >
                              <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs">
                                Recommended
                              </Badge>
                              <div className="space-y-3">
                                <div className="aspect-square bg-muted/30 rounded-lg flex items-center justify-center overflow-hidden">
                                  {imagePreview && (
                                    <img
                                      src={imagePreview}
                                      alt="High quality"
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-1">
                                    High Quality
                                  </h4>
                                  <p className="text-xs text-muted-foreground">
                                    Directly generate a high quality 3D model
                                  </p>
                                </div>
                              </div>
                            </Card>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}

                {/* Upload 3D Model */}
                {activeTab === "upload" && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-base font-medium">Upload</label>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Lightbulb className="h-4 w-4" />
                        <Info className="h-4 w-4" />
                      </div>
                    </div>

                    <FileUploader
                      onFileSelected={handleFileSelected}
                      uploadProgress={uploadProgress}
                      setUploadProgress={setUploadProgress}
                    />
                  </div>
                )}

                {/* History */}
                {activeTab === "history" && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">
                      Your Generated Models
                    </h3>
                    {examples.length > 0 ? (
                      <div className="grid grid-cols-2 gap-4">
                        {examples.map((example) => (
                          <Card
                            key={example.id}
                            className="p-3 bg-card/30 border-border/50 hover:border-primary/50 transition-all cursor-pointer"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium truncate flex-1">
                                  {example.model_name || "Untitled Model"}
                                </p>
                                <Badge
                                  variant={
                                    example.status === "succeeded"
                                      ? "default"
                                      : "secondary"
                                  }
                                  className="text-xs"
                                >
                                  {example.generation_type}
                                </Badge>
                              </div>
                              <div className="aspect-square bg-muted/30 rounded-lg overflow-hidden">
                                {failedImageIds.has(example.id) ? (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                                      <Box className="h-6 w-6 text-primary" />
                                    </div>
                                  </div>
                                ) : example.preview_url ? (
                                  <img
                                    src={example.preview_url}
                                    alt={
                                      example.model_name || "Generated model"
                                    }
                                    className="w-full h-full object-cover"
                                    onError={() => {
                                      setFailedImageIds((prev) =>
                                        new Set(prev).add(example.id)
                                      );
                                    }}
                                  />
                                ) : example.source_image_url ? (
                                  <img
                                    src={example.source_image_url}
                                    alt="Source image"
                                    className="w-full h-full object-cover opacity-60"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <CheckCircle className="h-12 w-12 text-primary" />
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span className="capitalize">
                                  {example.status}
                                </span>
                                <span>
                                  {new Date(
                                    example.created_at
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                              {example.prompt && (
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {example.prompt}
                                </p>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">
                        <p>No models generated yet</p>
                        <p className="text-sm mt-1">
                          Generate your first model to see it here
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Caption Input - shown for text and image tabs */}
                {(activeTab === "text" || activeTab === "image") &&
                  (textPrompt || selectedImage) && (
                    <div className="space-y-3">
                      <label className="text-base font-medium">
                        Caption your model
                      </label>
                      <Input
                        placeholder="Eg. Elephant in the room"
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        className="bg-card/30 border-border/50"
                      />
                    </div>
                  )}

                {/* Generate Button */}
                {(activeTab === "text" || activeTab === "image") &&
                  (textPrompt || selectedImage) && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <span>
                          {activeTab === "text"
                            ? "3D Model Generation"
                            : activeTab === "image" &&
                              selectedQuality === "high"
                            ? "3D Model Generation"
                            : "Video generation"}
                        </span>
                        <span>|</span>
                        <span>
                          {activeTab === "text"
                            ? "~5-10 min"
                            : activeTab === "image" &&
                              selectedQuality === "high"
                            ? "~3-5 min"
                            : "1 min"}
                        </span>
                        <span>|</span>
                        <span>
                          {getFeatureCost(
                            activeTab === "text"
                              ? "TEXT_TO_CAD_PREVIEW"
                              : selectedQuality === "high"
                              ? "IMAGE_TO_CAD_HIGH"
                              : "IMAGE_TO_CAD_LOW"
                          )}{" "}
                          credits
                        </span>
                      </div>

                      <Button
                        onClick={handleGenerate}
                        disabled={isGenerating}
                        className="w-full h-12 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30"
                      >
                        {isGenerating ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            {activeTab === "text"
                              ? meshyApiStatus === "QUEUED"
                                ? "Queued..."
                                : meshyApiStatus === "RUNNING"
                                ? meshyStatus === "preview"
                                  ? "Generating Preview..."
                                  : "Refining..."
                                : meshyApiStatus === "SUCCEEDED"
                                ? "Complete!"
                                : meshyApiStatus === "FAILED"
                                ? "Failed"
                                : "Generating..."
                              : "Generating..."}{" "}
                            {generationProgress}%
                          </>
                        ) : activeTab === "text" ? (
                          "Generate 3D Model"
                        ) : (
                          "Generate"
                        )}
                      </Button>

                      {isGenerating && activeTab === "text" && (
                        <div className="space-y-2">
                          <Progress
                            value={generationProgress}
                            className="h-2"
                          />
                          <div className="text-center text-xs text-muted-foreground">
                            {meshyApiStatus === "QUEUED" &&
                              "Waiting in queue..."}
                            {meshyApiStatus === "RUNNING" &&
                              (meshyStatus === "preview"
                                ? "Creating preview model..."
                                : "Enhancing to high quality...")}
                            {meshyApiStatus === "SUCCEEDED" &&
                              "Finalizing model..."}
                            {meshyApiStatus === "FAILED" && "Generation failed"}
                            {meshyApiStatus === "idle" && "Initializing..."}
                          </div>
                        </div>
                      )}

                      {isGenerating && activeTab === "image" && (
                        <Progress value={generationProgress} className="h-2" />
                      )}
                    </div>
                  )}
              </CardContent>
            </Card>

            {/* Footer Stats */}
            <div className="text-center text-sm text-muted-foreground pt-4">
              <span className="opacity-60">100 models generated today</span>
            </div>
          </div>

          {/* Meshy Preview Display */}
          {showMeshyPreview && meshyResult && (
            <div className="mt-6">
              <MeshyPreview
                jobId={meshyJobId || ""}
                result={meshyResult}
                glbBlob={meshyGlbBlob}
                previewUrl={meshyPreviewUrl || undefined}
                modelName={modelName}
                onModelNameChange={setModelName}
                onSave={handleSaveModel}
                onRefine={handleRefine}
                isRefining={isRefining}
                canRefine={canRefine}
                isSaving={isSaving}
                isDownloadingGlb={isDownloadingGlb}
              />
            </div>
          )}

          {/* Examples Sidebar */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Examples</h3>

            <div className="space-y-4">
              {examples.slice(0, 3).length > 0 ? (
                examples.slice(0, 3).map((example) => (
                  <Card
                    key={example.id}
                    className="p-3 bg-card/30 border-border/50"
                  >
                    <div className="space-y-2">
                      <p className="text-sm font-medium truncate">
                        {example.model_name || "Untitled Model"}
                      </p>
                      <div className="aspect-square bg-muted/30 rounded-lg overflow-hidden">
                        {example.preview_url ? (
                          <img
                            src={example.preview_url}
                            alt={example.model_name || "Generated model"}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : example.source_image_url ? (
                          <img
                            src={example.source_image_url}
                            alt="Source image"
                            className="w-full h-full object-cover opacity-60"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <CheckCircle className="h-8 w-8 text-primary" />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs capitalize">
                          {example.generation_type}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(example.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <p>No examples yet</p>
                  <p className="text-xs mt-1">
                    Generate your first model to see it here
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;
