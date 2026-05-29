export function FullScreenLoadingSpinner() {
  return (
    <div class="flex h-screen w-full items-center justify-center bg-steel-50">
      <div
        role="status"
        class="flex flex-col items-center gap-4"
      >
        <div class="h-10 w-10 bg-steel-100" />
        <span class="tac-label text-steel-500">Loading…</span>
      </div>
    </div>
  )
}
