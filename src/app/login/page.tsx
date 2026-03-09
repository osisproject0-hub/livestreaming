'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Clapperboard, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isUserLoading && user) {
      router.replace('/admin');
    }
  }, [user, isUserLoading, router]);

  async function handleLogin() {
    setIsSubmitting(true);
    try {
      const userCredential = await signInAnonymously(auth);
      const newUser = userCredential.user;

      // Periksa apakah profil pengguna sudah ada
      const userDocRef = doc(db, "users", newUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // Buat profil pengguna jika belum ada
        await setDoc(userDocRef, {
          id: newUser.uid,
          email: `anon-${newUser.uid}@example.com`,
          displayName: `Admin-${newUser.uid.substring(0, 5)}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        toast({ title: "Profil Dibuat", description: "Profil admin baru Anda telah dibuat." });
      } else {
        toast({ title: "Berhasil Masuk", description: "Mengalihkan ke dasbor admin..." });
      }
      // Redirect handled by useEffect
    } catch (error: any) {
      console.error("Gagal masuk anonim:", error);
      toast({ variant: "destructive", title: "Gagal Masuk", description: error.message });
      setIsSubmitting(false);
    }
    // No need to set isSubmitting to false on success, as the page will redirect.
  }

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
          <CardDescription>Satu admin per sesi. Masuk untuk memulai.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleLogin} className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Masuk sebagai Admin (Anonim)
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
