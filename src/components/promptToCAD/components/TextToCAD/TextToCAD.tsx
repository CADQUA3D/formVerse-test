import elephantVideo from "@/assets/PromptToCAD/elephantVideo.png";
import SecondaryButton from "@/components/common/SecondaryButton";
import {
  ChevronLeft,
  EyeOff,
  Grid3x3,
  History,
  Info,
  RotateCcw,
} from "lucide-react";
import { useState, useEffect } from "react";
import PrintAndDelivery from "../PrintAndDelivery/PrintAndDelivery";
import { MeshyPreview } from "@/components/upload/MeshyPreview";
import { MeshyStatusResponse } from "@/services/meshyClient";
import { UniversalModelViewer } from "@/components/preview/UniversalModelViewer";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ModelLoadError } from "@/components/upload/ModelLoadError";
import { MESHY_API_CONFIG } from "@/constants/api";

interface TextToCADProps {
  setShowTextToCAD: (show: boolean) => void;
  printAndDelivery: boolean;
  setPrintAndDelivery: (show: boolean) => void;
  quality?: string;
  setQuality?: (quality: string) => void;
  // Meshy preview props (optional - for showing generated preview)
  jobId?: string;
  meshyResult?: MeshyStatusResponse;
  glbBlob?: Blob | null;
  previewUrl?: string;
  modelName?: string;
  onModelNameChange?: (name: string) => void;
  onSave?: () => void;
  onRefine?: () => void;
  isRefining?: boolean;
  canRefine?: boolean;
  isSaving?: boolean;
  isDownloadingGlb?: boolean;
  // Reset handler for clearing all state
  onReset?: () => void;
  meshyApiStatus?: string;
  // Upload handler - passes all details to next component
  onUpload?: () => void;
}

