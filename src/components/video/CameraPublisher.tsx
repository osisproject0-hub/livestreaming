'use client';

import { useEffect, useRef, useState } from "react";
import { useUser, useFirestore, useMemoFirebase } from "@/firebase";
import { doc, onSnapshot, setDoc, collection, addDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Video, VideoOff } from "lucide-react";

// Konfigurasi STUN server Google
const stunServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function CameraPublisher({ streamId }: { streamId: string }) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Ekstrak userId dari streamId (asumsi format streamId adalah 'userId_somehash')
  // Ini adalah penyederhanaan. Dalam aplikasi nyata, Anda mungkin memiliki cara yang lebih baik untuk mengetahui userId.
  useEffect(() => {
     // Asumsi sederhana: streamId tidak secara langsung mengandung userId.
     // Kita akan mencoba mencari dokumen stream untuk mendapatkan operatorId.
     // Dalam skenario ini, kita akan mengasumsikan kita tidak tahu userId dan perlu menemukannya, 
     // tetapi karena aturan keamanan, kita tidak bisa query collection 'users'.
     // Untuk demo ini, kita akan mengasumsikan user saat ini adalah bagian dari stream (misal. admin)
     // dan mencari di stream mereka. Ini TIDAK akan berhasil untuk pengguna eksternal.
     // Solusi nyata: halaman publik atau otentikasi tamu untuk publisher.
     // Untuk sekarang, kita akan melewati asumsi userId dari URL dan menunggu user login.
     if(user) {
        setUserId(user.uid);
     }
  }, [streamId, user]);


  const signalingRef = useMemoFirebase(() => 
    userId ? doc(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'control') : null,
    [db, userId, streamId]
  );
  
  const cameraSignalingRef = useMemoFirebase(() =>
    userId ? doc(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'camera') : null,
    [db, userId, streamId]
  );

  const iceCandidatesRef = useMemoFirebase(() =>
    userId ? collection(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'camera', 'iceCandidates') : null,
    [db, userId, streamId]
  );
  
  const remoteIceCandidatesRef = useMemoFirebase(() =>
    userId ? collection(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'control', 'iceCandidates') : null,
    [db, userId, streamId]
  );

  useEffect(() => {
    if (!signalingRef || !cameraSignalingRef || !iceCandidatesRef || !remoteIceCandidatesRef) return;
    
    const pc = new RTCPeerConnection(stunServers);
    pcRef.current = pc;
    setConnectionState(pc.connectionState);
    pc.onconnectionstatechange = () => setConnectionState(pc.connectionState);


    // 1. Dapatkan media lokal
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        setHasPermission(true);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        stream.getTracks().forEach(track => pc.addTrack(track, stream));
      })
      .catch(err => {
        setHasPermission(false);
        console.error("Gagal mendapatkan media:", err);
        toast({ variant: 'destructive', title: 'Akses Kamera Ditolak', description: 'Izinkan akses kamera dan mikrofon.' });
      });

    // 2. Handle ICE candidates
    pc.onicecandidate = event => {
        event.candidate && addDoc(iceCandidatesRef, event.candidate.toJSON());
    };
    
    const unsubscribeRemoteIce = onSnapshot(remoteIceCandidatesRef, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
                const candidate = new RTCIceCandidate(change.doc.data());
                pc.addIceCandidate(candidate);
            }
        });
    });

    // 3. Dengarkan offer dan buat answer
    const unsubscribeSignaling = onSnapshot(signalingRef, async (snapshot) => {
      const data = snapshot.data();
      if (data?.offer && !pc.currentRemoteDescription) {
        try {
            await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
            const answerDescription = await pc.createAnswer();
            await pc.setLocalDescription(answerDescription);

            const answer = {
                type: answerDescription.type,
                sdp: answerDescription.sdp,
            };

            await setDoc(cameraSignalingRef, { answer }, { merge: true });
        } catch(e) {
            console.error("Gagal membuat answer:", e);
            toast({ variant: 'destructive', title: 'Gagal Menjawab', description: 'Tidak dapat membuat answer WebRTC.' });
        }
      }
    });

    return () => {
        unsubscribeSignaling();
        unsubscribeRemoteIce();
        pc.close();
        pcRef.current = null;
        if(localVideoRef.current?.srcObject){
            const stream = localVideoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            localVideoRef.current.srcObject = null;
        }
    }
  }, [signalingRef, cameraSignalingRef, iceCandidatesRef, remoteIceCandidatesRef, toast]);

  if (!userId) {
     return (
        <div className="aspect-video w-full flex items-center justify-center bg-muted text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin mr-2" />
            Masuk untuk memulai stream...
        </div>
    )
  }
  
  if(hasPermission === false) {
    return (
        <div className="aspect-video w-full flex flex-col items-center justify-center bg-destructive text-destructive-foreground">
            <VideoOff className="h-16 w-16 mb-4" />
            <h2 className="text-xl font-bold">Akses Kamera & Mikrofon Diperlukan</h2>
            <p>Silakan segarkan halaman dan izinkan akses untuk melanjutkan.</p>
        </div>
    )
  }

  return (
    <div className="relative aspect-video w-full bg-black">
      <video ref={localVideoRef} className="h-full w-full" autoPlay playsInline muted />
      <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-md bg-black/50 p-2 text-white text-sm">
        {connectionState === 'connected' ? <Video className="text-green-400" /> : <Loader2 className="animate-spin" />}
        <span>Status: <span className="font-bold">{connectionState}</span></span>
      </div>
    </div>
  );
}
