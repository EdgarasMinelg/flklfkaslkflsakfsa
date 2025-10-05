import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DollarSign, CheckCircle } from 'lucide-react';

interface InvoiceJob {
  id: string;
  job_date: string;
  calculated_price: number;
  customer: { name: string };
  site: { name: string };
  plot: { plot_code: string } | null;
  clean_type: { label: string };
}

export function Invoicing() {
  const [jobsToInvoice, setJobsToInvoice] = useState<InvoiceJob[]>([]);
  const [selectedJobs, setSelectedJobs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchJobsToInvoice();
  }, []);

  async function fetchJobsToInvoice() {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select(`
          *,
          customer:customers(name),
          site:sites(name),
          plot:plots(plot_code),
          clean_type:clean_types(label)
        `)
        .eq('status', 'ready_to_invoice')
        .order('job_date', { ascending: false });

      if (error) throw error;
      setJobsToInvoice((data || []) as InvoiceJob[]);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  }

  function toggleJob(jobId: string) {
    const newSet = new Set(selectedJobs);
    if (newSet.has(jobId)) {
      newSet.delete(jobId);
    } else {
      newSet.add(jobId);
    }
    setSelectedJobs(newSet);
  }

  async function generateInvoices() {
    setProcessing(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/xero-create-invoice`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ job_ids: Array.from(selectedJobs) }),
        }
      );

      const result = await response.json();
      if (result.success) {
        setSelectedJobs(new Set());
        await fetchJobsToInvoice();
      }
    } catch (error) {
      console.error('Error generating invoices:', error);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-semibold tracking-tight">Invoicing</h1>
        <Button
          disabled={selectedJobs.size === 0 || processing}
          onClick={generateInvoices}
        >
          <DollarSign className="h-4 w-4" />
          {processing ? 'Generating...' : `Generate ${selectedJobs.size} Invoices`}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Jobs Ready to Invoice</CardTitle>
            {selectedJobs.size > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setSelectedJobs(new Set())}>
                Clear Selection
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-transparent" />
            </div>
          ) : jobsToInvoice.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle className="mx-auto mb-4 h-12 w-12 text-neutral-600" />
              <p className="text-neutral-400">No jobs ready for invoicing</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-neutral-800/50 text-left text-sm text-neutral-400">
                    <th className="pb-3 font-medium">
                      <input
                        type="checkbox"
                        checked={selectedJobs.size === jobsToInvoice.length}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedJobs(new Set(jobsToInvoice.map((j) => j.id)));
                          } else {
                            setSelectedJobs(new Set());
                          }
                        }}
                        className="h-4 w-4 rounded border-neutral-700 bg-neutral-900"
                      />
                    </th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Customer</th>
                    <th className="pb-3 font-medium">Site</th>
                    <th className="pb-3 font-medium">Plot</th>
                    <th className="pb-3 font-medium">Clean Type</th>
                    <th className="pb-3 font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {jobsToInvoice.map((job) => (
                    <tr
                      key={job.id}
                      className="border-b border-neutral-800/30 transition-colors hover:bg-neutral-900/20"
                    >
                      <td className="py-4">
                        <input
                          type="checkbox"
                          checked={selectedJobs.has(job.id)}
                          onChange={() => toggleJob(job.id)}
                          className="h-4 w-4 rounded border-neutral-700 bg-neutral-900"
                        />
                      </td>
                      <td className="py-4 text-neutral-300">{job.job_date}</td>
                      <td className="py-4 font-medium">{job.customer.name}</td>
                      <td className="py-4 text-neutral-300">{job.site.name}</td>
                      <td className="py-4 text-neutral-300">
                        {job.plot?.plot_code || '-'}
                      </td>
                      <td className="py-4 text-neutral-300">{job.clean_type.label}</td>
                      <td className="py-4 font-semibold">£{job.calculated_price.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {selectedJobs.size > 0 && (
                <div className="mt-4 flex items-center justify-between rounded-lg border border-neutral-800/50 bg-neutral-900/30 p-4">
                  <div>
                    <p className="text-sm text-neutral-400">Total Selected</p>
                    <p className="text-2xl font-semibold">
                      £
                      {jobsToInvoice
                        .filter((j) => selectedJobs.has(j.id))
                        .reduce((sum, j) => sum + j.calculated_price, 0)
                        .toFixed(2)}
                    </p>
                  </div>
                  <Badge variant="info">{selectedJobs.size} jobs selected</Badge>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