export default function TextToCAD({
  setShowTextToCAD,
  printAndDelivery,
  setPrintAndDelivery,
  quality,
  setQuality,
  // Meshy preview props
  jobId,
  meshyResult,
  glbBlob,
  previewUrl,
  modelName,
  onModelNameChange,
  onSave,
  onRefine,
  isRefining,
  canRefine,
  isSaving,
  isDownloadingGlb,
  onReset,
  meshyApiStatus,
  onUpload,
}: TextToCADProps) {
  const [selectedImage, setSelectedImage] = useState<number>(0);
  const [glbObjectUrl, setGlbObjectUrl] = useState<string | null>(null);

  // Create object URL for GLB blob when it's available
  useEffect(() => {
    if (glbBlob) {
      const objectUrl = URL.createObjectURL(glbBlob);
      setGlbObjectUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setGlbObjectUrl(null);
    }
  }, [glbBlob]);

  // Log meshyApiStatus changes
  useEffect(() => {
    console.log("meshyApiStatus:", meshyApiStatus);
  }, [meshyApiStatus]);

  return (
    <div className="flex flex-row justify-between items-center gap-4">
      <div className="flex flex-1 items-center justify-center h-[600px]">
        {glbObjectUrl && meshyResult && jobId ? (
          // Show 3D model viewer when Meshy data is available
          <ErrorBoundary
            fallback={
              <ModelLoadError
                onRetry={() => window.location.reload()}
                onDownload={() => {
                  if (meshyResult.model_urls?.glb) {
                    const downloadUrl = `${MESHY_API_CONFIG.BASE_URL}${meshyResult.model_urls.glb}`;
                    window.open(downloadUrl, "_blank");
                  }
                }}
              />
            }
          >
            <UniversalModelViewer
              fileUrl={glbObjectUrl}
              fileName={`${modelName || "meshy-model"}.glb`}
              className="w-full h-full"
              showGrid={true}
              showGizmo={true}
              background="white"
            />
          </ErrorBoundary>
        ) : isDownloadingGlb || (jobId && !meshyResult) ? (
          // Show loading state
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A8DD1] mx-auto mb-4"></div>
              <p className="text-sm">
                {isDownloadingGlb
                  ? "Downloading 3D model..."
                  : "Generating 3D model..."}
              </p>
            </div>
          </div>
        ) : (
          // Show placeholder image
          <img
            src={elephantVideo}
            alt="Generated image"
            className="max-w-full h-auto object-contain scale-125"
          />
        )}
      </div>
      <div className="flex flex-row items-start gap-6">
        <div className="mt-16 flex flex-col items-end gap-4">
          <div className="flex flex-row gap-2 items-center bg-[#1f222b] px-2 py-1 rounded-[6px] cursor-pointer hover:bg-[#2a2d38] transition-colors duration-200">
            <Info size={16} />
            <span className="text-[12px] font-bold ">Model View</span>
          </div>
          <div className="flex flex-col gap-6 bg-[#16161d] px-2 py-3 rounded-[6px]">
            <EyeOff
              size={18}
              className="cursor-pointer hover:text-[#0A8DD1] transition-colors duration-200"
            />
            <Grid3x3
              size={18}
              className="cursor-pointer hover:text-[#0A8DD1] transition-colors duration-200"
            />
            <RotateCcw
              size={18}
              className="cursor-pointer hover:text-[#0A8DD1] transition-colors duration-200"
            />
          </div>
        </div>
        <div className="flex flex-col gap-4 items-center">
          <div className="bg-[#001F4C]/50 rounded-[20px] w-[280px] flex-shrink-0 flex flex-col justify-between">
            <div className="flex flex-row items-center justify-between py-4 px-4">
              <span
                className="text-[14px] font-bold flex flex-row gap-1 cursor-pointer hover:text-[#0A8DD1] transition-colors duration-200"
                onClick={() => {
                  // Reset all state before going back
                  if (onReset) {
                    onReset();
                  }
                  setShowTextToCAD(false);
                }}
              >
                <ChevronLeft /> <span>Text to CAD</span>
              </span>
              <History
                size={16}
                className="cursor-pointer hover:text-[#0A8DD1] transition-colors duration-200"
              />
            </div>

            <div>
              <div className="bg-[#00575D]/50 rounded-b-[20px] flex flex-col gap-2 px-6 pb-4 pt-2">
                <span className="text-[12px] opacity-50">
                  {quality || "Standard"}
                </span>
                <div className="flex flex-col">
                  <span className="text-[14px] font-bold">
                    {modelName || "Elephant in the room"}
                  </span>
                  <span className="text-[12px] font-normal">
                    {modelName ||
                      "Elephant in the room of a huge skyscrapper of NYC, wearing jeans"}
                  </span>
                </div>
              </div>
              <div
                className="flex flex-col gap-4 px-4 mt-4 h-[350px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#3A3A3A_transparent] 
  [&::-webkit-scrollbar]:w-2 
  [&::-webkit-scrollbar-track]:bg-white/50 
  [&::-webkit-scrollbar-thumb]:bg-[#ffffff1A] 
  [&::-webkit-scrollbar-thumb]:rounded-full 
  hover:[&::-webkit-scrollbar-thumb]:bg-[#ffffff1A]"
              >
                <div
                  onClick={() => setSelectedImage(0)}
                  className={`rounded-[15px] cursor-pointer transition-all hover:scale-[1.02] ${
                    selectedImage === 0
                      ? "border-2 border-[#0A8DD1]"
                      : "border-2 border-transparent hover:border-[#0A8DD1]/50"
                  }`}
                >
                  <img
                    src={elephantVideo}
                    alt="Option 1"
                    className="w-full h-[140px] object-cover rounded-[13px]"
                  />
                </div>
                <div
                  onClick={() => setSelectedImage(1)}
                  className={`rounded-[15px] cursor-pointer transition-all hover:scale-[1.02] ${
                    selectedImage === 1
                      ? "border-2 border-[#0A8DD1]"
                      : "border-2 border-transparent hover:border-[#0A8DD1]/50"
                  }`}
                >
                  <img
                    src={elephantVideo}
                    alt="Option 2"
                    className="w-full h-[140px] object-cover rounded-[13px]"
                  />
                </div>
                <div
                  onClick={() => setSelectedImage(2)}
                  className={`rounded-[15px] cursor-pointer transition-all hover:scale-[1.02] ${
                    selectedImage === 2
                      ? "border-2 border-[#0A8DD1]"
                      : "border-2 border-transparent hover:border-[#0A8DD1]/50"
                  }`}
                >
                  <img
                    src={elephantVideo}
                    alt="Option 2"
                    className="w-full h-[140px] object-cover rounded-[13px]"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2 justify-center p-4">
              <SecondaryButton
                className={`w-full ${isRefining ? "opacity-60" : ""}`}
                onClick={() => onRefine?.()}
                disabled={!canRefine || isRefining}
              >
                <div className="flex items-center justify-center gap-2">
                  {isRefining && (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  )}
                  <span>Refine</span>
                </div>
              </SecondaryButton>

              <SecondaryButton
                className="w-full"
                onClick={() => setPrintAndDelivery(true)}
              >
                Print this model
              </SecondaryButton>

              <SecondaryButton className="w-full" onClick={() => onUpload?.()}>
                Upload
              </SecondaryButton>
            </div>
          </div>
        </div>
      </div>
      <PrintAndDelivery
        isOpen={printAndDelivery}
        onClose={() => setPrintAndDelivery(false)}
        quality={quality}
        setQuality={setQuality}
      />
    </div>
  );
}
