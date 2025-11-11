import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { UnifiedCADViewer } from "@/components/preview/UnifiedCADViewer";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Download,
  Heart,
  Share2,
  ArrowLeft,
  User,
  Eye,
  Download as DownloadIcon,
  AlertCircle,
  Printer,
} from "lucide-react";
import Button from "@/components/common/Button";
import SecondaryButton from "@/components/common/SecondaryButton";
import Purchase from "./components/Purchase";
import Input from "@/components/common/Input";

interface Model {
  id: string;
  name: string;
  description: string;
  file_path: string;
  file_type: string;
  preview_image: string | null;
  price: number;
  tags: string[];
  downloads: number;
  view_count: number;
  printability_score: number;
  created_at: string;
  user_id: string;
  profiles: {
    username: string;
    email: string;
    avatar_url: string;
  } | null;
}

type TabType = "details" | "reviews" | "similar";

export default function ModelOverview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [purchasePopUp, setPurchasePopUp] = useState(false);
  const [model, setModel] = useState<Model | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("details");

  useEffect(() => {
    if (id) {
      fetchModelDetails(id);
    }
  }, [id]);

  const fetchModelDetails = async (modelId: string) => {
    try {
      setLoading(true);
      setError(null);

      const { data: modelData, error: modelError } = await supabase
        .from("models")
        .select(
          `
          id,
          name,
          description,
          file_path,
          file_type,
          preview_image,
          price,
          tags,
          downloads,
          view_count,
          printability_score,
          created_at,
          user_id,
          status,
          is_published
        `
        )
        .eq("id", modelId)
        .single();

      if (modelError || !modelData) {
        setError("Model not found");
        return;
      }

      console.log(modelData);

      const { data: profileData } = await supabase
        .from("profiles")
        .select("username, email, avatar_url")
        .eq("id", modelData.user_id)
        .single();

      setModel({
        ...modelData,
        profiles: profileData || null,
      });

      await supabase
        .from("models")
        .update({ view_count: (modelData.view_count || 0) + 1 })
        .eq("id", modelId);
    } catch (err) {
      console.error("Error fetching model:", err);
      setError("Failed to load model details");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!model?.file_path) {
      toast({
        title: "Error",
        description: "Model file not available for download",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsDownloading(true);

      const { data } = supabase.storage
        .from("3d-models")
        .getPublicUrl(model.file_path);

      const link = document.createElement("a");
      link.href = data.publicUrl;
      link.download = `${model.name}.${model.file_type}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      await supabase
        .from("models")
        .update({ downloads: (model.downloads || 0) + 1 })
        .eq("id", model.id);

      toast({
        title: "Success",
        description: "Model downloaded successfully",
      });
    } catch (err) {
      console.error("Error downloading model:", err);
      toast({
        title: "Error",
        description: "Failed to download model",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const getFileUrl = (filePath: string) => {
    const { data } = supabase.storage.from("3d-models").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-black">
        <Navbar />
        <main className="flex-grow flex items-center justify-center pt-32">
          <div className="animate-pulse text-center">
            <div className="text-white">Loading model details...</div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="min-h-screen flex flex-col bg-black">
        <Navbar />
        <main className="flex-grow flex items-center justify-center pt-32">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">
              {error || "Model not found"}
            </h2>
            <Button
              onClick={() => navigate("/discover")}
              className="mt-4"
              variant="default"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Discover
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-black">
      <Navbar />

      <main className="pt-32 pb-20">
        <div className="px-40">
          {/* Back Button */}
          <Button onClick={() => navigate("/discover")}>
            <div className="flex flex-row items-center gap-2">
              <ArrowLeft size={20} />
              <div>Back to browsing</div>
            </div>
          </Button>

          <div className="flex flex-row gap-8 mt-8">
            <div>
              <Card className="bg-white rounded-[16px] border-0 overflow-hidden">
                <CardContent className="p-0">
                  <div className="w-[450px] h-[500px] flex items-center justify-center bg-white rounded-[16px] overflow-hidden">
                    {model.file_path ? (
                      <UnifiedCADViewer
                        fileUrl={getFileUrl(model.file_path)}
                        fileName={model.name || "model.stl"}
                        fileType={model.file_type}
                        width={450}
                        height={500}
                        showControls={true}
                        autoRotate={true}
                      />
                    ) : model.preview_image ? (
                      <img
                        src={model.preview_image}
                        alt={model.name}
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

            <div className="w-full flex flex-col justify-between">
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex flex-row items-start justify-between">
                    <h1 className="text-[24px] font-bold text-white mb-4">
                      {model.name}
                    </h1>
                    <div className="flex gap-3">
                      <Button>
                        <div className="flex flex-row items-center gap-2">
                          <Printer size={18} className="mr-2" />
                          Print
                        </div>
                      </Button>
                      <SecondaryButton onClick={() => setPurchasePopUp(true)}>
                        Proceed to Buy
                      </SecondaryButton>
                    </div>
                  </div>
                  {model.tags && model.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {model.tags.map((tag, index) => (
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
                            <img
                              src={model.preview_image}
                              alt={model.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              <div className="flex flex-row gap-2 items-center bg-[#16263E]/60 w-full rounded-[16px]">
                {/* Left Section */}
                <div className="bg-[#16263E]/60 text-[16px] font-bold rounded-[16px] py-4 px-6 flex flex-col">
                  <span>Model</span>
                  <span>Information</span>
                </div>

                <div className="flex flex-row justify-around w-full">
                  <div className="flex flex-col items-start">
                    <p className="font-bold text-[14px]">STL</p>
                    <p className="font-normal text-[14px] text-[#ffffff]/60">
                      File Format
                    </p>
                  </div>

                  <div className="flex flex-col items-start">
                    <p className="font-bold text-[14px]">N/A</p>
                    <p className="font-normal text-[14px] text-[#ffffff]/60">
                      File Format
                    </p>
                  </div>

                  <div className="flex flex-col items-start">
                    <p className="font-bold text-[14px]">8/18/2025</p>
                    <p className="font-normal text-[14px] text-[#ffffff]/60">
                      File Format
                    </p>
                  </div>

                  <div className="flex flex-col items-start">
                    <p className="font-bold text-[14px]">0</p>
                    <p className="font-normal text-[14px] text-[#ffffff]/60">
                      File Format
                    </p>
                  </div>

                  <div className="flex flex-col items-start">
                    <div className="flex flex-row items-center gap-2">
                      <p className="font-semibold text-sm">86</p>
                      <div className="w-24 h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full"
                          style={{ width: "86%" }}
                        ></div>
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm">Printability score</p>
                  </div>
                </div>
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
