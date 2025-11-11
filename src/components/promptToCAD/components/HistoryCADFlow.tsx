import { Grid3x3, History, LayoutGrid } from "lucide-react";
import { useMemo, useState } from "react";
import { Funnel } from "@phosphor-icons/react";
import elephantVideo from "@/assets/PromptToCAD/elephantVideo.png";

type MeshyHistoryItem = {
  id?: string;
  job_id?: string;
  preview_url?: string | null;
  thumbnail_url?: string | null;
  prompt?: string | null;
  model_name?: string | null;
  status?: string | null;
  created_at?: string | null;
  completed_at?: string | null;
  have?: Record<string, boolean> | null;
  download_urls?: Partial<
    Record<"glb" | "fbx" | "obj" | "usdz" | "mtl" | "preview", string>
  > | null;
};

export default function HistoryCADFlow({
  examples,
}: {
  examples: MeshyHistoryItem | MeshyHistoryItem[];
}) {
  const [quality, setQuality] = useState("high");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState(0);

  const items: MeshyHistoryItem[] = useMemo(() => {
    if (!examples) return [];
    return Array.isArray(examples) ? examples : [examples];
  }, [examples]);

  const originFor = (item: MeshyHistoryItem): string | null => {
    const src = item.preview_url || item.thumbnail_url || null;
    if (!src) return null;
    try {
      const u = new URL(src);
      return `${u.protocol}//${u.host}`;
    } catch {
      return null;
    }
  };

  const buildDownloadUrl = (
    item: MeshyHistoryItem,
    path?: string | null
  ): string | null => {
    if (!path) return null;
    // If already absolute
    if (/^https?:\/\//i.test(path)) return path;
    const base = originFor(item);
    if (!base) return null;
    try {
      return new URL(path, base).toString();
    } catch {
      return null;
    }
  };

  const allStatus = [
    { id: 0, status: "All" },
    {
      id: 1,
      status: "Downloaded",
    },
    {
      id: 2,
      status: "Saved to dashboard",
    },
  ];

  const allOrder = [
    { id: 0, order: "Newest first" },
    {
      id: 1,
      order: "Oldest first",
    },
  ];
  return (
    <div className="p-8 w-full sm:w-[400px] md:w-[530px] md:h-[568px] bg-[#001F4C]/50 rounded-[20px] flex flex-col gap-6">
      <div className="flex flex-row justify-between mt-4">
        <span className="text-[18px] font-bold">History</span>
        <div className="flex flex-row gap-2">
          <Grid3x3 size={20} className="cursor-pointer" />
          <div
            className="relative"
            onMouseEnter={() => setShowFilters(true)}
            onMouseLeave={() => setShowFilters(false)}
          >
            <Funnel size={20} className="cursor-pointer" />

            {/* Filter Dropdown */}
            {showFilters && (
              <div className="absolute right-0 top-6 z-50">
                <div className="h-2 w-full" />
                <div className="w-[200px] bg-[#000914] rounded-[10px] p-4 flex flex-col gap-4">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-row items-center justify-between">
                      <span className="text-[12px] font-bold">Status</span>
                      <History
                        size={14}
                        className="cursor-pointer text-white hover:text-[#ffffff]/70 transition-colors"
                      />
                    </div>
                    <div className="flex flex-row flex-wrap gap-2">
                      {allStatus.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => setSelectedStatus(item.id)}
                          className={`px-2 rounded-[4px] cursor-pointer transition-colors ${
                            selectedStatus === item.id
                              ? "bg-[#745CF4]"
                              : "bg-[#252525] hover:bg-[#745CF4]"
                          }`}
                        >
                          <span className="text-[12px] font-bold">
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Order Filter */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[12px] font-bold">Order</span>
                    <div className="flex flex-row flex-wrap gap-1">
                      {allOrder.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => setSelectedOrder(item.id)}
                          className={`px-2 rounded-[4px] cursor-pointer transition-colors ${
                            selectedOrder === item.id
                              ? "bg-[#745CF4]"
                              : "bg-[#252525] hover:bg-[#745CF4]"
                          }`}
                        >
                          <span className="text-[12px] font-bold">
                            {item.order}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div
        className="flex flex-row flex-wrap gap-4 overflow-y-auto
      [scrollbar-width:thin] [scrollbar-color:#3A3A3A_transparent] 
  [&::-webkit-scrollbar]:w-2 
  [&::-webkit-scrollbar-track]:bg-white/50 
  [&::-webkit-scrollbar-thumb]:bg-[#ffffff1A] 
  [&::-webkit-scrollbar-thumb]:rounded-full 
  hover:[&::-webkit-scrollbar-thumb]:bg-[#ffffff1A]"
      >
        {items.length === 0 && (
          <div className="text-sm text-white/70">No history yet.</div>
        )}

        {items
          .slice()
          .sort((a, b) => {
            const aTs = new Date(a.created_at || a.completed_at || 0).getTime();
            const bTs = new Date(b.created_at || b.completed_at || 0).getTime();
            return selectedOrder === 0 ? bTs - aTs : aTs - bTs;
          })
          .map((item, idx) => {
            const title =
              item.prompt ||
              item.model_name ||
              item.job_id ||
              `Item ${idx + 1}`;
            const image = item.preview_url || item.thumbnail_url || undefined;
            const created = item.created_at ? new Date(item.created_at) : null;
            const status = (item.status || "").toString();
            const formats = item.have || {};
            const dls = item.download_urls || {};
            const glbUrl = buildDownloadUrl(item, dls.glb || null);
            const fbxUrl = buildDownloadUrl(item, dls.fbx || null);
            const objUrl = buildDownloadUrl(item, dls.obj || null);
            const usdzUrl = buildDownloadUrl(item, dls.usdz || null);

            return (
              <div
                key={item.job_id || item.id || idx}
                className="flex flex-col gap-2"
              >
                <span className="text-sm font-semibold">{title}</span>
                <div className="flex flex-col gap-4 items-center">
                  <div className="border-2 border-[#FFFFFF1A] rounded-[8px] overflow-hidden w-[140px] h-[100px] bg-black/20 flex items-center justify-center">
                    {image ? (
                      <img
                        src={image}
                        alt={title}
                        className="w-full h-full object-cover"
                        draggable="false"
                      />
                    ) : (
                      <img
                        src={elephantVideo}
                        alt="placeholder"
                        className="w-full h-full object-cover"
                        draggable="false"
                      />
                    )}
                  </div>

                  <div className="flex-1 flex flex-col gap-1 min-w-0">
                    <div className="text-xs text-white/80 truncate">
                      Status:{" "}
                      <span className="font-medium">{status || "unknown"}</span>
                    </div>
                    <div className="text-xs text-white/70">
                      {created ? created.toLocaleString() : ""}
                    </div>
                    <div className="flex flex-row flex-wrap gap-2 mt-1">
                      {Object.entries(formats).map(([fmt, available]) => (
                        <span
                          key={fmt}
                          className={`text-[10px] px-2 py-0.5 rounded-[4px] ${
                            available ? "bg-[#745CF4]" : "bg-[#252525]"
                          }`}
                        >
                          {fmt.toUpperCase()}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-row flex-wrap gap-2 mt-2">
                      {glbUrl && (
                        <a
                          href={glbUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12px] underline text-[#0A8DD1] hover:text-[#79c6ea]"
                        >
                          Download GLB
                        </a>
                      )}
                      {fbxUrl && (
                        <a
                          href={fbxUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12px] underline text-[#0A8DD1] hover:text-[#79c6ea]"
                        >
                          Download FBX
                        </a>
                      )}
                      {objUrl && (
                        <a
                          href={objUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12px] underline text-[#0A8DD1] hover:text-[#79c6ea]"
                        >
                          Download OBJ
                        </a>
                      )}
                      {usdzUrl && (
                        <a
                          href={usdzUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12px] underline text-[#0A8DD1] hover:text-[#79c6ea]"
                        >
                          Download USDZ
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      <div></div>
    </div>
  );
}
