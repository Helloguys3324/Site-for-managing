"use client";
import { useState } from "react";
import { Plus, Trash2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * CriteriaEditor — add/remove/validate evaluation criteria with weight enforcement.
 * @param {{ criteria: any[], onAdd: (c) => void, onRemove: (id) => void, readOnly?: boolean }} props
 */
export default function CriteriaEditor({
  criteria = [],
  onAdd,
  onRemove,
  readOnly = false,
}) {
  const [form, setForm] = useState({
    title: "",
    type: "quality",
    weight: "",
    max_score: "100",
  });
  const [error, setError] = useState(null);

  const totalWeight = criteria.reduce(
    (s, c) => s + parseFloat(c.weight || 0),
    0,
  );
  const remaining = 100 - totalWeight;

  const handleAdd = () => {
    if (!form.title.trim()) {
      setError("Name is required");
      return;
    }
    if (!form.weight || parseFloat(form.weight) <= 0) {
      setError("Weight must be > 0");
      return;
    }
    if (totalWeight + parseFloat(form.weight) > 100.01) {
      setError(`Only ${remaining.toFixed(0)}% weight remaining`);
      return;
    }
    onAdd({
      ...form,
      weight: parseFloat(form.weight),
      max_score: parseInt(form.max_score) || 100,
    });
    setForm({ title: "", type: "quality", weight: "", max_score: "100" });
    setError(null);
  };

  const weightOk = Math.abs(totalWeight - 100) < 0.01;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Info size={13} />
          WSM Algorithm — weights must sum to exactly 100%
        </div>
        <span
          className={cn(
            "text-sm font-bold px-3 py-1 rounded-full",
            weightOk
              ? "bg-emerald-50 text-emerald-700"
              : "bg-orange-50 text-orange-700",
          )}
        >
          {totalWeight.toFixed(0)}% / 100%
        </span>
      </div>

      {!readOnly && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
          <input
            className="sm:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Criterion name *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <select
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="quality">Quality</option>
            <option value="price">Price</option>
          </select>
          <input
            type="number"
            min="1"
            max={remaining + 0.01}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={`Weight % (max ${Math.round(remaining)})`}
            value={form.weight}
            onChange={(e) => setForm({ ...form, weight: e.target.value })}
          />
          <button
            onClick={handleAdd}
            disabled={!form.title.trim() || !form.weight || totalWeight >= 100}
            className="flex items-center justify-center gap-1 px-3 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50 transition-colors"
          >
            <Plus size={16} /> Add
          </button>
          {error && (
            <p className="col-span-2 sm:col-span-5 text-xs text-red-600">
              {error}
            </p>
          )}
        </div>
      )}

      {criteria.length === 0 ? (
        <div className="text-center py-6 text-slate-400 text-sm border border-dashed border-slate-200 rounded-lg">
          No criteria defined yet
        </div>
      ) : (
        <div className="border border-slate-100 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">
                  Criterion
                </th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">
                  Type
                </th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">
                  Weight
                </th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">
                  Max Score
                </th>
                {!readOnly && <th className="px-4 py-3 w-12" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {criteria.map((c, i) => (
                <tr key={c.id || i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {c.title}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-semibold",
                        c.type === "price"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700",
                      )}
                    >
                      {c.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {c.weight}%
                  </td>
                  <td className="px-4 py-3 text-right text-slate-500">
                    {c.max_score}
                  </td>
                  {!readOnly && (
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onRemove(c.id || i)}
                        className="text-red-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200">
              <tr>
                <td
                  colSpan={2}
                  className="px-4 py-3 text-sm font-semibold text-slate-700"
                >
                  Total
                </td>
                <td
                  className={cn(
                    "px-4 py-3 text-right font-bold",
                    weightOk ? "text-emerald-700" : "text-orange-600",
                  )}
                >
                  {totalWeight.toFixed(1)}%
                </td>
                <td colSpan={readOnly ? 1 : 2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
