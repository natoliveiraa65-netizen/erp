'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Search, ShoppingCart, Trash2, Plus, Minus, CheckCircle, CreditCard, Receipt, Package, Barcode } from 'lucide-react';
import { Product, SaleItem } from '@/lib/types';

export default function PDVPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [completingSale, setCompletingSale] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .gt('stock', 0);
    
    if (data) {
      setProducts(data);
    }
    setLoading(false);
  };

  const addToCart = (product: Product) => {
    if (!product.id) return;
    
    setCart(prev => {
      const existing = prev.find(item => item.product_id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product_id === product.id 
            ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.price }
            : item
        );
      }
      return [...prev, {
        product_id: product.id!,
        name: product.name,
        price: product.price,
        quantity: 1,
        subtotal: product.price
      }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product_id === productId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty, subtotal: newQty * item.price };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product_id !== productId));
  };

  const subtotal = cart.reduce((acc, item) => acc + item.subtotal, 0);
  const tax = subtotal * 0.08; // 8% tax
  const total = subtotal + tax;

  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setCompletingSale(true);
    try {
      // 1. Create Sale Record
      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .insert([{
          subtotal,
          tax,
          total,
          payment_method: 'Credit Card',
          created_by: user.id
        }])
        .select()
        .single();

      if (saleError) throw saleError;

      // 2. Create Sale Items
      const saleItems = cart.map(item => ({
        sale_id: sale.id,
        product_id: item.product_id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal
      }));

      const { error: itemsError } = await supabase
        .from('sale_items')
        .insert(saleItems);
      
      if (itemsError) throw itemsError;

      // 3. Update Inventory (Simplified for demo, should be a transaction or RPC)
      for (const item of cart) {
        const { data: currentProduct } = await supabase
          .from('products')
          .select('stock')
          .eq('id', item.product_id)
          .single();
        
        if (currentProduct) {
          await supabase
            .from('products')
            .update({ stock: currentProduct.stock - item.quantity })
            .eq('id', item.product_id);
        }
      }

      setCart([]);
      alert("Venda concluída com sucesso!");
      fetchProducts();
    } catch (error) {
      console.error("Error completing sale:", error);
      alert("Erro ao concluir venda.");
    } finally {
      setCompletingSale(false);
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] overflow-hidden">
      {/* Left Side: Product Selection */}
      <div className="flex-1 flex flex-col bg-slate-50 border-r border-slate-200">
        <div className="p-4 bg-white border-b border-slate-200">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-400" size={20} />
            <input 
              type="text"
              placeholder="Buscar produtos ou escanear código..."
              className="w-full pl-10 pr-12 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Barcode className="absolute right-3 top-3 text-primary" size={24} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {loading ? (
              <div className="col-span-full text-center py-12 text-slate-400">Carregando produtos...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="col-span-full text-center py-12 text-slate-400">Nenhum produto encontrado.</div>
            ) : (
              filteredProducts.map((product) => (
                <div 
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 hover:border-primary hover:shadow-md transition-all cursor-pointer group flex flex-col gap-3"
                >
                  <div className="aspect-square rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 overflow-hidden relative">
                    {product.image_url ? (
                      <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <Package size={32} />
                    )}
                    <div className="absolute top-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold text-slate-600 shadow-sm">
                      {product.stock} un
                    </div>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 truncate">{product.name}</h4>
                    <p className="text-xs text-slate-500">{product.sku}</p>
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-primary font-bold">R$ {product.price.toFixed(2)}</span>
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
                      <Plus size={16} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Right Side: Cart & Checkout */}
      <div className="w-full md:w-[400px] flex flex-col bg-white shadow-xl z-10">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="text-primary" size={20} />
            <h3 className="font-bold text-slate-900">Pedido Atual ({cart.length})</h3>
          </div>
          <button 
            onClick={() => setCart([])}
            className="text-red-500 text-xs font-bold flex items-center gap-1 hover:bg-red-50 px-2 py-1 rounded-lg transition-all"
          >
            <Trash2 size={14} /> Limpar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
              <ShoppingCart size={48} strokeWidth={1} />
              <p className="text-sm">Seu carrinho está vazio</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.product_id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold truncate">{item.name}</h4>
                  <p className="text-xs text-slate-500">R$ {item.price.toFixed(2)} / un</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="text-sm font-bold text-slate-900">R$ {item.subtotal.toFixed(2)}</span>
                  <div className="flex items-center gap-3 bg-white rounded-full px-2 py-1 shadow-sm border border-slate-100">
                    <button onClick={() => updateQuantity(item.product_id, -1)} className="text-slate-400 hover:text-primary"><Minus size={14} /></button>
                    <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product_id, 1)} className="text-primary"><Plus size={14} /></button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-bold">R$ {subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Imposto (8%)</span>
              <span className="font-bold">R$ {tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200">
              <span className="text-lg font-bold">Total</span>
              <span className="text-2xl font-extrabold text-primary">R$ {total.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-primary text-primary font-bold text-sm bg-primary/5 hover:bg-primary/10 transition-all">
              <CreditCard size={18} /> Dividir
            </button>
            <button className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-200 font-bold text-sm hover:bg-slate-100 transition-all">
              <Receipt size={18} /> Cupom
            </button>
          </div>

          <button 
            onClick={handleCompleteSale}
            disabled={cart.length === 0 || completingSale}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-primary/20 disabled:opacity-50 disabled:shadow-none transition-all"
          >
            {completingSale ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <CheckCircle size={20} />
                Finalizar Venda
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
