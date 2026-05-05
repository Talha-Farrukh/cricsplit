"use client";

import { Clipboard } from "lucide-react";
import { IconAction } from "./ui";

export async function copyText(text: string) {
  await navigator.clipboard.writeText(text);
}

export function whatsappUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function ShareActions({
  text,
  onCopied,
}: {
  text: string;
  onCopied: () => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <IconAction
        icon={Clipboard}
        label="Copy"
        onClick={async () => {
          await copyText(text);
          onCopied();
        }}
      />
      <a
        href={whatsappUrl(text)}
        target="_blank"
        rel="noreferrer"
        className="flex h-11 items-center justify-center rounded-[12px] bg-[#e8f3df] text-xs font-black text-primary"
      >
        WhatsApp
      </a>
    </div>
  );
}
