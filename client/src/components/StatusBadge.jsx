const STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-900 border-amber-200',
  paid: 'bg-sky-100 text-sky-900 border-sky-200',
  processing: 'bg-indigo-100 text-indigo-900 border-indigo-200',
  shipped: 'bg-violet-100 text-violet-900 border-violet-200',
  delivered: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  cancelled: 'bg-stone-200 text-stone-700 border-stone-300',
};

const STATUS_LABELS = {
  pending: 'Pending',
  paid: 'Paid',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-[#EAECE5] text-[#1A221D] border-[#DFE3DA]';
  const label = STATUS_LABELS[status] || status;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}
    >
      {label}
    </span>
  );
}
