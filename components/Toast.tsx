"use client";

import React, { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface ToastData {
  id: number;
  type: "success" | "error";
  message: string;
}

interface ToastProps {
  toast: ToastData | null;
  onClose: () => void;
  duration?: number;
}

export default function Toast({ toast, onClose, duration = 4000 }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;

  const isSuccess = toast.type === "success";

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-auto">
      <div
        role="status"
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-2xl shadow-black/70 backdrop-blur-md transition-all ${
          isSuccess
            ? "bg-emerald-950/95 border-emerald-500/40 text-emerald-100"
            : "bg-rose-950/95 border-rose-500/40 text-rose-100"
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        )}

        <p className="flex-1 text-xs font-medium leading-relaxed">
          {toast.message}
        </p>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="text-stone-400 hover:text-white transition cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
