'use client';

import { useRef, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CameraOff } from 'lucide-react';

export function WebRTCPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const getCameraPermission = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast({
          variant: 'destructive',
          title: 'Tidak Didukung',
          description: 'Browser Anda tidak mendukung akses kamera.',
        });
        setHasCameraPermission(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasCameraPermission(true);
      } catch (error) {
        console.error('Error mengakses kamera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Akses Kamera Ditolak',
          description: 'Mohon izinkan akses kamera di pengaturan browser Anda untuk menggunakan aplikasi ini.',
        });
      }
    };

    getCameraPermission();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [toast]);

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-black text-white">
      {/* Elemen video selalu dirender untuk melampirkan stream */}
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full"
        autoPlay
        playsInline
        muted
        poster="data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs=" // Poster transparan untuk menyembunyikan UI video default
      />
      {hasCameraPermission === false && (
         <div className="z-10 flex flex-col items-center gap-4 rounded-lg bg-black/60 p-4">
            <CameraOff className="h-16 w-16 text-destructive" />
            <Alert variant="destructive">
              <AlertTitle>Akses Kamera Diperlukan</AlertTitle>
              <AlertDescription>
                Silakan izinkan akses kamera di browser Anda.
              </AlertDescription>
            </Alert>
        </div>
      )}
       {hasCameraPermission === null && (
        <div className="z-10 text-muted-foreground">
          Meminta akses kamera...
        </div>
      )}
    </div>
  );
}
