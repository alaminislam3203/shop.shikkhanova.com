'use client';

import { IoCartOutline, IoChevronDown } from 'react-icons/io5';
import { useLanguage } from '@/context/LanguageContext';
import BdLocationSelector from '@/components/BdLocationSelector';
import { isDhakaDistrict, type BdLocationValue } from '@/lib/bd-locations';

interface CartItemVariant {
  itemId: number | string;
  productName: string;
  attributes: Record<string, string>; // { Color: "Red", Size: "XL" }
}

interface CustomerInfoProps {
  name: string;
  setName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  division?: string;
  district?: string;
  setDistrict?: (v: string) => void;
  upazila?: string;
  thana?: string;
  postcode?: string;
  dhakaArea?: string;
  onLocationChange?: (loc: BdLocationValue) => void;
  deliveryType?: 'inside' | 'outside';
  setDeliveryType?: (v: 'inside' | 'outside') => void;
  paymentMethod?: 'cod' | 'prepaid';
  setPaymentMethod?: (v: 'cod' | 'prepaid') => void;
  cartItemVariants?: CartItemVariant[];
  onSubmit: () => void;
  submitting?: boolean;
}

const CustomerInfo = ({
  name,
  setName,
  email,
  setEmail,
  phone,
  setPhone,
  address,
  setAddress,
  division,
  district,
  setDistrict,
  upazila,
  thana,
  postcode,
  dhakaArea,
  onLocationChange,
  deliveryType,
  setDeliveryType,
  paymentMethod,
  setPaymentMethod,
  cartItemVariants,
  onSubmit,
  submitting,
}: CustomerInfoProps) => {
  const { dict, lang } = useLanguage();
  const d = dict?.customerInfo;

  return (
    <section>
      <form
        className="flex flex-col gap-4"
        onSubmit={e => {
          e.preventDefault();
          onSubmit();
        }}
      >
        {/* customer info start */}
        <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <h1 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-2">
            {d?.title || 'কাস্টমার তথ্য'}
          </h1>
          <div className="flex flex-col gap-3">
            <div className="grid min-[550px]:grid-cols-2 grid-cols-1 gap-3">
              <input
                className="border border-gray-200 outline-none rounded-lg py-2.5 px-3 text-sm focus:border-black placeholder:text-gray-400 bg-gray-50/30 focus:bg-white transition-all"
                type="email"
                placeholder={d?.emailPlaceholder || 'ইমেইল (optional)'}
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
              <input
                className="border border-gray-200 outline-none rounded-lg py-2.5 px-3 text-sm focus:border-black placeholder:text-gray-400 bg-gray-50/30 focus:bg-white transition-all"
                type="text"
                placeholder={d?.namePlaceholder || 'সম্পূর্ণ নাম *'}
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
            <BdLocationSelector
              divisionValue={division}
              districtValue={district}
              upazilaValue={upazila}
              thanaValue={thana}
              postcodeValue={postcode}
              dhakaAreaValue={dhakaArea}
              onDistrictChange={distName => {
                setDistrict?.(distName);
                if (distName) {
                  setDeliveryType?.(isDhakaDistrict(distName) ? 'inside' : 'outside');
                }
              }}
              onLocationChange={onLocationChange}
              lang={lang === 'en' ? 'en' : 'bn'}
              requiredDistrict
            />
            <div className="grid min-[550px]:grid-cols-2 grid-cols-1 gap-3">
              <input
                className="border border-gray-200 outline-none rounded-lg py-2.5 px-3 text-sm focus:border-black placeholder:text-gray-400 bg-gray-50/30 focus:bg-white transition-all"
                type="text"
                placeholder={d?.addressPlaceholder || 'সম্পূর্ণ ঠিকানা *'}
                value={address}
                onChange={e => setAddress(e.target.value)}
                required
              />
              <input
                className="border border-gray-200 outline-none rounded-lg py-2.5 px-3 text-sm focus:border-black placeholder:text-gray-400 bg-gray-50/30 focus:bg-white transition-all"
                type="text"
                placeholder={d?.phonePlaceholder || 'ফোন নম্বর *'}
                value={phone}
                onChange={e => setPhone(e.target.value)}
                required
              />
            </div>

            {/* Selected variants (read-only) — dynamic per cart item, no fixed size field */}
            {cartItemVariants && cartItemVariants.length > 0 && (
              <div className="flex flex-col gap-2 rounded-lg border border-gray-100 bg-gray-50/50 p-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  {d?.selectedVariants || 'নির্বাচিত ভ্যারিয়েন্ট'}
                </p>
                {cartItemVariants.map(item => {
                  const attrEntries = Object.entries(item.attributes || {});
                  if (attrEntries.length === 0) return null;
                  return (
                    <div
                      key={item.itemId}
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-700"
                    >
                      <span className="font-medium text-gray-900 line-clamp-1 max-w-[45%]">
                        {item.productName}:
                      </span>
                      {attrEntries.map(([attrName, value]) => (
                        <span
                          key={attrName}
                          className="inline-flex items-center gap-1 rounded-full bg-white border border-gray-200 px-2 py-0.5"
                        >
                          <span className="text-gray-400">{attrName}:</span>
                          <span className="font-medium">{value}</span>
                        </span>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        {/* customer info end  */}

        {/* delivery type & payment method */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-2">
              {d?.deliveryType || 'ডেলিভারি টাইপ'}
            </h2>
            <div className="flex flex-col gap-2">
              <label
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${deliveryType === 'inside' ? 'border-primary bg-primary/5' : 'border-gray-100 hover:border-gray-200'}`}
              >
                <input
                  type="radio"
                  name="deliveryType"
                  value="inside"
                  checked={deliveryType === 'inside'}
                  onChange={() => setDeliveryType?.('inside')}
                  className="accent-primary w-4 h-4"
                />
                <span className="text-sm font-medium">{d?.insideDhaka || 'ঢাকার ভিতরে (60৳)'}</span>
              </label>
              <label
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${deliveryType === 'outside' ? 'border-primary bg-primary/5' : 'border-gray-100 hover:border-gray-200'}`}
              >
                <input
                  type="radio"
                  name="deliveryType"
                  value="outside"
                  checked={deliveryType === 'outside'}
                  onChange={() => setDeliveryType?.('outside')}
                  className="accent-primary w-4 h-4"
                />
                <span className="text-sm font-medium">{d?.outsideDhaka || 'ঢাকার বাইরে (120৳)'}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-2">
              {d?.paymentMethod || 'পেমেন্ট পদ্ধতি'}
            </h2>
            <div className="flex flex-col gap-2">
              <label
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-gray-100 hover:border-gray-200'}`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod?.('cod')}
                  className="accent-primary w-4 h-4"
                />
                <span className="text-sm font-medium">{d?.cashOnDelivery || 'ক্যাশ অন ডেলিভারি'}</span>
              </label>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-black hover:bg-gray-900 transition-all text-white text-sm font-bold rounded-lg py-3.5 flex items-center justify-center gap-2 disabled:opacity-70 shadow-md shadow-black/10 hover:shadow-lg hover:-translate-y-0.5 mt-2"
        >
          <IoCartOutline size={18} />
          {submitting ? (d?.ordering || 'অর্ডার হচ্ছে...') : (d?.confirmOrder || 'অর্ডার কনফার্ম করুন')}
        </button>
      </form>
    </section>
  );
};

export default CustomerInfo;

