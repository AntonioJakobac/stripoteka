import type { Metadata } from 'next';
import { AdminMenu } from '@/components/admin/admin-menu';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <>
      <AdminMenu />
      {children}
    </>
  );
}
