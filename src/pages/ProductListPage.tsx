import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { logSupabaseError, supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { formatINR, GST_RATES } from '../lib/gst';
import type { Product, ProductType } from '../types';

const emptyForm = {
  name: '',
  description: '',
  type: 'Service' as ProductType,
  hsn_sac: '998314',
  gst_rate: 18,
  unit_rate: 0,
  unit: 'Project',
};

export function ProductListPage() {
  const { user, business, loading: authLoading, workspaceError } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || !business?.id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });
    if (error) {
      logSupabaseError('load products', error);
      toast.error('Failed to load catalog');
    }
    else setProducts((data ?? []) as Product[]);
    setLoading(false);
  }, [authLoading, business?.id, user]);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || '',
      type: p.type,
      hsn_sac: p.hsn_sac || '',
      gst_rate: Number(p.gst_rate),
      unit_rate: Number(p.unit_rate),
      unit: p.unit || 'Unit',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      toast.error('Supabase credentials are not configured.');
      return;
    }
    if (authLoading) {
      toast.error('Business workspace is still loading. Please wait and try again.');
      return;
    }
    if (!user || !business?.id) {
      toast.error(workspaceError || 'Business workspace is unavailable.');
      return;
    }
    if (!form.name.trim()) {
      toast.error('Item name is required');
      return;
    }
    setSaving(true);
    const payload = {
      business_id: business.id,
      user_id: user.id,
      name: form.name.trim(),
      description: form.description.trim() || null,
      type: form.type,
      hsn_sac: form.hsn_sac.trim() || null,
      gst_rate: Number(form.gst_rate),
      unit_rate: Number(form.unit_rate),
      unit: form.unit.trim() || 'Unit',
    };

    const { error } = editing
      ? await supabase.from('products').update(payload).eq('id', editing.id)
      : await supabase.from('products').insert(payload);

    setSaving(false);
    if (error) {
      logSupabaseError(editing ? 'update product' : 'create product', error);
      toast.error(error.message || 'Save failed');
    }
    else {
      toast.success(editing ? 'Item updated' : 'Item added');
      setModalOpen(false);
      load();
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}" from your catalog?`)) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) {
      logSupabaseError('delete product', error);
      toast.error('Delete failed: ' + error.message);
    }
    else {
      toast.success('Item deleted');
      setProducts(prev => prev.filter(item => item.id !== p.id));
    }
  };

  const filtered = products.filter(p => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.description ?? '').toLowerCase().includes(q) ||
      (p.hsn_sac ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Products &amp; Services</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Pre-configure line items, HSN/SAC codes, default GST rates, and unit pricing.
          </p>
        </div>
        <button type="button" onClick={openAdd} disabled={!business || authLoading} className="btn-primary">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Add Item</span>
        </button>
      </div>

      {!authLoading && user && !business && (
        <p role="alert" className="rounded-md border border-warning bg-warning-container px-4 py-3 text-body-sm text-on-warning-container">
          {workspaceError || 'Your business workspace is unavailable. Check your Supabase setup before adding products.'}
        </p>
      )}

      {/* Search bar */}
      <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-md shadow-sm">
        <div className="relative max-w-sm">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-light-outline absolute left-3 top-1/2 -translate-y-1/2 text-title-md pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by item name or HSN/SAC code..."
            className="w-full rounded border border-light-outline-variant bg-light-surface pl-10 pr-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
          />
        </div>
      </section>

      {/* Products Table */}
      <section className="table-container">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60">
            <tr>
              <th scope="col" className="table-th">Item Name</th>
              <th scope="col" className="table-th">Type</th>
              <th scope="col" className="table-th">HSN / SAC</th>
              <th scope="col" className="table-th text-right">GST %</th>
              <th scope="col" className="table-th text-right">Unit Rate</th>
              <th scope="col" className="table-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40">
            {loading ? (
              <tr>
                <td colSpan={6} className="table-td text-center py-12 text-light-on-surface-variant">
                  Loading catalog…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="table-td text-center py-12">
                  <span className="material-symbols-outlined text-display-lg text-light-outline block mb-2">
                    inventory_2
                  </span>
                  <p className="text-body-md text-light-on-surface-variant mb-3">
                    {products.length === 0 ? 'No products or services saved yet.' : 'No matching items found.'}
                  </p>
                  {products.length === 0 && (
                    <Button size="sm" onClick={openAdd} icon="add">
                      Add First Item
                    </Button>
                  )}
                </td>
              </tr>
            ) : (
              filtered.map(p => (
                <tr key={p.id} className="table-row">
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col">
                      <span className="font-body text-label-lg text-light-on-surface">{p.name}</span>
                      {p.description && (
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          {p.description}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge label={p.type} showDot={false} />
                  </td>
                  <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface">
                    {p.hsn_sac || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-body text-body-md text-light-on-surface tabular-nums">
                    {p.gst_rate}%
                  </td>
                  <td className="px-4 py-3.5 text-right font-body text-label-lg text-light-on-surface tabular-nums whitespace-nowrap">
                    {formatINR(p.unit_rate, 0)}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/quotations/new?productId=${p.id}`}
                        className="font-body text-label-md text-light-primary hover:underline"
                      >
                        Add to Quote
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary"
                      >
                        <span className="material-symbols-outlined text-title-md">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1.5 rounded text-light-on-surface-variant hover:text-light-error"
                      >
                        <span className="material-symbols-outlined text-title-md">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Add / Edit Item Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Product or Service'}
        size="lg"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Input
            label="Item Name *"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="SaaS Product UI/UX Design"
            className="sm:col-span-2"
            required
          />
          <Textarea
            label="Description"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="End-to-end wireframes, high-fidelity screens & prototype"
            rows={2}
            className="sm:col-span-2"
          />
          <Select
            label="Category Type"
            value={form.type}
            onChange={e => setForm(f => ({ ...f, type: e.target.value as ProductType }))}
            options={[
              { value: 'Service', label: 'Service' },
              { value: 'Subscription', label: 'Subscription' },
              { value: 'Product', label: 'Product' },
            ]}
          />
          <Input
            label="HSN / SAC Code"
            value={form.hsn_sac}
            onChange={e => setForm(f => ({ ...f, hsn_sac: e.target.value }))}
            placeholder="998314"
          />
          <Select
            label="Default GST Rate (%)"
            value={form.gst_rate}
            onChange={e => setForm(f => ({ ...f, gst_rate: Number(e.target.value) }))}
            options={GST_RATES.map(r => ({ value: r, label: `${r}% GST` }))}
          />
          <Input
            label="Unit Rate (₹) *"
            type="number"
            min={0}
            step="0.01"
            value={form.unit_rate}
            onChange={e => setForm(f => ({ ...f, unit_rate: Number(e.target.value) }))}
            required
          />

          <div className="sm:col-span-2 flex justify-end gap-3 pt-4 border-t border-light-outline-variant/60">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Update Item' : 'Save Item'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
