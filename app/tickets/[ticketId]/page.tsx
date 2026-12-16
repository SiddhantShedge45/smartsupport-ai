import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TicketWorkspace } from "@/components/tickets/ticket-workspace";
import { mockTickets } from "@/lib/mock/tickets";

function TicketLoading() {
  return (
    <div className="mx-auto max-w-7xl py-10 text-sm text-muted-foreground">
      Loading ticket…
    </div>
  );
}

export function generateStaticParams() {
  return mockTickets.map(({ id }) => ({ ticketId: id }));
}

export default function TicketDetailsPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  return (
    <Suspense fallback={<TicketLoading />}>
      <ResolvedTicketDetails params={params} />
    </Suspense>
  );
}

async function ResolvedTicketDetails({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = await params;
  if (!/^SS-\d{5}$/.test(ticketId)) notFound();
  return <TicketWorkspace ticketId={ticketId} />;
}
