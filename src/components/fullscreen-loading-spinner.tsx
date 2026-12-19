export function FullScreenLoadingSpinner() {
  return (
    <div class="bg-steel-50 flex h-screen w-full items-center justify-center">
      <div
        role="status"
        class="flex flex-col items-center gap-4"
      >
        <div class="bg-steel-100 h-10 w-10" />
        <span class="tac-label text-steel-500">Loading…</span>
      </div>
    </div>
  )
}
