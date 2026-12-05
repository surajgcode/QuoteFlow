import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { uploadBrandAsset } from '../lib/storage';
import { useAuth } from '../contexts/AuthContext';
import type { CurrencyCode } from '../types';

export function BusinessSettingsPage() {
  const { user, business, refreshBusiness } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [form, setForm] = useState({
    business_name: '',
    gstin: '',
    pan: '',
    country: 'India',
    city: '',
    state: '',
    address: '',
    phone: '',
    email: '',
    quote_prefix: 'QF-2026-',
    currency: 'INR' as CurrencyCode,
    validity_days: 30,
    default_terms:
      '1. 50% advance payment upon quotation acceptance; 50% upon final milestone delivery.\n2. Quotation validity is 30 days from the date of issue.\n3. All applicable GST rates are charged as per Government of India norms.',
    bank_name: '',
    bank_account: '',
    bank_ifsc: '',
    logo_url: '' as string | null,
  });

  useEffect(() => {
    if (!business) return;
    setForm({
      business_name: business.name || '',
      gstin: business.gstin || '',
      pan: business.pan || '',
      country: business.country || 'India',
      city: business.city || '',
      state: business.state || '',
      address: business.address || '',
      phone: business.phone || '',
      email: business.email || user?.email || '',
      quote_prefix: business.quote_prefix || 'QF-2026-',
      currency: (business.currency as CurrencyCode) || 'INR',
      validity_days: business.validity_days || 30,
      default_terms:
        business.default_terms ||
        '1. 50% advance payment upon quotation acceptance; 50% upon final milestone delivery.',
      bank_name: business.bank_name || '',
      bank_account: business.bank_account || '',
      bank_ifsc: business.bank_ifsc || '',
      logo_url: business.logo_url || null,
    });
  }, [business, user?.email]);

  const handleLogoUpload = async (file?: File) => {
    if (!file || !user) return;
    setUploadingLogo(true);
    const { url, error } = await uploadBrandAsset(user.id, 'logos', file);
    setUploadingLogo(false);
    if (error) {
      toast.error(error);
    } else if (url) {
      setForm(f => ({ ...f, logo_url: url }));
      toast.success('Business logo uploaded!');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) {
      toast.error('Supabase credentials missing');
      return;
    }
    setSaving(true);
    const payload = {
      user_id: user.id,
      name: form.business_name.trim(),
      gstin: form.gstin.trim().toUpperCase(),
      pan: form.pan.trim().toUpperCase(),
      country: form.country,
      city: form.city.trim(),
      state: form.state.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      quote_prefix: form.quote_prefix.trim() || 'QF-2026-',
      currency: form.currency,
      validity_days: Number(form.validity_days) || 30,
      default_terms: form.default_terms,
      bank_name: form.bank_name.trim(),
      bank_account: form.bank_account.trim(),
      bank_ifsc: form.bank_ifsc.trim().toUpperCase(),
      logo_url: form.logo_url,
    };

    const { error } = business?.id
      ? await supabase.from('businesses').update(payload).eq('id', business.id)
      : await supabase.from('businesses').insert(payload);

    setSaving(false);

    if (error) {
      toast.error('Save failed: ' + error.message);
    } else {
      await refreshBusiness();
      toast.success('Business settings saved!');
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Business Settings</h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Configure organization tax details, default numbering prefixes, and bank account info for quotations.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-xl"
      >
        <section className="flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            Company &amp; Tax Registration
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <span className="form-label">Legal Business Name</span>
              <input
                type="text"
                value={form.business_name}
                onChange={e => setForm(f => ({ ...f, business_name: e.target.value }))}
                placeholder="Verve Digital Studio Pvt Ltd"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">GSTIN</span>
              <input
                type="text"
                value={form.gstin}
                onChange={e => setForm(f => ({ ...f, gstin: e.target.value }))}
                placeholder="29AABCV4829K1Z5"
                className="input-field font-mono text-mono-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">PAN</span>
              <input
                type="text"
                value={form.pan}
                onChange={e => setForm(f => ({ ...f, pan: e.target.value }))}
                placeholder="AABCV4829K"
                className="input-field font-mono text-mono-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">City</span>
              <input
                type="text"
                value={form.city}
                onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                placeholder="Bengaluru"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">State</span>
              <input
                type="text"
                value={form.state}
                onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
                placeholder="Karnataka"
                className="input-field"
              />
            </label>

            <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <span className="form-label">Registered Street Address</span>
              <input
                type="text"
                value={form.address}
                onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                placeholder="402, Indiranagar 100 Feet Road, HAL 2nd Stage"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Business Email</span>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="accounts@vervestudio.in"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Business Phone</span>
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                placeholder="+91 98450 22190"
                className="input-field"
              />
            </label>

            <div className="sm:col-span-2">
              <span className="form-label">Default Business Logo</span>
              <label className="mt-1 rounded-md border-2 border-dashed border-light-outline-variant bg-light-surface-container-low/50 p-4 flex items-center gap-4 cursor-pointer hover:border-brand-primary">
                {form.logo_url ? (
                  <img
                    src={form.logo_url}
                    alt="Default business logo"
                    className="w-12 h-12 rounded bg-white object-contain border border-light-outline-variant/60"
                  />
                ) : (
                  <span className="w-12 h-12 rounded bg-white border border-light-outline-variant/60 flex items-center justify-center text-light-primary">
                    <span className="material-symbols-outlined">add_photo_alternate</span>
                  </span>
                )}
                <div>
                  <p className="font-body text-label-md text-light-on-surface">
                    {uploadingLogo ? 'Uploading Logo…' : form.logo_url ? 'Change Logo' : 'Upload Company Logo'}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">PNG, JPG or SVG (max 2MB)</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={e => handleLogoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant/60">
          <h2 className="font-headline text-headline-sm text-light-on-surface">Quotation Defaults</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Prefix</span>
              <input
                type="text"
                value={form.quote_prefix}
                onChange={e => setForm(f => ({ ...f, quote_prefix: e.target.value }))}
                className="input-field font-mono text-mono-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Default Currency</span>
              <select
                value={form.currency}
                onChange={e => setForm(f => ({ ...f, currency: e.target.value as CurrencyCode }))}
                className="select-field"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Default Validity (Days)</span>
              <input
                type="number"
                min={1}
                value={form.validity_days}
                onChange={e => setForm(f => ({ ...f, validity_days: Number(e.target.value) }))}
                className="input-field tabular-nums"
              />
            </label>

            <label className="sm:col-span-3 flex flex-col gap-gutter-xs">
              <span className="form-label">Default Terms &amp; Conditions</span>
              <textarea
                rows={3}
                value={form.default_terms}
                onChange={e => setForm(f => ({ ...f, default_terms: e.target.value }))}
                className="input-field"
              />
            </label>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant/60">
          <h2 className="font-headline text-headline-sm text-light-on-surface">Bank Account Info</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Bank Name</span>
              <input
                type="text"
                value={form.bank_name}
                onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))}
                placeholder="HDFC Bank"
                className="input-field"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Account Number</span>
              <input
                type="text"
                value={form.bank_account}
                onChange={e => setForm(f => ({ ...f, bank_account: e.target.value }))}
                placeholder="50200012345678"
                className="input-field font-mono text-mono-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">IFSC Code</span>
              <input
                type="text"
                value={form.bank_ifsc}
                onChange={e => setForm(f => ({ ...f, bank_ifsc: e.target.value }))}
                placeholder="HDFC0001234"
                className="input-field font-mono text-mono-md"
              />
            </label>
          </div>
        </section>

        <footer className="pt-gutter-lg border-t border-light-outline-variant/60 flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6">
            {saving ? 'Saving…' : 'Save Business Settings'}
          </button>
        </footer>
      </form>
    </div>
  );
}
