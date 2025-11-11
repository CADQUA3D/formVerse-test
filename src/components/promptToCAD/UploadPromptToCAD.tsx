import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { useToast } from "@/components/ui/use-toast";
import {
  Brain,
  Upload as UploadIcon,
  Sparkles,
  Lightbulb,
  Info,
  Type,
  Image,
  Upload,
  History,
  Radio,
  Loader2,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { FormIQAnalysisResult } from "@/services/formiq";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { ModelInsightsService } from "@/services/modelInsights";

import { FileUploader } from "@/components/upload/FileUploader";
import { ImageToCADUploader } from "@/components/upload/ImageToCADUploader";
import { FormIQAnalyzer } from "@/components/upload/FormIQAnalyzer";
import { Stepper } from "@/components/upload/Stepper";
import { MetadataForm, ModelMetadata } from "@/components/upload/MetadataForm";
import { PricingForm } from "@/components/upload/PricingForm";
import { ReviewForm } from "@/components/upload/ReviewForm";
import { ModelPreview } from "@/components/preview/ModelPreview";
import { UnifiedCADViewer } from "@/components/preview/UnifiedCADViewer";
import { useThumbnailGenerator } from "@/hooks/useThumbnailGenerator";
import heroBackground from "@/assets/landing/heroSection/heroBackground.webp";
import { motion, AnimatePresence } from "framer-motion";

import Input from "../common/TextArea";
import TextArea from "../common/TextArea";
import Button from "../common/Button";
import TextToCADFlow from "./components/TextToCADFlow";
import ImageToCADFlow from "./components/ImageToCADFlow";
import ModalToCADFlow from "./components/ModalToCADFlow";
import HistoryCADFlow from "./components/HistoryCADFlow";
import Loading from "./components/Loading";
import TextToCAD from "./components/TextToCAD/TextToCAD";
import UploadToCAD from "./components/UploadToCAD/UploadToCAD";
import ImageToCAD from "./components/ImageToCAD/ImageToCAD";
import PrintAndDelivery from "./components/PrintAndDelivery/PrintAndDelivery";
import CreditPopUp from "./components/CreditPopUp/CreditPopUp";
import { deductCredits, getFeatureCost } from "@/utils/credits";
import { useCredits } from "@/hooks/useCredits";
import { useMeshyGeneration } from "@/context/MeshyGenerationContext";
import { InsufficientCreditsModal } from "@/components/credits/InsufficientCreditsModal";
import { MeshyClient, createFileFromBlob } from "@/services/meshyClient";
// import { MeshyPreview } from "@/components/upload/MeshyPreview";
import { GenerationSummary } from "@/components/upload/GenerationSummary";
import { isTerminalState, isInProgress } from "@/utils/meshyStorage";
import {
  ASSETS,
  hasRequiredAssets,
  resolveApiBase,
  type AssetKey,
  type GenerateOptions,
} from "@/lib/imagetoCADLow/embodiedGen";
import {
  postGenerateAll,
  waitForAssets,
} from "@/lib/imagetoCADLow/embodiedGenClient";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type TabType = "text" | "image" | "upload" | "history";
type QualityOption = "standard" | "high";

const UploadPromptToCAD = () => {
  const [CADConvertWay, setCADConvertWay] = useState("text");
  const [loading, setLoading] = useState(false);

  const [prompt, setPrompt] = useState("");
  const [showTextToCAD, setShowTextToCAD] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [modal, setModal] = useState<File | null>(null);
  const [showImageToCAD, setShowImageToCAD] = useState(false);
  const [showUploadToCAD, setShowUploadToCAD] = useState(false);

  const [quality, setQuality] = useState("");
  const [embodiedDialogOpen, setEmbodiedDialogOpen] = useState(false);
  const [embodiedCaption, setEmbodiedCaption] = useState<string>("");
  const [embodiedFileName, setEmbodiedFileName] = useState<string>("");
  const [embodiedAlert, setEmbodiedAlert] = useState<{
    type: "info" | "success" | "warning" | "error";
    message: string;
  } | null>(null);
  const [embodiedTaskId, setEmbodiedTaskId] = useState<string | null>(null);
  const [embodiedLastTaskId, setEmbodiedLastTaskId] = useState<string | null>(
    () => sessionStorage.getItem("formverse:embodied:lastTaskId")
  );
  const [embodiedAssets, setEmbodiedAssets] = useState<
    Partial<Record<AssetKey, string>>
  >({});
  const [embodiedProgress, setEmbodiedProgress] = useState(0);
  const [embodiedStatusMessage, setEmbodiedStatusMessage] = useState<
    string | null
  >(null);
  const [embodiedIsGenerating, setEmbodiedIsGenerating] = useState(false);
  const [embodiedResult, setEmbodiedResult] = useState<{
    taskId: string;
    assets: Partial<Record<AssetKey, string>>;
  } | null>(null);
  const [embodiedGlbBlob, setEmbodiedGlbBlob] = useState<Blob | null>(null);
  const [embodiedSourceFile, setEmbodiedSourceFile] = useState<File | null>(
    null
  );
  const embodiedAbortRef = useRef<AbortController | null>(null);
  const embodiedMountedRef = useRef(true);
  const [embodiedOptions] = useState<GenerateOptions>({
    nRetry: 1,
    wantUrdf: false,
    seed: 0,
    slatCfg: 3,
    ssSteps: 12,
    slatSteps: 12,
  });
  const [embodiedApiBase, setEmbodiedApiBase] = useState(() =>
    resolveApiBase(import.meta.env.VITE_EMBODIEDGEN_API_BASE)
  );
  const imageUploadBlobUrlRef = useRef<string | null>(null);
  useEffect(() => {
    if (embodiedLastTaskId) {
      sessionStorage.setItem(
        "formverse:embodied:lastTaskId",
        embodiedLastTaskId
      );
    } else {
      sessionStorage.removeItem("formverse:embodied:lastTaskId");
    }
  }, [embodiedLastTaskId]);
  const [printAndDelivery, setPrintAndDelivery] = useState(false);
  const [creditPopUp, setCreditPopUp] = useState(false);

  const [searchParams] = useSearchParams();
  const defaultTab = (searchParams.get("tab") || "image") as TabType;

  const [currentStep, setCurrentStep] = useState(1);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [modelPath, setModelPath] = useState<string | undefined>(undefined);
  const [uploadedModelUrl, setUploadedModelUrl] = useState<string | null>(null);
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

  const [imagePreview, setImagePreview] = useState<string>("");
  const [selectedQuality, setSelectedQuality] = useState<QualityOption>("high");
  const [textPrompt, setTextPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [showInsufficientCredits, setShowInsufficientCredits] = useState(false);
  const [examples, setExamples] = useState<any[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [satisfaction, setSatisfaction] = useState<"up" | "down" | null>(null);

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
  const location = useLocation();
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

  useEffect(() => {
    embodiedMountedRef.current = true;
    return () => {
      embodiedMountedRef.current = false;
      embodiedAbortRef.current?.abort();
      if (imageUploadBlobUrlRef.current) {
        URL.revokeObjectURL(imageUploadBlobUrlRef.current);
        imageUploadBlobUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (location.pathname === "/text-to-cad") {
      setCADConvertWay("text");
    } else if (location.pathname === "/image-to-cad") {
      setCADConvertWay("image");
    }
  }, [location.pathname]);

  useEffect(() => {
    if (user && CADConvertWay === "history") {
      loadExamples();
    }
  }, [user, CADConvertWay]);

  useEffect(() => {
    setShowMeshyPreview(false);
  }, []);

  useEffect(() => {
    console.log("🔄 Upload.tsx: Checking for activeGeneration", {
      activeGeneration,
      CADConvertWay,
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
        (CADConvertWay === "text" &&
          activeGeneration.generationType === "text") ||
        (CADConvertWay === "image" &&
          activeGeneration.generationType === "image");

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
  }, [
    activeGeneration,
    CADConvertWay,
    resumeGeneration,
    toast,
    clearGeneration,
  ]);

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

  const runEmbodiedGeneration = useCallback(
    async (imageFile: File, captionValue: string) => {
      const apiBase = embodiedApiBase;
      if (!apiBase) {
        const message =
          "API base URL is not configured. Set VITE_EMBODIEDGEN_API_BASE or enter a base URL.";
        setEmbodiedAlert({ type: "error", message });
        toast({
          title: "Configuration required",
          description: message,
          variant: "destructive",
        });
        return;
      }

      embodiedAbortRef.current?.abort();
      const controller = new AbortController();
      embodiedAbortRef.current = controller;

      setEmbodiedSourceFile(imageFile);
      setEmbodiedCaption(captionValue);
      setEmbodiedFileName(imageFile.name);
      setEmbodiedIsGenerating(true);
      setEmbodiedAlert({
        type: "info",
        message: "Running full pipeline (phase=all)…",
      });
      setEmbodiedStatusMessage(null);
      setEmbodiedProgress(0);
      setEmbodiedAssets({});
      setEmbodiedTaskId(null);

      try {
        const response = await postGenerateAll({
          apiBase,
          primaryImage: imageFile,
          additionalImages: [],
          nRetry: embodiedOptions.nRetry,
          wantUrdf: embodiedOptions.wantUrdf,
          seed: embodiedOptions.seed,
          ssSteps: embodiedOptions.ssSteps,
          slatSteps: embodiedOptions.slatSteps,
          slatCfg: embodiedOptions.slatCfg,
        });

        const receivedTaskId = response.task_id;
        if (!receivedTaskId) {
          throw new Error(
            `No task_id in response: ${JSON.stringify(response)}`
          );
        }

        if (!embodiedMountedRef.current) {
          return;
        }

        setEmbodiedTaskId(receivedTaskId);
        setEmbodiedLastTaskId(receivedTaskId);
        setEmbodiedAlert({
          type: "success",
          message: `Started one-shot pipeline · task_id=${receivedTaskId}`,
        });

        const waitResult = await waitForAssets(apiBase, receivedTaskId, {
          signal: controller.signal,
          seconds: 900,
          pollEveryMs: 5000,
          onPollUpdate: ({ ready, elapsedSeconds }) => {
            if (!embodiedMountedRef.current) {
              return;
            }
            setEmbodiedAssets(ready);
            const readyCount = ASSETS.filter(
              (asset) => ready[asset.key]
            ).length;
            const normalizedProgress = Math.min(
              readyCount / ASSETS.length,
              0.99
            );
            setEmbodiedProgress(normalizedProgress);
            setEmbodiedStatusMessage(
              `Waiting for assets… ${elapsedSeconds}s elapsed (timeout 900s).`
            );
          },
        });

        if (!embodiedMountedRef.current) {
          return;
        }

        setEmbodiedAssets(waitResult);
        setEmbodiedProgress(1);
        setEmbodiedStatusMessage(null);
        let fetchedGlbBlob: Blob | null = null;
        let displayResult = hasRequiredAssets(waitResult);

        if (displayResult) {
          const glbUrl = waitResult.glb;
          if (glbUrl) {
            try {
              const glbResponse = await fetch(glbUrl);
              if (!glbResponse.ok) {
                throw new Error(
                  `Failed to download GLB asset (status ${glbResponse.status})`
                );
              }
              fetchedGlbBlob = await glbResponse.blob();
              displayResult = true;
            } catch (downloadError) {
              console.error("Failed to download GLB asset:", downloadError);
              setEmbodiedAlert((current) =>
                current?.type === "error"
                  ? current
                  : {
                      type: "warning",
                      message:
                        "Assets are ready, but automatic GLB download failed. Use the links below to download manually.",
                    }
              );
            }
          }
        }

        if (!embodiedMountedRef.current) {
          return;
        }

        setEmbodiedGlbBlob(fetchedGlbBlob);
        setEmbodiedResult({
          taskId: receivedTaskId,
          assets: waitResult,
        });

        if (displayResult) {
          setShowImageToCAD(true);
          setEmbodiedDialogOpen(false);
        }

        if (hasRequiredAssets(waitResult)) {
          setEmbodiedAlert({
            type: "success",
            message: "Assets available. Download links are ready below.",
          });
        } else {
          setEmbodiedAlert({
            type: "warning",
            message:
              "Timed out waiting for GLB/OBJ. Keep this dialog open, check logs, or retry.",
          });
        }
      } catch (error) {
        if (!embodiedMountedRef.current) {
          return;
        }

        if (error instanceof DOMException && error.name === "AbortError") {
          setEmbodiedAlert({
            type: "warning",
            message: "Polling was cancelled.",
          });
        } else {
          setEmbodiedAlert({
            type: "error",
            message: `One-shot run failed: ${
              error instanceof Error ? error.message : String(error)
            }`,
          });
          console.error("Embodied generation failed:", error);
        }
      } finally {
        if (embodiedMountedRef.current) {
          setEmbodiedIsGenerating(false);
          setEmbodiedStatusMessage(null);
          embodiedAbortRef.current = null;
          setIsGenerating(false);
        }
      }
    },
    [
      embodiedApiBase,
      embodiedOptions,
      toast,
      setShowImageToCAD,
      setEmbodiedDialogOpen,
      setIsGenerating,
    ]
  );

  const handleEmbodiedDialogOpenChange = useCallback((open: boolean) => {
    setEmbodiedDialogOpen(open);
    if (!open) {
      embodiedAbortRef.current?.abort();
      embodiedAbortRef.current = null;
      setEmbodiedIsGenerating(false);
      setEmbodiedStatusMessage(null);
    }
  }, []);

  const renderEmbodiedAssetButtons = useCallback(() => {
    if (!embodiedAssets || Object.keys(embodiedAssets).length === 0) {
      return null;
    }

    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {ASSETS.map((asset) => {
          const href = embodiedAssets[asset.key];
          if (!href) {
            return (
              <button
                key={asset.key}
                type="button"
                className="link-button disabled w-full"
                disabled
              >
                {asset.label}
              </button>
            );
          }

          return (
            <a
              key={asset.key}
              className="link-button w-full text-center"
              href={href}
              target="_blank"
              rel="noreferrer"
            >
              ⬇️ Download {asset.label}
            </a>
          );
        })}
      </div>
    );
  }, [embodiedAssets]);

  const loadExamples = async () => {
    try {
      const { data, error } = await (supabase
        .from("meshy_generations" as any)
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false })
        .limit(20) as any);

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
    setCurrentStep(1); // Start with step 1 for analysis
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

  // Handler for TextToCAD upload button - passes all details to DetailsForm page
  const handleTextToCADUpload = () => {
    // Convert Blob to URL if it exists (Blobs can't be serialized in navigation state)
    let glbBlobUrl: string | null = null;
    if (meshyGlbBlob) {
      glbBlobUrl = URL.createObjectURL(meshyGlbBlob);
    }

    // Navigate to DetailsForm page with all the model data
    navigate("/model-details-form", {
      state: {
        modelName: modelName || "",
        modelDescription: modelDescription || "",
        quality: quality || "",
        jobId: meshyJobId || "",
        previewUrl: meshyPreviewUrl || "",
        glbBlobUrl: glbBlobUrl, // Use URL string instead of Blob
        meshyResult: meshyResult,
        meshyApiStatus: meshyApiStatus || "",
      },
    });
  };

  const handleImageToCADUpload = useCallback(() => {
    const isEmbodiedPipeline = Boolean(embodiedResult);
    const activeGlbBlob = isEmbodiedPipeline ? embodiedGlbBlob : meshyGlbBlob;
    let glbBlobUrl: string | null = null;

    if (activeGlbBlob) {
      if (imageUploadBlobUrlRef.current) {
        URL.revokeObjectURL(imageUploadBlobUrlRef.current);
      }
      const objectUrl = URL.createObjectURL(activeGlbBlob);
      imageUploadBlobUrlRef.current = objectUrl;
      glbBlobUrl = objectUrl;
    }

    if (!glbBlobUrl) {
      const fallbackEmbodied = embodiedResult?.assets?.glb ?? null;
      const fallbackMeshyDownload =
        meshyResult?.download_urls?.glb ?? meshyResult?.download_urls?.model;
      const fallbackMeshyModelUrl = meshyResult?.model_urls?.glb
        ? `https://formverse--meshy-3d-fastapi-app.modal.run${meshyResult.model_urls.glb}`
        : null;
      glbBlobUrl =
        fallbackEmbodied ?? fallbackMeshyDownload ?? fallbackMeshyModelUrl;
    }

    if (!glbBlobUrl) {
      toast({
        title: "Model not ready",
        description:
          "Please wait for the 3D model to finish downloading before uploading.",
        variant: "destructive",
      });
      return;
    }

    const resolvedModelName =
      modelName?.trim() || embodiedCaption || caption || "Generated Model";

    navigate("/model-details-form", {
      state: {
        modelName: resolvedModelName,
        modelDescription: modelDescription || "",
        quality: isEmbodiedPipeline ? "standard" : quality || "",
        jobId: embodiedResult?.taskId ?? meshyJobId ?? undefined,
        previewUrl: isEmbodiedPipeline
          ? undefined
          : meshyPreviewUrl || undefined,
        glbBlobUrl,
        meshyResult: isEmbodiedPipeline ? undefined : meshyResult,
        meshyApiStatus: isEmbodiedPipeline
          ? "SUCCEEDED"
          : meshyApiStatus || undefined,
        assetDownloadUrls: isEmbodiedPipeline
          ? embodiedResult?.assets ?? undefined
          : undefined,
      },
    });
  }, [
    caption,
    embodiedCaption,
    embodiedGlbBlob,
    embodiedResult,
    meshyApiStatus,
    meshyGlbBlob,
    meshyJobId,
    meshyPreviewUrl,
    meshyResult,
    modelDescription,
    modelName,
    navigate,
    quality,
    toast,
  ]);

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
      if (CADConvertWay === "image") {
        handleImageFile(e.dataTransfer.files[0]);
      } else if (CADConvertWay === "upload") {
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

  // Handler for text-to-CAD flow
  const handleTextToCADGenerate = async (
    promptValue: string,
    captionValue: string
  ) => {
    if (!promptValue.trim() || !captionValue.trim()) {
      toast({
        title: "Missing Required Fields",
        description: "Please provide both a prompt and a caption",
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

    // Store values in state
    setPrompt(promptValue);
    setCaption(captionValue);
    setTextPrompt(promptValue);
    setCADConvertWay("text");

    // Proceed with generation - pass values directly to avoid state timing issues
    await handleGenerate(promptValue, undefined, "low");
  };

  const handleImageToCADGenerate = async (
    file: File,
    caption: string,
    quality: string
  ) => {
    if (!file || !caption || !quality) {
      toast({
        title: "Missing required fields",
        description: "Please provide an image, caption, and quality",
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

    if (file && quality === "standard") {
      setIsGenerating(true);
      setShowImageToCAD(false);
      setShowMeshyPreview(false);
      setMeshyResult(null);
      setMeshyGlbBlob(null);
      setMeshyPreviewUrl(null);
      setEmbodiedResult(null);
      setEmbodiedGlbBlob(null);
      setEmbodiedSourceFile(file);
      setEmbodiedCaption(caption);
      setEmbodiedFileName(file.name);
      setEmbodiedAlert(null);
      setEmbodiedAssets({});
      setEmbodiedProgress(0);
      setEmbodiedStatusMessage(null);
      setEmbodiedDialogOpen(true);
      void runEmbodiedGeneration(file, caption);
      return;
    }

    // Store values in state
    setSelectedImage(file);
    setCaption(caption);
    setQuality(quality);
    setSelectedQuality(quality as QualityOption);
    setCADConvertWay("image");

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Proceed with generation - pass values directly to avoid state timing issues
    await handleGenerate(caption, file, quality);
  };

  const handleModelToCADGenerate = async (
    file: File | null,
    captionValue: string
  ) => {
    if (!file || !captionValue.trim()) {
      toast({
        title: "Missing required fields",
        description: "Please provide a 3D model file and a caption",
        variant: "destructive",
      });
      return;
    }

    // Begin upload flow for user-provided 3D model
    setIsGenerating(true);
    setUploadProgress(0);

    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to upload models",
        variant: "destructive",
      });
      setIsGenerating(false);
      return;
    }

    const fileExt = file.name.split(".").pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    try {
      setUploadProgress(10);
      const { error: uploadError, data } = await supabase.storage
        .from("3d-models")
        .upload(fileName, file);

      if (uploadError) {
        throw uploadError;
      }

      setUploadProgress(70);

      // Get file info
      const fileInfo = {
        name: file.name,
        size: file.size,
        type: file.type,
        extension: fileExt,
      };
      setFileInfo(fileInfo);
      setModelPath(data?.path);
      // Generate public URL for the uploaded model to preview
      const { data: publicUrlData } = supabase.storage
        .from("3d-models")
        .getPublicUrl(data?.path || fileName);
      setUploadedModelUrl(publicUrlData.publicUrl);
      setModelName(captionValue.trim());

      setUploadProgress(90);

      // Show uploaded model screen
      setShowUploadToCAD(true);

      setUploadProgress(100);
      toast({
        title: "Model uploaded",
        description: "Your 3D model has been uploaded successfully.",
      });
    } catch (err: any) {
      console.error("Model upload failed:", err);
      toast({
        title: "Upload failed",
        description: err?.message || "Unable to upload the model right now.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async (
    promptValue?: string,
    imageFile?: File,
    qualityValue?: string
  ) => {
    // If there is an existing active generation persisted in localStorage/context,
    // clear it so a brand-new generation can be started without the UI restoring
    // previous preview state and blocking the form.
    if (activeGeneration) {
      try {
        clearGeneration();
      } catch (e) {
        console.error(
          "Failed to clear previous generation before starting new one:",
          e
        );
      }
    }

    // Use provided values or fall back to state
    const currentPrompt = promptValue ?? textPrompt;
    const currentImage = imageFile ?? selectedImage;

    if (CADConvertWay === "text" && !currentPrompt) {
      toast({
        title: "No prompt provided",
        description: "Please enter a text prompt",
        variant: "destructive",
      });
      return;
    }

    if (CADConvertWay === "image" && !currentImage) {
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
    // Determine quality for image mode
    const imageQuality = qualityValue
      ? qualityValue === "high"
        ? "high"
        : "low"
      : selectedQuality === "high"
      ? "high"
      : "low";

    const featureKey =
      CADConvertWay === "text"
        ? "TEXT_TO_CAD_PREVIEW"
        : imageQuality === "high"
        ? "IMAGE_TO_CAD_HIGH"
        : "IMAGE_TO_CAD_LOW";

    console.log(featureKey);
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

      if (CADConvertWay === "text") {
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
          currentPrompt,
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
        const initialModelName = currentPrompt.substring(0, 50);
        setModelName(initialModelName);

        // Save to database immediately for history
        try {
          // Use type assertion since meshy_generations table may not be in generated types
          const { error: saveError } = await (supabase
            .from("meshy_generations" as any)
            .insert({
              user_id: user.id,
              job_id: result.jobId,
              preview_job_id: result.previewJobId,
              generation_type: "text",
              prompt: currentPrompt,
              model_name: initialModelName,
              status: "succeeded",
              preview_url: result.previewUrl,
              result_data: result.result,
            } as any) as any);

          if (saveError) {
            console.error("Failed to save generation to database:", saveError);
          } else {
            console.log("✅ Generation saved to database");
          }
        } catch (error) {
          console.error("Error saving to database:", error);
        }

        // Start generation in context (this will start background polling)
        startGeneration(result.jobId, currentPrompt, result.previewJobId);

        // Complete generation in context with the result
        completeGeneration(result.result, result.glbBlob);

        // Show the preview instead of proceeding to upload flow
        setShowMeshyPreview(true);
        setShowTextToCAD(true);
        setCanRefine(true);

        // Reload examples to show the new generation
        loadExamples();

        toast({
          title: "Preview Generated Successfully!",
          description: "Review your model and choose to save or refine.",
        });
      } else if (CADConvertWay === "image" && imageQuality === "high") {
        // Image to CAD using Meshy API

        // Set initial model name from image filename
        const initialModelName = currentImage.name.replace(/\.[^/.]+$/, "");

        const meshyClient = new MeshyClient();

        // Start with a temporary job ID - will be updated when we get the real one
        const tempJobId = `temp_${Date.now()}`;

        // Start generation in context immediately so state is saved
        startGeneration(
          tempJobId,
          initialModelName,
          undefined,
          "image",
          currentImage.name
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
          currentImage,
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
          const imageFileExt = currentImage.name.split(".").pop();
          const imageFileName = `${user.id}/${Date.now()}.${imageFileExt}`;

          const { error: uploadImageError } = await supabase.storage
            .from("model-images")
            .upload(imageFileName, currentImage);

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
          // Use type assertion since meshy_generations table may not be in generated types
          const { error: saveError } = await (supabase
            .from("meshy_generations" as any)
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
            } as any) as any);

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
        setShowImageToCAD(true);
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

      // Reset generation state
      setIsGenerating(false);
      setGenerationProgress(0);
      setMeshyStatus("idle");
      setMeshyApiStatus("idle");

      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate model",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      if (CADConvertWay !== "text") {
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

  const handleEmbodiedRefine = useCallback(() => {
    if (!embodiedSourceFile) {
      toast({
        title: "Missing source image",
        description:
          "Unable to refine because the original image is no longer available. Please start a new generation.",
        variant: "destructive",
      });
      return;
    }

    const captionForRun = embodiedCaption || caption;
    if (!captionForRun) {
      toast({
        title: "Missing caption",
        description:
          "Please provide a caption before refining this generation.",
        variant: "destructive",
      });
      return;
    }

    setEmbodiedDialogOpen(true);
    setIsGenerating(true);
    setEmbodiedAlert(null);
    setEmbodiedStatusMessage(null);
    setEmbodiedProgress(0);

    void runEmbodiedGeneration(embodiedSourceFile, captionForRun);
  }, [
    caption,
    embodiedCaption,
    embodiedSourceFile,
    runEmbodiedGeneration,
    toast,
  ]);

  const embodiedCanRefine = Boolean(
    embodiedResult && embodiedSourceFile && !embodiedIsGenerating
  );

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
      const filename = `meshy-model-${meshyJobId || Date.now()}.glb`;
      const modelFile = createFileFromBlob(meshyGlbBlob, filename);

      // Upload file to storage
      const fileExt = filename.split(".").pop() || "glb";
      const storageFileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("3d-models")
        .upload(storageFileName, modelFile);

      if (uploadError) {
        throw uploadError;
      }

      // Create file info
      const fileInfo = {
        name: filename,
        size: modelFile.size,
        type: modelFile.type || "model/gltf-binary",
        extension: fileExt,
      };

      // Set the model file and path to trigger the upload flow
      await handleFileSelected(modelFile, storageFileName, fileInfo);

      toast({
        title: "Model Saved Successfully!",
        description: "Your model is ready for analysis and upload.",
      });

      // Proceed to FormIQ analysis (already set by handleFileSelected)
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

    if (imageUploadBlobUrlRef.current) {
      URL.revokeObjectURL(imageUploadBlobUrlRef.current);
      imageUploadBlobUrlRef.current = null;
    }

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

    // Clear embodied generation state
    setEmbodiedResult(null);
    setEmbodiedGlbBlob(null);
    setEmbodiedSourceFile(null);
    setEmbodiedAssets({});
    setEmbodiedTaskId(null);
    setEmbodiedCaption("");
    setEmbodiedFileName("");
    setEmbodiedAlert(null);
    setEmbodiedProgress(0);
    setEmbodiedStatusMessage(null);
    setEmbodiedDialogOpen(false);

    // Clear user input and upload-related state
    setPrompt("");
    setCaption("");
    setQuality("");
    setSelectedQuality("high");
    setSelectedImage(null);
    setModal(null);
    setImagePreview("");
    setUploadProgress(0);
    setUploadedModelUrl(null);
    setModelPath(undefined);
    setFileInfo(null);

    // Hide any result screens for flows
    setShowTextToCAD(false);
    setShowImageToCAD(false);
    setShowUploadToCAD(false);

    // Clear from context
    clearGeneration();

    toast({
      title: "Reset Complete",
      description: "Ready to generate a new model.",
    });
  };

  return (
    <motion.div
      className="relative"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      viewport={{ once: true, amount: 0.2 }}
    >
      <div>
        <img
          src={heroBackground}
          alt="heroBackground"
          className="h-full w-full object-cover rounded-b-[80px]"
        />

        <div
          className="absolute top-0 left-0 h-full w-full"
          style={{
            backgroundImage: `
        radial-gradient(circle at 50% -300px, #002d6e, #002d6e, #000000, #000000, #000000, #000000)
      `,
            opacity: 0.8,
          }}
        ></div>
      </div>
      {isGenerating ? (
        <div className="absolute inset-0 flex flex-col top-80 items-center justify-center">
          <Loading
            CADConvertWay={CADConvertWay}
            meshyApiStatus={meshyApiStatus}
            meshyStatus={meshyStatus}
            generationProgress={generationProgress}
            handleReset={handleReset}
          />
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 top-16">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="relative flex flex-row gap-6 mb-4">
              <div className="relative">
                {!showTextToCAD && !showImageToCAD && !showUploadToCAD && (
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 h-fit z-10">
                    <div className="flex flex-row items-center gap-1 bg-[#011532] w-fit rounded-[10px] p-1">
                      <motion.div
                        className={`rounded-[8px] px-6 py-2 cursor-pointer ${
                          CADConvertWay === "text"
                            ? "bg-[#001C43]"
                            : "bg-[#2E3947]/20"
                        }`}
                        onClick={() => {
                          setCADConvertWay("text");
                          setShowTextToCAD(false);
                          setShowImageToCAD(false);
                          setShowUploadToCAD(false);
                        }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Type size={20} />
                      </motion.div>
                      <motion.div
                        className={`rounded-[8px] px-6 py-2 cursor-pointer ${
                          CADConvertWay === "image"
                            ? "bg-[#001C43]"
                            : "bg-[#2E3947]/20"
                        }`}
                        onClick={() => {
                          setCADConvertWay("image");
                          setShowTextToCAD(false);
                          setShowImageToCAD(false);
                          setShowUploadToCAD(false);
                        }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Image size={20} />
                      </motion.div>
                      <motion.div
                        className={`rounded-[8px] px-6 py-2 cursor-pointer ${
                          CADConvertWay === "upload"
                            ? "bg-[#001C43]"
                            : "bg-[#2E3947]/20"
                        }`}
                        onClick={() => {
                          setCADConvertWay("upload");
                          setShowTextToCAD(false);
                          setShowImageToCAD(false);
                          setShowUploadToCAD(false);
                        }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Upload size={20} />
                      </motion.div>
                      <motion.div
                        className={`rounded-[8px] px-6 py-2 cursor-pointer ${
                          CADConvertWay === "history"
                            ? "bg-[#001C43]"
                            : "bg-[#2E3947]/20"
                        }`}
                        onClick={() => {
                          setCADConvertWay("history");
                          setShowTextToCAD(false);
                          setShowImageToCAD(false);
                          setShowUploadToCAD(false);
                        }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                      >
                        <History size={20} />
                      </motion.div>
                    </div>
                  </div>
                )}

                <AnimatePresence mode="wait">
                  {CADConvertWay === "text" && !showTextToCAD && (
                    <motion.div
                      key="text"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="space-y-4"
                    >
                      {/* Always show the input form so a new generation can be triggered */}
                      <TextToCADFlow
                        handleGenerate={handleTextToCADGenerate}
                        isGenerating={isGenerating}
                        generationProgress={generationProgress}
                        meshyApiStatus={meshyApiStatus}
                        meshyStatus={meshyStatus}
                        prompt={prompt}
                        setPrompt={setPrompt}
                        caption={caption}
                        setCaption={setCaption}
                      />
                    </motion.div>
                  )}
                  {CADConvertWay === "text" && showTextToCAD && (
                    <motion.div
                      key="textToImage"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <TextToCAD
                        setShowTextToCAD={setShowTextToCAD}
                        printAndDelivery={printAndDelivery}
                        setPrintAndDelivery={setPrintAndDelivery}
                        quality={quality}
                        setQuality={setQuality}
                        jobId={meshyJobId}
                        meshyResult={meshyResult}
                        glbBlob={meshyGlbBlob}
                        previewUrl={meshyPreviewUrl}
                        modelName={modelName}
                        onModelNameChange={setModelName}
                        onSave={handleSaveModel}
                        onRefine={handleRefine}
                        isRefining={isRefining}
                        canRefine={canRefine}
                        isSaving={isSaving}
                        isDownloadingGlb={isDownloadingGlb}
                        onReset={handleReset}
                        meshyApiStatus={meshyApiStatus}
                        onUpload={handleTextToCADUpload}
                      />
                    </motion.div>
                  )}
                  {CADConvertWay === "image" && !showImageToCAD && (
                    <motion.div
                      key="image"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="space-y-4"
                    >
                      <ImageToCADFlow
                        handleGenerate={handleImageToCADGenerate}
                        quality={quality}
                        setQuality={setQuality}
                        selectedImage={selectedImage}
                        setSelectedImage={setSelectedImage}
                        caption={caption}
                        setCaption={setCaption}
                        isGenerating={isGenerating}
                        generationProgress={generationProgress}
                        meshyApiStatus={meshyApiStatus}
                        meshyStatus={meshyStatus}
                      />
                    </motion.div>
                  )}
                  {CADConvertWay === "image" && showImageToCAD && (
                    <motion.div
                      key="imageResult"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <ImageToCAD
                        setShowImageToCAD={setShowImageToCAD}
                        jobId={
                          embodiedResult?.taskId ?? meshyJobId ?? undefined
                        }
                        meshyResult={embodiedResult ? undefined : meshyResult}
                        glbBlob={
                          embodiedResult ? embodiedGlbBlob : meshyGlbBlob
                        }
                        previewUrl={
                          embodiedResult ? undefined : meshyPreviewUrl
                        }
                        modelName={modelName}
                        onModelNameChange={setModelName}
                        onRefine={
                          embodiedResult ? handleEmbodiedRefine : handleRefine
                        }
                        onSave={handleSaveModel}
                        isSaving={isSaving}
                        isDownloadingGlb={isDownloadingGlb}
                        onReset={handleReset}
                        meshyApiStatus={meshyApiStatus}
                        quality={quality}
                        canRefine={
                          embodiedResult ? embodiedCanRefine : canRefine
                        }
                        isRefining={
                          embodiedResult ? embodiedIsGenerating : isRefining
                        }
                        pipelineType={embodiedResult ? "embodied" : "meshy"}
                        assetDownloadUrls={embodiedResult?.assets}
                        caption={embodiedCaption || caption}
                        onUpload={handleImageToCADUpload}
                      />
                    </motion.div>
                  )}
                  {CADConvertWay === "upload" && !showUploadToCAD && (
                    <motion.div
                      key="upload"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <ModalToCADFlow
                        handleGenerate={handleModelToCADGenerate}
                        modal={modal}
                        setModal={setModal}
                        caption={caption}
                        setCaption={setCaption}
                        isGenerating={isGenerating}
                        generationProgress={uploadProgress}
                      />
                    </motion.div>
                  )}
                  {CADConvertWay === "upload" && showUploadToCAD && (
                    <motion.div
                      key="uploadResult"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <UploadToCAD
                        setShowUploadToCAD={setShowUploadToCAD}
                        jobId={meshyJobId}
                        meshyResult={meshyResult}
                        glbBlob={meshyGlbBlob}
                        previewUrl={meshyPreviewUrl}
                        modelName={modelName}
                        onModelNameChange={setModelName}
                        onSave={handleSaveModel}
                        isSaving={isSaving}
                        isDownloadingGlb={isDownloadingGlb}
                        onReset={handleReset}
                        uploadedModelUrl={uploadedModelUrl}
                        uploadedFileName={fileInfo?.name}
                      />
                    </motion.div>
                  )}
                  {CADConvertWay === "history" && (
                    <motion.div
                      key="history"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <HistoryCADFlow examples={examples} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            {showTextToCAD || showImageToCAD || showUploadToCAD ? (
              <div className="flex flex-row items-center justify-center gap-2">
                <div className="text-[18px] font-medium mr-2">
                  Are you satisfied?
                </div>
                <button
                  type="button"
                  aria-label="Thumbs up"
                  onClick={() =>
                    setSatisfaction((prev) => (prev === "up" ? null : "up"))
                  }
                  className={`p-2 rounded-md transition-colors ${
                    satisfaction === "up" ? "bg-green-600/30" : "bg-white/10"
                  }`}
                >
                  <ThumbsUp
                    className={
                      satisfaction === "up"
                        ? "text-green-400"
                        : "text-white/80 hover:text-white"
                    }
                    size={20}
                  />
                </button>
                <button
                  type="button"
                  aria-label="Thumbs down"
                  onClick={() =>
                    setSatisfaction((prev) => (prev === "down" ? null : "down"))
                  }
                  className={`p-2 rounded-md transition-colors ${
                    satisfaction === "down" ? "bg-red-600/30" : "bg-white/10"
                  }`}
                >
                  <ThumbsDown
                    className={
                      satisfaction === "down"
                        ? "text-red-400"
                        : "text-white/80 hover:text-white"
                    }
                    size={20}
                  />
                </button>
              </div>
            ) : (
              <div className="flex flex-row items-center justify-center gap-1 mt-8">
                <Radio size={16} />
                <span className="text-[14px] font-normal">
                  100 models generated today
                </span>
              </div>
            )}
          </motion.div>
        </div>
      )}
      <CreditPopUp
        isOpen={creditPopUp}
        onClose={() => setCreditPopUp(false)}
        CADConvertWay={CADConvertWay}
        setShowTextToCAD={setShowTextToCAD}
        setShowImageToCAD={setShowImageToCAD}
        setShowUploadToCAD={setShowUploadToCAD}
        setCreditPopUp={setCreditPopUp}
        loading={loading}
        setLoading={setLoading}
      />
    </motion.div>
  );
};

export default UploadPromptToCAD;
