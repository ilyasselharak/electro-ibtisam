import { cn } from "@/lib/utils";

/**
 * The gift tag, the one bold shape of the site (see .gift-tag in globals.css): the card that travels
 * with the parcel. Used for the home example, the live preview at checkout and the buyer's card on
 * the tracking page. `hole` is the colour behind the tag, seen through the punched hole.
 */
export function GiftTag({
  to,
  message,
  from,
  label,
  hole = "#ffffff",
  large,
  placeholder,
  messageLang,
  className,
}: {
  to: string;
  message: string | null;
  from?: string | null;
  label?: string;
  hole?: string;
  large?: boolean;
  placeholder?: string;
  messageLang?: "fr" | "ar" | null;
  className?: string;
}) {
  const dir = messageLang === "ar" ? "rtl" : messageLang === "fr" ? "ltr" : undefined;
  return (
    <figure className={cn("relative", className)} aria-label={label}>
      {/* The string, tied through the hole. */}
      <svg aria-hidden viewBox="0 0 120 60" className="absolute -top-8 start-2 h-14 w-28 rtl:-scale-x-100" fill="none">
        <path d="M18 58 C 10 34, 34 18, 62 22 S 108 10, 116 2" stroke="var(--night)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className={cn("gift-tag gift-tag-tilt pe-5 sm:pe-7", large ? "py-7 sm:py-9" : "py-5")} style={{ ["--tag-hole" as string]: hole }}>
        {label ? <figcaption className="text-sm font-medium opacity-80">{label}</figcaption> : null}
        <p className={cn("font-bold", large ? "mt-1 text-xl sm:text-2xl" : "text-lg")}>{to}</p>
        <p
          dir={dir}
          lang={messageLang ?? undefined}
          className={cn("card-lines mt-2 min-h-16 whitespace-pre-line break-words font-heading", large ? "text-lg sm:text-[1.35rem] sm:leading-[2.4rem]" : "text-base", !message && "opacity-60")}
        >
          {message || placeholder}
        </p>
        {from ? <p className={cn("mt-3 font-semibold", large ? "text-base sm:text-lg" : "text-sm")}>{from}</p> : null}
      </div>
    </figure>
  );
}
