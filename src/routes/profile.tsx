import { createSignal, Show } from 'solid-js'

import { createPortalSession } from '../api/services/billing.service'
import {
  changePassword,
  changeUsername,
  confirmEmailChange,
  deleteAccount,
  requestEmailChange,
} from '../api/services/profile.service'
import { Icon, check, exclamationTriangle } from '../components/icon'
import { useAuth } from '../contexts/auth-context'
import {
  accessState,
  hasActiveSubscription,
  trialDaysRemaining,
} from '../utils/access'

/**
 * Account settings. Lives at /profile. Surfaces:
 *  - read-only account summary (username, email, plan, verified)
 *  - 2-step email change (request code → confirm code; email only swaps on
 *    confirm so a typo can't lock the user out)
 *  - password change (current password required; other sessions invalidated)
 *  - username change (uniqueness enforced server-side)
 *  - links out to Stripe portal + account deletion
 */
export function ProfilePage() {
  const { user, setUser } = useAuth()

  return (
    <div class="bg-steel-50 min-h-screen">
      <main class="mx-auto max-w-3xl px-6 py-12">
        <div>
          <p class="tac-label text-steel-500">Account settings</p>
          <h1 class="text-ink-900 mt-2 text-4xl font-extrabold tracking-tight uppercase">
            Your profile
          </h1>
          <p class="text-steel-600 mt-2 text-base">
            Manage how you sign in to MilSim Lab and what other people see.
          </p>
        </div>

        <div class="mt-10 space-y-6">
          <AccountSummaryCard />
          <ChangeEmailCard onChanged={(u) => setUser(u)} />
          <ChangePasswordCard />
          <ChangeUsernameCard
            currentUsername={user()?.username ?? ''}
            onChanged={(u) =>
              setUser((prev) =>
                prev ? { ...prev, username: u.username } : prev,
              )
            }
          />
          <SubscriptionCard />
          <DangerZoneCard />
        </div>
      </main>
    </div>
  )
}

/* ===========================================================
 * Read-only summary
 * =========================================================== */

function AccountSummaryCard() {
  const { user } = useAuth()
  const access = () => accessState(user())
  const planLabel = () => {
    switch (access()) {
      case 'subscribed':
        return 'Pro'
      case 'trial':
        return `Trial, ${trialDaysRemaining(user())} days left`
      default:
        return 'Read-only'
    }
  }
  const verified = () => Boolean(user()?.emailVerifiedAt)

  return (
    <section class="border-steel-200 rounded-sm border bg-white p-6">
      <h2 class="tac-label text-steel-500">Account</h2>
      <p class="text-steel-500 mt-1 text-xs">
        Read-only snapshot of who you are on MilSim Lab.
      </p>

      <dl class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SummaryField
          label="Username"
          value={user()?.username ?? 'Not set'}
        />
        <SummaryField
          label="Email"
          value={user()?.email ?? 'Not set'}
          trailing={
            <Show
              when={verified()}
              fallback={
                <span class="tac-label border-steel-300 text-steel-500 rounded-none border px-2 py-0.5">
                  Unverified
                </span>
              }
            >
              <span class="tac-label rounded-none border border-olive-600 px-2 py-0.5 text-olive-600">
                Verified
              </span>
            </Show>
          }
        />
        <SummaryField
          label="Plan"
          value={planLabel()}
          trailing={
            <Show when={access() === 'subscribed'}>
              <span class="tac-label rounded-none border border-olive-600 px-2 py-0.5 text-olive-600">
                Pro
              </span>
            </Show>
          }
        />
        <SummaryField
          label="Member since"
          value={
            user()?.dateCreated
              ? new Date(user()!.dateCreated).toLocaleDateString()
              : 'Not set'
          }
        />
      </dl>
    </section>
  )
}

function SummaryField(props: {
  label: string
  value: string
  trailing?: ReturnType<typeof Show>
}) {
  return (
    <div>
      <dt class="tac-label text-steel-500">{props.label}</dt>
      <dd class="text-ink-900 mt-1.5 flex items-center gap-2 text-sm font-semibold">
        <span class="truncate">{props.value}</span>
        {props.trailing}
      </dd>
    </div>
  )
}

