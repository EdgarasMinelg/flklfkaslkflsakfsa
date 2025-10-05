import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Calendar, CheckCircle, AlertCircle, FileText, DollarSign, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DashboardStats {
  jobsToday: number;
  completedSigned: number;
  completedNoSign: number;
  jobsToReview: number;
  jobsToInvoice: number;
  invoicedLast7Days: number;
}

interface JobWithDetails {
  id: string;
  job_date: string;
  status: string;
  is_additional_clean: boolean;
  calculated_price: number;
  customer: { name: string };
  site: { name: string };
  plot: { plot_code: string } | null;
  clean_type: { label: string };
  van: { label: string } | null;
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    jobsToday: 0,
    completedSigned: 0,
    completedNoSign: 0,
    jobsToReview: 0,
    jobsToInvoice: 0,
    invoicedLast7Days: 0,
  });
  const [todayJobs, setTodayJobs] = useState<JobWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const { data: jobsData } = await supabase
        .from('jobs')
        .select(`
          *,
          customer:customers(name),
          site:sites(name),
          plot:plots(plot_code),
          clean_type:clean_types(label),
          van:vans(label)
        `);

      if (jobsData) {
        const todayJobsList = jobsData.filter((j) => j.job_date === today);
        setTodayJobs(todayJobsList as JobWithDetails[]);

        const { data: signedData } = await supabase
          .from('signoffs')
          .select('job_id, signed')
          .eq('signed', true);

        const signedJobIds = new Set(signedData?.map((s) => s.job_id) || []);
        const completedJobs = jobsData.filter((j) => j.status === 'completed');

        setStats({
          jobsToday: todayJobsList.length,
          completedSigned: completedJobs.filter((j) => signedJobIds.has(j.id)).length,
          completedNoSign: completedJobs.filter((j) => !signedJobIds.has(j.id)).length,
          jobsToReview: jobsData.filter((j) => j.status === 'review').length,
          jobsToInvoice: jobsData.filter((j) => j.status === 'ready_to_invoice').length,
          invoicedLast7Days: jobsData.filter(
            (j) => j.status === 'invoiced' && j.updated_at >= sevenDaysAgo
          ).length,
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    { label: 'Jobs Today', value: stats.jobsToday, icon: Calendar, variant: 'info' as const },
    { label: 'Completed (Signed)', value: stats.completedSigned, icon: CheckCircle, variant: 'success' as const },
    { label: 'Completed (No Sign)', value: stats.completedNoSign, icon: AlertCircle, variant: 'warning' as const },
    { label: 'Jobs to Review', value: stats.jobsToReview, icon: FileText, variant: 'warning' as const },
    { label: 'Jobs to Invoice', value: stats.jobsToInvoice, icon: DollarSign, variant: 'info' as const },
    { label: 'Invoiced (7 days)', value: stats.invoicedLast7Days, icon: DollarSign, variant: 'success' as const },
  ];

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

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-semibold tracking-tight">Dashboard</h1>
        <Button onClick={() => navigate('/jobs')}>
          View All Jobs
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} hover>
              <CardContent className="flex items-center gap-4">
                <div className="rounded-full bg-neutral-900/50 p-3">
                  <Icon className="h-6 w-6 text-neutral-300" />
                </div>
                <div>
                  <p className="text-sm text-neutral-400">{stat.label}</p>
                  <p className="text-2xl font-semibold">{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Jobs Today</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => navigate('/jobs')}>
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {todayJobs.length === 0 ? (
            <p className="py-8 text-center text-neutral-400">No jobs scheduled for today</p>
          ) : (
            <div className="space-y-3">
              {todayJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between rounded-xl border border-neutral-800/50 bg-neutral-900/20 p-4 transition-all duration-300 hover:bg-neutral-900/40"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{job.customer.name}</span>
                      {job.is_additional_clean && <Badge variant="warning">Additional</Badge>}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-neutral-400">
                      <span>{job.site.name}</span>
                      {job.plot && <span>Plot: {job.plot.plot_code}</span>}
                      <span>{job.clean_type.label}</span>
                      {job.van && (
                        <span className="flex items-center gap-1">
                          <Truck className="h-3 w-3" />
                          {job.van.label}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-semibold">£{job.calculated_price.toFixed(2)}</span>
                    {getStatusBadge(job.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
