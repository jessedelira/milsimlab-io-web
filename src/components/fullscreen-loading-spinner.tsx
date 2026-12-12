export function FullScreenLoadingSpinner() {
  return (
    <div class="bg-steel-50 flex h-screen w-full items-center justify-center">
      <div
        role="status"
        class="flex flex-col items-center gap-4"
      >
        <div class="border-steel-200 size-9 animate-spin rounded-full border-3 border-t-olive-600" />
        <span class="tac-label text-steel-500">Loading…</span>
      </div>
    </div>
  )
}