/* ===========================================================
 * Change email, 2-step
 * =========================================================== */

function ChangeEmailCard(props: {
  onChanged: (
    u: ReturnType<typeof useAuth>['user'] extends () => infer T ? T : never,
  ) => void
}) {
  const { user } = useAuth()
  const [step, setStep] = createSignal<'request' | 'confirm'>('request')
  const [newEmail, setNewEmail] = createSignal('')
  const [code, setCode] = createSignal('')
  const [submitting, setSubmitting] = createSignal(false)
  const [error, setError] = createSignal<string | undefined>()
  const [savedNotice, setSavedNotice] = createSignal(false)

  async function handleRequest(e: SubmitEvent) {
    e.preventDefault()
    setError(undefined)
    setSubmitting(true)
    try {
      await requestEmailChange(newEmail().trim())
      setStep('confirm')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send code.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirm(e: SubmitEvent) {
    e.preventDefault()
    if (code().length !== 6) {
      setError('Enter all 6 digits.')
      return
    }
    setError(undefined)
    setSubmitting(true)
    try {
      const updated = await confirmEmailChange(code())
      props.onChanged(updated)
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 2500)
      setStep('request')
      setNewEmail('')
      setCode('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm code.')
    } finally {
      setSubmitting(false)
    }
  }

  function cancelPending() {
    setStep('request')
    setCode('')
    setError(undefined)
  }

  return (
    <section class="border-steel-200 rounded-sm border bg-white p-6">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="tac-label text-steel-500">Change email</h2>
          <p class="text-steel-500 mt-1 text-xs">
            We'll send a 6-digit code to the new address. Your current email
            stays active until you confirm.
          </p>
        </div>
        <Show when={savedNotice()}>
          <span class="tac-label inline-flex items-center gap-1 rounded-none border border-olive-600 px-2 py-1 text-olive-600">
            <Icon
              path={check}
              class="h-3.5 w-3.5"
            />
            Saved
          </span>
        </Show>
      </div>

      <Show
        when={step() === 'confirm'}
        fallback={
          <form
            class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={handleRequest}
          >
            <div class="flex-1">
              <label
                class="tac-label text-steel-500 block"
                for="new-email"
              >
                New email
              </label>
              <input
                id="new-email"
                type="email"
                required
                placeholder={user()?.email ?? 'you@example.com'}
                value={newEmail()}
                onInput={(e) => setNewEmail(e.currentTarget.value)}
                class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 mt-2 w-full rounded-sm border bg-white px-4 py-2.5 text-sm focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting() || !newEmail().includes('@')}
              class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-300 rounded-none px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed"
            >
              {submitting() ? 'Sending…' : 'Send code'}
            </button>
          </form>
        }
      >
        <form
          class="mt-5 space-y-3"
          onSubmit={handleConfirm}
        >
          <p class="text-steel-700 text-sm">
            We sent a code to{' '}
            <span class="text-ink-900 font-semibold">{newEmail()}</span>. Enter
            it below to finish the change.
          </p>
          <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div class="flex-1">
              <label
                class="tac-label text-steel-500 block"
                for="email-code"
              >
                Verification code
              </label>
              <input
                id="email-code"
                type="text"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength={6}
                value={code()}
                onInput={(e) => {
                  const next = e.currentTarget.value
                    .replace(/\D/g, '')
                    .slice(0, 6)
                  setCode(next)
                  if (error()) setError(undefined)
                }}
                class="border-steel-300 text-ink-900 focus:border-ink-900 mt-2 w-full rounded-sm border bg-white px-4 py-2.5 text-center font-mono text-lg tracking-[0.4em] focus:outline-none"
                placeholder="000000"
              />
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                onClick={cancelPending}
                class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting() || code().length !== 6}
                class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-300 rounded-none px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed"
              >
                {submitting() ? 'Confirming…' : 'Confirm'}
              </button>
            </div>
          </div>
        </form>
      </Show>

      <Show when={error()}>
        <p class="mt-3 text-sm text-red-700">{error()}</p>
      </Show>
    </section>
  )
}

