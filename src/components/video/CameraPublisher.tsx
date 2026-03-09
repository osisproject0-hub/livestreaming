'use client';

import { useEffect, useRef, useState } from "react";
import { useUser, useFirestore, useMemoFirebase, useAuth } from "@/firebase";
import { doc, onSnapshot, setDoc, collection, addDoc, getDocs, writeBatch } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Video, VideoOff } from "lucide-react";
import { signInAnonymously } from "firebase/auth";

const stunServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function CameraPublisher({ userId, streamId }: { userId: string, streamId: string }) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isUserLoading && !user) {
      signInAnonymously(auth).catch((error) => {
        console.error("Camera anonymous login failed:", error);
        toast({ variant: 'destructive', title: 'Login Kamera Gagal', description: 'Tidak dapat mengautentikasi sesi kamera.' });
      });
    }
  }, [user, isUserLoading, auth, toast]);

  const controlSignalingRef = useMemoFirebase(() => 
    doc(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'control'),
    [db, userId, streamId]
  );
  
  const cameraSignalingRef = useMemoFirebase(() =>
    doc(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'camera'),
    [db, userId, streamId]
  );

  const cameraIceCandidatesRef = useMemoFirebase(() =>
    collection(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'camera', 'iceCandidates'),
    [db, userId, streamId]
  );
  
  const controlIceCandidatesRef = useMemoFirebase(() =>
    collection(db, 'users', userId, 'streams', streamId, 'webrtcSignaling', 'control', 'iceCandidates'),
    [db, userId, streamId]
  );

  useEffect(() => {
    if (!user || !db || !controlSignalingRef || !cameraSignalingRef || !cameraIceCandidatesRef || !controlIceCandidatesRef) return;

    let isCancelled = false;
    const pc = new RTCPeerConnection(stunServers);
    pcRef.current = pc;
    
    setConnectionState(pc.connectionState);
    pc.onconnectionstatechange = () => {
        if (isCancelled) return;
        setConnectionState(pc.connectionState);
    };

    const setupConnection = async () => {
        const batch = writeBatch(db);
        batch.delete(cameraSignalingRef);
        const iceSnapshot = await getDocs(cameraIceCandidatesRef);
        if(isCancelled) return;
        iceSnapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        if(isCancelled) return;
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            if(isCancelled) {
              stream.getTracks().forEach(track => track.stop());
              return;
            };
            setHasPermission(true);
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
            stream.getTracks().forEach(track => pc.addTrack(track, stream));
        } catch (err) {
            if(isCancelled) return;
            setHasPermission(false);
            console.error("Gagal mendapatkan media:", err);
            toast({ variant: 'destructive', title: 'Akses Kamera Ditolak', description: 'Izinkan akses kamera dan mikrofon.' });
            return;
        }

        pc.onicecandidate = event => {
            if (isCancelled || !event.candidate) return;
            addDoc(cameraIceCandidatesRef, event.candidate.toJSON());
        };
        
        const unsubscribeRemoteIce = onSnapshot(controlIceCandidatesRef, (snapshot) => {
            if(isCancelled) return;
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    if (pc.signalingState === 'closed') return;
                    const candidate = new RTCIceCandidate(change.doc.data());
                    pc.addIceCandidate(candidate).catch(e => console.error("Publisher: Error adding ICE candidate: ", e));
                }
            });
        });

        const unsubscribeSignaling = onSnapshot(controlSignalingRef, async (snapshot) => {
          if (isCancelled || pc.signalingState === 'closed') return;
          const data = snapshot.data();
          if (data?.offer && !pc.currentRemoteDescription) {
            try {
                await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
                if(isCancelled) return;

                const answerDescription = await pc.createAnswer();
                if(isCancelled) return;

                await pc.setLocalDescription(answerDescription);
                if(isCancelled) return;

                const answer = {
                    type: answerDescription.type,
                    sdp: answerDescription.sdp,
                };

                await setDoc(cameraSignalingRef, { answer }, { merge: true });
            } catch(e) {
                if (!isCancelled) {
                    console.error("Gagal membuat answer:", e);
                    toast({ variant: 'destructive', title: 'Gagal Menjawab', description: 'Tidak dapat membuat answer WebRTC.' });
                }
            }
          }
        });

        return () => {
            unsubscribeSignaling();
            unsubscribeRemoteIce();
        }
    };
    
    const unsubscribePromise = setupConnection();

    return () => {
        isCancelled = true;
        unsubscribePromise.then(unsub => unsub && unsub());

        if (pc.signalingState !== 'closed') {
          pc.close();
        }
        
        if (pcRef.current === pc) {
            pcRef.current = null;
        }

        if(localVideoRef.current?.srcObject){
            const stream = localVideoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            localVideoRef.current.srcObject = null;
        }
    }
  }, [user, db, controlSignalingRef, cameraSignalingRef, cameraIceCandidatesRef, controlIceCandidatesRef, toast]);
  
  if (isUserLoading || !user) {
     return (
        <div className="aspect-video w-full flex items-center justify-center bg-muted text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin mr-2" />
            Mengautentikasi sesi kamera...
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
