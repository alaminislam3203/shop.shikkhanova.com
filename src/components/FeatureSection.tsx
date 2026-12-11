'use client';

import {
  FaAward,
  FaCertificate,
  FaGift,
  FaHandshake,
  FaTruckFast,
} from 'react-icons/fa6';
import { RiShieldCheckFill } from 'react-icons/ri';
import { useLanguage } from '@/context/LanguageContext';

const FeatureSection = () => {
  const { dict } = useLanguage();
  const f = dict?.featureSection;

  const items = [
    { id: 1, title: f?.onlineSupport, icon: <FaHandshake /> },
    { id: 2, title: f?.officialProducts, icon: <FaGift /> },
    { id: 3, title: f?.fastDelivery, icon: <FaTruckFast /> },
    { id: 4, title: f?.securePayment, icon: <RiShieldCheckFill /> },
    { id: 5, title: f?.genuineProducts, icon: <FaCertificate /> },
    { id: 6, title: f?.isoCertified, icon: <FaAward /> },
  ];

  return (
    <section className="mt-8 bg-white border-t border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-5 py-5 grid grid-cols-[repeat(auto-fit,_minmax(90px,_1fr))] sm:grid-cols-[repeat(auto-fit,_minmax(160px,_1fr))] gap-3">
        {items.map((item) => (
          <div key={item.id} className="flex flex-col items-center gap-1 text-center group">
            <span className="bg-brand-gradient text-white sm:text-4xl text-2xl sm:p-3 p-2 rounded-full shadow-brand transition-transform duration-200 group-hover:-translate-y-0.5">
              {item.icon}
            </span>
            <h3 className="sm:text-base text-sm font-semibold text-[#0F2C59]">{item.title}</h3>
          </div>
        ))}
      </div>
    </section>
  );
};

export default FeatureSection;

