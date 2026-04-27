"use client";
import Modal from "./Modal";
import Button from "./Button";
import { AlertTriangle } from "lucide-react";

/**
 * ConfirmDialog — "Are you sure?" modal with confirm/cancel.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm Action",
  description,
  confirmLabel = "Confirm",
  danger = false,
  loading = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-4 mb-6">
        <div
          className={`p-2.5 rounded-full shrink-0 ${danger ? "bg-red-50" : "bg-orange-50"}`}
        >
          <AlertTriangle
            size={20}
            className={danger ? "text-red-500" : "text-orange-500"}
          />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          {description || "This action cannot be undone."}
        </p>
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant={danger ? "danger" : "primary"}
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
