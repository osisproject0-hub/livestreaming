"use client";

import { useStreamStore } from '@/store/streamStore';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clapperboard, Plus, Copy, Trash2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from '@/lib/utils';
import { Input } from '../ui/input';
import { useState } from 'react';

export function SceneManager() {
  const { scenes, activeSceneId, setActiveScene, addScene, duplicateScene, deleteScene, updateSceneName } = useStreamStore();
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  const handleAddScene = () => {
    const newSceneName = `Scene ${scenes.length + 1}`;
    addScene(newSceneName);
  };

  const handleEdit = (sceneId: string, currentName: string) => {
    setEditingSceneId(sceneId);
    setNewName(currentName);
  }

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewName(e.target.value);
  }

  const handleSaveName = (sceneId: string) => {
    if (newName.trim()) {
      updateSceneName(sceneId, newName.trim());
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
          Scenes
        </CardTitle>
        <Button size="sm" variant="outline" onClick={handleAddScene}>
          <Plus className="mr-2 h-4 w-4" />
          Add Scene
        </Button>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <ScrollArea className="h-full">
          <div className="flex flex-col gap-2 p-4 pt-0">
            {scenes.map((scene) => (
              <div
                key={scene.id}
                onClick={() => setActiveScene(scene.id)}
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
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); duplicateScene(scene.id); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); deleteScene(scene.id); }}>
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