/* ===========================================================
 * Change password
 * =========================================================== */

function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = createSignal('')
  const [newPassword, setNewPassword] = createSignal('')
  const [confirmNewPassword, setConfirmNewPassword] = createSignal('')
  const [submitting, setSubmitting] = createSignal(false)
  const [error, setError] = createSignal<string | undefined>()
  const [savedNotice, setSavedNotice] = createSignal(false)

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    setError(undefined)
    if (newPassword().length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (newPassword() !== confirmNewPassword()) {
      setError('New passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await changePassword(currentPassword(), newPassword())
      setCurrentPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 2500)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to change password.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section class="border-steel-200 rounded-sm border bg-white p-6">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="tac-label text-steel-500">Change password</h2>
          <p class="text-steel-500 mt-1 text-xs">
            Other devices you're signed in on will be logged out.
          </p>
        </div>
        <Show when={savedNotice()}>
          <span class="tac-label inline-flex items-center gap-1 rounded-none border border-olive-600 px-2 py-1 text-olive-600">
            <Icon
              path={check}
              class="h-3.5 w-3.5"
            />
            Saved
          </span>
        </Show>
      </div>

      <form
        class="mt-5 space-y-3"
        onSubmit={handleSubmit}
      >
        <div>
          <label
            class="tac-label text-steel-500 block"
            for="current-password"
          >
            Current password
          </label>
          <input
            id="current-password"
            type="password"
            autocomplete="current-password"
            required
            value={currentPassword()}
            onInput={(e) => setCurrentPassword(e.currentTarget.value)}
            class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 mt-2 w-full rounded-sm border bg-white px-4 py-2.5 text-sm focus:outline-none"
          />
        </div>
        <div>
          <label
            class="tac-label text-steel-500 block"
            for="new-password"
          >
            New password
          </label>
          <input
            id="new-password"
            type="password"
            autocomplete="new-password"
            minlength={8}
            required
            value={newPassword()}
            onInput={(e) => setNewPassword(e.currentTarget.value)}
            class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 mt-2 w-full rounded-sm border bg-white px-4 py-2.5 text-sm focus:outline-none"
          />
        </div>
        <div>
          <label
            class="tac-label text-steel-500 block"
            for="confirm-new-password"
          >
            Confirm new password
          </label>
          <input
            id="confirm-new-password"
            type="password"
            autocomplete="new-password"
            minlength={8}
            required
            value={confirmNewPassword()}
            onInput={(e) => setConfirmNewPassword(e.currentTarget.value)}
            class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 mt-2 w-full rounded-sm border bg-white px-4 py-2.5 text-sm focus:outline-none"
          />
        </div>

        <Show when={error()}>
          <p class="text-sm text-red-700">{error()}</p>
        </Show>

        <div class="flex justify-end">
          <button
            type="submit"
            disabled={
              submitting() ||
              !currentPassword() ||
              !newPassword() ||
              !confirmNewPassword()
            }
            class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-300 rounded-none px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed"
          >
            {submitting() ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </section>
  )
}

/* ===========================================================
 * Change username
 * =========================================================== */

function ChangeUsernameCard(props: {
  currentUsername: string
  onChanged: (u: { id: string; username: string; email: string }) => void
}) {
  // Writable derived signal: follows the prop until the user types.
  const [username, setUsername] = createSignal(() => props.currentUsername)
  const [submitting, setSubmitting] = createSignal(false)
  const [error, setError] = createSignal<string | undefined>()
  const [savedNotice, setSavedNotice] = createSignal(false)

  const dirty = () => username().trim() !== props.currentUsername

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    setError(undefined)
    if (username().trim().length < 4) {
      setError('Username must be at least 4 characters.')
      return
    }
    setSubmitting(true)
    try {
      const updated = await changeUsername(username().trim())
      props.onChanged(updated)
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 2500)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to change username.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section class="border-steel-200 rounded-sm border bg-white p-6">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="tac-label text-steel-500">Change username</h2>
          <p class="text-steel-500 mt-1 text-xs">
            Other members see this when you share a collection.
          </p>
        </div>
        <Show when={savedNotice()}>
          <span class="tac-label inline-flex items-center gap-1 rounded-none border border-olive-600 px-2 py-1 text-olive-600">
            <Icon
              path={check}
              class="h-3.5 w-3.5"
            />
            Saved
          </span>
        </Show>
      </div>

      <form
        class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={handleSubmit}
      >
        <div class="flex-1">
          <label
            class="tac-label text-steel-500 block"
            for="username"
          >
            Username
          </label>
          <input
            id="username"
            type="text"
            required
            minlength={4}
            maxlength={32}
            value={username()}
            onInput={(e) => setUsername(e.currentTarget.value)}
            class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 mt-2 w-full rounded-sm border bg-white px-4 py-2.5 text-sm focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={submitting() || !dirty() || username().trim().length < 4}
          class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-300 rounded-none px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed"
        >
          {submitting() ? 'Saving…' : 'Save'}
        </button>
      </form>
      <Show when={error()}>
        <p class="mt-3 text-sm text-red-700">{error()}</p>
      </Show>
    </section>
  )
}

