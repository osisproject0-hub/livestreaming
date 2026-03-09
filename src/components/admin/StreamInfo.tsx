'use client';

import { useApp } from "@/context/AppContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Link, Copy } from "lucide-react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { useToast } from "@/hooks/use-toast";
import { Label } from "../ui/label";
import { useUser } from "@/firebase";

export function StreamInfo() {
    const { activeStreamId } = useApp();
    const { user } = useUser();
    const { toast } = useToast();
    
    if (!activeStreamId || !user) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Informasi Stream</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Tidak ada stream yang aktif atau pengguna tidak ditemukan.</p>
                </CardContent>
            </Card>
        );
    }
    
    const cameraUrl = `https://livestreaming-mu-five.vercel.app/camera/${user.uid}/${activeStreamId}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(cameraUrl);
        toast({
            title: "Tautan Disalin!",
            description: "Tautan kamera telah disalin ke clipboard.",
        });
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Link className="h-5 w-5" />
                    Informasi Stream
                </CardTitle>
                <CardDescription>Bagikan tautan ini kepada partisipan untuk mengirimkan feed kamera mereka.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
                <div>
                  <Label htmlFor="camera-url">Tautan Halaman Kamera</Label>
                  <div className="flex gap-2">
                    <Input id="camera-url" readOnly value={cameraUrl} />
                    <Button variant="outline" size="icon" onClick={handleCopy}>
                        <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                 <div>
                    <p className="text-sm text-muted-foreground">ID Stream: <span className="font-mono">{activeStreamId}</span></p>
                </div>
            </CardContent>
        </Card>
    );
}
