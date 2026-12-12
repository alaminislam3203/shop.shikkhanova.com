import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  Tag,
  Sparkles,
  ExternalLink,
  Check,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '@/admin/config/api';
import { getTokens } from '@/admin/hooks/useToken';
import { getSuperadminTokens } from '@/admin/features/superadminAuth/superadminAuthSlice';
import { decodeJWT } from '@/admin/utils/jwt-decoder';
import useImageUpload from '@/admin/hooks/useImageUpload';

const COLOR_PRESETS = [
  { label: 'Navy (#0F2C59)', value: '#0F2C59' },
  { label: 'Crimson (#C8102E)', value: '#C8102E' },
  { label: 'Royal Blue (#0d6efd)', value: '#0d6efd' },
  { label: 'Amber (#b45309)', value: '#b45309' },
  { label: 'Emerald (#059669)', value: '#059669' },
];

const DEFAULT_DEMO_OFFERS = [
  {
    title: 'বই হাতে পেয়ে টাকা পেমেন্ট!',
    subtitle: 'সারা দেশে ক্যাশ অন ডেলিভারি সুবিধা',
    buttonText: 'অর্ডার করুন',
    buttonLink: '/products',
    bgColor: '#0d6efd',
    order: 1,
    placement: 'offer_card',
    isActive: true,
    imageUrl: '',
  },
  {
    title: 'সারাদেশে সর্বনিম্ন ডেলিভারি চার্জ',
    subtitle: 'দ্রুত ও নিরাপদ হোম ডেলিভারি',
    buttonText: 'বিস্তারিত',
    buttonLink: '/offer',
    bgColor: '#C8102E',
    order: 2,
    placement: 'offer_card',
    isActive: true,
    imageUrl: '',
  },
  {
    title: '১৪৯৯৳+ অর্ডারে ফ্রি হোম ডেলিভারি',
    subtitle: 'সীমিত সময়ের বিশেষ অফার',
    buttonText: 'শপিং করুন',
    buttonLink: '/products',
    bgColor: '#b45309',
    order: 3,
    placement: 'offer_card',
    isActive: true,
    imageUrl: '',
  },
  {
    title: 'বইয়ের যেকোনো ত্রুটিতে রিটার্নের সুবিধা',
    subtitle: '৭ দিনের সহজ রিপ্লেসমেন্ট গ্যারান্টি',
    buttonText: 'পলিসি দেখুন',
    buttonLink: '/refund-and-return-policy',
    bgColor: '#0F2C59',
    order: 4,
    placement: 'offer_card',
    isActive: true,
    imageUrl: '',
  },
  {
    title: 'প্রতি অর্ডারে থাকছে নিশ্চিত উপহার!',
    subtitle: 'বুকমার্ক ও স্টিকার ফ্রি',
    buttonText: 'অফার দেখুন',
    buttonLink: '/offer',
    bgColor: '#059669',
    order: 5,
    placement: 'offer_card',
    isActive: true,
    imageUrl: '',
  },
];

const EMPTY_FORM = {
  title: '',
  subtitle: '',
  imageUrl: '',
  buttonText: '',
  buttonLink: '/offer',
  bgColor: '#0F2C59',
  order: 0,
  isActive: true,
};

