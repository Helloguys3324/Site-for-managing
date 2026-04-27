"use client";
import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";

export default function NewPlanPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    year: new Date().getFullYear(),
  });
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState({
    title: "",
    cpv_code: "",
    estimated_value: "",
  });
  const [error, setError] = useState(null);

  const createPlan = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to create plan");
      return res.json();
    },
    onSuccess: async (plan) => {
      // Add all items
      for (const item of items) {
        await fetch(`/api/plans/${plan.id}/items`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
      }
      qc.invalidateQueries({ queryKey: ["plans"] });
      navigate(`/dashboard/plans/${plan.id}`);
    },
    onError: (e) => setError(e.message),
  });

  const addItem = () => {
    if (!newItem.title || !newItem.cpv_code || !newItem.estimated_value) return;
    setItems((prev) => [
      ...prev,
      { ...newItem, estimated_value: parseFloat(newItem.estimated_value) },
    ]);
    setNewItem({ title: "", cpv_code: "", estimated_value: "" });
  };

  const removeItem = (idx) =>
    setItems((prev) => prev.filter((_, i) => i !== idx));

  const totalValue = items.reduce(
    (sum, i) => sum + (parseFloat(i.estimated_value) || 0),
    0,
  );

  const formatCurrency = (v) =>
    new Intl.NumberFormat("en-EU", {
      style: "currency",
      currency: "EUR",
    }).format(v);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/dashboard/plans"
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            New Procurement Plan
          </h1>
          <p className="text-sm text-slate-500">
            Create an annual procurement plan with budget items
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
          {error}
        </div>
      )}

      {/* Plan Details */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <h2 className="font-semibold text-slate-900 text-lg">Plan Details</h2>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Plan Title *
          </label>
          <input
            className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g. IT Infrastructure Procurement 2026"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Fiscal Year *
          </label>
          <input
            type="number"
            min="2020"
            max="2035"
            className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.year}
            onChange={(e) =>
              setForm({ ...form, year: parseInt(e.target.value) })
            }
          />
        </div>
      </div>

      {/* Plan Items */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <h2 className="font-semibold text-slate-900 text-lg">
          Plan Items (CPV Codes)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            className="border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Item description"
            value={newItem.title}
            onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
          />
          <input
            className="border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="CPV Code (e.g. 30200000)"
            value={newItem.cpv_code}
            onChange={(e) =>
              setNewItem({ ...newItem, cpv_code: e.target.value })
            }
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              className="flex-1 border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Est. Value (€)"
              value={newItem.estimated_value}
              onChange={(e) =>
                setNewItem({ ...newItem, estimated_value: e.target.value })
              }
            />
            <button
              onClick={addItem}
              className="px-3 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {items.length > 0 && (
          <div className="border border-slate-100 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">
                    Description
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">
                    CPV Code
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-slate-600">
                    Est. Value
                  </th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-800">{item.title}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">
                      {item.cpv_code}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {formatCurrency(item.estimated_value)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => removeItem(idx)}
                        className="text-red-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 border-t border-slate-200">
                <tr>
                  <td
                    colSpan={2}
                    className="px-4 py-3 font-semibold text-slate-700"
                  >
                    Total Estimated Value
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {formatCurrency(totalValue)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3">
        <Link
          to="/dashboard/plans"
          className="px-6 py-2.5 border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          onClick={() => createPlan.mutate()}
          disabled={!form.title || !form.year || createPlan.isPending}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Save size={16} />{" "}
          {createPlan.isPending ? "Saving..." : "Create Plan"}
        </button>
      </div>
    </div>
  );
}
