"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ListChecks, ReceiptText, Users } from "lucide-react";
import { useCricSplit } from "../state/cricsplit-provider";

const tabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/bills", label: "Bills", icon: ReceiptText },
  { href: "/people", label: "People", icon: Users },
  { href: "/summary", label: "Summary", icon: ListChecks },
];

function isActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { people } = useCricSplit();
  const pathname = usePathname();
  const isBillComposer = pathname === "/bills/new";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-background/92 px-4 py-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <Link href="/" className="min-w-0">
              <h1 className="truncate text-[28px] font-black leading-8 tracking-normal text-foreground">
                CricSplit
              </h1>
            </Link>
            <span className="shrink-0 text-xs font-black text-muted">
              {people.length} {people.length === 1 ? "person" : "people"}
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 pb-28 pt-4">{children}</main>

        {!isBillComposer && (
          <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-3 pb-4">
            <div className="grid grid-cols-4 gap-1 rounded-[22px] border border-line bg-surface/95 p-1.5 shadow-2xl shadow-black/10 backdrop-blur-xl">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = isActive(pathname, tab.href);

                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`flex h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-bold transition ${
                      active
                        ? "bg-primary-strong text-white"
                        : "text-muted hover:bg-surface-muted"
                    }`}
                  >
                    <Icon size={20} />
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
