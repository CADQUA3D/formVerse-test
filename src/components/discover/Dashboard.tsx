import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { UnifiedCADViewer } from "@/components/preview/UnifiedCADViewer";
import { Search, Download, Heart, User, Box } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";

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

export default function Dashboard() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [failedModels, setFailedModels] = useState<Set<string>>(new Set());
  const [isFavorited, setIsFavorited] = useState(false);
  const [viewerError, setViewerError] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchModels();
  }, [sortBy]);

  const fetchModels = async () => {
    try {
      setLoading(true);

      let query = supabase.from("models").select(`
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
        `);

      switch (sortBy) {
        case "newest":
          query = query.order("created_at", { ascending: false });
          break;
        case "popular":
          query = query.order("downloads", { ascending: false });
          break;
        case "price_low":
          query = query.order("price", { ascending: true });
          break;
        case "price_high":
          query = query.order("price", { ascending: false });
          break;
        default:
          query = query.order("created_at", { ascending: false });
      }

      const { data: modelsData, error: modelsError } = await query.limit(20);

      if (modelsError) {
        console.error("Error fetching models:", modelsError);
        toast({
          title: "Error loading models",
          description: "Could not load models from the database",
          variant: "destructive",
        });
        return;
      }

      console.log("Fetched models:", modelsData?.length, "models");
      console.log("First model sample:", modelsData?.[0]);

      // Fetch profiles separately for each model
      const modelsWithProfiles: Model[] = [];

      for (const model of modelsData || []) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("username, email, avatar_url")
          .eq("id", model.user_id)
          .single();

        modelsWithProfiles.push({
          ...model,
          profiles: profileData || null,
        });
      }

      setModels(modelsWithProfiles);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleModelClick = (modelId: string) => {
    navigate(`/model/${modelId}`);
  };

  const getFileUrl = (filePath: string) => {
    const { data } = supabase.storage.from("3d-models").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const getImageUrl = (imagePath: string) => {
    if (!imagePath) return "/placeholder.svg";
    const { data } = supabase.storage
      .from("model-images")
      .getPublicUrl(imagePath);
    return data.publicUrl;
  };

  const handleModelLoadError = useCallback((modelId: string, error: string) => {
    console.log(`Model ${modelId} failed to load:`, error);
    setFailedModels((prev) => new Set([...prev, modelId]));
  }, []);

  const filteredModels = models.filter((model) => {
    const matchesSearch =
      model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      model.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      model.tags?.some((tag) =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesCategory =
      selectedCategory === "all" || model.tags?.includes(selectedCategory);

    const hasNotFailed = !failedModels.has(model.id);

    return matchesSearch && matchesCategory && hasNotFailed;
  });

  return (
    <main className="container py-8 flex-grow pt-32 px-28 z-20">
      <div className="mb-8 flex flex-row justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-[20px] font-bold">Discover 3D Models</h1>
          <p className="text-[14px] font-normal text-[#ffffff]/60">
            Explore high-quality CAD models created by our community of
            designers
          </p>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-row gap-4 mb-6">
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full rounded-[8px] border-[#1182C8] min-w-[140px] focus:ring-0 focus:border-[#1182C8] focus:outline-none">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="min-w-[140px]">
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="industrial">Industrial</SelectItem>
              <SelectItem value="automotive">Automotive</SelectItem>
              <SelectItem value="mechanical">Mechanical</SelectItem>
              <SelectItem value="prototype">Prototype</SelectItem>
              <SelectItem value="gear">Gear</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full rounded-[8px] border-[#1182C8] min-w-[140px] focus:ring-0 focus:border-[#1182C8] focus:outline-none">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="min-w-[140px]">
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="popular">Most Downloaded</SelectItem>
              <SelectItem value="price_low">Price: Low to High</SelectItem>
              <SelectItem value="price_high">Price: High to Low</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-[200px] rounded-[8px] border-[#1182C8] focus:ring-0 focus:border-[#1182C8] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {filteredModels.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-semibold mb-2">No models found</h3>
          <p className="text-muted-foreground">
            Try adjusting your search criteria or check back later for new
            uploads.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredModels.map((model) => {
            const profile = model.profiles;

            return (
              <Card
                className={`w-full transition-transform duration-300 cursor-pointer hover:scale-105 hover:shadow-lg`}
                onClick={() => handleModelClick(model.id)}
              >
                <CardContent className="p-2">
                  <div className="flex flex-col gap-4 justify-between items-center py-4 px-2 rounded-[16px] bg-[#000000]">
                    <div className="flex justify-start w-full items-center gap-2 px-2">
                      <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center overflow-hidden">
                        {profile?.avatar_url ? (
                          <img
                            src={profile.avatar_url}
                            alt={profile.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User size={16} className="text-white/60" />
                        )}
                      </div>
                      <span className="text-[#ffffff]/40 text-[12px] font-normal">
                        @{profile?.username || "creator"}
                      </span>
                    </div>
                    <div className="w-full h-[192px] flex items-center justify-center overflow-hidden rounded-[16px]">
                      {model.file_path && !viewerError ? (
                        <UnifiedCADViewer
                          fileUrl={getFileUrl(model.file_path)}
                          fileName={model.name || "model.stl"}
                          fileType={model.file_type}
                          width="100%"
                          height={192}
                          showControls={false}
                          autoRotate={true}
                          onLoadError={(error) =>
                            handleModelLoadError(model.id, error)
                          }
                        />
                      ) : model.preview_image ? (
                        <img
                          src={model.preview_image}
                          alt={model.name}
                          className="w-full h-full object-contain"
                          onError={() => setViewerError(true)}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-white/5 rounded">
                          <Box size={48} className="text-white/40" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Section */}
                  <div className="flex flex-row justify-between px-2 pt-2 items-center">
                    <div className="flex flex-col">
                      <h3 className="text-[#ffffff]/80 text-[16px] font-normal">
                        {model.name}
                      </h3>
                      <span className="text-[12px] font-bold">
                        {model.price > 0
                          ? `$${model.price.toFixed(2)}`
                          : "Free"}
                      </span>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          setIsFavorited(!isFavorited);
                        }}
                        className="text-gray-400 hover:text-white transition-colors"
                      >
                        <Heart
                          size={20}
                          className={
                            isFavorited ? "fill-red-400 text-red-400" : ""
                          }
                        />
                      </button>
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <Download size={20} />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
