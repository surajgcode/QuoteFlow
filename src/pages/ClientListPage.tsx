import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { logSupabaseError, supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Modal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { formatINR } from '../lib/gst';
import type { Client } from '../types';

type ClientFilter = 'all' | 'gst' | 'international';

const avatarColors = [
  'bg-light-primary-tint text-light-primary',
  'bg-accent-container text-on-accent-container',
  'bg-info-container text-on-info-container',
  'bg-success-container text-on-success-container',
];

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  gstin: '',
  pan: '',
  city: '',
  state: '',
  country: 'India',
  address: '',
};

export function ClientListPage() {
  const { user, business, loading: authLoading, workspaceError } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [quoteTotalsByClient, setQuoteTotalsByClient] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ClientFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || !business?.id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [cliRes, quoteRes] = await Promise.all([
      supabase.from('clients').select('*').eq('business_id', business.id).order('created_at', { ascending: false }),
      supabase.from('quotations').select('client_id, grand_total').eq('business_id', business.id),
    ]);

    if (cliRes.error) {
      logSupabaseError('load clients', cliRes.error);
      toast.error('Failed to load clients');
    } else {
      setClients((cliRes.data ?? []) as Client[]);
    }
    if (quoteRes.error) logSupabaseError('load client quotation totals', quoteRes.error);

    const totals: Record<string, number> = {};
    (quoteRes.data ?? []).forEach((q: { client_id: string | null; grand_total: number }) => {
      if (q.client_id) {
        totals[q.client_id] = (totals[q.client_id] ?? 0) + (Number(q.grand_total) || 0);
      }
    });
    setQuoteTotalsByClient(totals);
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

  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({
      name: c.name || '',
      email: c.email || '',
      phone: c.phone || '',
      gstin: c.gstin || '',
      pan: c.pan || '',
      city: c.city || '',
      state: c.state || '',
      country: c.country || 'India',
      address: c.address || '',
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
      toast.error('Client name is required');
      return;
    }
    setSaving(true);
    const payload = {
      business_id: business.id,
      user_id: user.id,
      name: form.name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      gstin: form.gstin.trim().toUpperCase() || null,
      pan: form.pan.trim().toUpperCase() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      country: form.country || 'India',
      address: form.address.trim() || null,
    };

    const { error } = editing
      ? await supabase.from('clients').update(payload).eq('id', editing.id)
      : await supabase.from('clients').insert(payload);

    setSaving(false);
    if (error) {
      logSupabaseError(editing ? 'update client' : 'create client', error);
      toast.error(error.message || 'Save failed');
    } else {
      toast.success(editing ? 'Client updated' : 'Client added');
      setModalOpen(false);
      load();
    }
  };

  const handleDelete = async (c: Client) => {
    if (!window.confirm(`Delete client "${c.name}"? Linked quotations will keep their snapshot.`)) return;
    const { error } = await supabase.from('clients').delete().eq('id', c.id);
    if (error) {
      logSupabaseError('delete client', error);
      toast.error('Delete failed: ' + error.message);
    }
    else {
      toast.success('Client removed');
      setClients(prev => prev.filter(item => item.id !== c.id));
    }
  };

  const gstCount = clients.filter(c => Boolean(c.gstin?.trim())).length;
  const intlCount = clients.filter(c => (c.country || 'India').toLowerCase() !== 'india').length;

  const filtered = clients.filter(c => {
    if (filter === 'gst' && !c.gstin?.trim()) return false;
    if (filter === 'international' && (c.country || 'India').toLowerCase() === 'india') return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q) ||
      (c.gstin ?? '').toLowerCase().includes(q) ||
      (c.city ?? '').toLowerCase().includes(q)
    );
  });

  const getInitials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CL';

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Clients</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Manage B2B client profiles, GSTIN/PAN records, and total quoted revenue.
          </p>
        </div>
        <button type="button" onClick={openAdd} disabled={!business || authLoading} className="btn-primary">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            person_add
          </span>
          <span>Add New Client</span>
        </button>
      </div>

      {!authLoading && user && !business && (
        <p role="alert" className="rounded-md border border-warning bg-warning-container px-4 py-3 text-body-sm text-on-warning-container">
          {workspaceError || 'Your business workspace is unavailable. Check your Supabase setup before adding clients.'}
        </p>
      )}

      {/* Filter & Search Bar */}
      <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-md shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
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
            placeholder="Filter by company, GSTIN, or city..."
            className="w-full rounded border border-light-outline-variant bg-light-surface pl-10 pr-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {[
            { id: 'all' as const, label: `All Clients (${clients.length})` },
            { id: 'gst' as const, label: `GST Registered (${gstCount})` },
            { id: 'international' as const, label: `International (${intlCount})` },
          ].map(pill => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={
                filter === pill.id
                  ? 'px-3 py-1.5 rounded-full bg-light-primary-tint text-light-primary font-body text-label-md transition-colors'
                  : 'px-3 py-1.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-body text-label-md hover:bg-light-primary-tint transition-colors'
              }
            >
              {pill.label}
            </button>
          ))}
        </div>
      </section>

      {/* Client Directory Table */}
      <section className="table-container">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60">
            <tr>
              <th scope="col" className="table-th">Client Name</th>
              <th scope="col" className="table-th">GSTIN</th>
              <th scope="col" className="table-th">City</th>
              <th scope="col" className="table-th text-right">Total Quoted</th>
              <th scope="col" className="table-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40">
            {loading ? (
              <tr>
                <td colSpan={5} className="table-td text-center py-12 text-light-on-surface-variant">
                  Loading clients…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="table-td text-center py-12">
                  <span className="material-symbols-outlined text-display-lg text-light-outline block mb-2">
                    group
                  </span>
                  <p className="text-body-md text-light-on-surface-variant mb-3">
                    {clients.length === 0 ? 'No clients added yet.' : 'No matching clients found.'}
                  </p>
                  {clients.length === 0 && (
                    <Button size="sm" onClick={openAdd} icon="person_add">
                      Add First Client
                    </Button>
                  )}
                </td>
              </tr>
            ) : (
              filtered.map((c, idx) => (
                <tr key={c.id} className="table-row">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-headline text-label-md shrink-0 ${
                          avatarColors[idx % avatarColors.length]
                        }`}
                      >
                        {getInitials(c.name)}
                      </span>
                      <div className="flex flex-col">
                        <span className="font-body text-label-lg text-light-on-surface">{c.name}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          {c.email || c.phone || '—'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface whitespace-nowrap">
                    {c.gstin || '—'}
                  </td>
                  <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">
                    {[c.city, c.state].filter(Boolean).join(', ') || c.country || '—'}
                  </td>
                  <td className="px-4 py-3.5 font-body text-label-lg text-light-on-surface text-right tabular-nums whitespace-nowrap">
                    {formatINR(quoteTotalsByClient[c.id] ?? 0, 0)}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/quotations/new?clientId=${c.id}`}
                        className="px-2.5 py-1 rounded bg-light-primary-tint text-light-primary font-body text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors"
                      >
                        New Quote
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        aria-label={`Edit ${c.name}`}
                        className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary"
                      >
                        <span className="material-symbols-outlined text-title-md">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        aria-label={`Delete ${c.name}`}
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

      {/* Add / Edit Client Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add New Client'}
        size="lg"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Input
            label="Client / Company Name *"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="Meridian FinTech Pvt Ltd"
            className="sm:col-span-2"
            required
          />
          <Input
            label="Work Email"
            type="email"
            value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            placeholder="finance@meridianfintech.in"
          />
          <Input
            label="Phone Number"
            type="tel"
            value={form.phone}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            placeholder="+91 98201 77410"
          />
          <Input
            label="GSTIN"
            value={form.gstin}
            onChange={e => setForm(f => ({ ...f, gstin: e.target.value }))}
            placeholder="27AABCM9124D1Z8"
          />
          <Input
            label="PAN"
            value={form.pan}
            onChange={e => setForm(f => ({ ...f, pan: e.target.value }))}
            placeholder="AABCM9124D"
          />
          <Input
            label="City"
            value={form.city}
            onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
            placeholder="Mumbai"
          />
          <Input
            label="State"
            value={form.state}
            onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
            placeholder="Maharashtra"
          />
          <Select
            label="Country"
            value={form.country}
            onChange={e => setForm(f => ({ ...f, country: e.target.value }))}
            options={[
              { value: 'India', label: 'India' },
              { value: 'United States', label: 'United States' },
              { value: 'United Kingdom', label: 'United Kingdom' },
              { value: 'UAE', label: 'UAE' },
              { value: 'Singapore', label: 'Singapore' },
            ]}
          />
          <Input
            label="Billing Address"
            value={form.address}
            onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
            placeholder="Level 9, One BKC"
            className="sm:col-span-2"
          />

          <div className="sm:col-span-2 flex justify-end gap-3 pt-4 border-t border-light-outline-variant/60">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Update Client' : 'Save Client'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
