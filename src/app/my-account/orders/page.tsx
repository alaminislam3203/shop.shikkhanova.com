'use client';

import { useAuth } from '../../../context/AuthContext';
import { useEffect, useState, useCallback, FormEvent } from 'react';
import axios from 'axios';
import { getApiUrl, getApiHeaders } from '../../../lib/api-config';
import { TbCurrencyTaka } from 'react-icons/tb';
import { FiClock, FiPackage, FiTruck } from 'react-icons/fi';
import { IoClose } from 'react-icons/io5';
import Link from 'next/link';
import ThemeLoader from '../../../components/shared/ThemeLoader';
import CopyButton from '../../../components/shared/CopyButton';
import toast from 'react-hot-toast';
import { useLanguage } from '@/context/LanguageContext';

interface OrderItem {
  id: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product: { id: number; name: string; image?: string; sku?: string };
}

interface Order {
  id: number;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  customerAddress?: string;
  createdAt: string;
  updatedAt?: string;
  processingStartedAt?: string | null;
  items: OrderItem[];
  shippingTrackingId?: string;
  shippingProvider?: string;
}

interface TrackingStatusHistoryEntry {
  id: number;
  orderId: number;
  previousStatus?: string | null;
  newStatus: string;
  comment?: string | null;
  createdAt: string;
}

