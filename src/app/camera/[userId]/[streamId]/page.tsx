import { CameraPublisher } from "@/components/video/CameraPublisher";
import { FirebaseClientProvider } from "@/firebase";

export default function CameraPage({ params }: { params: { userId: string, streamId: string } }) {
  return (
    <FirebaseClientProvider>
      <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <h1 className="text-2xl font-bold mb-4">Kamera Publisher</h1>
        <div className="w-full max-w-4xl border rounded-lg overflow-hidden shadow-lg">
           <CameraPublisher userId={params.userId} streamId={params.streamId} />
        </div>
      </main>
    </FirebaseClientProvider>
  );
}
