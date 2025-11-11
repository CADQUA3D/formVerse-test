import { useLocation, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Printer, ArrowLeft, AlertCircle, User, Pencil } from "lucide-react";
import SecondaryButton from "@/components/common/SecondaryButton";
import { UnifiedCADViewer } from "@/components/preview/UnifiedCADViewer";
import Purchase from "@/components/discover/components/ModelOverview/components/Purchase";
import Button from "@/components/common/Button";
import { Toggle } from "@/components/ui/toggle";
import { ASSETS, type AssetKey } from "@/lib/imagetoCADLow/embodiedGen";

interface LocationState {
  modelName?: string;
  modelDescription?: string;
  quality?: string;
  jobId?: string;
  previewUrl?: string;
  glbBlobUrl?: string | null;
  meshyResult?: any;
  meshyApiStatus?: string;
  isPublished?: boolean;
  tags?: string[];
  modelId?: string;
  materialRecommendations?: string[];
  printingTechniques?: string[];
  designIssues?: { issue: string; severity: string }[];
  oemCompatibility?: { name: string; score: number }[];
  printabilityScore?: number;
  price?: number;
  assetDownloadUrls?: Partial<Record<AssetKey, string>>;
}

interface ModelState {
  title: string;
  description: string;
  isPublished: boolean;
  categories: string[];
  selectedCategory: string;
  designFeatures: string[];
  printRequirements: string[];
  fileFormat: string;
  fileSize: string;
  uploadDate: string;
  downloads: number;
  printabilityScore: number;
  tags: string[];
}

type DownloadLink = { key: string; label: string; href: string };