interface TrackingOrderStatus {
  orderId: number;
  status: string;
  message?: string;
  trackingId?: string;
  shippingProvider?: string;
  statusHistory?: TrackingStatusHistoryEntry[];
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'delivered':
      return 'bg-gray-200 text-gray-800';
    case 'pending':
      return 'bg-gray-100 text-gray-700';
    case 'cancelled':
      return 'bg-gray-300 text-gray-800';
    case 'shipped':
      return 'bg-gray-200 text-gray-800';
    case 'paid':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getStatusMessage = (status: string, d?: any) => {
  const map: Record<string, string> = {
    pending: d?.statusPending || 'আপনার অর্ডার গ্রহণ করা হয়েছে এবং নিশ্চিতকরণের অপেক্ষায় আছে।',
    processing: d?.statusProcessing || 'আপনার অর্ডার শিপমেন্টের জন্য প্রস্তুত করা হচ্ছে।',
    paid: d?.statusPaid || 'পেমেন্ট সম্পন্ন। আপনার অর্ডার প্রসেস করা হচ্ছে।',
    shipped: d?.statusShipped || 'আপনার অর্ডার শিপ করা হয়েছে এবং পথে রয়েছে।',
    delivered: d?.statusDelivered || 'আপনার অর্ডার সফলভাবে ডেলিভারি হয়েছে।',
    cancelled: d?.statusCancelled || 'এই অর্ডারটি বাতিল করা হয়েছে।',
    refunded: d?.statusRefunded || 'এই অর্ডারটি রিফান্ড করা হয়েছে।',
  };
  return (
    map[status.toLowerCase()] ?? (d?.statusDefault || 'আপনার অর্ডারের স্ট্যাটাস আপডেট করা হচ্ছে।')
  );
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const Orders = () => {
  const { userSession } = useAuth();
  const { dict } = useLanguage();
  const d = dict.ordersPage;
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(
    null,
  );
  const [trackingId, setTrackingId] = useState('');
  const [trackingResult, setTrackingResult] =
    useState<TrackingOrderStatus | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [trackingExpandedOrderId, setTrackingExpandedOrderId] = useState<
    number | null
  >(null);
  const [trackingDataByOrderId, setTrackingDataByOrderId] = useState<
    Record<number, TrackingOrderStatus>
  >({});
  const [trackingLoadingOrderId, setTrackingLoadingOrderId] = useState<
    number | null
  >(null);
  const [cancelModalOrderId, setCancelModalOrderId] = useState<number | null>(
    null,
  );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const response = await axios.get(getApiUrl('/orders/my-orders'), {
        headers: getApiHeaders(userSession?.accessToken),
      });
      setOrders(response.data.data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  }, [userSession?.accessToken]);

  useEffect(() => {
    if (userSession?.accessToken) fetchOrders();
  }, [userSession, fetchOrders]);

  const getProcessingCancelRemainingMs = (order: Order): number | null => {
    if (order.status.toLowerCase() !== 'processing') return null;
    const startStr = order.processingStartedAt || order.updatedAt;
    if (!startStr) return null;
    const deadline = new Date(startStr).getTime() + 60 * 60 * 1000;
    return Math.max(0, deadline - nowTick);
  };

  const formatRemainingCountdown = (ms: number): string => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isOrderCancellable = (order: Order): boolean => {
    const st = order.status.toLowerCase();
    if (
      st === 'cancelled' ||
      st === 'delivered' ||
      st === 'shipped' ||
      st === 'refunded'
    ) {
      return false;
    }
    if (st === 'processing') {
      const remaining = getProcessingCancelRemainingMs(order);
      return remaining !== null && remaining > 0;
    }
    const hoursDiff =
      (nowTick - new Date(order.createdAt).getTime()) / (1000 * 60 * 60);
    return hoursDiff <= 24;
  };

  const handleConfirmCancelOrder = async () => {
    const orderId = cancelModalOrderId;
    if (!orderId) return;
    try {
      setCancellingOrderId(orderId);
      setCancelModalOrderId(null);
      await axios.patch(
        getApiUrl(`/orders/${orderId}/cancel`),
        {},
        {
          headers: getApiHeaders(userSession?.accessToken),
        },
      );
      toast.success(d?.cancelledSuccess || 'অর্ডার সফলভাবে বাতিল হয়েছে!');
      fetchOrders();
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { message?: string; error?: string } };
      };
      toast.error(
        axiosError.response?.data?.message || d?.cancelFailed || 'অর্ডার বাতিল করা যায়নি।',
      );
    } finally {
      setCancellingOrderId(null);
    }
  };

  const fetchTrackingByOrder = useCallback(async (order: Order) => {
    const id = order.shippingTrackingId?.trim();
    if (!id) return;
    try {
      setTrackingLoadingOrderId(order.id);
      const response = await axios.get(
        getApiUrl(`/orders/track/${encodeURIComponent(id)}`),
      );
      const apiData = response.data?.data;
      if (apiData) {
        const result: TrackingOrderStatus = {
          orderId: apiData.orderId,
          status: apiData.status,
          message: apiData.message,
          trackingId: apiData.trackingId,
          shippingProvider: apiData.shippingProvider,
          statusHistory: apiData.statusHistory ?? [],
        };
        setTrackingDataByOrderId(prev => ({ ...prev, [order.id]: result }));
        setTrackingExpandedOrderId(order.id);
      }
    } catch (error) {
      setTrackingDataByOrderId(prev => ({
        ...prev,
        [order.id]: {
          orderId: order.id,
          status: 'error',
          message: d?.trackingLoadFailed || 'ট্র্যাকিং ডেটা লোড করা যায়নি।',
        },
      }));
      setTrackingExpandedOrderId(order.id);
    } finally {
      setTrackingLoadingOrderId(null);
    }
  }, [d]);

  const handleTrackOrder = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedId = trackingId.trim();
    if (!trimmedId) return;
    try {
      setTrackingLoading(true);
      setTrackingError(null);
      setTrackingResult(null);
      const response = await axios.get(
        getApiUrl(`/orders/track/${encodeURIComponent(trimmedId)}`),
      );
      const apiData = response.data?.data;
      if (apiData) {
        setTrackingResult({
          orderId: apiData.orderId,
          status: apiData.status,
          message: apiData.message,
          trackingId: apiData.trackingId,
          shippingProvider: apiData.shippingProvider,
          statusHistory: apiData.statusHistory ?? [],
        });
      } else {
        setTrackingError(d?.orderNotFound || 'অর্ডার খুঁজে পাওয়া যায়নি।');
      }
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { message?: string } };
      };
      setTrackingError(
        axiosError.response?.data?.message || d?.orderNotFound || 'অর্ডার খুঁজে পাওয়া যায়নি।',
      );
    } finally {
      setTrackingLoading(false);
    }
  };

  if (loading)
    return (
      <ThemeLoader message={d?.loadingMessage || "আপনার সাম্প্রতিক অর্ডারগুলো লোড হচ্ছে, একটু অপেক্ষা করুন।"} />
    );

  if (orders.length === 0) {
    return (
      <div className="w-full flex flex-col gap-5">
        <div className="rounded-2xl bg-black text-white shadow-md px-4 py-4 sm:px-5 sm:py-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-white/80">
              {d?.myAccount || 'আমার অ্যাকাউন্ট'}
            </p>
            <h2 className="text-xl md:text-2xl font-semibold">{d?.myOrders || 'আমার অর্ডার'}</h2>
            <p className="text-xs sm:text-sm text-white/90">
              {d?.noOrdersYet || 'আপনি এখনও কোনো অর্ডার করেননি।'}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center min-h-[220px]">
          <div className="max-w-md w-full text-center space-y-4 rounded-2xl border border-dashed border-gray-300 bg-white/70 px-6 py-8">
            <p className="text-sm font-semibold text-gray-900">
              {d?.noOrdersFound || 'বর্তমানে কোনো অর্ডার পাওয়া যায়নি'}
            </p>
            <Link
              href="/products"
              className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90"
            >
              {d?.goToShop || 'শপে যান'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full flex flex-col gap-5">
        <div className="rounded-2xl bg-black text-white shadow-md px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-white/80">
                {d?.myAccount || 'আমার অ্যাকাউন্ট'}
              </p>
              <h2 className="text-xl md:text-2xl font-semibold">{d?.myOrders || 'আমার অর্ডার'}</h2>
              <p className="text-xs sm:text-sm text-white/90 max-w-md">
                {d?.viewAllOrders || 'আপনার সব অর্ডারের স্ট্যাটাস, পেমেন্ট এবং পণ্য তালিকা দেখুন।'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
              <div className="rounded-xl bg-white/10 px-3 py-2 flex items-center gap-2">
                <FiPackage className="text-white/90" />
                <span className="text-[11px] font-medium">
                  {d?.totalOrders || 'মোট অর্ডার'} {orders.length}
                </span>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-2 flex items-center gap-2">
                <FiTruck className="text-white/90" />
                <span className="text-[11px] font-medium">{d?.trackOrder || 'ট্র্যাক করুন'}</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleTrackOrder}
            className="mt-4 grid grid-cols-1 sm:grid-cols-[minmax(0,_2fr)_auto] gap-2 items-center"
          >
            <input
              type="text"
              value={trackingId}
              onChange={e => setTrackingId(e.target.value)}
              placeholder={d?.trackingPlaceholder || 'ট্র্যাকিং আইডি লিখুন'}
              className="w-full rounded-full border border-gray-300 bg-white/90 px-4 py-2 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={trackingLoading || !trackingId.trim()}
              className="inline-flex items-center justify-center rounded-full bg-white/90 px-4 py-2 text-xs sm:text-sm font-semibold text-black hover:bg-white disabled:opacity-60 transition-colors"
            >
              {trackingLoading ? (d?.tracking || 'ট্র্যাক করা হচ্ছে...') : (d?.trackOrderBtn || 'অর্ডার ট্র্যাক করুন')}
            </button>
          </form>

          {trackingError && (
            <p className="mt-2 text-[11px] sm:text-xs text-white/90">
              {trackingError}
            </p>
          )}

          {trackingResult && (
            <div className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-[11px] sm:text-xs space-y-1">
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-white/80">Tracking ID:</span>
                <span className="font-semibold">
                  {trackingResult.trackingId || trackingId}
                </span>
                <CopyButton
                  text={trackingResult.trackingId || trackingId || ''}
                  className="!bg-white/20 !border-gray-200/50 !text-white/90"
                  size={12}
                />
              </p>
              <p>
                <span className="text-white/80">Status:</span>{' '}
                <span className="font-semibold">
                  {trackingResult.status?.toUpperCase()}
                </span>
              </p>
              {trackingResult.message && (
                <p className="text-white/90">{trackingResult.message}</p>
              )}
              {trackingResult.shippingProvider && (
                <p>
                  <span className="text-white/80">Provider:</span>{' '}
                  <span className="font-semibold">
                    {trackingResult.shippingProvider}
                  </span>
                </p>
              )}
              <p>
                <span className="text-white/80">Order ID:</span>{' '}
                <span className="font-semibold">#{trackingResult.orderId}</span>
              </p>
              {trackingResult.statusHistory &&
                trackingResult.statusHistory.length > 0 && (
                  <div className="mt-2 border-t border-gray-200/30 pt-2">
                    <p className="text-[10px] font-semibold text-white/90 mb-1">
                      {d?.statusHistory || 'স্ট্যাটাস হিস্টোরি'}
                    </p>
                    <ul className="space-y-1">
                      {trackingResult.statusHistory.map((entry, index) => (
                        <li key={entry.id ?? index} className="flex flex-col">
                          <span className="font-medium">
                            {formatDate(entry.createdAt)} —{' '}
                            {entry.newStatus.toUpperCase()}
                          </span>
                          <span className="text-white/80">
                            {entry.comment || getStatusMessage(entry.newStatus, d)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {orders.map(order => (
            <div
              key={order.id}
              className="bg-white/95 p-4 sm:p-5 rounded-2xl shadow-sm border border-gray-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold tracking-wide text-gray-500">
                    {d?.orderId || 'অর্ডার আইডি'} #{order.id}
                  </p>
                  <p className="text-sm text-gray-700">
                    {d?.date || 'তারিখ'}: {formatDate(order.createdAt)}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}
                >
                  {order.status.toUpperCase()}
                </span>
              </div>

              <div className="border-t border-gray-100 pt-4 mb-4">
                <div className="flex flex-col gap-3">
                  {order.items.map((item, index) => (
                    <div
                      key={item.id ?? index}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900">
                          {item.product.name}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-600">
                          {d?.quantity || 'পরিমাণ'}: {item.quantity} ×{' '}
                          <span className="inline-flex items-center">
                            <TbCurrencyTaka size={12} />
                            {item.unitPrice}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center text-primary font-semibold">
                        <TbCurrencyTaka size={18} />
                        <span>{item.totalPrice}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {d?.payment || 'পেমেন্ট'}: {order.paymentMethod}
                    </p>
                    {order.customerAddress && (
                      <p className="text-xs sm:text-sm text-gray-600">
                        {d?.address || 'ঠিকানা'}: {order.customerAddress}
                      </p>
                    )}
                  </div>
                  <div className="inline-flex items-center rounded-full bg-gray-100 px-4 py-2 text-primary text-base sm:text-lg font-semibold">
                    <TbCurrencyTaka size={24} />
                    <span>{order.totalAmount}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {order.shippingTrackingId && (
                    <>
                      <button
                        type="button"
                        onClick={() => fetchTrackingByOrder(order)}
                        disabled={trackingLoadingOrderId === order.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-gray-100 px-3 py-1.5 text-xs sm:text-sm font-medium text-black hover:bg-gray-200 disabled:opacity-60 transition-colors"
                      >
                        <FiTruck size={14} />
                        {trackingLoadingOrderId === order.id
                          ? (d?.loadingBtn || 'লোড হচ্ছে...')
                          : (d?.trackBtn || 'ট্র্যাক করুন')}
                      </button>
                      <CopyButton
                        text={order.shippingTrackingId}
                        size={12}
                        className="!px-2.5 !py-1"
                      />
                    </>
                  )}
                  {isOrderCancellable(order) && (() => {
                    const procRemaining = getProcessingCancelRemainingMs(order);
                    return (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setCancelModalOrderId(order.id)}
                          disabled={cancellingOrderId === order.id}
                          className="px-4 py-2 rounded-full bg-black text-white text-xs sm:text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {cancellingOrderId === order.id
                            ? (d?.cancelling || 'বাতিল করা হচ্ছে...')
                            : (d?.cancelOrder || 'অর্ডার বাতিল করুন')}
                        </button>
                        {procRemaining !== null && procRemaining > 0 && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800 font-mono">
                            <FiClock size={13} className="shrink-0" />
                            <span>{formatRemainingCountdown(procRemaining)}</span>
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {trackingExpandedOrderId === order.id &&
                  trackingDataByOrderId[order.id] && (
                    <div className="mt-4 rounded-xl border border-gray-200 bg-emerald-50/30 p-4 space-y-2">
                      <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-800">
                        {d?.trackingStatus || 'ট্র্যাকিং স্ট্যাটাস'} —{' '}
                        <span className="font-mono">
                          {trackingDataByOrderId[order.id].trackingId ||
                            order.shippingTrackingId}
                        </span>
                        <CopyButton
                          text={
                            trackingDataByOrderId[order.id].trackingId ||
                            order.shippingTrackingId ||
                            ''
                          }
                          size={12}
                        />
                      </p>
                      <p>
                        <span className="text-xs text-gray-600">
                          {d?.status || 'স্ট্যাটাস'}:
                        </span>{' '}
                        <span
                          className={`text-sm font-semibold ${getStatusColor(trackingDataByOrderId[order.id].status)}`}
                        >
                          {trackingDataByOrderId[
                            order.id
                          ].status?.toUpperCase()}
                        </span>
                      </p>
                      {trackingDataByOrderId[order.id].message && (
                        <p className="text-xs text-gray-700">
                          {trackingDataByOrderId[order.id].message}
                        </p>
                      )}
                      {trackingDataByOrderId[order.id].shippingProvider && (
                        <p className="text-xs text-gray-600">
                          {d?.provider || 'প্রোভাইডার'}:{' '}
                          {trackingDataByOrderId[order.id].shippingProvider}
                        </p>
                      )}
                      {trackingDataByOrderId[order.id].statusHistory &&
                        trackingDataByOrderId[order.id].statusHistory!.length >
                          0 && (
                          <div className="mt-3 border-t border-gray-200 pt-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-black mb-2">
                              {d?.statusHistory || 'স্ট্যাটাস হিস্টোরি'}
                            </p>
                            <ul className="space-y-1.5">
                              {trackingDataByOrderId[
                                order.id
                              ].statusHistory!.map((entry, index) => (
                                <li
                                  key={entry.id ?? index}
                                  className="flex flex-col text-xs"
                                >
                                  <span className="font-medium text-gray-800">
                                    {formatDate(entry.createdAt)} —{' '}
                                    {entry.newStatus.toUpperCase()}
                                  </span>
                                  <span className="text-gray-600">
                                    {entry.comment ||
                                      getStatusMessage(entry.newStatus, d)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </div>
                  )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cancel Modal - Tailwind */}
      {cancelModalOrderId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-semibold text-gray-900">
                {d?.cancelModalTitle || 'অর্ডার বাতিল'}
              </h3>
              <button
                type="button"
                onClick={() => setCancelModalOrderId(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <IoClose size={20} />
              </button>
            </div>
            <p className="text-[13px] text-gray-500 mb-6">
              {d?.cancelModalDesc || 'আপনি কি নিশ্চিত যে এই অর্ডারটি বাতিল করতে চান?'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelModalOrderId(null)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-[13px] font-medium text-gray-600 hover:border-gray-300 transition-colors"
              >
                {d?.cancelModalNo || 'না, রাখুন'}
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelOrder}
                disabled={cancellingOrderId === cancelModalOrderId}
                className="rounded-lg bg-red-500 px-4 py-2 text-[13px] font-medium text-white hover:bg-red-600 disabled:opacity-60 transition-colors"
              >
                {d?.cancelModalYes || 'হ্যাঁ, বাতিল করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Orders;

