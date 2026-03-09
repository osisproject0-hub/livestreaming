'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth, useUser } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { Clapperboard, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.replace('/admin');
    }
  }, [user, router]);

  const handleAnonymousLogin = () => {
    signInAnonymously(auth).catch((error) => {
      console.error("Login Gagal:", error);
    });
  };

  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-16 w-16 animate-spin" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <Clapperboard className="h-12 w-12 text-primary" />
          <CardTitle className="text-2xl">StreamFlow Control</CardTitle>
          <CardDescription>Masuk untuk mengakses ruang kontrol Anda</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleAnonymousLogin} className="w-full">
            Masuk sebagai Tamu
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