export default function ModelDetailsForm() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;

  // State for UI data
  const [modelState, setModelState] = useState<ModelState>({
    title: "Elephant in the room",
    description: "",
    isPublished: false,
    categories: ["Commercial", "3D Model", "Engineering"],
    selectedCategory: "Commercial",
    designFeatures: [
      "Optimized tooth profiles for maximum efficiency",
      "Precision-engineered for manufacturing applications",
      "Compatible with standard bearing assemblies",
      "Designed for both prototyping and production",
    ],
    printRequirements: ["PLA", "PETG", "Metal Fill", "Water Soluble"],
    fileFormat: "STL",
    fileSize: "N/A",
    uploadDate: "8/18/2025",
    downloads: 0,
    printabilityScore: 86,
    tags: [],
  });

  const [aiGeneratedTags, setAiGeneratedTags] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"details" | "reviews" | "similar">(
    "details"
  );
  const [purchasePopUp, setPurchasePopUp] = useState(false);

  useEffect(() => {
    if (!state) {
      return;
    }

    setModelState((prev) => {
      let hasChanges = false;
      const nextState = { ...prev };

      if (state.modelName && state.modelName !== prev.title) {
        nextState.title = state.modelName;
        hasChanges = true;
      }

      if (
        state.modelDescription &&
        state.modelDescription !== prev.description
      ) {
        nextState.description = state.modelDescription;
        hasChanges = true;
      }

      if (
        typeof state.isPublished === "boolean" &&
        state.isPublished !== prev.isPublished
      ) {
        nextState.isPublished = state.isPublished;
        hasChanges = true;
      }

      if (state.tags && state.tags.join("|") !== prev.tags.join("|")) {
        nextState.tags = state.tags;
        hasChanges = true;
      }

      if (
        state.materialRecommendations &&
        state.materialRecommendations.join("|") !==
          prev.printRequirements.join("|")
      ) {
        nextState.printRequirements = state.materialRecommendations;
        hasChanges = true;
      }

      if (
        typeof state.printabilityScore === "number" &&
        state.printabilityScore !== prev.printabilityScore
      ) {
        nextState.printabilityScore = Math.round(state.printabilityScore);
        hasChanges = true;
      }

      return hasChanges ? nextState : prev;
    });
  }, [state]);

  // Helper function to get file URL from state
  const getModelFileUrl = (): string | undefined => {
    // Priority 1: Use glbBlobUrl if available (blob URL)

    // Priority 2: Construct from meshyResult download URLs
    if (state?.meshyResult?.download_urls?.glb) {
      const glbPath = state.meshyResult.download_urls.glb;

      // If it's already a complete URL, return as is
      if (
        glbPath.startsWith("http://") ||
        glbPath.startsWith("https://") ||
        glbPath.startsWith("blob:")
      ) {
        return glbPath;
      }

      // Construct full URL from preview URL base or default base
      const baseUrl = state?.previewUrl
        ? state.previewUrl.split("/download/")[0]
        : "https://formverse--meshy-3d-fastapi-app.modal.run";

      return `${baseUrl}${glbPath}`;
    }

    if (state?.assetDownloadUrls?.glb) {
      const glbPath = state.assetDownloadUrls.glb;

      // If it's already a complete URL, return as is
      if (
        glbPath.startsWith("http://") ||
        glbPath.startsWith("https://") ||
        glbPath.startsWith("blob:")
      ) {
        return glbPath;
      }

      // Construct full URL from preview URL base or default base
      const baseUrl = state?.previewUrl
        ? state.previewUrl.split("/download/")[0]
        : "https://formverse--meshy-3d-fastapi-app.modal.run";

      return `${baseUrl}${glbPath}`;
    }

    return undefined;
  };

  // Get file type from state
  const getFileType = (): string => {
    if (state?.glbBlobUrl) return "glb";
    if (state?.meshyResult?.download_urls?.glb) return "glb";
    if (state?.meshyResult?.download_urls?.obj) return "obj";
    if (state?.meshyResult?.download_urls?.fbx) return "fbx";
    if (state?.previewUrl) {
      // Try to determine from preview URL
      if (state.previewUrl.includes("/glb/")) return "glb";
      if (state.previewUrl.includes("/obj/")) return "obj";
      if (state.previewUrl.includes("/fbx/")) return "fbx";
    }
    return "glb"; // Default to GLB
  };

  // Get model file URL for 3D viewer
  const modelFileUrl = getModelFileUrl();
  const previewImageUrl = state?.previewUrl;
  const fileType = getFileType();

  const handleTogglePublish = (checked: boolean) => {
    setModelState((prev) => ({ ...prev, isPublished: checked }));
  };

  const handleCategorySelect = (category: string) => {
    setModelState((prev) => ({ ...prev, selectedCategory: category }));
  };

  const handleBack = () => {
    navigate("/text-to-cad", { state });
  };

  const normalizedPrintabilityScore = Math.max(
    0,
    Math.min(
      100,
      Number.isFinite(modelState.printabilityScore)
        ? modelState.printabilityScore
        : 0
    )
  );

  return (
    <div className="min-h-screen flex flex-col bg-black">
      <Navbar />

      <main className="pt-32 pb-20">
        <div className="px-40">
          {/* Back Button */}
          <Button onClick={() => navigate("/")}>
            <div className="flex flex-row items-center gap-2">
              <ArrowLeft size={20} />
              <div>Back to Dashboard</div>
            </div>
          </Button>

          <div className="flex flex-row gap-8 mt-8">
            <div>
              <Card className="bg-white rounded-[16px] border-0 overflow-hidden">
                <CardContent className="p-0">
                  <div className="w-[450px] h-[500px] flex items-center justify-center bg-white rounded-[16px] overflow-hidden">
                    {modelFileUrl ? (
                      <UnifiedCADViewer
                        fileUrl={modelFileUrl}
                        fileName={state?.modelName || "model.glb"}
                        fileType={fileType}
                        width={450}
                        height={500}
                        showControls={true}
                        autoRotate={true}
                      />
                    ) : previewImageUrl ? (
                      <img
                        src={previewImageUrl}
                        alt={state?.modelName || "Model preview"}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-4">
                        <AlertCircle className="w-12 h-12 text-gray-400" />
                        <p className="text-gray-400">No preview available</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="w-full flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-row items-start justify-between">
                    <div className="flex flex-row items-center gap-2">
                      <div className="text-[24px] font-bold text-white">
                        {modelState.title}
                      </div>
                      <div className="flex flex-row items-center gap-1">
                        <span className="text-[#ffffff]">
                          {modelState.isPublished ? "Published" : "Draft"}
                        </span>
                        <Toggle
                          pressed={modelState.isPublished}
                          onPressedChange={handleTogglePublish}
                          aria-label="Toggle publish status"
                          className="data-[state=on]:bg-[#0A8AD8]"
                        />
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button>
                        <Pencil size={18} />
                      </Button>
                      <Button>
                        <div className="flex flex-row items-center gap-2">
                          <Printer size={18} className="mr-2" />
                          Print
                        </div>
                      </Button>
                      <SecondaryButton
                        onClick={() => {
                          if (!modelState.isPublished) {
                            navigate("/upload-to-market", { state });
                          }
                        }}
                        disabled={modelState.isPublished}
                      >
                        {modelState.isPublished
                          ? "Uploaded to Marketplace"
                          : "Upload to Market"}
                      </SecondaryButton>
                    </div>
                  </div>
                  {modelState.tags && modelState.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {modelState.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="bg-[#0A8AD8]/40 text-[#ffffff] px-3 py-1 rounded-full text-[14px] font-normal"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-b border-white/10">
                  <div className="flex gap-8">
                    {(["details", "reviews", "similar"] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`py-3 px-1 font-bold text-[18px] transition-colors capitalize ${
                          activeTab === tab
                            ? "text-white border-b-2 border-[#1182C8]"
                            : "text-white/60 hover:text-white border-b-2 border-transparent"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tab Content */}
              {activeTab === "details" && (
                <div>
                  <div className="text-white text-[16px] font-bold mb-4">
                    Technical Specifications
                  </div>
                  <div className="flex flex-row gap-20">
                    <div className="text-[14px] font-normal">
                      <p className="mb-1">Design Features</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Optimized for 3D printing</li>
                        <li>High resolution model</li>
                        <li>Compatible with standard software</li>
                        <li>Production-ready design</li>
                      </ul>
                    </div>
                    <div className="text-[14px] font-normal">
                      <p className="mb-1">Recommended Print Settings</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Layer Height: 0.2mm</li>
                        <li>Infill: 20-40%</li>
                        <li>Support: Minimal required</li>
                        <li>Print Speed: 50-60 mm/s</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "reviews" && (
                <div className="flex flex-col gap-4 w-full text-white my-4">
                  <Input
                    type="text"
                    placeholder="Add a review"
                    className="border-1 border-[#375788]/60 rounded-[8px] w-full"
                    style={{ paddingTop: "0px", paddingBottom: "0px" }}
                  />

                  <div className="flex flex-col gap-4 mt-2">
                    {[
                      {
                        name: "@creator_name",
                        text: "Mast hai, mazza aa gaya",
                      },
                      {
                        name: "@creator_name",
                        text: "Mast hai, mazza aa gaya",
                      },
                      {
                        name: "@creator_name",
                        text: "Mast hai, mazza aa gaya",
                      },
                      {
                        name: "@creator_name",
                        text: "Mast hai, mazza aa gaya",
                      },
                    ].map((review, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <User size={16} />
                        <div className="flex flex-row gap-1 items-center">
                          <span className="text-[12px] font-normal text-[#ffffff]/40">
                            {review.name}
                          </span>
                          <p className="text-[14px] font-normal">
                            {review.text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "similar" && (
                <div className="grid grid-cols-4 gap-2 my-4">
                  {[1, 2, 3, 4, 5, 6].map((_, index) => (
                    <Card
                      key={index}
                      className="border-[#6464641A] border-[1px] rounded-[10px] w-full"
                    >
                      <CardContent>
                        <div className="flex flex-col gap-4 justify-between items-center py-4 px-2 rounded-[10px] bg-[#000000]">
                          {/* Creator name */}
                          <div className="text-white font-medium flex justify-start w-full items-center gap-1 px-2">
                            <User size={12} className="text-white/60" />
                            <span className="text-[8px] text-[#ffffff]/40">
                              @creator_name
                            </span>
                          </div>

                          {/* Image */}
                          <div className="w-32 h-28">
                            {previewImageUrl ? (
                              <img
                                src={previewImageUrl}
                                alt={state?.modelName || "Model"}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gray-800 rounded">
                                <AlertCircle className="w-8 h-8 text-gray-400" />
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              <div className="flex flex-row gap-2 items-center bg-[#16263E]/60 w-full rounded-[16px] mt-4">
                {/* Left Section */}
                <div className="bg-[#16263E]/60 text-[16px] font-bold rounded-[16px] py-4 px-6 flex flex-col">
                  <span>Model</span>
                  <span>Information</span>
                </div>

                <div className="flex flex-row justify-around w-full">
                  <div className="flex flex-col items-start">
                    <p className="font-bold text-[14px]">
                      {fileType.toUpperCase()}
                    </p>
                    <p className="font-normal text-[14px] text-[#ffffff]/60">
                      File Format
                    </p>
                  </div>

                  <div className="flex flex-col items-start">
                    <p className="font-bold text-[14px]">
                      {state?.meshyResult?.bytes
                        ? `${(state.meshyResult.bytes / 1024 / 1024).toFixed(
                            2
                          )} MB`
                        : "N/A"}
                    </p>
                    <p className="font-normal text-[14px] text-[#ffffff]/60">
                      File Size
                    </p>
                  </div>

                  <div className="flex flex-col items-start">
                    <p className="font-bold text-[14px]">
                      {state?.meshyResult?.created_at
                        ? new Date(
                            state.meshyResult.created_at
                          ).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          })
                        : new Date().toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          })}
                    </p>
                    <p className="font-normal text-[14px] text-[#ffffff]/60">
                      Upload Date
                    </p>
                  </div>

                  <div className="flex flex-col items-start">
                    <div className="flex flex-row items-center gap-2">
                      <p className="font-semibold text-sm">
                        {normalizedPrintabilityScore}
                      </p>
                      <div className="w-24 h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full"
                          style={{ width: `${normalizedPrintabilityScore}%` }}
                        ></div>
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm">Printability score</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-row justify-between p-4 border-2 border-[#167DC5]/40 rounded-[16px] mt-4">
                <div className="flex flex-col">
                  <span className="font-bold text-[16px]">
                    FormIQ AI analysis
                  </span>
                  <span className="font-bold text-[16px] text-[#ffffff]/40">
                    coming soon
                  </span>
                </div>
                <Button>Know more</Button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Purchase
        isOpen={purchasePopUp}
        onClose={() => setPurchasePopUp(false)}
      />

      <Footer />
    </div>
  );
}
