'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, usePathname } from 'next/navigation';
import { Package, ShoppingCart, Settings, LogOut, LogIn } from 'lucide-react';
import Link from 'next/link';
import { User } from '@supabase/supabase-js';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setLoading(false);
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user && pathname !== '/') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center space-y-6">
          <h1 className="text-3xl font-bold text-slate-900">ERP Master</h1>
          <p className="text-slate-500">Por favor, faça login para acessar o sistema.</p>
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-primary text-white py-3 rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
          >
            <LogIn size={20} />
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {user && (
        <nav className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-50 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="text-xl font-bold text-primary">ERP Master</Link>
            <div className="hidden md:flex items-center gap-6">
              <Link href="/pdv" className={`flex items-center gap-2 text-sm font-medium ${pathname === '/pdv' ? 'text-primary' : 'text-slate-600 hover:text-primary'}`}>
                <ShoppingCart size={18} /> PDV
              </Link>
              <Link href="/produtos" className={`flex items-center gap-2 text-sm font-medium ${pathname.startsWith('/produtos') ? 'text-primary' : 'text-slate-600 hover:text-primary'}`}>
                <Package size={18} /> Produtos
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-bold text-slate-900">{user.user_metadata.full_name || user.email}</span>
              <span className="text-xs text-slate-500">{user.email}</span>
            </div>
            <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
              <LogOut size={20} />
            </button>
          </div>
        </nav>
      )}
      <main className="flex-1 flex flex-col">
        {children}
      </main>
      
      {user && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-around z-50">
          <Link href="/pdv" className={`flex flex-col items-center gap-1 ${pathname === '/pdv' ? 'text-primary' : 'text-slate-400'}`}>
            <ShoppingCart size={24} />
            <span className="text-[10px] font-bold uppercase">PDV</span>
          </Link>
          <Link href="/produtos" className={`flex flex-col items-center gap-1 ${pathname.startsWith('/produtos') ? 'text-primary' : 'text-slate-400'}`}>
            <Package size={24} />
            <span className="text-[10px] font-bold uppercase">Produtos</span>
          </Link>
          <Link href="/" className="flex flex-col items-center gap-1 text-slate-400">
            <Settings size={24} />
            <span className="text-[10px] font-bold uppercase">Config</span>
          </Link>
        </div>
      )}
    </div>
  );
}
