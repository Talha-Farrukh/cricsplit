"use client";

import { X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { safeAmount } from "@/lib/cricsplit/calculations";

export function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4 rounded-[14px] border border-line bg-surface p-4 shadow-sm shadow-black/[0.03]">
      {children}
    </div>
  );
}

export function SectionTitle({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h2 className="text-xl font-black tracking-normal text-foreground">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-muted">{body}</p>
    </div>
  );
}

export function Input({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-bold text-muted">
      <span>
        {label} {required ? <span className="text-danger">*</span> : null}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 min-w-0 rounded-[12px] border border-line bg-[#fbfcf8] px-3 text-base font-semibold text-foreground outline-none transition focus:border-primary focus:bg-white"
      />
    </label>
  );
}

export function MoneyInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-bold text-muted">
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={value || ""}
        onChange={(event) => onChange(safeAmount(event.target.value))}
        className="min-h-[52px] min-w-0 rounded-[12px] border border-line bg-[#fbfcf8] px-3 text-xl font-black text-foreground outline-none transition focus:border-primary focus:bg-white"
      />
    </label>
  );
}

export function PrimaryButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="min-h-12 w-full rounded-[14px] bg-primary px-4 text-sm font-black text-white shadow-lg shadow-primary/15 transition active:scale-[0.99] disabled:bg-[#aeb6a8] disabled:shadow-none"
    >
      {children}
    </button>
  );
}

export function ToggleButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 rounded-[12px] text-sm font-black transition ${
        active ? "bg-primary-strong text-white" : "bg-surface-muted text-muted"
      }`}
    >
      {children}
    </button>
  );
}

export function IconAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-11 items-center justify-center gap-1 rounded-[12px] bg-surface-muted text-xs font-black text-primary"
    >
      <Icon size={15} />
      {label}
    </button>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="rounded-[18px] border border-line bg-surface p-5 text-center shadow-sm shadow-black/[0.03]">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-surface-muted text-primary">
        <Icon size={24} />
      </div>
      <h2 className="mt-4 text-lg font-black">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-4 h-11 rounded-[12px] bg-primary px-5 text-sm font-black text-white"
      >
        {action}
      </button>
    </div>
  );
}

export function BottomSheet({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 px-3 pb-3">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Close sheet"
      />
      <section className="relative max-h-[86vh] w-full max-w-md overflow-auto rounded-[24px] border border-line bg-surface shadow-2xl shadow-black/20">
        <div className="sticky top-0 z-10 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-full bg-surface-muted text-muted"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="p-4">{children}</div>
      </section>
    </div>
  );
}
