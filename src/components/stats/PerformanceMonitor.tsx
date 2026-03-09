"use client";

import { Wifi, Signal, Cpu, Framer, Timer } from "lucide-react";
import { useState, useEffect } from "react";

const StatItem = ({ icon, label, value, unit }: { icon: React.ReactNode, label: string, value: string, unit: string }) => (
    <div className="flex items-center gap-2 rounded-md bg-secondary p-2 text-sm">
        {icon}
        <span className="font-medium text-muted-foreground">{label}:</span>
        <span className="font-mono font-semibold text-foreground">{value}</span>
        <span className="text-xs text-muted-foreground">{unit}</span>
    </div>
);


export function PerformanceMonitor() {
    const [stats, setStats] = useState({
        latency: 150,
        fps: 60,
        bitrate: 5800,
        packetLoss: 0,
        quality: 100
    });

    useEffect(() => {
        const interval = setInterval(() => {
            setStats({
                latency: 130 + Math.floor(Math.random() * 40),
                fps: 59 + Math.round(Math.random()),
                bitrate: 5500 + Math.floor(Math.random() * 1000),
                packetLoss: Math.random() > 0.98 ? Math.floor(Math.random() * 5) : 0,
                quality: Math.random() > 0.95 ? 95 + Math.floor(Math.random() * 5) : 100
            });
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex items-center gap-4 rounded-lg bg-card p-2">
            <StatItem icon={<Timer className="h-4 w-4 text-accent" />} label="Latensi" value={stats.latency.toFixed(0)} unit="ms" />
            <StatItem icon={<Framer className="h-4 w-4 text-accent" />} label="FPS" value={stats.fps.toFixed(0)} unit="" />
            <StatItem icon={<Signal className="h-4 w-4 text-accent" />} label="Bitrate" value={(stats.bitrate / 1000).toFixed(1)} unit="Mbps" />
            <StatItem icon={<Cpu className="h-4 w-4 text-accent" />} label="Kualitas" value={stats.quality.toFixed(0)} unit="%" />
            <StatItem icon={<Wifi className="h-4 w-4 text-destructive" />} label="Packet Loss" value={stats.packetLoss.toFixed(0)} unit="%" />
        </div>
    );
}
