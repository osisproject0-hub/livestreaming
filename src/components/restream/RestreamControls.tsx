"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Play, Rss, StopCircle, Trash2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface Destination {
  id: number;
  platform: string;
  url: string;
  streaming: boolean;
}

const initialDestinations: Destination[] = [
  { id: 1, platform: 'YouTube', url: 'rtmp://a.rtmp.youtube.com/live2', streaming: false },
  { id: 2, platform: 'Facebook', url: 'rtmps://live-api-s.facebook.com:443/rtmp/', streaming: false },
];

export function RestreamControls() {
  const [destinations, setDestinations] = useState<Destination[]>(initialDestinations);
  const [newPlatform, setNewPlatform] = useState('');
  const [newUrl, setNewUrl] = useState('');
  
  const handleAddDestination = () => {
    if (newPlatform && newUrl) {
      setDestinations([
        ...destinations,
        { id: Date.now(), platform: newPlatform, url: newUrl, streaming: false },
      ]);
      setNewPlatform('');
      setNewUrl('');
    }
  };

  const handleToggleStream = (id: number) => {
    // Placeholder for actual stream start/stop logic
    setDestinations(destinations.map(d => 
      d.id === id ? { ...d, streaming: !d.streaming } : d
    ));
  };
  
  const handleToggleAll = () => {
    const areAnyStreaming = destinations.some(d => d.streaming);
    setDestinations(destinations.map(d => ({...d, streaming: !areAnyStreaming})));
  }

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Rss className="h-5 w-5" />
          Restream
        </CardTitle>
        <Button size="sm" onClick={handleToggleAll}>
          {destinations.some(d => d.streaming) ? <StopCircle className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {destinations.some(d => d.streaming) ? 'Hentikan Semua' : 'Mulai Semua'}
        </Button>
      </CardHeader>
      <CardContent className="flex-1 space-y-4 overflow-hidden">
        <ScrollArea className="h-32">
          <div className="space-y-2 pr-4">
            {destinations.map((dest) => (
              <div key={dest.id} className="flex items-center justify-between rounded-md border p-2">
                <div className="flex items-center gap-2">
                   <div className={`h-2 w-2 rounded-full ${dest.streaming ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`}></div>
                   <span className="text-sm font-medium">{dest.platform}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleToggleStream(dest.id)}>
                    {dest.streaming ? <StopCircle className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDestinations(destinations.filter(d => d.id !== dest.id))}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
        <Separator />
        <div className="space-y-2">
          <p className="text-sm font-medium">Tambah Tujuan</p>
          <div className="flex gap-2">
            <Input placeholder="Platform (e.g., Twitch)" value={newPlatform} onChange={(e) => setNewPlatform(e.target.value)} />
            <Input placeholder="URL RTMP" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
            <Button onClick={handleAddDestination}>Tambah</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
