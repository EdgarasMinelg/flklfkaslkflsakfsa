import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Calendar, Plus, Filter, Truck, Camera, Ligature as FileSignature } from 'lucide-react';

interface Job {
  id: string;
  job_date: string;
  status: string;
  is_additional_clean: boolean;
  calculated_price: number;
  not_ready_issue: string | null;
  customer: { id: string; name: string };
  site: { id: string; name: string };
  plot: { id: string; plot_code: string } | null;
  clean_type: { id: string; label: string };
  van: { id: string; label: string } | null;
}

export function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, [selectedDate]);

  async function fetchJobs() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('jobs')
        .select(`
          *,
          customer:customers(id, name),
          site:sites(id, name),
          plot:plots(id, plot_code),
          clean_type:clean_types(id, label),
          van:vans(id, label)
        `)
        .eq('job_date', selectedDate)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setJobs((data || []) as Job[]);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  }

  const goToToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: 'success' | 'warning' | 'danger' | 'info' | 'default'; label: string }> = {
      planned: { variant: 'default', label: 'Planned' },
      allocated: { variant: 'info', label: 'Allocated' },
      in_progress: { variant: 'warning', label: 'In Progress' },
      completed: { variant: 'success', label: 'Completed' },
      review: { variant: 'warning', label: 'Review' },
      ready_to_invoice: { variant: 'info', label: 'Ready to Invoice' },
      invoiced: { variant: 'success', label: 'Invoiced' },
    };
    const config = statusMap[status] || statusMap.planned;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-4xl font-semibold tracking-tight">Jobs</h1>
        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" onClick={goToToday}>
            <Calendar className="h-4 w-4" />
            Go To Today
          </Button>
          <Button size="sm" variant="primary">
            <Plus className="h-4 w-4" />
            Create Job
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Job List by Date</CardTitle>
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-lg border border-neutral-700/50 bg-neutral-900/50 px-4 py-2 text-sm text-neutral-50 focus:border-neutral-500 focus:outline-none"
              />
              <Button size="sm" variant="ghost">
                <Filter className="h-4 w-4" />
                Filters
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-transparent" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-neutral-400">No jobs found for this date</p>
              <Button size="sm" variant="secondary" className="mt-4" onClick={goToToday}>
                Go To Today
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-neutral-800/50 text-left text-sm text-neutral-400">
                    <th className="pb-3 font-medium">Client</th>
                    <th className="pb-3 font-medium">Site</th>
                    <th className="pb-3 font-medium">Plot</th>
                    <th className="pb-3 font-medium">Clean Type</th>
                    <th className="pb-3 font-medium">Van</th>
                    <th className="pb-3 font-medium">Price</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => (
                    <tr
                      key={job.id}
                      className="border-b border-neutral-800/30 transition-colors hover:bg-neutral-900/20"
                    >
                      <td className="py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{job.customer.name}</span>
                          {job.is_additional_clean && (
                            <Badge variant="warning">Additional</Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-4 text-neutral-300">{job.site.name}</td>
                      <td className="py-4 text-neutral-300">
                        {job.plot?.plot_code || '-'}
                      </td>
                      <td className="py-4 text-neutral-300">{job.clean_type.label}</td>
                      <td className="py-4">
                        {job.van ? (
                          <div className="flex items-center gap-1 text-neutral-300">
                            <Truck className="h-4 w-4" />
                            {job.van.label}
                          </div>
                        ) : (
                          <span className="text-neutral-500">Unassigned</span>
                        )}
                      </td>
                      <td className="py-4 font-semibold">
                        £{job.calculated_price.toFixed(2)}
                      </td>
                      <td className="py-4">{getStatusBadge(job.status)}</td>
                      <td className="py-4">
                        <div className="flex items-center gap-2">
                          <button
                            className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-800/50 hover:text-neutral-50"
                            title="Photos"
                          >
                            <Camera className="h-4 w-4" />
                          </button>
                          <button
                            className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-800/50 hover:text-neutral-50"
                            title="Sign-offs"
                          >
                            <FileSignature className="h-4 w-4" />
                          </button>
                        </div>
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
