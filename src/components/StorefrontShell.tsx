'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

interface StorefrontShellProps {
  children: React.ReactNode;
  header: React.ReactNode;
  footer: React.ReactNode;
  bottomNav: React.ReactNode;
  toaster: React.ReactNode;
}

export default function StorefrontShell({
  children,
  header,
  footer,
  bottomNav,
  toaster,
}: StorefrontShellProps) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      {toaster}
      {header}
      <div className="min-h-screen">{children}</div>
      {footer}
      {bottomNav}
    </>
  );
}
