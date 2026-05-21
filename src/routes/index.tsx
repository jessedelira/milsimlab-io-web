import { A } from '@solidjs/router'
import { Icon } from 'solid-heroicons'
import {
  arrowPath,
  bolt,
  check,
  chevronDown,
  codeBracket,
  documentDuplicate,
  puzzlePiece,
  serverStack,
  xMark,
} from 'solid-heroicons/outline'
import { createSignal, For, type JSX } from 'solid-js'

const FAQ_ITEMS: Array<{ question: string; answer: string }> = [
  {
    question:
      'Do I still need a game server, or does MilSimLab host one for me?',
    answer:
      'MilSimLab is the config builder, not the host. You still bring your own server — Nitrado, GTX, self-hosted, anywhere that runs Reforger. We make the serverconfig.json that runs on it.',
  },
  {
    question: 'What happens to my configs if I downgrade or cancel?',
    answer:
      "Your configs aren't deleted. Free users keep their 3-config slot and can still edit, copy, and download. Pro features (workshop lookup, shared collections, operation guides, image uploads) become read-only until you re-subscribe.",
  },
  {
    question:
      'Is the output a standard Reforger serverconfig.json, or some custom format?',
    answer:
      "Standard Bohemia serverconfig.json — exactly what Reforger expects. Copy it from the live preview into your server's config folder. No proprietary format, no lock-in, works on every host.",
  },
  {
    question: 'What happens when Reforger ships a new patch?',
    answer:
      'Mods auto-pin to latest unless you version-lock them, so most patches just work. We update the official scenarios list and field tooltips within a few days of each Reforger release.',
  },
  {
    question: 'Can my milsim group edit configs together?',
    answer:
      'Yes — Pro users create Collections, invite teammates by email or username, and co-edit configs together. Anyone can be invited and view (free or Pro), but only Pro accounts can edit. Personal configs stay personal.',
  },
]

