'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth, useUser, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, AuthErrorCodes } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { Clapperboard, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const loginSchema = z.object({
  email: z.string().email({ message: "Format email tidak valid." }),
  password: z.string().min(6, { message: "Kata sandi minimal 6 karakter." }),
});

export default function LoginPage() {
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (!isUserLoading && user) {
      router.replace('/admin');
    }
  }, [user, isUserLoading, router]);

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setIsSubmitting(true);
    try {
      // Coba masuk terlebih dahulu
      await signInWithEmailAndPassword(auth, values.email, values.password);
      toast({ title: "Berhasil Masuk", description: "Mengalihkan ke dasbor..." });
    } catch (error: any) {
      // Jika pengguna tidak ditemukan, buat akun baru
      if (error.code === 'auth/user-not-found') {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
          const newUser = userCredential.user;
          // Buat profil pengguna di Firestore
          await setDoc(doc(db, "users", newUser.uid), {
            id: newUser.uid,
            email: newUser.email,
            displayName: newUser.email,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          toast({ title: "Akun Dibuat", description: "Akun baru Anda telah berhasil dibuat." });
        } catch (creationError: any) {
          console.error("Gagal membuat akun:", creationError);
          toast({ variant: "destructive", title: "Gagal Membuat Akun", description: creationError.message });
        }
      } else {
        console.error("Gagal masuk:", error);
        let message = "Terjadi kesalahan. Silakan coba lagi.";
        if(error.code === 'auth/wrong-password') {
            message = "Kata sandi yang Anda masukkan salah.";
        }
        toast({ variant: "destructive", title: "Gagal Masuk", description: message });
      }
    } finally {
        setIsSubmitting(false);
    }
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
          <CardDescription>Masuk atau buat akun untuk melanjutkan</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="admin@example.com" {...field} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kata Sandi</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="******" {...field} disabled={isSubmitting}/>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Masuk / Daftar
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </main>
  );
}
