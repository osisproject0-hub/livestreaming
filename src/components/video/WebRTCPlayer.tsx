'use client';

import { useRef, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { CameraOff, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, onSnapshot, setDoc, collection, addDoc, getDocs, writeBatch, Unsubscribe } from 'firebase/firestore';

// Konfigurasi STUN server Google
const stunServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function WebRTCPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { activeStreamId } = useApp();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const iceCandidateQueue = useRef<RTCIceCandidate[]>([]);
  
  const controlSignalingRef = useMemoFirebase(() => 
    user && activeStreamId ? doc(db, 'users', user.uid, 'streams', activeStreamId, 'webrtcSignaling', 'control') : null,
    [db, user, activeStreamId]
  );
  
  const cameraSignalingRef = useMemoFirebase(() =>
    user && activeStreamId ? doc(db, 'users', user.uid, 'streams', activeStreamId, 'webrtcSignaling', 'camera') : null,
    [db, user, activeStreamId]
  );

  const controlIceCandidatesRef = useMemoFirebase(() =>
    user && activeStreamId ? collection(db, 'users', user.uid, 'streams', activeStreamId, 'webrtcSignaling', 'control', 'iceCandidates') : null,
    [db, user, activeStreamId]
  );
  
  const cameraIceCandidatesRef = useMemoFirebase(() =>
    user && activeStreamId ? collection(db, 'users', user.uid, 'streams', activeStreamId, 'webrtcSignaling', 'camera', 'iceCandidates') : null,
    [db, user, activeStreamId]
  );


  useEffect(() => {
    if (!user || !activeStreamId || !db || !controlSignalingRef || !cameraSignalingRef || !controlIceCandidatesRef || !cameraIceCandidatesRef) {
      setConnectionState('closed');
      return;
    };

    let isEffectActive = true;
    const pc = new RTCPeerConnection(stunServers);

    pc.onconnectionstatechange = () => {
      if (isEffectActive) {
        setConnectionState(pc.connectionState);
      }
    };

    const remoteStream = new MediaStream();
    if(videoRef.current) {
        videoRef.current.srcObject = remoteStream;
    }
    
    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach(track => {
        remoteStream.addTrack(track);
      });
    };

    let unsubscribers: Unsubscribe[] = [];
    
    const setupConnection = async () => {
        // 1. Admin is master: Cleanup all old signaling data
        const batch = writeBatch(db);
        batch.delete(controlSignalingRef);
        batch.delete(cameraSignalingRef);
        const controlIceSnapshot = await getDocs(controlIceCandidatesRef);
        if (!isEffectActive) return;
        controlIceSnapshot.forEach(doc => batch.delete(doc.ref));
        const cameraIceSnapshot = await getDocs(cameraIceCandidatesRef);
        if (!isEffectActive) return;
        cameraIceSnapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        if (!isEffectActive) return;

        // 2. Setup local ICE listener
        pc.onicecandidate = event => {
            if (isEffectActive && event.candidate) {
                addDoc(controlIceCandidatesRef, event.candidate.toJSON());
            }
        };
        
        // 3. Listen for remote (camera) ICE candidates
        const unsubscribeRemoteIce = onSnapshot(cameraIceCandidatesRef, (snapshot) => {
            if (!isEffectActive) return;
            snapshot.docChanges().forEach(async (change) => {
                if (change.type === 'added') {
                    const candidate = new RTCIceCandidate(change.doc.data());
                    try {
                        if (pc.remoteDescription) {
                            await pc.addIceCandidate(candidate);
                        } else {
                            iceCandidateQueue.current.push(candidate);
                        }
                    } catch (e) {
                         if (isEffectActive) console.error("Player: Error adding ICE candidate", e);
                    }
                }
            });
        });
        unsubscribers.push(unsubscribeRemoteIce);

        // 4. Listen for the answer from camera
        const unsubscribeAnswer = onSnapshot(cameraSignalingRef, async (snapshot) => {
            if (!isEffectActive || pc.signalingState === 'closed' || pc.currentRemoteDescription) return;
            const data = snapshot.data();
            if (data?.answer) {
                try {
                  const answerDescription = new RTCSessionDescription(data.answer);
                  await pc.setRemoteDescription(answerDescription);

                  // Process any queued ICE candidates
                  while(iceCandidateQueue.current.length > 0) {
                      const candidate = iceCandidateQueue.current.shift();
                      if (candidate) await pc.addIceCandidate(candidate);
                  }
                } catch(e) {
                  if (isEffectActive) console.error("Player: Error setting remote description", e);
                }
            }
        });
        unsubscribers.push(unsubscribeAnswer);

        // 5. Create and send offer
        try {
            if (pc.signalingState !== 'stable') return;
            
            const offerDescription = await pc.createOffer();
            if (!isEffectActive) return;
            await pc.setLocalDescription(offerDescription);
            
            const offer = {
                sdp: offerDescription.sdp,
                type: offerDescription.type,
            };
            
            await setDoc(controlSignalingRef, { offer });
        } catch(e) {
            if (isEffectActive) {
                console.error("Gagal membuat offer: ", e);
                toast({ variant: 'destructive', title: 'Gagal Memulai Stream', description: 'Tidak dapat membuat offer WebRTC.' });
            }
        }
    }
    
    setupConnection();

    return () => {
      isEffectActive = false;
      iceCandidateQueue.current = [];
      
      unsubscribers.forEach(unsub => unsub());

      if (pc.connectionState !== 'closed') {
        pc.close();
      }

      if(videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream?.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, [user, activeStreamId, db, controlSignalingRef, cameraSignalingRef, controlIceCandidatesRef, cameraIceCandidatesRef, toast]);


  const renderContent = () => {
    switch(connectionState) {
        case 'connecting':
        case 'new':
            return (
                <div className="z-10 flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-12 w-12 animate-spin" />
                    <span>Menunggu sinyal dari kamera...</span>
                </div>
            );
        case 'connected':
             return null; // Video is playing
        case 'failed':
        case 'disconnected':
        case 'closed':
             return (
                <div className="z-10 flex flex-col items-center gap-4 rounded-lg bg-black/60 p-4">
                    <CameraOff className="h-16 w-16 text-destructive" />
                    <p className="text-destructive-foreground">Koneksi Kamera Terputus</p>
                </div>
             )
        default:
            return (
                 <div className="z-10 text-muted-foreground">
                   Status: {connectionState}
                </div>
            )
    }
  }


  return (
    <div className="relative flex h-full w-full items-center justify-center bg-black text-white">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full"
        autoPlay
        playsInline
        muted
      />
      {renderContent()}
    </div>
  );
}
