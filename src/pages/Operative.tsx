import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Camera, Ligature as FileSignature, XCircle, AlertTriangle, CheckCircle } from 'lucide-react';

interface OperativeJob {
  id: string;
  job_date: string;
  status: string;
  is_additional_clean: boolean;
  not_ready_issue: string | null;
  customer: { name: string };
  site: { name: string };
  plot: { plot_code: string } | null;
  clean_type: { label: string };
  van: { label: string };
}

export function Operative() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<OperativeJob[]>([]);
  const [selectedJob, setSelectedJob] = useState<OperativeJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [photoMode, setPhotoMode] = useState(false);
  const [signMode, setSignMode] = useState(false);
  const [noSignMode, setNoSignMode] = useState(false);
  const [notReadyMode, setNotReadyMode] = useState(false);

  useEffect(() => {
    fetchTodayJobs();
  }, [user]);

  async function fetchTodayJobs() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('jobs')
        .select(`
          *,
          customer:customers(name),
          site:sites(name),
          plot:plots(plot_code),
          clean_type:clean_types(label),
          van:vans(label)
        `)
        .eq('job_date', today)
        .eq('operative_user_id', user?.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setJobs((data || []) as OperativeJob[]);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateJobStatus(jobId: string, status: string) {
    try {
      const { error } = await supabase
        .from('jobs')
        .update({ status })
        .eq('id', jobId);

      if (error) throw error;
      await fetchTodayJobs();
      setSelectedJob(null);
    } catch (error) {
      console.error('Error updating job status:', error);
    }
  }

  async function completeJobWithSign(jobId: string) {
    try {
      await supabase.from('signoffs').insert({
        job_id: jobId,
        signed: true,
        signed_by_name: 'Customer',
        signed_at: new Date().toISOString(),
      });

      await updateJobStatus(jobId, 'ready_to_invoice');
    } catch (error) {
      console.error('Error completing job:', error);
    }
  }

  async function completeJobNoSign(jobId: string, reason: string) {
    try {
      await supabase.from('signoffs').insert({
        job_id: jobId,
        signed: false,
        no_sign_reason: reason,
      });

      await updateJobStatus(jobId, 'review');
    } catch (error) {
      console.error('Error completing job:', error);
    }
  }

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: 'success' | 'warning' | 'info' | 'default'; label: string }> = {
      planned: { variant: 'default', label: 'Planned' },
      allocated: { variant: 'info', label: 'Allocated' },
      in_progress: { variant: 'warning', label: 'In Progress' },
      completed: { variant: 'success', label: 'Completed' },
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

  if (selectedJob) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-semibold tracking-tight">Job Details</h1>
          <Button size="sm" variant="ghost" onClick={() => setSelectedJob(null)}>
            Back to List
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{selectedJob.customer.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-neutral-400">Site</p>
                <p className="font-medium">{selectedJob.site.name}</p>
              </div>
              {selectedJob.plot && (
                <div>
                  <p className="text-sm text-neutral-400">Plot</p>
                  <p className="font-medium">{selectedJob.plot.plot_code}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-neutral-400">Clean Type</p>
                <p className="font-medium">{selectedJob.clean_type.label}</p>
              </div>
              <div>
                <p className="text-sm text-neutral-400">Van</p>
                <p className="font-medium">{selectedJob.van.label}</p>
              </div>
            </div>

            {selectedJob.is_additional_clean && (
              <div className="rounded-lg border border-amber-700/50 bg-amber-900/20 p-4">
                <p className="text-sm text-amber-300">
                  This is an additional clean - please ensure all work is properly documented
                </p>
              </div>
            )}

            {selectedJob.status === 'allocated' && (
              <Button
                className="w-full"
                onClick={() => updateJobStatus(selectedJob.id, 'in_progress')}
              >
                Start Job
              </Button>
            )}

            {selectedJob.status === 'in_progress' && (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="secondary"
                  className="flex-col gap-2 py-6"
                  onClick={() => setPhotoMode(true)}
                >
                  <Camera className="h-6 w-6" />
                  <span>Take Photos</span>
                </Button>
                <Button
                  variant="secondary"
                  className="flex-col gap-2 py-6"
                  onClick={() => setSignMode(true)}
                >
                  <FileSignature className="h-6 w-6" />
                  <span>Get Signature</span>
                </Button>
                <Button
                  variant="secondary"
                  className="flex-col gap-2 py-6"
                  onClick={() => setNoSignMode(true)}
                >
                  <XCircle className="h-6 w-6" />
                  <span>No Sign</span>
                </Button>
                <Button
                  variant="secondary"
                  className="flex-col gap-2 py-6"
                  onClick={() => setNotReadyMode(true)}
                >
                  <AlertTriangle className="h-6 w-6" />
                  <span>Not Ready</span>
                </Button>
              </div>
            )}

            {photoMode && (
              <div className="space-y-3 rounded-lg border border-neutral-700/50 bg-neutral-900/30 p-4">
                <h3 className="font-medium">Photo Capture</h3>
                <p className="text-sm text-neutral-400">
                  Photo capture functionality will be available in production with camera access
                </p>
                <Button size="sm" variant="ghost" onClick={() => setPhotoMode(false)}>
                  Close
                </Button>
              </div>
            )}

            {signMode && (
              <div className="space-y-3 rounded-lg border border-neutral-700/50 bg-neutral-900/30 p-4">
                <h3 className="font-medium">Customer Signature</h3>
                <div className="h-48 rounded-lg border border-neutral-700/50 bg-neutral-950/50" />
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      completeJobWithSign(selectedJob.id);
                      setSignMode(false);
                    }}
                  >
                    <CheckCircle className="h-4 w-4" />
                    Save & Complete
                  </Button>
                  <Button variant="ghost" onClick={() => setSignMode(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {noSignMode && (
              <div className="space-y-3 rounded-lg border border-neutral-700/50 bg-neutral-900/30 p-4">
                <h3 className="font-medium">No Signature - Reason</h3>
                <select className="w-full rounded-lg border border-neutral-700/50 bg-neutral-900/50 px-4 py-2 text-neutral-50">
                  <option value="">Select reason...</option>
                  <option value="customer_unavailable">Customer Unavailable</option>
                  <option value="refused_sign">Customer Refused</option>
                  <option value="quality_issue">Quality Issue</option>
                  <option value="other">Other</option>
                </select>
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      completeJobNoSign(selectedJob.id, 'customer_unavailable');
                      setNoSignMode(false);
                    }}
                  >
                    Submit & Complete
                  </Button>
                  <Button variant="ghost" onClick={() => setNoSignMode(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {notReadyMode && (
              <div className="space-y-3 rounded-lg border border-neutral-700/50 bg-neutral-900/30 p-4">
                <h3 className="font-medium">Site Not Ready</h3>
                <textarea
                  className="w-full rounded-lg border border-neutral-700/50 bg-neutral-900/50 px-4 py-2 text-neutral-50"
                  rows={3}
                  placeholder="Describe the issue..."
                />
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={async () => {
                      await supabase
                        .from('jobs')
                        .update({ not_ready_issue: 'Site not accessible' })
                        .eq('id', selectedJob.id);
                      await updateJobStatus(selectedJob.id, 'review');
                      setNotReadyMode(false);
                    }}
                  >
                    Submit Issue
                  </Button>
                  <Button variant="ghost" onClick={() => setNotReadyMode(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Jobs Today</h1>

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-neutral-400">No jobs assigned for today</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Card
              key={job.id}
              hover
              className="cursor-pointer"
              onClick={() => setSelectedJob(job)}
            >
              <CardContent className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-medium">{job.customer.name}</h3>
                    {job.is_additional_clean && <Badge variant="warning">Additional</Badge>}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-400">
                    <span>{job.site.name}</span>
                    {job.plot && <span>Plot: {job.plot.plot_code}</span>}
                    <span>{job.clean_type.label}</span>
                  </div>
                </div>
                {getStatusBadge(job.status)}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
