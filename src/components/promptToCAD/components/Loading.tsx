import Button from "@/components/common/Button";
import { Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface LoadingProps {
  CADConvertWay?: string;
  meshyApiStatus?: string;
  meshyStatus?: string;
  generationProgress?: number;
  handleReset?: () => void;
}

export default function Loading({
  CADConvertWay = "text",
  meshyApiStatus = "idle",
  meshyStatus = "idle",
  generationProgress = 0,
  handleReset,
}: LoadingProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-[16px] font-bold">Initializing</span>
      <div className="flex flex-col items-center gap-2">
        <Loader2 className="h-12 w-12 animate-spin text-[#0A8DD1]" />
        <div className="text-center">
          <h3 className="text-xl font-bold mb-2">
            {CADConvertWay === "text"
              ? meshyApiStatus === "QUEUED"
                ? "Queued"
                : meshyApiStatus === "RUNNING"
                ? meshyStatus === "preview"
                  ? "Generating Preview"
                  : "Refining"
                : meshyApiStatus === "SUCCEEDED"
                ? "Complete!"
                : "Generating 3D Model"
              : "Generating 3D Model"}
          </h3>
          <p className="text-sm text-[#ffffff]/60">
            {CADConvertWay === "text"
              ? meshyApiStatus === "QUEUED"
                ? "Waiting in queue..."
                : meshyApiStatus === "RUNNING"
                ? meshyStatus === "preview"
                  ? "Creating preview model..."
                  : "Enhancing to high quality..."
                : meshyApiStatus === "SUCCEEDED"
                ? "Finalizing model..."
                : "Generating preview model..."
              : "Please wait while we create your 3D model"}
          </p>
        </div>
        <div className="w-full space-y-2">
          <Progress value={generationProgress} className="h-2" />
          <div className="text-center text-sm font-bold">
            {generationProgress}%
          </div>
        </div>
        {/*
        <div className="relative h-[4px] w-[150px] rounded-[8px] bg-[#D9D9D9]/20 overflow-hidden">
          <span className="absolute inset-0 bg-[#443694] rounded-[8px] animate-[fillBar_1.5s]"></span>
        </div>
        <div className="relative h-[4px] w-[150px] rounded-[8px] bg-[#D9D9D9]/20 overflow-hidden">
          <span className="absolute inset-0 bg-[#443694] rounded-[8px] animate-[fillBar_1.5s_0.3s]"></span>
        </div>
        <div className="relative h-[4px] w-[150px] rounded-[8px] bg-[#D9D9D9]/20 overflow-hidden">
          <span className="absolute inset-0 bg-[#443694] rounded-[8px] animate-[fillBar_1.5s_0.6s]"></span>
        </div>*/}
      </div>
      <Button onClick={() => handleReset()}>Cancel</Button>
      <style>{`
        @keyframes fillBar {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-100%);
          }
        }
      `}</style>
    </div>
  );
}
