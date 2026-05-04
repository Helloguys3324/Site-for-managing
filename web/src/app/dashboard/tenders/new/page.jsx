"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  Send,
  FileText,
  Layers,
  ClipboardCheck,
  AlertCircle,
  Info,
} from "lucide-react";

const STEPS = [
  { id: 1, label: "Basic Info", icon: FileText },
  { id: 2, label: "Lots", icon: Layers },
  { id: 3, label: "Criteria", icon: ClipboardCheck },
  { id: 4, label: "Review", icon: Check },
];

export default function NewTenderWizardPage() {
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const [error, setError] = useState(null);

  // Step 1 — Basic Info
  const [info, setInfo] = useState({
    title: "",
    description: "",
    estimated_value: "",
    submission_deadline: "",
  });

  // Step 2 — Lots
  const [lots, setLots] = useState([]);
  const [newLot, setNewLot] = useState({
    title: "",
    description: "",
    value: "",
  });

  // Step 3 — Criteria
  const [criteria, setCriteria] = useState([]);
  const [newCriteria, setNewCriteria] = useState({
    title: "",
    weight: "",
    type: "quality",
    max_score: "100",
  });

  const totalWeight = criteria.reduce(
    (s, c) => s + parseFloat(c.weight || 0),
    0,
  );

  const addLot = () => {
    if (!newLot.title.trim()) return;
    setLots((prev) => [
      ...prev,
      { ...newLot, value: newLot.value ? parseFloat(newLot.value) : null },
    ]);
    setNewLot({ title: "", description: "", value: "" });
  };

  const removeLot = (idx) =>
    setLots((prev) => prev.filter((_, i) => i !== idx));

  const addCriteria = () => {
    if (!newCriteria.title.trim() || !newCriteria.weight) return;
    if (totalWeight + parseFloat(newCriteria.weight) > 100.01) {
      setError(
        `Total weight would exceed 100%. Remaining: ${(100 - totalWeight).toFixed(0)}%`,
      );
      return;
    }
    setCriteria((prev) => [
      ...prev,
      {
        ...newCriteria,
        weight: parseFloat(newCriteria.weight),
        max_score: parseInt(newCriteria.max_score) || 100,
      },
    ]);
    setNewCriteria({
      title: "",
      weight: "",
      type: "quality",
      max_score: "100",
    });
    setError(null);
  };

  const removeCriteria = (idx) =>
    setCriteria((prev) => prev.filter((_, i) => i !== idx));

  const validateStep = () => {
    if (step === 1) {
      if (!info.title.trim()) return "Tender title is required.";
      if (!info.estimated_value || parseFloat(info.estimated_value) <= 0)
        return "A valid estimated value is required.";
      if (!info.submission_deadline) return "Submission deadline is required.";
      const deadline = new Date(info.submission_deadline);
      const minDate = new Date();
      minDate.setDate(minDate.getDate() + 15);
      if (deadline < minDate)
        return "Submission deadline must be at least 15 days from today (EU directive).";
    }
    if (step === 2 && lots.length === 0) return "At least one lot is required.";
    if (step === 3) {
      if (criteria.length === 0)
        return "At least one evaluation criterion is required.";
      if (Math.abs(totalWeight - 100) > 0.01)
        return `Criteria weights must sum to 100%. Currently: ${totalWeight.toFixed(1)}%`;
    }
    return null;
  };

  const nextStep = () => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, 4));
  };

  const prevStep = () => {
    setError(null);
    setStep((s) => Math.max(s - 1, 1));
  };

  const publishMutation = useMutation({
    mutationFn: async () => {
      // 1. Create tender
      const tenderRes = await fetch("/api/tenders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(info),
      });
      if (!tenderRes.ok)
        throw new Error(
          (await tenderRes.json()).error || "Failed to create tender",
        );
      const tender = await tenderRes.json();

      // 2. Add lots in parallel
      if (lots.length > 0) {
        await Promise.all(
          lots.map(async (lot) => {
            try {
              const res = await fetch(`/api/tenders/${tender.id}/lots`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(lot),
              });
              if (!res.ok) throw new Error("Server rejected lot creation");
            } catch (err) {
              console.error("Failed to add lot:", err);
              throw new Error("Some lots failed to create. Please review your tender.");
            }
          })
        );
      }

      // 3. Add criteria in parallel
      if (criteria.length > 0) {
        await Promise.all(
          criteria.map(async (c) => {
            try {
              const res = await fetch(`/api/tenders/${tender.id}/criteria`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(c),
              });
              if (!res.ok) throw new Error("Server rejected criteria creation");
            } catch (err) {
              console.error("Failed to add criteria:", err);
              throw new Error("Some criteria failed to create. Please review your tender.");
            }
          })
        );
      }

      return tender;
    },
    onSuccess: (tender) => {
      qc.invalidateQueries({ queryKey: ["tenders"] });
      window.location.href = `/dashboard/tenders/${tender.id}`;
    },
    onError: (e) => setError(e.message),
  });

  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/tenders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(info),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: (tender) => {
      qc.invalidateQueries({ queryKey: ["tenders"] });
      window.location.href = `/dashboard/tenders/${tender.id}`;
    },
    onError: (e) => setError(e.message),
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <a
          href="/dashboard/tenders"
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600" />
        </a>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            New Tender Wizard
          </h1>
          <p className="text-sm text-slate-500">
            Create a new procurement tender in 4 steps
          </p>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-0">
        {STEPS.map((s, idx) => (
          <div key={s.id} className="flex items-center flex-1">
            <div
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg flex-1 ${step === s.id ? "bg-blue-600 text-white" : step > s.id ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400"}`}
            >
              {step > s.id ? <Check size={16} /> : <s.icon size={16} />}
              <span className="text-xs font-semibold hidden sm:block">
                {s.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`h-px w-4 shrink-0 ${step > s.id ? "bg-emerald-300" : "bg-slate-200"}`}
              />
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm flex items-start gap-2">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-slate-900 text-lg">
            Step 1: Tender Information
          </h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tender Title *
            </label>
            <input
              className="input-field"
              placeholder="e.g. Supply and Installation of Server Hardware"
              value={info.title}
              onChange={(e) => setInfo({ ...info, title: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={4}
              className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Provide technical specifications and requirements..."
              value={info.description}
              onChange={(e) =>
                setInfo({ ...info, description: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Estimated Value (€) *
              </label>
              <input
                type="number"
                min="0"
                className="input-field"
                placeholder="0.00"
                value={info.estimated_value}
                onChange={(e) =>
                  setInfo({ ...info, estimated_value: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Submission Deadline *
              </label>
              <input
                type="datetime-local"
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={info.submission_deadline}
                onChange={(e) =>
                  setInfo({ ...info, submission_deadline: e.target.value })
                }
              />
            </div>
          </div>
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-2 text-xs text-blue-700">
            <Info size={14} className="shrink-0 mt-0.5" />
            EU Procurement Directive: minimum 15-day submission window required
            for standard procedures.
          </div>
        </div>
      )}

      {/* Step 2: Lots */}
      {step === 2 && (
        <div className="section-card p-6 space-y-5">
          <h2 className="section-title text-lg">
            Step 2: Tender Lots
          </h2>
          <p className="text-sm text-slate-500">
            Divide the tender into work packages or supply groups.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-lg border border-slate-100">
            <input
              className="input-field sm:col-span-2"
              placeholder="Lot title *"
              value={newLot.title}
              onChange={(e) => setNewLot({ ...newLot, title: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Description"
              value={newLot.description}
              onChange={(e) =>
                setNewLot({ ...newLot, description: e.target.value })
              }
            />
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                className="input-field flex-1"
                placeholder="Value (€)"
                value={newLot.value}
                onChange={(e) =>
                  setNewLot({ ...newLot, value: e.target.value })
                }
              />
              <button
                onClick={addLot}
                disabled={!newLot.title.trim()}
                className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50"
              >
                <Plus size={18} />
              </button>
            </div>
          </div>

          {lots.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-slate-200 rounded-lg">
              No lots added yet — add at least one
            </div>
          ) : (
            <div className="border border-slate-100 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-slate-600">
                      Title
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-slate-600">
                      Description
                    </th>
                    <th className="px-4 py-3 text-right font-medium text-slate-600">
                      Value
                    </th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lots.map((lot, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {lot.title}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {lot.description || "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {lot.value ? formatCurrency(lot.value) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => removeLot(idx)}
                          className="text-red-400 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Evaluation Criteria */}
      {step === 3 && (
        <div className="section-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="section-title text-lg">
              Step 3: Evaluation Criteria
            </h2>
            <span
              className={`text-sm font-semibold px-3 py-1 rounded-full ${Math.abs(totalWeight - 100) < 0.01 ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"}`}
            >
              {totalWeight.toFixed(0)}% / 100%
            </span>
          </div>
          <p className="text-sm text-slate-500">
            Define weighted criteria (WSM algorithm). Total weight must equal
            100%.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 bg-slate-50 rounded-lg border border-slate-100">
            <input
              className="input-field sm:col-span-2"
              placeholder="Criterion name *"
              value={newCriteria.title}
              onChange={(e) =>
                setNewCriteria({ ...newCriteria, title: e.target.value })
              }
            />
            <select
              className="input-field"
              value={newCriteria.type}
              onChange={(e) =>
                setNewCriteria({ ...newCriteria, type: e.target.value })
              }
            >
              <option value="quality">Quality</option>
              <option value="price">Price</option>
            </select>
            <input
              type="number"
              min="1"
              max="100"
              className="input-field"
              placeholder="Weight %"
              value={newCriteria.weight}
              onChange={(e) =>
                setNewCriteria({ ...newCriteria, weight: e.target.value })
              }
            />
            <button
              onClick={addCriteria}
              disabled={!newCriteria.title.trim() || !newCriteria.weight}
              className="px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50 flex items-center justify-center gap-1 text-sm font-medium"
            >
              <Plus size={16} /> Add
            </button>
          </div>

          {criteria.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-slate-200 rounded-lg">
              No criteria defined yet — add at least one
            </div>
          ) : (
            <div className="border border-slate-100 rounded-lg overflow-hidden">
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
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {criteria.map((c, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {c.title}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.type === "price" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}
                        >
                          {c.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">
                        {c.weight}%
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500">
                        {c.max_score}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => removeCriteria(idx)}
                          className="text-red-400 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50">
                  <tr>
                    <td
                      colSpan={2}
                      className="px-4 py-3 text-sm font-semibold text-slate-700"
                    >
                      Total
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${Math.abs(totalWeight - 100) < 0.01 ? "text-emerald-700" : "text-orange-600"}`}
                    >
                      {totalWeight.toFixed(1)}%
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Step 4: Review */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="section-card p-6 space-y-4">
            <h2 className="section-title text-lg">
              Step 4: Review & Publish
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500 mb-1">Title</div>
                <div className="font-semibold text-slate-900">{info.title}</div>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500 mb-1">
                  Estimated Value
                </div>
                <div className="font-semibold text-slate-900">
                  {formatCurrency(parseFloat(info.estimated_value || 0))}
                </div>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500 mb-1">
                  Submission Deadline
                </div>
                <div className="font-semibold text-slate-900">
                  {info.submission_deadline
                    ? new Date(info.submission_deadline).toLocaleString("en-GB")
                    : "—"}
                </div>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500 mb-1">
                  Lots / Criteria
                </div>
                <div className="font-semibold text-slate-900">
                  {lots.length} lots · {criteria.length} criteria
                </div>
              </div>
            </div>
            {info.description && (
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500 mb-1">Description</div>
                <div className="text-sm text-slate-700 leading-relaxed">
                  {info.description}
                </div>
              </div>
            )}
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
            <Check size={16} className="text-emerald-600 mt-0.5 shrink-0" />
            <div className="text-sm text-emerald-800">
              <strong>Ready to save as draft.</strong> After creating, you can
              add documents and transition the tender through the publishing
              workflow.
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={prevStep}
          disabled={step === 1}
          className="btn-secondary disabled:opacity-40"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex gap-3">
          {step === 4 && (
            <button
              onClick={() => saveDraftMutation.mutate()}
              disabled={
                saveDraftMutation.isPending ||
                publishMutation.isPending ||
                !info.title
              }
              className="btn-secondary"
            >
              Save as Draft
            </button>
          )}
          {step < 4 ? (
            <button
              onClick={nextStep}
              className="btn-primary"
            >
              Next <ArrowRight size={16} />
            </button>
          ) : (
            <button
              onClick={() => publishMutation.mutate()}
              disabled={
                publishMutation.isPending || saveDraftMutation.isPending
              }
              className="btn-primary"
            >
              <Send size={16} />{" "}
              {publishMutation.isPending ? "Creating..." : "Create Tender"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
