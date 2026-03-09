'use client';
import { useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, doc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { useAppStore } from '@/store/appStore';
import type { Stream } from '@/data/types';
import { Loader2 } from 'lucide-react';

// This component checks if a user has a stream, creates one if not,
// and sets the active stream and scene in the app store.
export function StreamInitializer({ children }: { children: React.ReactNode }) {
    const { user } = useUser();
    const db = useFirestore();
    const { setActiveStreamId, setActiveSceneId, activeStreamId, activeSceneId } = useAppStore();

    const streamsQuery = useMemoFirebase(() => 
        user ? collection(db, 'users', user.uid, 'streams') : null,
        [db, user]
    );
    
    const { data: streams, isLoading } = useCollection<Stream>(streamsQuery);

    useEffect(() => {
        if (!user || isLoading) return;

        const initializeStream = async () => {
            if (streams && streams.length > 0) {
                // User has streams, set the first one as active if not already set
                const currentStream = streams[0];
                if (activeStreamId !== currentStream.id) {
                   setActiveStreamId(currentStream.id);
                }
                if (!activeSceneId) {
                    const scenesSnapshot = await getDocs(collection(db, 'users', user.uid, 'streams', currentStream.id, 'scenes'));
                    if (!scenesSnapshot.empty) {
                        setActiveSceneId(scenesSnapshot.docs[0].id);
                    }
                }
            } else {
                // No streams found, create a default one with default scenes
                const batch = writeBatch(db);

                const newStreamRef = doc(collection(db, 'users', user.uid, 'streams'));
                const newStreamData = { name: 'Stream Utama', operatorId: user.uid, id: newStreamRef.id };
                batch.set(newStreamRef, newStreamData);
                
                // Create default scenes
                const scene1Ref = doc(collection(db, 'users', user.uid, 'streams', newStreamRef.id, 'scenes'));
                batch.set(scene1Ref, { id: scene1Ref.id, name: 'Segera Mulai', operatorId: user.uid, streamId: newStreamRef.id });
                
                const scene2Ref = doc(collection(db, 'users', user.uid, 'streams', newStreamRef.id, 'scenes'));
                batch.set(scene2Ref, { id: scene2Ref.id, name: 'Kamera Utama', operatorId: user.uid, streamId: newStreamRef.id });

                const scene3Ref = doc(collection(db, 'users', user.uid, 'streams', newStreamRef.id, 'scenes'));
                batch.set(scene3Ref, { id: scene3Ref.id, name: 'Segera Kembali', operatorId: user.uid, streamId: newStreamRef.id });
                
                await batch.commit();
                
                setActiveStreamId(newStreamRef.id);
                setActiveSceneId(scene1Ref.id); // Set first new scene as active
            }
        };

        if(!activeStreamId && streams !== undefined) {
          initializeStream();
        }
    }, [user, streams, isLoading, db, setActiveStreamId, setActiveSceneId, activeStreamId, activeSceneId]);

    if (isLoading || !activeStreamId) {
        return (
            <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="text-muted-foreground">Menyiapkan stream...</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
