import { Icon } from 'solid-heroicons'
import { eyeSlash, eye } from 'solid-heroicons/outline'
import { createSignal } from 'solid-js'
import { SetStoreFunction } from 'solid-js/store'

import { LoginForm } from '../../routes/login'

interface PasswordInputProps {
  id?: string
  placeholder?: string
  isRequired?: boolean
  minLength?: number
  setPassword: SetStoreFunction<LoginForm>
}

export function PeekPasswordInput(props: PasswordInputProps) {
  const [isShow, setIsShow] = createSignal(false)

  return (
    <div class="relative">
      <input
        id={props.id}
        placeholder={props.placeholder}
        required={props.isRequired}
        minLength={props.minLength}
        onInput={(e) => {
          props.setPassword('password', e.target.value)
        }}
        class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full rounded-none border bg-white px-4 py-3 focus:outline-none"
        type={isShow() ? 'text' : 'password'}
      />
      <button
        onClick={() => setIsShow(!isShow())}
        class="text-steel-500 hover:text-ink-900 absolute top-1/2 right-3 -translate-y-1/2 transform"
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
