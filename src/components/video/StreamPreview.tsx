import { Card, CardContent } from "@/components/ui/card";
import { WebRTCPlayer } from "./WebRTCPlayer";
import { OverlayCanvas } from "../overlay/OverlayCanvas";

export function StreamPreview() {
  return (
    <Card className="h-full w-full overflow-hidden">
      <CardContent className="relative h-full w-full p-0">
        <div className="relative aspect-video w-full bg-black">
          <WebRTCPlayer />
          <OverlayCanvas />
        </div>
      </CardContent>
    </Card>
  );
}
