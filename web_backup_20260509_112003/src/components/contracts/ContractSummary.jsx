import StatusBadge from "@/components/shared/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { FileSignature, Calendar, Euro, Building2 } from "lucide-react";

/**
 * ContractSummary — compact info card for a contract.
 */
export default function ContractSummary({ contract }) {
  if (!contract) return null;

  const fields = [
    { icon: Euro, label: "Value", value: formatCurrency(contract.value) },
    { icon: Calendar, label: "Start", value: formatDate(contract.start_date) },
    { icon: Calendar, label: "End", value: formatDate(contract.end_date) },
    {
      icon: FileSignature,
      label: "Signed",
      value: formatDate(contract.sign_date),
    },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <StatusBadge status={contract.status} size="md" />
            <span className="text-xs font-mono text-slate-400">
              {contract.reference_number}
            </span>
          </div>
          <h2 className="font-semibold text-slate-900 text-base">
            {contract.tender_title}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px bg-slate-100">
        {fields.map((f) => (
          <div key={f.label} className="bg-white p-4">
            <div className="flex items-center gap-1.5 mb-1">
              <f.icon size={13} className="text-slate-400" />
              <span className="text-xs text-slate-500">{f.label}</span>
            </div>
            <div className="font-semibold text-slate-900 text-sm">
              {f.value}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-slate-100 flex items-center gap-2">
        <Building2 size={14} className="text-slate-400 shrink-0" />
        <div className="text-sm text-slate-600">
          Supplier:{" "}
          <span className="font-semibold text-slate-800">
            {contract.supplier_name}
          </span>
        </div>
      </div>
    </div>
  );
}
