import { Clapperboard } from 'lucide-react';

export function Header() {
  return (
    <header className="flex h-16 items-center border-b bg-card px-6">
      <div className="flex items-center gap-3">
        <Clapperboard className="h-7 w-7 text-primary" />
        <h1 className="text-xl font-bold tracking-tight">StreamFlow Control</h1>
      </div>
    </header>
  );
}
