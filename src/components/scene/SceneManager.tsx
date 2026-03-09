"use client";

import { useAppStore } from '@/store/appStore';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clapperboard, Plus, Copy, Trash2, Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from '@/lib/utils';
import { Input } from '../ui/input';
import { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { addScene, deleteScene, duplicateScene, updateSceneName } from '@/data/mutations';
import type { Scene } from '@/data/types';

export function SceneManager() {
  const { user } = useUser();
  const db = useFirestore();
  const { activeSceneId, setActiveSceneId, activeStreamId } = useAppStore();
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  const scenesQuery = useMemoFirebase(() => 
    user && activeStreamId ? collection(db, 'users', user.uid, 'streams', activeStreamId, 'scenes') : null
  , [db, user, activeStreamId]);

  const { data: scenes, isLoading } = useCollection<Scene>(scenesQuery);

  const handleAddScene = () => {
    if (user && activeStreamId) {
      const newSceneName = `Scene ${scenes?.length ? scenes.length + 1 : 1}`;
      addScene(db, user.uid, activeStreamId, newSceneName);
    }
  };

  const handleDuplicateScene = (scene: Scene) => {
      if (user && activeStreamId) {
          // This needs the full scene object including overlays, which useCollection doesn't provide directly for subcollections
          // For now, we'll just duplicate the scene doc itself. A full implementation needs to fetch overlays.
          alert("Duplikasi scene dengan overlay belum diimplementasikan sepenuhnya.");
          duplicateScene(db, user.uid, activeStreamId, scene);
      }
  }

  const handleDeleteScene = (sceneId: string) => {
      if (user && activeStreamId) {
        deleteScene(db, user.uid, activeStreamId, sceneId);
      }
  }

  const handleEdit = (sceneId: string, currentName: string) => {
    setEditingSceneId(sceneId);
    setNewName(currentName);
  }

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewName(e.target.value);
  }

  const handleSaveName = (sceneId: string) => {
    if (newName.trim() && user && activeStreamId) {
      updateSceneName(db, user.uid, activeStreamId, sceneId, newName.trim());
    }
    setEditingSceneId(null);
    setNewName('');
  }
  
  const handleCancelEdit = () => {
    setEditingSceneId(null);
    setNewName('');
  }

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Clapperboard className="h-5 w-5" />
          Scene
        </CardTitle>
        <Button size="sm" variant="outline" onClick={handleAddScene} disabled={!activeStreamId}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Scene
        </Button>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <ScrollArea className="h-full">
            {isLoading && <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div>}
            {!isLoading && !scenes?.length && <p className="p-4 text-center text-sm text-muted-foreground">Belum ada scene. Tambahkan satu!</p>}
            <div className="flex flex-col gap-2 p-4 pt-0">
            {scenes?.map((scene) => (
              <div
                key={scene.id}
                onClick={() => setActiveSceneId(scene.id)}
                className={cn(
                  "group flex cursor-pointer items-center justify-between rounded-md border p-3 text-sm font-medium transition-colors hover:bg-secondary",
                  activeSceneId === scene.id && "border-primary bg-secondary"
                )}
                onDoubleClick={() => handleEdit(scene.id, scene.name)}
              >
                {editingSceneId === scene.id ? (
                  <Input 
                    value={newName} 
                    onChange={handleNameChange}
                    onBlur={() => handleSaveName(scene.id)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveName(scene.id)
                        if (e.key === 'Escape') handleCancelEdit()
                    }}
                    autoFocus
                    className="h-8"
                  />
                ) : (
                  <span>{scene.name}</span>
                )}
                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleDuplicateScene(scene); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleDeleteScene(scene.id); }}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
