import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  return (
    <main className="p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-muted-foreground">
        Welcome to Belanjawan. Add your first transaction to get started.
      </p>
      <Link href="/app/transactions/new">
        <Button>Add transaction</Button>
      </Link>
    </main>
  );
}
