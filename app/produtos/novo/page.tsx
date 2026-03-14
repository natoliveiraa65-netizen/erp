'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Camera, Package, Info, DollarSign, List } from 'lucide-react';
import { Product } from '@/lib/types';

export default function ProductFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams.get('id');
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    sku: '',
    category: '',
    price: 0,
    stock: 0,
    description: '',
    image_url: '',
    is_taxable: true,
    low_stock_alert: false,
    is_available_online: true,
  });

  useEffect(() => {
    if (productId) {
      const fetchProduct = async () => {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', productId)
          .single();
        
        if (data) {
          setFormData(data);
        }
      };
      fetchProduct();
    }
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setLoading(true);
    try {
      const productData = {
        ...formData,
        updated_at: new Date().toISOString(),
        created_by: user.id,
      };

      if (productId) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', productId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('products')
          .insert([{ ...productData, created_at: new Date().toISOString() }]);
        if (error) throw error;
      }
      router.push('/produtos');
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Erro ao salvar produto. Verifique as permissões.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full bg-white min-h-screen shadow-sm flex flex-col">
      <header className="flex items-center justify-between p-4 border-b border-slate-200 sticky top-0 bg-white/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-xl font-bold tracking-tight">
            {productId ? 'Editar Produto' : 'Adicionar Novo Produto'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => router.back()}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button 
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary/90 shadow-sm transition-all disabled:opacity-50"
          >
            {loading ? 'Salvando...' : 'Salvar Produto'}
          </button>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="flex-1 p-6 md:p-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Image Upload */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              <div>
                <label className="block text-sm font-semibold mb-4 text-slate-700">Imagem do Produto</label>
                <div className="flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center hover:border-primary/50 transition-colors cursor-pointer group">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2 group-hover:scale-110 transition-transform">
                    <Camera size={32} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold">Upload Imagem</p>
                    <p className="text-xs text-slate-500">JPG, PNG ou WEBP (Max 5MB)</p>
                  </div>
                  <button type="button" className="mt-2 flex items-center justify-center rounded-lg bg-white border border-slate-200 px-4 py-2 text-xs font-bold shadow-sm hover:shadow-md transition-all">
                    Procurar Arquivos
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Status do Estoque</h4>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="text-sm font-medium">Cálculo automático de margens</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Form Fields */}
          <div className="lg:col-span-2 space-y-8">
            {/* General Information */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-slate-400">
                <Info size={16} />
                <h3 className="text-sm font-bold uppercase tracking-widest">Informações Gerais</h3>
              </div>
              
              <div className="space-y-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-700">Nome do Produto</label>
                  <input 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full rounded-lg border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary h-12 px-4 transition-all" 
                    placeholder="ex: Teclado Mecânico Ergonômico" 
                    type="text"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">SKU / Código</label>
                    <div className="relative">
                      <input 
                        required
                        value={formData.sku}
                        onChange={(e) => setFormData({...formData, sku: e.target.value})}
                        className="w-full rounded-lg border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary h-12 px-4 transition-all" 
                        placeholder="Ex: ACC-001" 
                        type="text"
                      />
                      <Package className="absolute right-3 top-3 text-slate-400" size={20} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">Categoria</label>
                    <select 
                      value={formData.category}
                      onChange={(e) => setFormData({...formData, category: e.target.value})}
                      className="w-full rounded-lg border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary h-12 px-4 transition-all appearance-none"
                    >
                      <option value="">Selecionar Categoria</option>
                      <option value="electronics">Eletrônicos</option>
                      <option value="office">Escritório</option>
                      <option value="furniture">Móveis</option>
                      <option value="software">Software</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* Pricing & Inventory */}
            <section className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-slate-400">
                <DollarSign size={16} />
                <h3 className="text-sm font-bold uppercase tracking-widest">Preço & Estoque</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-700">Preço Unitário (R$)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-3 text-slate-400">R$</span>
                    <input 
                      required
                      value={formData.price}
                      onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                      className="w-full rounded-lg border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary h-12 pl-10 pr-4 transition-all" 
                      placeholder="0,00" 
                      step="0.01" 
                      type="number"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-700">Quantidade Inicial em Estoque</label>
                  <div className="relative">
                    <input 
                      required
                      value={formData.stock}
                      onChange={(e) => setFormData({...formData, stock: parseInt(e.target.value) || 0})}
                      className="w-full rounded-lg border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary h-12 px-4 transition-all" 
                      placeholder="0" 
                      type="number"
                    />
                    <List className="absolute right-3 top-3 text-slate-400" size={20} />
                  </div>
                </div>
              </div>
            </section>

            {/* Description */}
            <section className="space-y-4 pt-4 border-t border-slate-100">
              <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Descrição</h3>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-slate-700">Detalhes do Produto</label>
                <textarea 
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full rounded-lg border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary p-4 transition-all resize-none" 
                  placeholder="Insira especificações detalhadas e descrição do produto..." 
                  rows={5}
                ></textarea>
              </div>
            </section>

            {/* Extra Options */}
            <section className="flex flex-wrap gap-6 pt-4">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input 
                  checked={formData.is_taxable}
                  onChange={(e) => setFormData({...formData, is_taxable: e.target.checked})}
                  className="w-5 h-5 rounded text-primary border-slate-300 focus:ring-primary/20 transition-all" 
                  type="checkbox"
                />
                <span className="text-sm font-medium text-slate-700 group-hover:text-primary transition-colors">Produto Tributável</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input 
                  checked={formData.low_stock_alert}
                  onChange={(e) => setFormData({...formData, low_stock_alert: e.target.checked})}
                  className="w-5 h-5 rounded text-primary border-slate-300 focus:ring-primary/20 transition-all" 
                  type="checkbox"
                />
                <span className="text-sm font-medium text-slate-700 group-hover:text-primary transition-colors">Alerta de Estoque Baixo</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input 
                  checked={formData.is_available_online}
                  onChange={(e) => setFormData({...formData, is_available_online: e.target.checked})}
                  className="w-5 h-5 rounded text-primary border-slate-300 focus:ring-primary/20 transition-all" 
                  type="checkbox"
                />
                <span className="text-sm font-medium text-slate-700 group-hover:text-primary transition-colors">Disponível Online</span>
              </label>
            </section>
          </div>
        </div>
      </form>

      <footer className="md:hidden sticky bottom-0 p-4 bg-white border-t border-slate-200 flex flex-col gap-2">
        <button 
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-3 bg-primary text-white font-bold rounded-lg shadow-lg disabled:opacity-50"
        >
          {loading ? 'Salvando...' : 'Salvar Produto'}
        </button>
        <button 
          onClick={() => router.back()}
          className="w-full py-3 text-slate-600 font-medium"
        >
          Cancelar
        </button>
      </footer>
    </div>
  );
}
