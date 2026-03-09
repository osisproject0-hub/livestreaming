'use client';

import { useRef, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { CameraOff, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, onSnapshot, setDoc, collection, addDoc, getDocs, writeBatch } from 'firebase/firestore';

// Konfigurasi STUN server Google
const stunServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function WebRTCPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const { activeStreamId } = useApp();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  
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
    if (!user || !activeStreamId || !db || !controlSignalingRef || !cameraSignalingRef || !controlIceCandidatesRef || !cameraIceCandidatesRef) return;

    // 1. Inisialisasi Peer Connection
    const pc = new RTCPeerConnection(stunServers);
    pcRef.current = pc;
    setConnectionState(pc.connectionState);
    
    pc.onconnectionstatechange = () => {
      if (pc) setConnectionState(pc.connectionState);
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
    
    const setupConnection = async () => {
        // Bersihkan data sinyal lama
        const batch = writeBatch(db);
        batch.delete(controlSignalingRef);
        batch.delete(cameraSignalingRef);
        const controlIceSnapshot = await getDocs(controlIceCandidatesRef);
        controlIceSnapshot.forEach(doc => batch.delete(doc.ref));
        const cameraIceSnapshot = await getDocs(cameraIceCandidatesRef);
        cameraIceSnapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();

        // 2. Handle ICE candidates
        pc.onicecandidate = event => {
            if (pc.signalingState === 'closed') return;
            event.candidate && addDoc(controlIceCandidatesRef, event.candidate.toJSON());
        };
        
        // Dengarkan ICE candidates dari kamera
        const unsubscribeRemoteIce = onSnapshot(cameraIceCandidatesRef, (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    if (pc.signalingState === 'closed') return;
                    const candidate = new RTCIceCandidate(change.doc.data());
                    pc.addIceCandidate(candidate).catch(e => console.error("Player: Error adding ICE candidate", e));
                }
            });
        });

        // 3. Dengarkan answer dari kamera
        const unsubscribeAnswer = onSnapshot(cameraSignalingRef, (snapshot) => {
            const data = snapshot.data();
            if (pc.signalingState === 'closed') return;
            if (!pc.currentRemoteDescription && data?.answer) {
                const answerDescription = new RTCSessionDescription(data.answer);
                pc.setRemoteDescription(answerDescription).catch(e => console.error("Player: Error setting remote description", e));
            }
        });

        // 4. Buat offer
        try {
            if (pc.signalingState === 'closed') return;
            const offerDescription = await pc.createOffer();
            
            if (pc.signalingState === 'closed') return;
            await pc.setLocalDescription(offerDescription);
            
            const offer = {
                sdp: offerDescription.sdp,
                type: offerDescription.type,
            };
            
            await setDoc(controlSignalingRef, { offer });
        } catch(e) {
            if (pc.signalingState !== 'closed') {
                console.error("Gagal membuat offer: ", e);
                toast({ variant: 'destructive', title: 'Gagal Memulai Stream', description: 'Tidak dapat membuat offer WebRTC.' });
            }
        }

        return () => {
            unsubscribeRemoteIce();
            unsubscribeAnswer();
        }
    }
    
    const unsubscribePromise = setupConnection();

    return () => {
      unsubscribePromise.then(unsub => unsub && unsub());
      if (pc.signalingState !== 'closed') {
        pc.close();
      }
      
      if (pcRef.current === pc) {
        pcRef.current = null;
      }

      if(videoRef.current) {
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
