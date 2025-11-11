import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, AlertCircle, PencilLine } from "lucide-react";

import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import Button from "@/components/common/Button";
import SecondaryButton from "@/components/common/SecondaryButton";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ModelInsightsService } from "@/services/modelInsights";

interface LocationState {
  modelName?: string;
  modelDescription?: string;
  previewUrl?: string;
  quality?: string;
  meshyResult?: any;
  glbBlobUrl?: string | null;
  isPublished?: boolean;
  tags?: string[];
  modelId?: string;
}

interface UploadFormState {
  industry: string;
  useCase: string;
  complexity: string;
  targetAudience: string;
  materials: string[];
  intendedUse: string;
  functionalRequirements: string;
  customTags: string;
  designSpecifications: string;
  additionalNotes: string;
}

const MATERIAL_OPTIONS = [
  "PLA",
  "PETG",
  "Nylon",
  "HIPS",
  "Metal Fill",
  "Resin",
  "Water Soluble",
  "Requires Support Structures",
  "ABS",
  "TPU",
  "PVA",
  "Wood Fill",
  "Carbon Fiber",
  "Flexible",
];

export default function UploadToMarket() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const { toast } = useToast();

  const [price, setPrice] = useState<number>(40000);
  const [formState, setFormState] = useState<UploadFormState>({
    industry: "",
    useCase: "",
    complexity: "",
    targetAudience: "",
    materials: [],
    intendedUse: "",
    functionalRequirements: "",
    customTags: "",
    designSpecifications: "",
    additionalNotes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (state?.modelDescription) {
      setFormState((prev) => ({
        ...prev,
        intendedUse: prev.intendedUse || state.modelDescription,
      }));
    }
  }, [state]);

  const formattedPrice = useMemo(
    () => new Intl.NumberFormat("en-US").format(price),
    [price]
  );

  const handlePriceInputChange = (value: string) => {
    const digitsOnly = value.replace(/[^0-9]/g, "");
    const normalized = Math.min(100000, Number(digitsOnly || 0));
    setPrice(normalized);
  };

  const handleTextChange = (key: keyof UploadFormState, value: string) => {
    setFormState((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleMaterialToggle = (material: string) => {
    setFormState((prev) => {
      const isSelected = prev.materials.includes(material);
      return {
        ...prev,
        materials: isSelected
          ? prev.materials.filter((item) => item !== material)
          : [...prev.materials, material],
      };
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (
      !formState.industry.trim() ||
      !formState.useCase.trim() ||
      !formState.complexity.trim() ||
      !formState.targetAudience.trim() ||
      formState.materials.length === 0
    ) {
      toast({
        title: "Missing information",
        description:
          "Please complete the required fields and select at least one material.",
        variant: "destructive",
      });
      return;
    }

    const modelName =
      state?.modelName?.trim() || (state as any)?.title?.trim() || "";
    if (!modelName) {
      toast({
        title: "Model details unavailable",
        description:
          "Return to the previous step and ensure model details are set.",
        variant: "destructive",
      });
      return;
    }
    const modelDescription =
      state?.modelDescription?.trim() || formState.intendedUse.trim() || "";

    const filePath =
      state?.meshyResult?.download_urls?.glb ??
      state?.meshyResult?.model_urls?.glb ??
      state?.previewUrl ??
      state?.glbBlobUrl ??
      "";

    if (!filePath) {
      toast({
        title: "Model file missing",
        description: "We could not locate your model file. Please try again.",
        variant: "destructive",
      });
      return;
    }

    const customTags = formState.customTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const insights = ModelInsightsService.generateInsights(
      modelName,
      modelDescription
    );
    const allTags = Array.from(new Set([...insights.tags, ...customTags]));

    const printingTechniques = formState.functionalRequirements
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const printabilityScore = Number(
      state?.meshyResult?.printability_score ?? 0
    );
    const normalizedPrice = Number((price / 100).toFixed(2));
    const category = formState.industry.trim().toLowerCase();
    const difficultyLevel = formState.complexity.trim();
    const allowedQualityStatuses = new Set([
      "pending",
      "approved",
      "declined",
      "reviewing",
    ]);
    const qualityStatus =
      state?.quality && allowedQualityStatuses.has(state.quality)
        ? state.quality
        : "pending";

    setIsSubmitting(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to publish your model.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const { data: modelData, error: modelError } = await supabase
        .from("models")
        .insert({
          user_id: user.id,
          name: modelName,
          description: modelDescription,
          file_path: filePath,
          file_size: state?.meshyResult?.bytes ?? null,
          file_type:
            state?.meshyResult?.format ??
            state?.previewUrl?.split(".").pop() ??
            "glb",
          tags: allTags,
          price: normalizedPrice,
          license_type: "commercial",
          printability_score: printabilityScore,
          material_recommendations: formState.materials,
          printing_techniques: printingTechniques,
          design_issues: [],
          oem_compatibility: [],
          preview_image: state?.previewUrl ?? null,
          status: "published",
          category,
          difficulty_level: difficultyLevel,
          view_count: 0,
          downloads: 0,
          quality_status: qualityStatus,
          quality_checked_at: new Date().toISOString(),
          quality_notes: "",
        })
        .select()
        .single();

      if (modelError || !modelData) {
        console.error("Error creating model:", modelError);
        toast({
          title: "Publish failed",
          description:
            modelError?.message ??
            "An error occurred while publishing your model.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const { error: analysisError } = await supabase
        .from("formiq_analyses")
        .insert({
          model_id: modelData.id,
          printability_score: printabilityScore,
          material_recommendations: formState.materials,
          printing_techniques: printingTechniques,
          design_issues: [],
          oem_compatibility: [],
        });

      if (analysisError) {
        console.error("Error saving analysis:", analysisError);
      }

      toast({
        title: "Model published!",
        description: "Your model is now available in the marketplace.",
      });

      navigate("/model-details-form", {
        state: {
          ...state,
          isPublished: true,
          modelName,
          modelDescription,
          tags: allTags,
          modelId: modelData.id,
          materialRecommendations: formState.materials,
          printingTechniques,
          designIssues: [],
          oemCompatibility: [],
          printabilityScore,
          price: normalizedPrice,
        },
      });
    } catch (error) {
      console.error("Error publishing model:", error);
      toast({
        title: "Publish failed",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#050510] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 pt-28 pb-20 px-6 lg:px-20">
        <div className="max-w-[1180px] mx-auto">
          <div className="flex items-center justify-between">
            <Button onClick={() => navigate(-1)}>
              <div className="flex items-center gap-2">
                <ArrowLeft size={18} />
                <span>Back to Dashboard</span>
              </div>
            </Button>
            <div className="text-[#7D7FA3] text-sm">
              Credits: <span className="text-white font-semibold">40</span>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 xl:grid-cols-[420px_minmax(0,1fr)] gap-10">
            <div className="flex flex-col gap-4">
              <div className="relative rounded-[24px] border border-white/5 bg-[#0D1024] p-6">
                <div className="absolute top-6 right-6 flex gap-2">
                  <button
                    type="button"
                    className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                    aria-label="Edit preview"
                  >
                    <PencilLine size={18} />
                  </button>
                </div>
                <div className="rounded-[20px] bg-[#080A1A] p-4">
                  {state?.previewUrl ? (
                    <img
                      src={state.previewUrl}
                      alt={state?.modelName || "Design preview"}
                      className="h-[360px] w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-[360px] items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/40">
                      <AlertCircle className="h-10 w-10 text-white/40" />
                    </div>
                  )}
                </div>
                <div className="mt-4 text-center text-lg font-semibold">
                  {state?.modelName || "Untitled Model"}
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-8 rounded-[24px] border border-white/5 bg-[#0D1024] p-8"
            >
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold">Just few more things</h1>
                  <p className="text-sm text-white/60">
                    Help buyers find your design by providing detailed metadata.
                    This information improves discoverability and enables better
                    recommendations.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/5 bg-[#080A1A] p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-white/60">
                        Price for the model
                      </p>
                      <p className="text-3xl font-semibold tracking-tight">
                        {formattedPrice}
                      </p>
                    </div>
                    <div className="text-right text-sm text-white/50">
                      <span className="font-semibold text-white">
                        {formattedPrice}
                      </span>
                      <span className="ml-1 text-white/40">/ 100,000</span>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Slider
                      value={[price]}
                      min={0}
                      max={100000}
                      step={100}
                      onValueChange={(values) => setPrice(values[0] ?? 0)}
                    />
                    <div className="mt-4">
                      <Input
                        value={formattedPrice}
                        onChange={(event) =>
                          handlePriceInputChange(event.target.value)
                        }
                        inputMode="numeric"
                        aria-label="Price"
                        className="bg-white/5 text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <section className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/5 bg-[#080A1A] p-6">
                  <h2 className="text-lg font-semibold">
                    Basic classification
                  </h2>
                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                        Industry *
                      </label>
                      <Input
                        placeholder="e.g., Automotive"
                        value={formState.industry}
                        onChange={(event) =>
                          handleTextChange("industry", event.target.value)
                        }
                        className="bg-white/5 text-white placeholder:text-white/30"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                        Use Case *
                      </label>
                      <Input
                        placeholder="e.g., Prototype"
                        value={formState.useCase}
                        onChange={(event) =>
                          handleTextChange("useCase", event.target.value)
                        }
                        className="bg-white/5 text-white placeholder:text-white/30"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                        Complexity Level *
                      </label>
                      <Input
                        placeholder="e.g., Intermediate"
                        value={formState.complexity}
                        onChange={(event) =>
                          handleTextChange("complexity", event.target.value)
                        }
                        className="bg-white/5 text-white placeholder:text-white/30"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                        Target Audience *
                      </label>
                      <Input
                        placeholder="e.g., Product Designers"
                        value={formState.targetAudience}
                        onChange={(event) =>
                          handleTextChange("targetAudience", event.target.value)
                        }
                        className="bg-white/5 text-white placeholder:text-white/30"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/5 bg-[#080A1A] p-6">
                  <h2 className="text-lg font-semibold">Print Requirements</h2>
                  <p className="text-xs uppercase tracking-wide text-white/50">
                    Recommended Materials * (Select multiple)
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {MATERIAL_OPTIONS.map((material) => {
                      const isSelected = formState.materials.includes(material);
                      return (
                        <label
                          key={material}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm transition hover:border-white/30"
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() =>
                              handleMaterialToggle(material)
                            }
                            className="data-[state=checked]:bg-[#0A8AD8]"
                          />
                          <span>{material}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-white/5 bg-[#080A1A] p-6">
                <h2 className="text-lg font-semibold">Additional Details</h2>
                <div className="mt-4 grid gap-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                      Intended Use Description
                    </label>
                    <Textarea
                      placeholder="Share how this model should be used"
                      value={formState.intendedUse}
                      onChange={(event) =>
                        handleTextChange("intendedUse", event.target.value)
                      }
                      className="min-h-[100px] bg-white/5 text-white placeholder:text-white/30"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                      Functional requirements
                    </label>
                    <Textarea
                      placeholder="List any specific performance expectations"
                      value={formState.functionalRequirements}
                      onChange={(event) =>
                        handleTextChange(
                          "functionalRequirements",
                          event.target.value
                        )
                      }
                      className="min-h-[100px] bg-white/5 text-white placeholder:text-white/30"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                      Custom Tags
                    </label>
                    <Input
                      placeholder="Add comma separated tags"
                      value={formState.customTags}
                      onChange={(event) =>
                        handleTextChange("customTags", event.target.value)
                      }
                      className="bg-white/5 text-white placeholder:text-white/30"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                      Design Specifications
                    </label>
                    <Textarea
                      placeholder="Detail tolerances, dimensions, or finishing notes"
                      value={formState.designSpecifications}
                      onChange={(event) =>
                        handleTextChange(
                          "designSpecifications",
                          event.target.value
                        )
                      }
                      className="min-h-[100px] bg-white/5 text-white placeholder:text-white/30"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50">
                      Additional Notes
                    </label>
                    <Textarea
                      placeholder="Anything else buyers should know"
                      value={formState.additionalNotes}
                      onChange={(event) =>
                        handleTextChange("additionalNotes", event.target.value)
                      }
                      className="min-h-[100px] bg-white/5 text-white placeholder:text-white/30"
                    />
                  </div>
                </div>
              </section>

              <div className="flex items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="rounded-[12px] border border-white/20 px-6 py-3 font-semibold text-white transition hover:border-white/40 hover:text-white"
                >
                  Cancel
                </button>
                <SecondaryButton
                  type="submit"
                  className="px-6 py-3 text-lg font-semibold"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Publishing..." : "Publish Model"}
                </SecondaryButton>
              </div>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
