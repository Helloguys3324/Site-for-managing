"use client";
import { useState, useRef } from "react";
import { Upload, File, X, CheckCircle2, AlertCircle } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "application/zip",
  "text/plain",
];

function formatFileSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * FileUpload — drag-and-drop file selector with preview list.
 * Calls onUpload(file) for each selected file.
 *
 * @param {{ onUpload: (file: File) => Promise<void>, maxSizeMB?: number, multiple?: boolean, accept?: string[] }} props
 */
export default function FileUpload({
  onUpload,
  maxSizeMB = 10,
  multiple = true,
  accept,
  label,
}) {
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState([]); // { name, size, status: "pending"|"uploading"|"done"|"error", error? }
  const inputRef = useRef(null);

  const processFiles = async (fileList) => {
    const newFiles = [...fileList].map((f) => ({
      file: f,
      name: f.name,
      size: f.size,
      status: "pending",
    }));

    // Validate size
    const invalid = newFiles.filter((f) => f.size > maxSizeMB * 1024 * 1024);
    if (invalid.length > 0) {
      setFiles((prev) => [
        ...prev,
        ...invalid.map((f) => ({
          ...f,
          status: "error",
          error: `Exceeds ${maxSizeMB}MB limit`,
        })),
      ]);
      return;
    }

    setFiles((prev) => [
      ...prev,
      ...newFiles.map((f) => ({ ...f, status: "uploading" })),
    ]);

    for (const fileEntry of newFiles) {
      try {
        await onUpload(fileEntry.file);
        setFiles((prev) =>
          prev.map((f) =>
            f.name === fileEntry.name ? { ...f, status: "done" } : f,
          ),
        );
      } catch (err) {
        setFiles((prev) =>
          prev.map((f) =>
            f.name === fileEntry.name
              ? { ...f, status: "error", error: err.message }
              : f,
          ),
        );
      }
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    processFiles(e.dataTransfer.files);
  };

  const removeFile = (name) =>
    setFiles((prev) => prev.filter((f) => f.name !== name));

  return (
    <div className="space-y-3">
      {label && <p className="text-sm font-medium text-slate-700">{label}</p>}
      <div
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
          dragging
            ? "border-blue-400 bg-blue-50"
            : "border-slate-200 hover:border-slate-400 hover:bg-slate-50",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
      >
        <Upload size={24} className="mx-auto text-slate-400 mb-2" />
        <p className="text-sm font-medium text-slate-700">
          Drop files here or <span className="text-blue-600">browse</span>
        </p>
        <p className="text-xs text-slate-400 mt-1">
          PDF, DOC, DOCX, PNG, JPG — max {maxSizeMB}MB each
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept?.join(",") || ALLOWED_TYPES.join(",")}
          className="hidden"
          onChange={(e) => processFiles(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((f) => (
            <div
              key={f.name}
              className={cn(
                "flex items-center gap-3 p-3 rounded-lg border",
                f.status === "done"
                  ? "border-emerald-100 bg-emerald-50"
                  : f.status === "error"
                    ? "border-red-100 bg-red-50"
                    : "border-slate-100 bg-slate-50",
              )}
            >
              <File
                size={18}
                className={
                  f.status === "done"
                    ? "text-emerald-500"
                    : f.status === "error"
                      ? "text-red-400"
                      : "text-slate-400"
                }
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-800 truncate">
                  {f.name}
                </div>
                <div className="text-xs text-slate-400">
                  {formatFileSize(f.size)}
                </div>
                {f.error && (
                  <div className="text-xs text-red-600">{f.error}</div>
                )}
              </div>
              {f.status === "done" && (
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              )}
              {f.status === "error" && (
                <AlertCircle size={16} className="text-red-400 shrink-0" />
              )}
              {f.status === "uploading" && (
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full shrink-0" />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(f.name);
                }}
                className="p-1 rounded text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