export default function BannersOffersPage() {
  const auth = useSelector(state => state?.auth);
  const superadminAuth = useSelector(state => state?.superadminAuth);
  const { uploadImage, isUploading } = useImageUpload();

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const formRef = useRef(null);

  const getAuthHeaders = useCallback(() => {
    const { accessToken: userToken } = getTokens();
    const { accessToken: superToken } = getSuperadminTokens();
    const token =
      auth?.accessToken ||
      userToken ||
      superadminAuth?.accessToken ||
      superToken ||
      '';
    let companyId = auth?.user?.companyId || 'COMP-000001';
    if (token) {
      try {
        const { payload } = decodeJWT(token);
        if (payload?.companyId) companyId = payload.companyId;
      } catch {}
    }
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'x-company-id': companyId,
    };
  }, [auth, superadminAuth]);

  const fetchOffers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/banners?placement=offer_card`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      setOffers(Array.isArray(json?.data) ? json.data : []);
    } catch (err) {
      console.error('Failed to fetch offers:', err);
      toast.error('অফারগুলো লোড করা যায়নি');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const handleImageFile = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImage(file);
    if (url) {
      setForm(prev => ({ ...prev, imageUrl: url }));
      toast.success('ছবি আপলোড সম্পন্ন');
    }
  };

  const handleSave = async e => {
    e.preventDefault();
    if (!form.imageUrl.trim() && !form.title.trim()) {
      toast.error('অনুগ্রহ করে একটি পোস্টার ছবি আপলোড করুন অথবা শিরোনাম লিখুন');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        ...form,
        title: form.title.trim() || undefined,
        subtitle: form.subtitle.trim() || undefined,
        buttonText: form.buttonText.trim() || undefined,
        imageUrl: form.imageUrl.trim(),
        order: Number(form.order) || 0,
        placement: 'offer_card',
      };
      const url = editingId
        ? `${API_BASE_URL}/banners/${editingId}`
        : `${API_BASE_URL}/banners`;
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Save failed');
      toast.success(editingId ? 'অফার আপডেট হয়েছে' : 'নতুন অফার যোগ হয়েছে');
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      fetchOffers();
    } catch (err) {
      console.error(err);
      toast.error('অফার সেভ করা যায়নি');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async id => {
    if (!window.confirm('এই অফারটি ডিলিট করতে চান?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/banners/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('অফার ডিলিট হয়েছে');
      fetchOffers();
    } catch {
      toast.error('ডিলিট করা যায়নি');
    }
  };

  const handleToggleActive = async offer => {
    try {
      const res = await fetch(`${API_BASE_URL}/banners/${offer.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ isActive: !offer.isActive }),
      });
      if (!res.ok) throw new Error('Update failed');
      toast.success(offer.isActive ? 'অফার বন্ধ করা হয়েছে' : 'অফার চালু করা হয়েছে');
      fetchOffers();
    } catch {
      toast.error('স্ট্যাটাস পরিবর্তন করা যায়নি');
    }
  };

  const handleSeedDefaults = async () => {
    try {
      setSaving(true);
      for (const item of DEFAULT_DEMO_OFFERS) {
        await fetch(`${API_BASE_URL}/banners`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(item),
        });
      }
      toast.success('৫টি ডেমো অফার কার্ড যোগ করা হয়েছে!');
      fetchOffers();
    } catch {
      toast.error('ডেমো অফার যোগ করা যায়নি');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = offer => {
    setEditingId(offer.id);
    setForm({
      title: offer.title || '',
      subtitle: offer.subtitle || '',
      imageUrl: offer.imageUrl || '',
      buttonText: offer.buttonText || 'অর্ডার করুন',
      buttonLink: offer.buttonLink || '/offer',
      bgColor: offer.bgColor || '#0F2C59',
      order: offer.order ?? 0,
      isActive: offer.isActive !== false,
    });
    setShowForm(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="p-6 lg:p-8 bg-slate-50 dark:bg-[#0b0f14] min-h-screen space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b121e] dark:text-white">
            অফার কার্ড ও প্রোমো ব্যানার (Banners &amp; Offers)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            হোমপেজের ট্রেন্ডিং পণ্যের নিচের অফার কার্ড এবং /offer পেজ এখান থেকে ম্যানেজ করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/promocodes"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
          >
            <Tag className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>প্রোমোকোড ম্যানেজ করুন</span>
          </Link>

          <a
            href="/offer"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0F2C59] dark:text-blue-400 hover:bg-slate-100"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>/offer পেজ দেখুন</span>
          </a>

          {offers.length === 0 && !loading && (
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>ডেমো অফার যোগ করুন</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2C59] hover:bg-[#C8102E] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন অফার যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* Create/Edit Modal / Panel */}
      {showForm && (
        <form
          ref={formRef}
          onSubmit={handleSave}
          className="scroll-mt-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editingId ? 'অফার এডিট করুন' : 'নতুন অফার কার্ড তৈরি করুন'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                পোস্টার ছবি আপলোড / URL (শুধু ছবি দিলেই হবে • প্রস্তাবিত রেশিও 9:16, যেমন 300×533)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={e => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="ছবির লিংক দিন অথবা ডানের বাটন থেকে আপলোড করুন..."
                  className="flex-1 min-w-[220px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
                <label className="px-4 py-2 rounded-xl bg-[#0F2C59] hover:bg-[#C8102E] text-white text-xs font-bold cursor-pointer transition-colors">
                  {isUploading ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করুন'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageFile}
                    disabled={isUploading}
                  />
                </label>
                {form.imageUrl && (
                  <img
                    src={form.imageUrl}
                    alt="Preview"
                    className="h-16 aspect-[9/16] object-cover rounded-lg border border-slate-200"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                লিংক URL (ক্লিক করলে কোথায় যাবে)
              </label>
              <input
                type="text"
                value={form.buttonLink}
                onChange={e => setForm({ ...form, buttonLink: e.target.value })}
                placeholder="/products বা /offer"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                ক্রম (Order)
              </label>
              <input
                type="number"
                value={form.order}
                onChange={e => setForm({ ...form, order: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-5">
              <input
                id="offer-active"
                type="checkbox"
                checked={form.isActive}
                onChange={e => setForm({ ...form, isActive: e.target.checked })}
                className="w-4 h-4 accent-blue-600"
              />
              <label
                htmlFor="offer-active"
                className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                সক্রিয় রাখুন (Active)
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                শিরোনাম (ঐচ্ছিক - শুধু ছবি দিলে খালি রাখুন)
              </label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="ঐচ্ছিক শিরোনাম"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                সাবটাইটেল (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={e => setForm({ ...form, subtitle: e.target.value })}
                placeholder="ঐচ্ছিক সাবটাইটেল"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                বাটন টেক্সট (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={form.buttonText}
                onChange={e => setForm({ ...form, buttonText: e.target.value })}
                placeholder="ঐচ্ছিক বাটন টেক্সট"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                কার্ডের ব্যাকগ্রাউন্ড কালার (ঐচ্ছিক — শুধু ছবি না দিলে ব্যবহার হবে)
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {COLOR_PRESETS.map(c => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setForm({ ...form, bgColor: c.value })}
                    title={c.label}
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer transition ${
                      form.bgColor === c.value
                        ? 'border-slate-900 dark:border-white scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.value }}
                  >
                    {form.bgColor === c.value && (
                      <Check className="w-4 h-4 text-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving || isUploading}
              className="px-5 py-2 rounded-xl bg-[#0F2C59] hover:bg-[#C8102E] text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              {saving ? 'সেভ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'সেভ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* Offer Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div
              key={i}
              className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : offers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            এখনো কোনো অফার কার্ড যোগ করা হয়নি
          </p>
          <p className="text-xs text-slate-500">
            উপরের &ldquo;নতুন অফার যোগ করুন&rdquo; বা &ldquo;ডেমো অফার যোগ করুন&rdquo; বাটনে ক্লিক করুন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {offers.map(offer => {
            const hasImage = Boolean(offer.imageUrl && offer.imageUrl.trim());
            return (
              <div
                key={offer.id}
                className="rounded-2xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-slate-900"
              >
                <div
                  className="text-white aspect-[9/16] flex flex-col justify-between relative overflow-hidden"
                  style={{ backgroundColor: offer.bgColor || '#0F2C59' }}
                >
                  {hasImage && (
                    <img
                      src={offer.imageUrl}
                      alt={offer.title || 'Offer'}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 relative z-10 p-3">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/50 text-white">
                      #{offer.order ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(offer)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer ${
                        offer.isActive
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-900/70 text-white'
                      }`}
                    >
                      {offer.isActive ? 'Active' : 'Hidden'}
                    </button>
                  </div>

                  {!hasImage && (
                    <div className="relative z-10 space-y-1.5 my-auto p-5 text-center">
                      <h3 className="text-base font-black leading-snug text-amber-300">
                        {offer.title}
                      </h3>
                      {offer.subtitle && (
                        <p className="text-xs text-white/90 leading-relaxed">
                          {offer.subtitle}
                        </p>
                      )}
                    </div>
                  )}
                </div>

              <div className="p-3 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                <span className="text-[11px] font-semibold text-slate-500 truncate">
                  {offer.buttonLink || '/offer'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(offer)}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 text-slate-700 dark:text-slate-200 hover:text-blue-600 cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(offer.id)}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-red-50 text-slate-700 dark:text-slate-200 hover:text-red-600 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
