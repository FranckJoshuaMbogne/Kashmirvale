import type { ReactNode } from "react";

/**
 * Renders a heading where text wrapped in *asterisks* becomes the italic serif
 * accent (e.g. "Find your kind of *Kashmir*."). Admin-editable titles can use it too.
 */
export function AccentText({
  text,
  accentClassName = "accent-italic",
}: {
  text: string;
  accentClassName?: string;
}) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("*") && part.endsWith("*") ? (
          <span key={i} className={accentClassName}>
            {part.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  aside,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  aside?: ReactNode;
}) {
  const center = align === "center";
  return (
    <div
      className={`flex flex-col gap-6 ${aside ? "lg:flex-row lg:items-end lg:justify-between" : ""} ${center ? "items-center text-center" : ""}`}
    >
      <div className={center ? "mx-auto max-w-3xl" : "max-w-2xl"}>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl">
          <AccentText text={title} />
        </h2>
        {subtitle ? (
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0 lg:max-w-md">{aside}</div> : null}
    </div>
  );
}

export function WhatsAppIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.15-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.06.89.9-2.98-.2-.31a8.2 8.2 0 1 1 6.84 3.73Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.79.97-.14.16-.29.18-.54.06a6.7 6.7 0 0 1-1.97-1.22 7.4 7.4 0 0 1-1.37-1.7c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.07-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.47a.9.9 0 0 0-.66.31 2.77 2.77 0 0 0-.86 2.06c0 1.21.88 2.39 1.01 2.55.12.17 1.74 2.66 4.22 3.73.59.25 1.05.4 1.41.52.59.19 1.13.16 1.56.1.47-.07 1.46-.6 1.66-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  );
}
