// Silent boundary: returns null so the page's own skeletons
// (e.g. SalesHistorySkeleton, product-listing-skeleton) own the design.
// The file still gives Next a per-route Suspense boundary for streaming.
export default function GlobalLoading() {
  return null;
}