export function LandingPage() {
  return (
    <div class="min-h-screen bg-white">
      {/* Top nav */}
      <header class="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <A
          href="/"
          class="text-lg font-semibold tracking-tight text-gray-900"
        >
          MilSim Lab
        </A>
        <nav class="flex items-center gap-2">
          <a
            href="#pricing"
            class="hidden rounded-full px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 sm:inline-block"
          >
            Pricing
          </a>
          <A
            href="/login"
            class="hidden rounded-full px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 sm:inline-block"
          >
            Sign in
          </A>
          <A
            href="/register"
            class="rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Get started
          </A>
        </nav>
      </header>

      {/* Hero */}
      <section class="mx-auto max-w-6xl px-6 pt-12 pb-24 sm:pt-20">
        <div class="mx-auto max-w-3xl text-center">
          <h1 class="text-5xl font-semibold tracking-tight text-gray-900 sm:text-7xl">
            Build Reforger configs
            <br />
            <span class="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              without touching JSON.
            </span>
          </h1>

          <p class="mx-auto mt-6 max-w-xl text-lg text-gray-600 sm:text-xl">
            Hand-editing serverconfig.json is miserable. MilSim Lab turns the
            workshop into a form — paste a mod ID, pick a scenario, copy a
            config that just works. No raw JSON, no 20 open tabs, no broken
            server on game night.
          </p>

          <div class="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <A
              href="/register"
              class="w-full rounded-full bg-gray-900 px-6 py-3 text-center text-base font-medium text-white shadow-sm hover:bg-gray-800 sm:w-auto"
            >
              Create your first config
            </A>
            <A
              href="/login"
              class="w-full rounded-full border border-gray-200 bg-white px-6 py-3 text-center text-base font-medium text-gray-700 hover:bg-gray-50 sm:w-auto"
            >
              Sign in
            </A>
          </div>

          <p class="mt-4 text-xs text-gray-400">
            Pro includes a 30-day free trial. Cancel anytime.
          </p>
        </div>

        {/* Visual mockup — stacked config cards */}
        <div class="relative mx-auto mt-20 max-w-4xl">
          <div class="absolute inset-x-0 -top-8 mx-auto h-64 max-w-2xl bg-gradient-to-b from-emerald-100/60 to-transparent blur-3xl" />
          <ConfigStackMockup />
        </div>
      </section>

      {/* Features */}
      <section class="border-t border-gray-100 bg-gray-50">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="mx-auto max-w-2xl text-center">
            <h2 class="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
              Made for milsim communities that run more than one scenario.
            </h2>
            <p class="mt-4 text-lg text-gray-600">
              If you've ever copy-pasted a serverconfig.json and prayed you
              didn't break it, this is for you.
            </p>
          </div>

          <div class="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={puzzlePiece}
              iconBg="bg-emerald-100 text-emerald-700"
              title="Paste an ID. Get the mod."
              body="Search by mod name or paste a workshop URL — we pull the version, scenarios, downloads, and preview straight from the source. No more juggling 20 browser tabs."
            />
            <FeatureCard
              icon={codeBracket}
              iconBg="bg-blue-100 text-blue-700"
              title="Form on the left. JSON on the right."
              body="Guided fields with wiki-backed tooltips on every option. A live JSON preview builds itself as you type and validation catches mistakes before save."
            />
            <FeatureCard
              icon={arrowPath}
              iconBg="bg-amber-100 text-amber-700"
              title="Versions and scenarios on autopilot."
              body="Auto-pin mods to latest so Reforger patches don't quietly break you. Pick from 31 official scenarios — or any scenario from a mod you've looked up — in one click."
            />
            <FeatureCard
              icon={documentDuplicate}
              iconBg="bg-rose-100 text-rose-700"
              title="A config per night, not per folder."
              body="Save a different config for Sunday Ops, training, and that one map you only play after midnight. Duplicate, edit, and switch between them in a click."
            />
            <FeatureCard
              icon={serverStack}
              iconBg="bg-purple-100 text-purple-700"
              title="Share with your group, not the world."
              body="Pro users can create collections, invite teammates, and co-edit configs together. Personal configs stay personal — shared ones are separate copies."
            />
            <FeatureCard
              icon={bolt}
              iconBg="bg-gray-200 text-gray-700"
              title="Campaign notes per config."
              body="A markdown notepad attached to every config: rules, briefings, ops orders. Lives with the config, not in a random Google Doc nobody can find."
            />
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section
        id="pricing"
        class="border-t border-gray-100 bg-white"
      >
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="mx-auto max-w-2xl text-center">
            <div class="mb-4 inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
              Pricing
            </div>
            <h2 class="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
              Simple pricing. Pick what fits.
            </h2>
            <p class="mt-4 text-lg text-gray-600">
              Start free. Upgrade when your library outgrows it.
            </p>
          </div>

          <div class="mx-auto mt-16 grid max-w-4xl gap-6 sm:grid-cols-2 lg:items-stretch">
            <PricingCard
              tier="Free"
              price="$0"
              cadence="forever"
              description="Personal configs for your own server."
              ctaLabel="Get started"
              ctaHref="/register"
              features={[
                { text: 'Up to 3 personal configs', included: true },
                { text: 'Form-first editor with wiki tooltips', included: true },
                { text: 'Live JSON preview & copy', included: true },
                { text: 'Auto-version pinning', included: true },
                { text: 'Workshop mod lookup & search', included: false },
                { text: 'Campaign guide (rich notes per config)', included: false },
                { text: 'Shared collections', included: false },
              ]}
            />
            <PricingCard
              tier="Pro"
              price="$4.99"
              cadence="per month"
              description="Unlimited configs + collections you can share with your group. First 30 days free."
              ctaLabel="Start 30-day free trial"
              ctaHref="/register?next=/checkout?tier=pro"
              highlighted
              badge="Most popular"
              features={[
                { text: '30-day free trial — cancel anytime', included: true },
                { text: 'Unlimited personal configs', included: true },
                { text: 'Workshop mod lookup & search', included: true },
                { text: 'Campaign guide per config', included: true },
                {
                  text: 'Create collections and share with other users',
                  included: true,
                },
                {
                  text: 'Other Pro accounts you invite can co-edit',
                  included: true,
                },
                { text: 'Email support', included: true },
                { text: 'Everything in Free', included: true },
              ]}
            />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section class="border-t border-gray-100 bg-gray-50">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="mx-auto max-w-2xl text-center">
            <div class="mb-4 inline-flex items-center rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600">
              FAQ
            </div>
            <h2 class="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
              Frequently asked questions
            </h2>
            <p class="mt-4 text-lg text-gray-600">
              Quick answers to what server admins ask before signing up.
            </p>
          </div>

          <div class="mx-auto mt-16 max-w-3xl">
            <For each={FAQ_ITEMS}>
              {(item) => (
                <FAQItem
                  question={item.question}
                  answer={item.answer}
                />
              )}
            </For>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section class="mx-auto max-w-4xl px-6 py-24 text-center">
        <h2 class="text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
          Your next op deserves better than Notepad.
          Leave the 
        </h2>
        <p class="mx-auto mt-4 max-w-xl text-lg text-gray-600">
          Spin up a config in minutes. Keep it forever.
        </p>
        <div class="mt-8 flex justify-center">
          <A
            href="/register"
            class="rounded-full bg-gray-900 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-gray-800"
          >
            Get started — it's free
          </A>
        </div>
      </section>

      {/* Footer */}
      <footer class="border-t border-gray-100">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-gray-500 sm:flex-row">
          <div class="flex items-center gap-2">
            <span class="font-medium text-gray-700">MilSim Lab</span>
            <span class="text-gray-400">·</span>
            <span>Not affiliated with Bohemia Interactive.</span>
          </div>
          <div class="flex items-center gap-5">
            <A
              href="/login"
              class="hover:text-gray-900"
            >
              Sign in
            </A>
            <A
              href="/register"
              class="hover:text-gray-900"
            >
              Get started
            </A>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FAQItem(props: { question: string; answer: string }) {
  const [open, setOpen] = createSignal(false)
  return (
    <div class="border-b border-gray-200">
      <button
        type="button"
        onClick={() => setOpen(!open())}
        class="flex w-full items-center justify-between gap-6 py-5 text-left"
        aria-expanded={open()}
      >
        <span class="text-base font-medium text-gray-900 sm:text-lg">
          {props.question}
        </span>
        <Icon
          path={chevronDown}
          class={`h-5 w-5 shrink-0 text-gray-500 transition-transform duration-200 ${
            open() ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open() && (
        <div class="pb-5 pr-10 text-sm leading-relaxed text-gray-600 sm:text-base">
          {props.answer}
        </div>
      )}
    </div>
  )
}

interface FeatureCardProps {
  icon: { path: JSX.Element; outline: boolean; mini: boolean }
  iconBg: string
  title: string
  body: string
}

function FeatureCard(props: FeatureCardProps) {
  return (
    <div class="rounded-2xl border border-gray-200 bg-white p-6">
      <div
        class={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${props.iconBg}`}
      >
        <Icon
          path={props.icon}
          class="h-5 w-5"
        />
      </div>
      <h3 class="mt-5 text-lg font-semibold text-gray-900">{props.title}</h3>
      <p class="mt-2 text-sm leading-relaxed text-gray-600">{props.body}</p>
    </div>
  )
}

function ConfigStackMockup() {
  return (
    <div class="relative">
      {/* Back card */}
      <div class="absolute inset-x-12 -top-6 h-40 rounded-2xl border border-gray-200 bg-white/60 shadow-sm" />
      {/* Middle card */}
      <div class="absolute inset-x-6 -top-3 h-44 rounded-2xl border border-gray-200 bg-white/80 shadow-sm" />

      {/* Front card */}
      <div class="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
        {/* Card header */}
        <div class="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div class="flex items-center gap-3">
            <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <Icon
                path={serverStack}
                class="h-5 w-5"
              />
            </div>
            <div>
              <div class="text-sm font-semibold text-gray-900">
                Op Lightfoot · Everon Nightfall
              </div>
              <div class="text-xs text-gray-500">
                32 players · 4 mods · last edited 2h ago
              </div>
            </div>
          </div>
          <span class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
            Live
          </span>
        </div>

        {/* Card body — config rows */}
        <div class="grid gap-3 px-6 py-5 sm:grid-cols-2">
          <ConfigRow
            label="Scenario"
            value="conflict_everon"
          />
          <ConfigRow
            label="Game version"
            value="latest"
            badge="auto"
          />
          <ConfigRow
            label="Max players"
            value="32"
          />
          <ConfigRow
            label="Crossplay"
            value="PC + Console"
          />
          <ConfigRow
            label="Server name"
            value="[MSL] Nightfall · EU"
          />
          <ConfigRow
            label="Region"
            value="EU-West"
          />
        </div>

        {/* Card footer */}
        <div class="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-6 py-3 text-xs text-gray-500">
          <span class="font-mono">serverconfig.json</span>
          <span>Saved · syncs with Reforger v1.3.4</span>
        </div>
      </div>
    </div>
  )
}

function ConfigRow(props: { label: string; value: string; badge?: string }) {
  return (
    <div class="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
      <span class="text-xs font-medium text-gray-500">{props.label}</span>
      <span class="flex items-center gap-2">
        <span class="font-mono text-xs text-gray-900">{props.value}</span>
        {props.badge && (
          <span class="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 uppercase">
            {props.badge}
          </span>
        )}
      </span>
    </div>
  )
}

interface PricingFeature {
  text: string
  included: boolean
}

function PricingCard(props: {
  tier: string
  price: string
  cadence?: string
  description: string
  features: PricingFeature[]
  ctaLabel: string
  ctaHref: string
  highlighted?: boolean
  badge?: string
  badgeTone?: 'dark' | 'amber'
}) {
  const badgeClass = () =>
    props.badgeTone === 'amber'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-gray-900 text-white'
  return (
    <div
      class={`relative flex flex-col rounded-2xl border p-8 ${
        props.highlighted
          ? 'border-gray-900 bg-white shadow-lg'
          : 'border-gray-200 bg-white'
      }`}
    >
      {props.badge && (
        <span
          class={`absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold tracking-wide uppercase ${badgeClass()}`}
        >
          {props.badge}
        </span>
      )}

      <div>
        <h3 class="text-lg font-semibold text-gray-900">{props.tier}</h3>
        <div class="mt-3 flex items-baseline gap-1">
          <span class="text-4xl font-semibold tracking-tight text-gray-900">
            {props.price}
          </span>
          {props.cadence && (
            <span class="text-sm text-gray-500">/ {props.cadence}</span>
          )}
        </div>
        <p class="mt-3 text-sm text-gray-600">{props.description}</p>
      </div>

      <A
        href={props.ctaHref}
        class={`mt-6 inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium ${
          props.highlighted
            ? 'bg-gray-900 text-white shadow-sm hover:bg-gray-800'
            : 'border border-gray-200 bg-white text-gray-900 hover:bg-gray-50'
        }`}
      >
        {props.ctaLabel}
      </A>

      <ul class="mt-8 space-y-3 border-t border-gray-100 pt-6">
        <For each={props.features}>
          {(f) => (
            <li class="flex items-start gap-2.5">
              <Icon
                path={f.included ? check : xMark}
                class={`h-4 w-4 shrink-0 ${
                  f.included ? 'text-emerald-500' : 'text-gray-300'
                }`}
              />
              <span
                class={`text-sm ${
                  f.included ? 'text-gray-700' : 'text-gray-400 line-through'
                }`}
              >
                {f.text}
              </span>
            </li>
          )}
        </For>
      </ul>
    </div>
  )
}
