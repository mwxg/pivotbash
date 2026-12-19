"use client";

import { ChevronDown, Settings, SquareArrowLeftExit } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { logOut } from "./actions";

const itemStyle =
  "flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-nav-highlight focus-visible:outline-accent";

export default function AccountMenu({
  username,
  className,
}: {
  username: string;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, action, pending] = useActionState(logOut, "");
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function dismiss(event: Event) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }

    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={container} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`${className} flex cursor-pointer items-center gap-1.5 aria-expanded:bg-nav-highlight`}
      >
        {username}
        <ChevronDown size={16} aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-40 rounded-lg border border-divider bg-page p-1 text-sm shadow-md">
          <Link href="/settings" className={itemStyle} onClick={() => setOpen(false)}>
            <Settings size={16} aria-hidden />
            Settings
          </Link>
          <form action={action}>
            <button className={itemStyle} disabled={pending}>
              <SquareArrowLeftExit size={16} aria-hidden />
              {pending ? "Logging out…" : "Log out"}
            </button>
            {error && !pending && (
              <p role="alert" className="px-3 py-2 text-unsolved">{error}</p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
