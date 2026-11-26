import { useCallback, useEffect, useState } from "react";
import { Check, MessageSquare, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Review = {
  id: string;
  author_name: string;
  destination: string | null;
  rating: number;
  comment: string;
  created_at: string;
};

type Enquiry = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  destination: string | null;
  travel_month: string | null;
  message: string | null;
  status: string;
  created_at: string;
};

const enquiryStatuses = ["new", "in_progress", "responded", "closed"] as const;

export function EnquiryReviewModeration() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [reviewResult, enquiryResult] = await Promise.all([
      supabase.from("reviews").select("id,author_name,destination,rating,comment,created_at").eq("approved", false).order("created_at", { ascending: false }).limit(50),
      supabase.from("enquiries").select("id,name,phone,email,destination,travel_month,message,status,created_at").order("created_at", { ascending: false }).limit(50),
    ]);

    if (reviewResult.error || enquiryResult.error) {
      setLoadError(true);
    } else {
      setLoadError(false);
      setReviews((reviewResult.data ?? []) as Review[]);
      setEnquiries((enquiryResult.data ?? []) as Enquiry[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function moderateReview(id: string, approve: boolean) {
    setBusyId(id);
    if (!approve && !window.confirm("Remove this review? It will not be shown publicly.")) {
      setBusyId(null);
      return;
    }

    const result = approve
      ? await supabase.from("reviews").update({ approved: true }).eq("id", id)
      : await supabase.from("reviews").delete().eq("id", id);
    setBusyId(null);
    if (result.error) {
      toast.error("That review could not be updated.");
      return;
    }
    toast.success(approve ? "Review approved." : "Review removed.");
    await load();
  }

  async function updateEnquiry(id: string, status: string) {
    setBusyId(id);
    const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
    setBusyId(null);
    if (error) {
      toast.error("The enquiry status could not be updated.");
      return;
    }
    setEnquiries((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    toast.success("Enquiry status updated.");
  }

  return (
    <div className="space-y-8">
      <section className="border-y border-border py-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold"><Star className="size-5 text-gold" /> Traveller reviews</h2>
            <p className="mt-1 text-sm text-muted-foreground">Approve a review before it appears on the website.</p>
          </div>
          <span className="text-sm text-muted-foreground">{reviews.length} awaiting review</span>
        </header>
        {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : loadError ? <p className="text-sm text-destructive">Could not load moderation items. Check your admin access and try again.</p> : reviews.length === 0 ? <p className="text-sm text-muted-foreground">No reviews are waiting for approval.</p> : (
          <ul className="divide-y divide-border">
            {reviews.map((review) => (
              <li key={review.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">{review.author_name}{review.destination ? <span className="font-normal text-muted-foreground"> · {review.destination}</span> : null}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-gold" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }, (_, index) => <Star key={index} className="size-3 fill-current" />)}
                    <span className="ml-1 text-muted-foreground">{new Date(review.created_at).toLocaleDateString()}</span>
                  </p>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{review.comment}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" disabled={busyId === review.id} onClick={() => void moderateReview(review.id, true)}><Check /> Approve</Button>
                  <Button size="sm" variant="outline" disabled={busyId === review.id} aria-label={`Remove review by ${review.author_name}`} onClick={() => void moderateReview(review.id, false)}><Trash2 /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-b border-border pb-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold"><MessageSquare className="size-5 text-primary" /> Trip enquiries</h2>
            <p className="mt-1 text-sm text-muted-foreground">Review contact details and keep each request’s progress up to date.</p>
          </div>
          <span className="text-sm text-muted-foreground">Latest {enquiries.length}</span>
        </header>
        {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : loadError ? <p className="text-sm text-destructive">Could not load enquiries. Check your admin access and try again.</p> : enquiries.length === 0 ? <p className="text-sm text-muted-foreground">No trip enquiries yet.</p> : (
          <ul className="divide-y divide-border">
            {enquiries.map((enquiry) => (
              <li key={enquiry.id} className="grid gap-3 py-4 lg:grid-cols-[1fr_auto] lg:items-start">
                <div className="min-w-0">
                  <p className="font-semibold">{enquiry.name}<span className="font-normal text-muted-foreground"> · {enquiry.destination || "Destination undecided"}</span></p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <a className="underline underline-offset-2" href={`tel:${enquiry.phone}`}>{enquiry.phone}</a>
                    {enquiry.email ? <> · <a className="underline underline-offset-2" href={`mailto:${enquiry.email}`}>{enquiry.email}</a></> : null}
                    {enquiry.travel_month ? ` · ${enquiry.travel_month}` : ""}
                  </p>
                  {enquiry.message ? <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed">{enquiry.message}</p> : null}
                  <p className="mt-2 text-xs text-muted-foreground">{new Date(enquiry.created_at).toLocaleDateString()}</p>
                </div>
                <label className="text-sm font-medium">
                  Request status
                  <select
                    value={enquiry.status}
                    disabled={busyId === enquiry.id}
                    onChange={(event) => void updateEnquiry(enquiry.id, event.target.value)}
                    className="mt-1 block h-10 w-full rounded-md border border-input bg-background px-3 lg:min-w-40"
                  >
                    {!enquiryStatuses.includes(enquiry.status as typeof enquiryStatuses[number]) ? <option value={enquiry.status}>{enquiry.status}</option> : null}
                    {enquiryStatuses.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}