/* ===========================================================
 * Subscription link-out
 * =========================================================== */

function SubscriptionCard() {
  const { user } = useAuth()
  const [opening, setOpening] = createSignal(false)
  const access = () => accessState(user())
  const planLabel = () => {
    switch (access()) {
      case 'subscribed':
        return 'Pro'
      case 'trial':
        return `Trial, ${trialDaysRemaining(user())} days left`
      default:
        return 'Read-only'
    }
  }

  async function openPortal() {
    setOpening(true)
    try {
      const url = await createPortalSession()
      window.location.href = url
    } catch (err) {
      console.error('[billing] portal failed', err)
    } finally {
      setOpening(false)
    }
  }

  return (
    <section class="border-steel-200 rounded-sm border bg-white p-6">
      <h2 class="tac-label text-steel-500">Subscription</h2>
      <p class="text-steel-500 mt-1 text-xs">
        Update billing details, switch plans, or cancel anytime.
      </p>
      <div class="mt-5 flex flex-wrap items-center gap-3">
        <span class="tac-label border-steel-300 text-steel-600 inline-flex items-center rounded-none border px-3 py-1.5">
          Current plan: {planLabel()}
        </span>
        <Show
          when={hasActiveSubscription(user())}
          fallback={
            <a
              href="/checkout?tier=pro"
              class="bg-ink-900 hover:bg-ink-800 rounded-none px-5 py-2.5 text-sm font-semibold text-white"
            >
              {access() === 'trial'
                ? 'Subscribe to Pro'
                : 'Subscribe, $4.99/mo'}
            </a>
          }
        >
          <button
            type="button"
            onClick={() => void openPortal()}
            disabled={opening()}
            class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {opening() ? 'Opening…' : 'Manage subscription'}
          </button>
        </Show>
      </div>
    </section>
  )
}

/* ===========================================================
 * Danger zone
 * =========================================================== */

