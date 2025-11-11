import TextArea from "@/components/common/TextArea";
import { Info, Lightbulb, Loader2 } from "lucide-react";
import Button from "@/components/common/Button";
import { Progress } from "@/components/ui/progress";
import { getFeatureCost } from "@/utils/credits";

interface TextToCADFlowProps {
  handleGenerate: (prompt: string, caption: string) => void;
  isGenerating?: boolean;
  generationProgress?: number;
  meshyApiStatus?: string;
  meshyStatus?: "idle" | "preview" | "refining" | "complete";
  prompt: string;
  setPrompt: (prompt: string) => void;
  caption: string;
  setCaption: (caption: string) => void;
}

export default function TextToCADFlow({
  handleGenerate,
  isGenerating = false,
  generationProgress = 0,
  meshyApiStatus = "idle",
  meshyStatus = "idle",
  prompt,
  setPrompt,
  caption,
  setCaption,
}: TextToCADFlowProps) {
  const handleGenerateClick = () => {
    handleGenerate(prompt, caption);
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
          <div className="text-[14px] font-bold">Prompt</div>
          <div className="flex flex-row gap-2">
            <Lightbulb size={16} className="cursor-pointer" />
            <Info size={16} className="cursor-pointer" />
          </div>
        </div>
        <TextArea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Eg. Elephant in the room of a huge skyscraper of NYC, wearing jeans"
          rows={2}
        />
      </div>

      {/*<div className="flex gap-4 mb-4">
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
      </div>*/}

      <div className="flex flex-col gap-1">
        <div className="text-[14px] font-bold mb-1">Caption your model</div>
        <TextArea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Eg. Elephant in the room"
          rows={1}
        />
      </div>

      <div className="w-full flex flex-col items-center justify-center gap-2">
        {/* Generation Info */}
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground w-full">
          <span>1 min</span>
          <span>|</span>
          <span>{getFeatureCost("TEXT_TO_CAD_PREVIEW")} credits</span>
        </div>

        {/* Generate Button */}
        <div className="w-full flex justify-center">
          <Button
            className={
              prompt.trim() === "" || caption.trim() === ""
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
                    : "Refining..."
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

        {/* Progress Bar and Status */}
        {isGenerating && (
          <div className="w-full space-y-2">
            <Progress value={generationProgress} className="h-2" />
            <div className="text-center text-xs text-muted-foreground">
              {meshyApiStatus === "QUEUED" && "Waiting in queue..."}
              {meshyApiStatus === "RUNNING" &&
                (meshyStatus === "preview"
                  ? "Creating preview model..."
                  : "Enhancing to high quality...")}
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
