"use client";

import { useState, useTransition } from 'react';
import { Bot, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { suggestOverlayContentAction } from '@/actions/suggestOverlayContentAction';
import { Badge } from '../ui/badge';

interface AIGeneratorProps {
  onSelectSuggestion: (suggestion: string) => void;
}

export function AIGenerator({ onSelectSuggestion }: AIGeneratorProps) {
  const [topic, setTopic] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic) return;

    startTransition(async () => {
      const result = await suggestOverlayContentAction({ topic });
      if (result.success && result.data?.suggestions) {
        setSuggestions(result.data.suggestions);
      } else {
        toast({
          variant: 'destructive',
          title: 'AI Suggestion Failed',
          description: result.error || 'Could not generate suggestions.',
        });
        setSuggestions([]);
      }
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h4 className="font-semibold">AI Content Suggester</h4>
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          placeholder="Enter a topic (e.g., 'New Product Launch')"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={isPending}
        />
        <Button type="submit" disabled={isPending || !topic}>
          {isPending ? <Loader2 className="animate-spin" /> : <Bot />}
          <span className="sr-only">Generate</span>
        </Button>
      </form>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion, index) => (
            <Badge
              key={index}
              variant="secondary"
              className="cursor-pointer transition-colors hover:bg-primary hover:text-primary-foreground"
              onClick={() => onSelectSuggestion(suggestion)}
            >
              {suggestion}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