function DangerZoneCard() {
  const { user } = useAuth()
  const [open, setOpen] = createSignal(false)
  const [password, setPassword] = createSignal('')
  const [acknowledged, setAcknowledged] = createSignal(false)
  const [submitting, setSubmitting] = createSignal(false)
  const [error, setError] = createSignal<string | undefined>()

  const hasActiveSub = () => hasActiveSubscription(user())

  function reset() {
    setPassword('')
    setAcknowledged(false)
    setError(undefined)
    setSubmitting(false)
  }

  async function handleConfirm() {
    const u = user()
    if (!u || submitting()) return
    if (password().length === 0) {
      setError('Enter your password to confirm.')
      return
    }
    setSubmitting(true)
    setError(undefined)
    try {
      await deleteAccount(u.id, password())
      // Account is gone, server cleared sessions too. Drop the client
      // state and bounce to the public landing page.
      window.location.href = '/'
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete the account.',
      )
      setSubmitting(false)
    }
  }

  return (
    <>
      <section class="rounded-sm border border-red-300 bg-white p-6">
        <h2 class="tac-label text-red-700">Danger zone</h2>
        <p class="text-steel-600 mt-1 text-xs">
          Deleting your account is permanent. All your configs, collections,
          uploaded images, and operation guides go with it.
        </p>
        <Show when={hasActiveSub()}>
          <p class="mt-2 inline-flex items-start gap-1.5 text-xs text-red-700">
            <Icon
              path={exclamationTriangle}
              class="mt-0.5 h-3.5 w-3.5 shrink-0"
            />
            <span>
              You're on <span class="font-semibold">Pro</span>. Deleting your
              account will{' '}
              <span class="font-semibold">
                cancel your subscription immediately
              </span>{' '}
              , any remaining trial or billing period is forfeited.
            </span>
          </p>
        </Show>
        <div class="mt-5">
          <button
            type="button"
            onClick={() => {
              reset()
              setOpen(true)
            }}
            class="rounded-none border border-red-300 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            Delete account…
          </button>
        </div>
      </section>

      <Show when={open()}>
        <div
          onClick={() => !submitting() && setOpen(false)}
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            class="border-steel-200 w-full max-w-md overflow-hidden rounded-sm border bg-white shadow-2xl"
          >
            <div class="border-steel-200 border-b px-6 py-5">
              <h3 class="text-ink-900 text-base font-bold tracking-tight">
                Delete your account?
              </h3>
              <p class="text-steel-600 mt-1 text-sm">
                This action can't be undone.
              </p>
            </div>
            <div class="text-steel-700 space-y-4 px-6 py-5 text-sm">
              <div>
                <p class="text-ink-900 font-semibold">What gets deleted:</p>
                <ul class="text-steel-600 mt-2 list-disc space-y-1 pl-5">
                  <li>All your personal configs and their attached images</li>
                  <li>All collections you own (members are removed)</li>
                  <li>Your operation guides and account metadata</li>
                  <Show when={hasActiveSub()}>
                    <li class="text-red-700">
                      <span class="font-semibold">Your Pro subscription</span>,
                      canceled in Stripe right away. Remaining trial /
                      billing-period time is{' '}
                      <span class="font-semibold">not refunded</span>.
                    </li>
                  </Show>
                </ul>
              </div>

              <label class="text-steel-700 flex items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={acknowledged()}
                  onChange={(e) => setAcknowledged(e.currentTarget.checked)}
                  disabled={submitting()}
                  class="border-steel-300 mt-0.5 h-4 w-4 rounded-none"
                />
                <span>
                  {hasActiveSub()
                    ? 'I understand this permanently deletes my data and cancels my Pro subscription.'
                    : 'I understand this permanently deletes my data.'}
                </span>
              </label>

              <div>
                <label class="tac-label text-steel-500 block">
                  Enter your password to confirm
                </label>
                <input
                  type="password"
                  value={password()}
                  onInput={(e) => {
                    setPassword(e.currentTarget.value)
                    setError(undefined)
                  }}
                  disabled={submitting()}
                  autocomplete="current-password"
                  class="border-steel-300 text-ink-900 focus:border-ink-900 mt-2 w-full rounded-sm border bg-white px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <Show when={error()}>
                <p class="text-sm text-red-700">{error()}</p>
              </Show>
            </div>
            <div class="border-steel-200 bg-steel-50 flex items-center justify-end gap-2 border-t px-6 py-3">
              <button
                type="button"
                onClick={() => {
                  if (!submitting()) {
                    setOpen(false)
                  }
                }}
                disabled={submitting()}
                class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirm()}
                disabled={
                  !acknowledged() || password().length === 0 || submitting()
                }
                class="rounded-none bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                {submitting()
                  ? 'Deleting…'
                  : hasActiveSub()
                    ? 'Delete account & cancel subscription'
                    : 'Permanently delete'}
              </button>
            </div>
          </div>
        </div>
      </Show>
    </>
  )
}
