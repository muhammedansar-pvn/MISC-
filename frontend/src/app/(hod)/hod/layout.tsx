import type { ReactNode } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import HodLayoutClient from '@/components/hod/HodLayoutClient';

export default function HodLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={['HOD']}>
      <HodLayoutClient>{children}</HodLayoutClient>
    </ProtectedRoute>
  );
}