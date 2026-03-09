"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useStreamStore, type Overlay, type OverlayType } from "@/store/streamStore";
import { Layers, Plus, Trash2, Image as ImageIcon, Pilcrow, Tally1, Star } from "lucide-react";
import { AIGenerator } from "./AIGenerator";

export function OverlayEditor() {
  const { scenes, activeSceneId, selectedOverlayId, addOverlay, updateOverlay, deleteOverlay, setSelectedOverlayId } = useStreamStore();

  const activeScene = scenes.find(s => s.id === activeSceneId);
  const overlays = activeScene?.overlays || [];
  const selectedOverlay = overlays.find(o => o.id === selectedOverlayId);

  const handleAddOverlay = (type: OverlayType) => {
    if (activeSceneId) {
      addOverlay(activeSceneId, type);
    }
  };

  const handleUpdate = (id: string, newProps: Partial<Overlay>) => {
    updateOverlay({ id, ...newProps });
  };
  
  const handleSelectSuggestion = (suggestion: string) => {
    if (selectedOverlay) {
      handleUpdate(selectedOverlay.id, { content: suggestion });
    }
  };

  const OverlayIcon = ({type}: {type: OverlayType}) => {
    switch (type) {
      case 'logo': return <Star className="h-4 w-4" />
      case 'image': return <ImageIcon className="h-4 w-4" />
      case 'text': return <Pilcrow className="h-4 w-4" />
      case 'ticker': return <Tally1 className="h-4 w-4" />
      default: return <Layers className="h-4 w-4" />
    }
  }

  return (
    <Card className="flex h-full w-full">
      <div className="w-1/3 border-r">
        <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
                <Layers className="h-5 w-5" />
                Overlays
            </CardTitle>
            <Select onValueChange={(v) => handleAddOverlay(v as OverlayType)}>
              <SelectTrigger className="w-auto gap-2">
                <Plus className="h-4 w-4" /> Add
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Text</SelectItem>
                <SelectItem value="image">Image</SelectItem>
                <SelectItem value="logo">Logo</SelectItem>
                <SelectItem value="ticker">Ticker</SelectItem>
              </SelectContent>
            </Select>
        </CardHeader>
        <Separator/>
        <ScrollArea className="h-[calc(100%-81px)]">
            <div className="p-4 space-y-2">
            {overlays.map(overlay => (
                <div key={overlay.id} onClick={() => setSelectedOverlayId(overlay.id)} className={`flex items-center justify-between p-2 rounded-md cursor-pointer border ${selectedOverlayId === overlay.id ? 'border-primary bg-secondary' : 'hover:bg-secondary'}`}>
                    <div className="flex items-center gap-2">
                      <OverlayIcon type={overlay.type} />
                      <span className="text-sm">{overlay.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Switch checked={overlay.visible} onCheckedChange={(c) => handleUpdate(overlay.id, { visible: c })} className="h-5 w-9 data-[state=checked]:bg-accent data-[state=unchecked]:bg-muted" />
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); deleteOverlay(overlay.id)}}>
                            <Trash2 className="h-4 w-4 text-destructive"/>
                        </Button>
                    </div>
                </div>
            ))}
            </div>
        </ScrollArea>
      </div>
      <div className="w-2/3">
        <CardHeader>
          <CardTitle className="text-lg">
            {selectedOverlay ? `Edit: ${selectedOverlay.name}` : 'Properties'}
          </CardTitle>
        </CardHeader>
        <Separator/>
        <ScrollArea className="h-[calc(100%-81px)]">
            {selectedOverlay ? (
              <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 p-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={selectedOverlay.name} onChange={e => handleUpdate(selectedOverlay.id, { name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="opacity">Opacity</Label>
                  <Slider id="opacity" value={[selectedOverlay.opacity]} onValueChange={v => handleUpdate(selectedOverlay.id, { opacity: v[0] })} max={1} step={0.01} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="x">Position X</Label>
                  <Input id="x" type="number" value={selectedOverlay.x} onChange={e => handleUpdate(selectedOverlay.id, { x: parseInt(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="y">Position Y</Label>
                  <Input id="y" type="number" value={selectedOverlay.y} onChange={e => handleUpdate(selectedOverlay.id, { y: parseInt(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="width">Width</Label>
                  <Input id="width" type="number" value={selectedOverlay.width} onChange={e => handleUpdate(selectedOverlay.id, { width: parseInt(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="height">Height</Label>
                  <Input id="height" type="number" value={selectedOverlay.height} onChange={e => handleUpdate(selectedOverlay.id, { height: parseInt(e.target.value) })} />
                </div>
                {(selectedOverlay.type === 'text' || selectedOverlay.type === 'ticker') && (
                  <>
                    <div className="col-span-2 space-y-2">
                      <Label htmlFor="content">Content</Label>
                      <Input id="content" value={selectedOverlay.content} onChange={e => handleUpdate(selectedOverlay.id, { content: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fontSize">Font Size</Label>
                      <Input id="fontSize" type="number" value={selectedOverlay.fontSize} onChange={e => handleUpdate(selectedOverlay.id, { fontSize: parseInt(e.target.value) })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="color">Color</Label>
                      <Input id="color" type="color" value={selectedOverlay.color} onChange={e => handleUpdate(selectedOverlay.id, { color: e.target.value })} className="p-1"/>
                    </div>
                     <div className="col-span-2 space-y-2">
                        <Separator className="my-2"/>
                        <AIGenerator onSelectSuggestion={handleSelectSuggestion} />
                    </div>
                  </>
                )}
                {(selectedOverlay.type === 'image' || selectedOverlay.type === 'logo') && (
                  <div className="col-span-2 space-y-2">
                    <Label htmlFor="imageUrl">Image URL</Label>
                    <Input id="imageUrl" value={selectedOverlay.content} onChange={e => handleUpdate(selectedOverlay.id, { content: e.target.value })} />
                  </div>
                )}
              </CardContent>
            ) : (
                <div className="flex h-full items-center justify-center p-4">
                    <p className="text-muted-foreground">Select an overlay to edit its properties.</p>
                </div>
            )}
        </ScrollArea>
      </div>
    </Card>
  );
}
