import { WAITLIST_DISPLAY_COPY } from "../waitlistCopy";

const nextSteps = [
  {
    number: "1",
    title: "We save your spot",
    description:
      "We record your waitlist registration and immediately request a confirmation email to the address you provide.",
  },
  {
    number: "2",
    title: "Confirmation email sent",
    description:
      "If confirmation emails are enabled, our email provider sends your confirmation right away. It may take a few minutes to arrive after the provider accepts it.",
  },
  {
    number: "3",
    title: "Watch for launch updates",
    description: `We'll share further updates ahead of the Doot launch on ${WAITLIST_DISPLAY_COPY.launchDate}.`,
  },
] as const;

export default function WaitlistNextSteps() {
  return (
    <section
      aria-labelledby="waitlist-next-steps-heading"
      className="rounded-[20px] border border-border/80 bg-white/80 p-4 shadow-[0_16px_40px_-32px_rgba(23,23,23,0.35)] backdrop-blur-sm sm:p-5"
    >
      <p className="text-[0.625rem] font-bold uppercase tracking-[0.18em] text-accent">
        After you register
      </p>
      <h2
        id="waitlist-next-steps-heading"
        className="mt-1 text-body-lg font-bold tracking-tight text-foreground sm:text-subheading"
      >
        What happens next
      </h2>
      <ol className="mt-3.5 grid gap-3.5 sm:grid-cols-3 lg:grid-cols-1">
        {nextSteps.map((step) => (
          <li key={step.number} className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-surface-accent text-caption font-bold text-accent ring-1 ring-accent/15">
              {step.number}
            </span>
            <div className="min-w-0">
              <h3 className="text-small font-semibold text-foreground">{step.title}</h3>
              <p className="mt-0.5 text-caption leading-relaxed text-muted-foreground sm:text-small">
                {step.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
