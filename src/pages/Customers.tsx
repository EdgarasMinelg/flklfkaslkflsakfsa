import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Plus, Mail } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  billing_email: string | null;
  phone: string | null;
  address: string | null;
  status: string;
}

export function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCustomers();
  }, []);

  async function fetchCustomers() {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-semibold tracking-tight">Customers</h1>
        <Button>
          <Plus className="h-4 w-4" />
          Add Customer
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customer List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-transparent" />
            </div>
          ) : customers.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-neutral-400">No customers found</p>
              <Button size="sm" variant="secondary" className="mt-4">
                <Plus className="h-4 w-4" />
                Add Your First Customer
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-neutral-800/50 text-left text-sm text-neutral-400">
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Email</th>
                    <th className="pb-3 font-medium">Phone</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="border-b border-neutral-800/30 transition-colors hover:bg-neutral-900/20"
                    >
                      <td className="py-4 font-medium">{customer.name}</td>
                      <td className="py-4 text-neutral-300">{customer.billing_email || '-'}</td>
                      <td className="py-4 text-neutral-300">{customer.phone || '-'}</td>
                      <td className="py-4">
                        <span className="rounded-full border border-neutral-700/50 bg-neutral-800/50 px-3 py-1 text-xs uppercase tracking-wider">
                          {customer.status}
                        </span>
                      </td>
                      <td className="py-4">
                        <Button size="sm" variant="ghost">
                          <Mail className="h-4 w-4" />
                          Welcome Email
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
