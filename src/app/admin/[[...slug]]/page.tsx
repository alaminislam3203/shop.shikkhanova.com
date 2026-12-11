'use client';

import dynamic from 'next/dynamic';

const AdminApp = dynamic(() => import('@/admin/AdminApp'), {
  ssr: false,
  loading: () => (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-black" />
    </div>
  ),
});

export default function AdminCatchAllPage() {
  return <AdminApp />;
}
