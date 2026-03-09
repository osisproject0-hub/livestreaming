import { StreamPreview } from "@/components/video/StreamPreview";
import { SceneManager } from "@/components/scene/SceneManager";
import { RestreamControls } from "@/components/restream/RestreamControls";
import { OverlayEditor } from "@/components/overlay/OverlayEditor";
import { PerformanceMonitor } from "@/components/stats/PerformanceMonitor";
import { StreamInitializer } from "@/components/data/StreamInitializer";
import { StreamInfo } from "@/components/admin/StreamInfo";

export default function AdminDashboardPage() {
  return (
    <StreamInitializer>
        <div className="grid h-[calc(100vh-4rem)] grid-cols-12 grid-rows-12 gap-4 p-4">
        <div className="col-span-12 row-span-7 lg:col-span-8 lg:row-span-8">
            <StreamPreview />
        </div>
        <div className="col-span-12 row-span-5 lg:col-span-4 lg:row-span-4">
            <StreamInfo />
        </div>
         <div className="col-span-12 row-span-5 lg:col-span-4 lg:row-span-4">
            <RestreamControls />
        </div>
        <div className="col-span-12 row-span-4 lg:col-span-4 lg:row-span-4">
            <SceneManager />
        </div>
        <div className="col-span-12 row-span-8 lg:col-span-8 lg:row-span-3">
            <OverlayEditor />
        </div>
        <div className="col-span-12 row-span-1 flex items-center justify-center lg:col-span-8 lg:row-start-[9]">
            <PerformanceMonitor />
        </div>
        </div>
    </StreamInitializer>
  );
}
