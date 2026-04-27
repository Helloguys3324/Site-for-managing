"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

/**
 * LotEditor — inline add/remove lots for a tender.
 * @param {{ lots: any[], onAdd: (lot) => void, onRemove: (id) => void, readOnly?: boolean }} props
 */
export default function LotEditor({
  lots = [],
  onAdd,
  onRemove,
  readOnly = false,
}) {
  const [form, setForm] = useState({ title: "", description: "", value: "" });
  const [error, setError] = useState(null);

  const handleAdd = () => {
    if (!form.title.trim()) {
      setError("Title is required");
      return;
    }
    onAdd({ ...form, value: form.value ? parseFloat(form.value) : null });
    setForm({ title: "", description: "", value: "" });
    setError(null);
  };

  return (
    <div className="space-y-4">
      {!readOnly && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
          <input
            className="sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Lot title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <input
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Value €"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
            />
            <button
              onClick={handleAdd}
              disabled={!form.title.trim()}
              className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50 transition-colors"
            >
              <Plus size={18} />
            </button>
          </div>
          {error && (
            <p className="sm:col-span-4 text-xs text-red-600">{error}</p>
          )}
        </div>
      )}

      {lots.length === 0 ? (
        <div className="text-center py-6 text-slate-400 text-sm border border-dashed border-slate-200 rounded-lg">
          No lots defined yet
        </div>
      ) : (
        <div className="border border-slate-100 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">
                  Title
                </th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 hidden sm:table-cell">
                  Description
                </th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">
                  Value
                </th>
                {!readOnly && <th className="px-4 py-3 w-12" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lots.map((lot, i) => (
                <tr key={lot.id || i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {lot.title}
                  </td>
                  <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">
                    {lot.description || "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    {lot.value ? formatCurrency(lot.value) : "—"}
                  </td>
                  {!readOnly && (
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onRemove(lot.id || i)}
                        className="text-red-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
