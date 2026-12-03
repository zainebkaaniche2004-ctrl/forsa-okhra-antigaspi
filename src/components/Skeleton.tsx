/* Reusable skeleton blocks — animate-pulse shimmer */

function Sk({ className }: { className: string }) {
  return <div className={`bg-medina/10 rounded-xl ${className}`} />;
}

/* ── Offer card (discover grid) ─────────────────── */
export function SkeletonOfferCard() {
  return (
    <div className="bg-jasmin rounded-2xl overflow-hidden shadow-sm border border-medina/5 flex flex-col animate-pulse">
      <div className="h-48 bg-medina/10" />
      <div className="p-5 flex flex-col gap-3 flex-1">
        <Sk className="h-4 w-3/4" />
        <Sk className="h-3 w-full" />
        <Sk className="h-3 w-5/6" />
        <div className="mt-2 space-y-2">
          <Sk className="h-3 w-1/2" />
          <Sk className="h-3 w-2/5" />
        </div>
        <div className="flex justify-between items-center pt-4 border-t border-medina/8 mt-auto">
          <Sk className="h-5 w-20" />
          <Sk className="w-10 h-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/* ── Conversation item (ClientMessages sidebar) ─── */
export function SkeletonConversationItem({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex items-center gap-3 border-b border-medina/5 animate-pulse ${compact ? 'px-3 py-3' : 'px-4 py-3.5'}`}>
      <Sk className={`${compact ? 'w-10 h-10' : 'w-12 h-12'} rounded-2xl shrink-0`} />
      <div className="flex-1 min-w-0 space-y-2">
        <Sk className={`h-3 ${compact ? 'w-24' : 'w-32'}`} />
        <Sk className={`h-2.5 ${compact ? 'w-32' : 'w-48'}`} />
      </div>
    </div>
  );
}

/* ── Business public page (food) ─────────────────── */
export function SkeletonBusinessPage() {
  return (
    <div className="w-full animate-pulse">
      <div className="h-52 bg-medina/10 w-full" />
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        <div className="flex items-center gap-4">
          <Sk className="w-20 h-20 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2">
            <Sk className="h-5 w-48" />
            <Sk className="h-3 w-32" />
            <Sk className="h-3 w-40" />
          </div>
        </div>
        <div className="space-y-2">
          <Sk className="h-3 w-full" />
          <Sk className="h-3 w-4/5" />
        </div>
        <div className="flex gap-2">
          {[1, 2, 3].map(i => <Sk key={i} className="h-9 w-24" />)}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="rounded-2xl overflow-hidden border border-medina/5">
              <Sk className="h-44 rounded-none" />
              <div className="p-4 space-y-2 bg-jasmin">
                <Sk className="h-4 w-3/4" />
                <Sk className="h-3 w-1/2" />
                <Sk className="h-5 w-20 mt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Business public page (non-food) ─────────────── */
export function SkeletonBusinessPageNonFood() {
  return (
    <div className="w-full animate-pulse">
      <div className="h-60 bg-medina/10 w-full" />
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        <div className="flex items-center gap-4">
          <Sk className="w-20 h-20 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2">
            <Sk className="h-5 w-48" />
            <Sk className="h-3 w-36" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pt-2">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className="rounded-2xl overflow-hidden border border-medina/5">
              <Sk className="aspect-square rounded-none" />
              <div className="p-3 space-y-1.5 bg-jasmin">
                <Sk className="h-3 w-4/5" />
                <Sk className="h-4 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Partner card (PartnersList) ─────────────────── */
export function SkeletonPartnerCard() {
  return (
    <div className="bg-jasmin rounded-2xl border border-medina/5 shadow-sm overflow-hidden animate-pulse">
      <Sk className="h-36 rounded-none" />
      <div className="p-4 space-y-2">
        <Sk className="h-4 w-3/4" />
        <Sk className="h-3 w-1/2" />
        <Sk className="h-3 w-2/3" />
      </div>
    </div>
  );
}

/* ── Food hub card (FoodHub grid 2-col) ──────────── */
export function SkeletonFoodHubCard() {
  return (
    <div className="bg-jasmin rounded-2xl border border-medina/8 overflow-hidden animate-pulse">
      <Sk className="aspect-square rounded-none" />
      <div className="p-3 space-y-2">
        <Sk className="h-3 w-4/5" />
        <Sk className="h-2.5 w-3/5" />
        <div className="flex justify-between items-center mt-1">
          <Sk className="h-4 w-16" />
          <Sk className="h-3 w-12" />
        </div>
      </div>
    </div>
  );
}

/* ── Favorite item (FavoritesPage list) ──────────── */
export function SkeletonFavoriteItem() {
  return (
    <div className="bg-jasmin rounded-2xl border border-medina/8 flex items-center gap-4 p-4 animate-pulse">
      <Sk className="w-14 h-14 rounded-xl shrink-0" />
      <div className="flex-1 space-y-2 min-w-0">
        <Sk className="h-4 w-40" />
        <Sk className="h-3 w-28" />
        <Sk className="h-3 w-24" />
      </div>
      <Sk className="w-8 h-8 rounded-full shrink-0" />
    </div>
  );
}
