<script lang="ts">
  export let status: string = '';

  const styles: Record<string, string> = {
    submitted: 'border-slate-200 bg-slate-100 text-slate-700',
    summarized: 'border-teal-200 bg-teal-50 text-teal-800',
    reviewed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    pending: 'border-amber-200 bg-amber-50 text-amber-800',
    approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    rejected: 'border-rose-200 bg-rose-50 text-rose-700'
  };

  const labels: Record<string, string> = {
    submitted: 'Submitted',
    summarized: 'AI Summary Ready',
    reviewed: 'Reviewed',
    pending: 'Pending Approval',
    approved: 'Approved',
    rejected: 'Rejected'
  };

  $: badgeClass = styles[status] || 'border-slate-200 bg-slate-50 text-slate-600';
  $: label = labels[status] || status;
</script>

<span
  class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium {badgeClass}"
>
  {label}
</span>
