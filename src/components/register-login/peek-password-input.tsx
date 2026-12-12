import { createSignal } from 'solid-js'

import { Icon, eyeSlash, eye } from '../icons'

interface PasswordInputProps {
  id?: string
  placeholder?: string
  isRequired?: boolean
  minLength?: number
  setPassword: (value: string) => void
}

export function PeekPasswordInput(props: PasswordInputProps) {
  const [isShow, setIsShow] = createSignal(false)

  return (
    <div class="relative">
      <input
        id={props.id}
        placeholder={props.placeholder}
        required={props.isRequired}
        minlength={props.minLength}
        onInput={(e) => {
          props.setPassword(e.currentTarget.value)
        }}
        class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full rounded-none border bg-white py-3 pr-12 pl-4 focus:outline-none"
        type={isShow() ? 'text' : 'password'}
      />
      <button
        aria-label={isShow() ? 'Hide password' : 'Show password'}
        onClick={() => setIsShow(!isShow())}
        class="text-steel-500 hover:text-ink-900 absolute top-1/2 right-1 -translate-y-1/2 transform p-2"
        type="button"
      >
        {isShow() ? (
          <Icon
            path={eye}
            class="size-6"
          />
        ) : (
          <Icon
            path={eyeSlash}
            class="size-6"
          />
        )}
      </button>
    </div>
  )
}
