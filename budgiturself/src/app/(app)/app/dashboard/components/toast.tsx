import { cn } from "@/lib/utils";

interface ToastProps {
  label: string;
  action: string;
  onAction: () => void;
  tone?: "plain" | "alert";
}

/** Floats over the tab bar with the one thing that can be done about it. */
export function Toast({ label, action, onAction, tone = "plain" }: ToastProps) {
  return (
    <div
      role={tone === "alert" ? "alert" : "status"}
      className={cn(
        "reveal fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex min-h-[52px] max-w-md items-center justify-between gap-4 rounded-full pr-2 pl-5 text-[15px] font-medium shadow-[var(--modal-shadow)] lg:bottom-6",
        tone === "alert" ? "bg-alert text-white" : "bg-ink text-canvas",
      )}
    >
      <span className="min-w-0 truncate">{label}</span>
      <button
        type="button"
        onClick={onAction}
        className="shrink-0 rounded-full px-4 py-2 font-semibold focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none"
      >
        {action}
      </button>
    </div>
  );
}
