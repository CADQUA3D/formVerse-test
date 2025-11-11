import TextArea from "@/components/common/TextArea";
import { ImagePlus, Info, Lightbulb, X, Loader2 } from "lucide-react";
import elephant from "@/assets/PromptToCAD/elephant.webp";
import elephantSmall from "@/assets/PromptToCAD/elephantSmall.webp";
import { useState, useRef } from "react";
import Button from "@/components/common/Button";
import { Progress } from "@/components/ui/progress";
import { getFeatureCost } from "@/utils/credits";

interface ImageToCADFlowProps {
  handleGenerate: (file: File, caption: string, quality: string) => void;
  quality?: string;
  setQuality?: (quality: string) => void;
  selectedImage: File | null;
  setSelectedImage: (file: File | null) => void;
  caption: string;
  setCaption: (caption: string) => void;
  isGenerating?: boolean;
  generationProgress?: number;
  meshyApiStatus?: string;
  meshyStatus?: "idle" | "preview" | "refining" | "complete";
}

export default function ImageToCADFlow({
  handleGenerate,
  quality: externalQuality,
  setQuality: externalSetQuality,
  selectedImage,
  setSelectedImage,
  caption,
  setCaption,
  isGenerating = false,
  generationProgress = 0,
  meshyApiStatus = "idle",
  meshyStatus = "idle",
}: ImageToCADFlowProps) {
  const [internalQuality, setInternalQuality] = useState("");
  const quality =
    externalQuality !== undefined ? externalQuality : internalQuality;
  const setQuality = externalSetQuality || setInternalQuality;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate image file
      if (!file.type.startsWith("image/")) {
        alert("Please upload a valid image file");
        return;
      }
      setSelectedImage(file);

      // Reset input to allow re-uploading the same file
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemoveFile = () => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleGenerateClick = () => {
    handleGenerate(selectedImage, caption, quality);
  };

  return (
    <div
      className="p-8 w-full sm:w-[400px] md:w-[530px] md:h-[600px] bg-[#001F4C]/50 rounded-[20px] flex flex-col gap-6 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#3A3A3A_transparent]
 [&::-webkit-scrollbar]:w-2
 [&::-webkit-scrollbar-track]:bg-white/50
 [&::-webkit-scrollbar-thumb]:bg-[#ffffff1A]
 [&::-webkit-scrollbar-thumb]:rounded-full
 hover:[&::-webkit-scrollbar-thumb]:bg-[#ffffff1A]"
    >
      <div className="flex flex-col gap-2 mt-4">
        <div className="flex flex-row justify-between">
          <div className="text-[14px] font-bold">Image</div>
          <div className="flex flex-row gap-2">
            <Lightbulb size={16} className="cursor-pointer" />
            <Info size={16} className="cursor-pointer" />
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        {selectedImage ? (
          <div className="relative flex flex-col items-center gap-3 justify-center bg-[#D9D9D9]/10 rounded-[8px] px-6 py-4">
            <img
              src={URL.createObjectURL(selectedImage)}
              alt="Selected"
              className="max-h-32 w-auto rounded"
            />
            <div className="flex items-center gap-2 w-full">
              <span className="text-[12px] font-normal text-[#FFFFFF] truncate flex-1">
                {selectedImage.name}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveFile();
                }}
                className="hover:bg-red-500/20 rounded-full p-1 transition-colors"
              >
                <X size={16} className="text-red-500" />
              </button>
            </div>
          </div>
        ) : (
          <div
            onClick={handleFileClick}
            className="flex flex-row items-center gap-5 justify-center bg-[#D9D9D9]/10 rounded-[8px] px-6 py-4 cursor-pointer hover:bg-[#D9D9D9]/20 transition-colors"
          >
            <ImagePlus size={24} />
            <div className="flex flex-col">
              <span className="text-[14px] font-bold">
                Drag and drop/ Paste Image
              </span>
              <span className="text-[12px] font-normal text-[#FFFFFF]/60">
                .png, .jpg, .jpeg, .webp | Max size : 20 MB
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-4 mb-4">
        <div
          className={`flex-1 flex flex-col cursor-pointer rounded-[8px] overflow-hidden transition-all duration-200 ease-in-out select-none ${
            quality === "standard"
              ? "border-2 border-[#0A8DD1] bg-[#001C43]"
              : "border-2 border-transparent bg-[#001C43]"
          }`}
          onClick={() => {
            setQuality("standard");
          }}
        >
          <div className="flex-grow bg-[#001C43] flex flex-row">
            <img
              src={elephantSmall}
              alt="Standard"
              className="w-full h-16 object-cover"
              draggable="false"
            />
            <img
              src={elephant}
              alt="Standard"
              className="w-full h-28 object-cover"
              draggable="false"
            />
          </div>

          <div className="p-3 bg-[#0E284F]">
            <h3 className="text-[14px] font-bold">Standard</h3>
            <p className="text-[12px] text-[#ffffff]/80 font-normal">
              Preview your model in a video before confirming
            </p>
          </div>
        </div>

        <div
          className={`flex-1 flex flex-col cursor-pointer rounded-[8px] overflow-hidden relative transition-all duration-200 ease-in-out select-none ${
            quality === "high"
              ? "border-2 border-[#0A8DD1] bg-[#001C43]"
              : "border-2 border-transparent bg-[#001C43]"
          }`}
          onClick={() => {
            setQuality("high");
          }}
        >
          <span className="absolute top-2 left-0 text-[10px] font-normal bg-[#0E284F] text-[#ffffff]/60 px-2 py-0.5 z-10">
            Recommended
          </span>
          <div className="flex-grow flex items-center justify-center">
            <img
              src={elephant}
              alt="High Quality"
              className="w-full h-24 object-cover"
              draggable="false"
            />
          </div>
          <div className="p-3 bg-[#0E284F]">
            <h3 className="text-[14px] font-bold">High Quality</h3>
            <p className="text-[12px] text-[#ffffff]/80 font-normal">
              Directly generate a high quality 3D model
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="text-[14px] font-bold">Caption your model</div>
        <TextArea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Eg. Elephant in the room"
          rows={1}
        />
      </div>

      <div className="w-full flex flex-col items-center justify-center gap-2">
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground w-full">
          <span>{quality === "standard" ? "1 min" : "5-10 min"}</span>
          <span>|</span>
          <span>
            {getFeatureCost(
              quality === "standard"
                ? "TEXT_TO_CAD_PREVIEW"
                : "TEXT_TO_CAD_PREVIEW"
            )}{" "}
            credits
          </span>
        </div>

        <div className="w-full flex justify-center">
          <Button
            className={
              !selectedImage || quality === "" || caption.trim() === ""
                ? "bg-[#485E7E]"
                : ""
            }
            onClick={handleGenerateClick}
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {meshyApiStatus === "QUEUED"
                  ? "Queued..."
                  : meshyApiStatus === "RUNNING"
                  ? meshyStatus === "preview"
                    ? "Generating Preview..."
                    : "Generating..."
                  : meshyApiStatus === "SUCCEEDED"
                  ? "Complete!"
                  : meshyApiStatus === "FAILED"
                  ? "Failed"
                  : "Generating..."}{" "}
                {generationProgress}%
              </>
            ) : (
              "Generate 3D Model"
            )}
          </Button>
        </div>

        {isGenerating && (
          <div className="w-full space-y-2">
            <Progress value={generationProgress} className="h-2" />
            <div className="text-center text-xs text-muted-foreground">
              {meshyApiStatus === "QUEUED" && "Waiting in queue..."}
              {meshyApiStatus === "RUNNING" &&
                (meshyStatus === "preview"
                  ? "Creating preview model..."
                  : "Generating high quality model...")}
              {meshyApiStatus === "SUCCEEDED" && "Finalizing model..."}
              {meshyApiStatus === "FAILED" && "Generation failed"}
              {meshyApiStatus === "idle" && "Initializing..."}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
