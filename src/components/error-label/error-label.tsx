import { Icon } from 'solid-heroicons'
import { xMark } from 'solid-heroicons/outline'
import { Show } from 'solid-js'

interface Props {
  showErrorMessage: boolean
  handleCloseErrorMessage: () => void
}

export function ErrorLabel(props: Props) {
  return (
    <Show when={props.showErrorMessage}>
      <div class="flex items-center justify-between rounded-none border border-red-300 bg-red-50 px-4 py-3 text-red-700">
        <p class="tac-label text-red-700">Incorrect username or password</p>
        <button
          onClick={() => props.handleCloseErrorMessage()}
          class="ml-3 flex h-6 w-6 items-center justify-center rounded-none text-red-700 hover:bg-red-100"
          type="button"
        >
          <Icon
            path={xMark}
            class="size-4"
          />
        </button>
      </div>
    </Show>
  )
}
