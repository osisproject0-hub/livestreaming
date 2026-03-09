'use client';

import { useEffect, useRef, useState } from "react";
import { useUser, useFirestore, useMemoFirebase, useAuth } from "@/firebase";
import { doc, onSnapshot, setDoc, collection, addDoc, getDocs, writeBatch, Unsubscribe } from "firebase/firestore";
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
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const iceCandidateQueue = useRef<RTCIceCandidate[]>([]);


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

    let isEffectActive = true;
    const pc = new RTCPeerConnection(stunServers);
    
    pc.onconnectionstatechange = () => {
        if (isEffectActive) {
            setConnectionState(pc.connectionState);
        }
    };
    
    let unsubscribers: Unsubscribe[] = [];

    const setupConnection = async () => {
        // 1. Camera is slave: Cleanup only its own previous ICE candidates
        const batch = writeBatch(db);
        const iceSnapshot = await getDocs(cameraIceCandidatesRef);
        if(!isEffectActive) return;
        iceSnapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        if(!isEffectActive) return;
        
        // 2. Get Media Stream
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            if(!isEffectActive) {
              stream.getTracks().forEach(track => track.stop());
              return;
            };
            if (isEffectActive) setHasPermission(true);
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
            stream.getTracks().forEach(track => pc.addTrack(track, stream));
        } catch (err) {
            if(isEffectActive) {
                setHasPermission(false);
                console.error("Gagal mendapatkan media:", err);
                toast({ variant: 'destructive', title: 'Akses Kamera Ditolak', description: 'Izinkan akses kamera dan mikrofon.' });
            }
            return;
        }

        // 3. Setup local ICE listener
        pc.onicecandidate = event => {
            if (isEffectActive && event.candidate) {
                addDoc(cameraIceCandidatesRef, event.candidate.toJSON());
            }
        };
        
        // 4. Listen for remote (admin) ICE candidates
        const unsubscribeRemoteIce = onSnapshot(controlIceCandidatesRef, (snapshot) => {
            if(!isEffectActive) return;
            snapshot.docChanges().forEach(async (change) => {
                if (change.type === 'added') {
                    const candidate = new RTCIceCandidate(change.doc.data());
                    try {
                        if (pc.remoteDescription) {
                            await pc.addIceCandidate(candidate);
                        } else {
                            iceCandidateQueue.current.push(candidate);
                        }
                    } catch(e) {
                        if (isEffectActive) console.error("Publisher: Error adding ICE candidate: ", e);
                    }
                }
            });
        });
        unsubscribers.push(unsubscribeRemoteIce);

        // 5. Listen for the offer and create answer
        const unsubscribeSignaling = onSnapshot(controlSignalingRef, async (snapshot) => {
          if (!isEffectActive || pc.signalingState === 'closed' || pc.currentRemoteDescription) return;
          const data = snapshot.data();
          if (data?.offer) {
            try {
                await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
                 if(!isEffectActive) return;

                // Process any queued candidates from admin
                while(iceCandidateQueue.current.length > 0) {
                    const candidate = iceCandidateQueue.current.shift();
                    if (candidate) await pc.addIceCandidate(candidate);
                }
                if(!isEffectActive) return;

                const answerDescription = await pc.createAnswer();
                if(!isEffectActive) return;

                await pc.setLocalDescription(answerDescription);
                if(!isEffectActive) return;

                const answer = {
                    type: answerDescription.type,
                    sdp: answerDescription.sdp,
                };

                await setDoc(cameraSignalingRef, { answer }, { merge: true });
            } catch(e) {
                if (isEffectActive) {
                    console.error("Gagal membuat answer:", e);
                    toast({ variant: 'destructive', title: 'Gagal Menjawab', description: 'Tidak dapat membuat answer WebRTC.' });
                }
            }
          }
        });
        unsubscribers.push(unsubscribeSignaling);
    };
    
    setupConnection();

    return () => {
        isEffectActive = false;
        iceCandidateQueue.current = [];
        
        unsubscribers.forEach(unsub => unsub());

        if (pc.connectionState !== 'closed') {
          pc.close();
        }

        if(localVideoRef.current?.srcObject){
            const stream = localVideoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            localVideoRef.current.srcObject = null;
        }
    }
  }, [user, db, controlSignalingRef, cameraSignalingRef, cameraIceCandidatesRef, controlIceCandidatesRef, toast, userId, streamId]);
  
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
