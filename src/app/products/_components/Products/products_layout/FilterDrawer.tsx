'use client';
import React, { useState, useEffect } from 'react';
import { BsFilterLeft } from 'react-icons/bs';
import { IoClose } from 'react-icons/io5';
import SideBar from './SideBar';
import { useLanguage } from '@/context/LanguageContext';

const FilterDrawer: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { dict } = useLanguage();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
      >
        <BsFilterLeft size={20} />
        {dict.filter?.filterButton || 'Filter'}
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 left-0 z-50 h-full w-72 bg-white shadow-xl transform transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5">
          <h3 className="text-sm font-semibold text-gray-900">
            {dict.filter?.advancedFilter || 'Advanced Filter'}
          </h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <IoClose size={20} />
          </button>
        </div>
        <div className="overflow-y-auto h-[calc(100%-56px)] p-4">
          <SideBar />
        </div>
      </div>
    </>
  );
};

export default FilterDrawer;