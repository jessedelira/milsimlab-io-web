import { A } from '@solidjs/router'
import { Icon } from 'solid-heroicons'
import {
  arrowRight,
  check,
  chevronDown,
  documentDuplicate,
  puzzlePiece,
  serverStack,
  xMark,
} from 'solid-heroicons/outline'
import { createSignal, For, type JSX } from 'solid-js'

const FAQ_ITEMS: Array<{ question: string; answer: string }> = [
  {
    question: 'Do I need a credit card to start?',
    answer:
      'No. Every account starts with a 14-day free trial, full access to everything, no card required and nothing to cancel. You only enter payment details when you decide to keep going at $4.99/mo after the trial.',
  },
  {
    question:
      'Do I still need a game server, or does MilSimLab host one for me?',
    answer:
      'MilSimLab is the config builder, not the host. You still bring your own server, Nitrado, GTX, self-hosted, anywhere that runs Reforger. We make the serverconfig.json that runs on it.',
  },
  {
    question: 'What happens to my configs when the trial ends or I cancel?',
    answer:
      "Your configs are never deleted. When your trial ends (or you cancel) your account goes read-only. You can still view, copy, and download every config you built. Creating and editing configs, workshop lookup, shared collections, operation guides, and image uploads pause until you subscribe.",
  },
  {
    question:
      'Is the output a standard Reforger serverconfig.json, or some custom format?',
    answer:
      "Standard Bohemia serverconfig.json, exactly what Reforger expects. Copy it from the live preview into your server's config folder. No proprietary format, no lock-in, works on every host.",
  },
  {
    question: 'What happens when Reforger ships a new patch?',
    answer:
      'Mods auto-pin to latest unless you version-lock them, so most patches keep working. We update the official scenarios list and field tooltips within a few days of each Reforger release.',
  },
  {
    question: "Can people who aren't members see the operation briefing?",
    answer:
      'Yes. Publish any operation guide as a read-only share link and send it however you like. Anyone with the link sees the guide text and images, nothing else (no passwords or server settings), and you can disable the link anytime.',
  },
  {
    question: 'Can my milsim group edit configs together?',
    answer:
      'Yes, during your trial or on Pro you create Collections, invite teammates by email or username, and co-edit configs together. Anyone you invite can view, but editing a shared config needs an active trial or subscription. Personal configs stay personal.',
  },
]

export function LandingPage() {
  return (
    <div class="min-h-screen bg-steel-50 text-ink-900">
      {/* Top nav */}
      <header class="border-b border-ink-800 bg-ink-950 text-steel-100">
        <div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <A
            href="/"
            class="flex items-center gap-2.5"
          >
            <span class="flex h-7 w-7 items-center justify-center border border-brass-500 text-brass-400">
              <Icon
                path={serverStack}
                class="h-4 w-4"
              />
            </span>
            <span class="text-base font-black tracking-tight text-white uppercase">
              MilSim Lab
            </span>
          </A>
          <nav class="flex items-center gap-1">
            <a
              href="#pricing"
              class="hidden tac-label px-4 py-2 text-steel-300 hover:text-white sm:inline-block"
            >
              Pricing
            </a>
            <A
              href="/login"
              class="hidden tac-label px-4 py-2 text-steel-300 hover:text-white sm:inline-block"
            >
              Sign in
            </A>
            <A
              href="/register"
              class="tac-label rounded-none bg-olive-600 px-4 py-2.5 text-white hover:bg-olive-500"
            >
              Get started
            </A>
          </nav>
        </div>
      </header>

      {/* Hero, dark command surface */}
      <section class="relative overflow-hidden border-b border-ink-800 bg-ink-950 text-white">
        {/* Faint grid / coordinate motif */}
        <div
          class="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            'background-image':
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            'background-size': '48px 48px',
          }}
        />
        <div class="relative mx-auto max-w-6xl px-6 pt-20 pb-24 sm:pt-28">
          <div class="max-w-3xl">
            <p class="tac-label text-olive-400">01 / REFORGER SERVER CONFIG</p>
            <h1 class="mt-5 text-5xl font-black tracking-tighter text-white uppercase sm:text-7xl">
              Build Reforger configs.
              <br />
              <span class="text-olive-400">Without hand-editing JSON.</span>
            </h1>

            <p class="mt-7 max-w-xl text-lg leading-relaxed text-steel-300">
              MilSim Lab turns the Reforger workshop into a form: paste a mod ID,
              pick a scenario, and copy a valid serverconfig.json. No more
              hand-editing a blank file.
            </p>

            <div class="mt-10 flex flex-col gap-3 sm:flex-row">
              <A
                href="/register"
                class="tac-label inline-flex items-center justify-center gap-2 rounded-none bg-olive-600 px-7 py-4 text-white hover:bg-olive-500"
              >
                Create your first config
                <Icon
                  path={arrowRight}
                  class="h-4 w-4"
                />
              </A>
              <A
                href="/login"
                class="tac-label inline-flex items-center justify-center rounded-none border border-steel-700 px-7 py-4 text-steel-200 hover:border-steel-500 hover:text-white"
              >
                Sign in
              </A>
            </div>

            <p class="mt-5 font-mono text-xs text-steel-400">
              14-day free trial, full access, no credit card. $4.99/mo after,
              cancel anytime.
            </p>
          </div>

          {/* Visual mockup, config dossier */}
          <div class="mt-16 max-w-3xl">
            <ConfigStackMockup />
          </div>
        </div>
      </section>

      {/* Features */}
      <section class="border-b border-steel-200 bg-steel-50">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-b border-steel-200 pb-8">
            <p class="tac-label text-steel-500">02 / CAPABILITIES</p>
            <h2 class="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-4xl">
              Built for groups that run more than one scenario.
            </h2>
            <p class="mt-4 max-w-xl text-lg text-steel-600">
              Manage each scenario&apos;s mods, settings, and notes in one place.
            </p>
          </div>

          <div class="mt-12 grid gap-px overflow-hidden border border-steel-200 bg-steel-200 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              index="A-01"
              icon={puzzlePiece}
              title="Paste an ID. Get the mod."
              body="Search by mod name or paste a workshop URL. We pull the version, scenarios, downloads, and preview straight from the source."
            />
            <FeatureCard
              index="A-02"
              icon={documentDuplicate}
              title="One config per scenario."
              body="Keep separate configs for Sunday ops, training, and one-off events. Duplicate, edit, and switch between them in a click."
            />
            <FeatureCard
              index="A-03"
              icon={serverStack}
              title="Share with your group, not the world."
              body="Create collections, invite teammates, and co-edit configs together. Personal configs stay personal; shared ones are separate copies."
            />
          </div>
        </div>
      </section>

      {/* Share */}
      <section class="border-b border-ink-800 bg-ink-950 text-white">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p class="tac-label text-olive-400">03 / SHARE</p>
              <h2 class="mt-3 text-3xl font-extrabold tracking-tight text-white uppercase sm:text-4xl">
                Brief your whole op with one link.
              </h2>
              <p class="mt-5 max-w-xl text-lg leading-relaxed text-steel-300">
                Publish any operation guide as a read-only page and drop the
                link in Discord. No PDFs, no emails, no logins. Everyone joining
                sees the briefing, rules, and images straight from MilSim Lab,
                while your passwords and server settings stay private.
              </p>
              <A
                href="/register"
                class="tac-label mt-8 inline-flex items-center gap-2 rounded-none bg-olive-600 px-6 py-3.5 text-white hover:bg-olive-500"
              >
                Start your free trial
                <Icon
                  path={arrowRight}
                  class="h-4 w-4"
                />
              </A>
            </div>

            {/* Faux read-only briefing link */}
            <div class="border border-ink-800 bg-ink-900 p-6">
              <p class="tac-label text-steel-500">Read-only briefing</p>
              <div class="mt-3 flex items-center gap-2 overflow-hidden border border-ink-800 bg-ink-950 px-3 py-2.5 font-mono text-sm text-olive-300">
                <Icon
                  path={documentDuplicate}
                  class="h-4 w-4 shrink-0 text-steel-500"
                />
                <span class="truncate">milsimlab.io/g/a8Kd2Pq7</span>
              </div>
              <div class="mt-5 space-y-2">
                <div class="h-3 w-1/2 bg-ink-800" />
                <div class="h-2.5 w-full bg-ink-800/70" />
                <div class="h-2.5 w-5/6 bg-ink-800/70" />
                <div class="mt-3 grid grid-cols-3 gap-2">
                  <div class="aspect-video bg-ink-800" />
                  <div class="aspect-video bg-ink-800" />
                  <div class="aspect-video bg-ink-800" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section
        id="pricing"
        class="border-b border-steel-200 bg-white"
      >
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-b border-steel-200 pb-8">
            <p class="tac-label text-steel-500">04 / PRICING</p>
            <h2 class="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-4xl">
              One plan. Two weeks free.
            </h2>
            <p class="mt-4 max-w-xl text-lg text-steel-600">
              Start with full access for 14 days, no credit card. Keep going for
              $4.99/mo whenever you&apos;re ready.
            </p>
          </div>

          <div class="mx-auto mt-12 max-w-md overflow-hidden border border-steel-200 bg-steel-200">
            <PricingCard
              tier="Pro"
              price="$4.99"
              cadence="per month"
              tagline="Starts with a 14-day free trial, no card required."
              description="Everything MilSimLab does. Unlimited configs + collections you can share with your group."
              ctaLabel="Start your 14-day free trial"
              ctaHref="/register"
              highlighted
              badge="14-day free trial"
              features={[
                { text: '14 days free, no credit card', included: true },
                { text: 'Unlimited personal configs', included: true },
                { text: 'Form-first editor with wiki tooltips', included: true },
                { text: 'Workshop mod lookup & search', included: true },
                { text: 'Operation guides per config', included: true },
                {
                  text: 'Create collections and share with other users',
                  included: true,
                },
                { text: 'Co-edit shared configs with teammates', included: true },
                { text: 'Email support', included: true },
              ]}
            />
          </div>

          <p class="mt-8 border-l-2 border-olive-500 pl-4 text-sm leading-relaxed text-steel-600">
            <span class="font-semibold text-ink-900">
              No credit card to start.
            </span>{' '}
            When the trial ends, subscribe for $4.99/mo or stay read-only. Your
            configs are always yours to view and download.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section class="border-b border-steel-200 bg-steel-50">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-b border-steel-200 pb-8 text-center">
            <p class="tac-label text-steel-500">05 / FAQ</p>
            <h2 class="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-4xl">
              Frequently asked questions
            </h2>
            <p class="mx-auto mt-4 max-w-xl text-lg text-steel-600">
              Quick answers to what server admins ask before signing up.
            </p>
          </div>

          <div class="mx-auto mt-8 max-w-3xl">
            <For each={FAQ_ITEMS}>
              {(item, i) => (
                <FAQItem
                  index={i() + 1}
                  question={item.question}
                  answer={item.answer}
                />
              )}
            </For>
          </div>
        </div>
      </section>

      {/* Bottom CTA, dark */}
      <section class="border-b border-ink-800 bg-ink-950 text-white">
        <div class="mx-auto max-w-4xl px-6 py-24 text-center">
          <p class="tac-label text-olive-400">06 / DEPLOY</p>
          <h2 class="mx-auto mt-5 max-w-2xl text-4xl font-black tracking-tighter text-white uppercase sm:text-5xl">
            Build your first config.
          </h2>
          <p class="mx-auto mt-5 max-w-xl text-lg text-steel-300">
            Build it once. It&apos;s yours to keep.
          </p>
          <div class="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <A
              href="/register"
              class="tac-label inline-flex items-center justify-center gap-2 rounded-none bg-olive-600 px-7 py-4 text-white hover:bg-olive-500"
            >
              Start your free trial
              <Icon
                path={arrowRight}
                class="h-4 w-4"
              />
            </A>
            <A
              href="/login"
              class="tac-label inline-flex items-center justify-center rounded-none border border-steel-700 px-7 py-4 text-steel-200 hover:border-steel-500 hover:text-white"
            >
              Sign in
            </A>
          </div>
          <p class="mt-5 font-mono text-xs text-steel-400">
            14 days free, no credit card required.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer class="bg-ink-950 text-steel-400">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm sm:flex-row">
          <div class="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
            <span class="font-black tracking-tight text-white uppercase">
              MilSim Lab
            </span>
            <span class="hidden text-steel-700 sm:inline">/</span>
            <span class="font-mono text-xs">
              Not affiliated with Bohemia Interactive.
            </span>
          </div>
          <div class="flex items-center gap-6">
            <a
              href="#pricing"
              class="tac-label hover:text-white"
            >
              Pricing
            </a>
            <A
              href="/login"
              class="tac-label hover:text-white"
            >
              Sign in
            </A>
            <A
              href="/register"
              class="tac-label text-olive-400 hover:text-olive-300"
            >
              Get started
            </A>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FAQItem(props: { index: number; question: string; answer: string }) {
  const [open, setOpen] = createSignal(false)
  const num = () => String(props.index).padStart(2, '0')
  return (
    <div class="border-t border-steel-200 last:border-b">
      <button
        type="button"
        onClick={() => setOpen(!open())}
        class="flex w-full items-center justify-between gap-6 py-5 text-left"
        aria-expanded={open()}
      >
        <span class="flex items-baseline gap-4">
          <span class="font-mono text-xs text-steel-400">{num()}</span>
          <span class="text-base font-semibold text-ink-900 sm:text-lg">
            {props.question}
          </span>
        </span>
        <Icon
          path={chevronDown}
          class={`h-5 w-5 shrink-0 text-steel-500 transition-transform duration-200 ${
            open() ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open() && (
        <div class="pb-5 pl-10 text-sm leading-relaxed text-steel-600 sm:text-base">
          {props.answer}
        </div>
      )}
    </div>
  )
}

interface FeatureCardProps {
  index: string
  icon: { path: JSX.Element; outline: boolean; mini: boolean }
  title: string
  body: string
}

function FeatureCard(props: FeatureCardProps) {
  return (
    <div class="bg-white p-7">
      <div class="flex items-center justify-between">
        <span class="flex h-10 w-10 items-center justify-center border border-steel-300 text-ink-800">
          <Icon
            path={props.icon}
            class="h-5 w-5"
          />
        </span>
        <span class="font-mono text-xs text-steel-400">{props.index}</span>
      </div>
      <h3 class="mt-5 text-lg font-bold tracking-tight text-ink-900">
        {props.title}
      </h3>
      <p class="mt-2 text-sm leading-relaxed text-steel-600">{props.body}</p>
    </div>
  )
}

function ConfigStackMockup() {
  return (
    <div class="border border-ink-800 bg-ink-900 shadow-2xl">
      {/* Card header */}
      <div class="flex items-center justify-between border-b border-ink-800 px-6 py-4">
        <div class="flex items-center gap-3">
          <span class="flex h-9 w-9 items-center justify-center border border-olive-600 text-olive-400">
            <Icon
              path={serverStack}
              class="h-5 w-5"
            />
          </span>
          <div>
            <div class="text-sm font-bold tracking-tight text-white">
              Op Lightfoot · Everon Nightfall
            </div>
            <div class="font-mono text-xs text-steel-400">
              32 PLAYERS · 4 MODS · EDITED 2H AGO
            </div>
          </div>
        </div>
        <span class="tac-label border border-olive-600 px-2 py-1 text-olive-400">
          Live
        </span>
      </div>

      {/* Card body, config rows */}
      <div class="grid gap-px bg-ink-800 sm:grid-cols-2">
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
      <div class="flex items-center justify-between border-t border-ink-800 px-6 py-3">
        <span class="font-mono text-xs text-steel-300">serverconfig.json</span>
        <span class="font-mono text-xs text-steel-500">
          SAVED · REFORGER v1.3.4
        </span>
      </div>
    </div>
  )
}

function ConfigRow(props: { label: string; value: string; badge?: string }) {
  return (
    <div class="flex items-center justify-between bg-ink-900 px-6 py-3">
      <span class="tac-label text-steel-500">{props.label}</span>
      <span class="flex items-center gap-2">
        <span class="font-mono text-xs text-steel-100">{props.value}</span>
        {props.badge && (
          <span class="tac-label border border-olive-600 px-1.5 py-0.5 text-olive-400">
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
  tagline: string
  description: string
  features: PricingFeature[]
  ctaLabel: string
  ctaHref: string
  highlighted?: boolean
  badge?: string
}) {
  return (
    <div
      class={`relative flex flex-col p-8 ${
        props.highlighted ? 'bg-ink-950 text-white' : 'bg-white'
      }`}
    >
      <div class="flex items-center justify-between">
        <h3
          class={`tac-label ${
            props.highlighted ? 'text-olive-400' : 'text-steel-500'
          }`}
        >
          {props.tier}
        </h3>
        {props.badge && (
          <span class="tac-label border border-olive-500 px-2 py-1 text-olive-500">
            {props.badge}
          </span>
        )}
      </div>

      <div class="mt-5 flex items-baseline gap-1.5">
        <span
          class={`text-5xl font-black tracking-tighter ${
            props.highlighted ? 'text-white' : 'text-ink-900'
          }`}
        >
          {props.price}
        </span>
        {props.cadence && (
          <span
            class={`font-mono text-sm ${
              props.highlighted ? 'text-steel-400' : 'text-steel-500'
            }`}
          >
            / {props.cadence}
          </span>
        )}
      </div>

      <p
        class={`mt-3 text-sm font-semibold ${
          props.highlighted ? 'text-olive-400' : 'text-olive-600'
        }`}
      >
        {props.tagline}
      </p>
      <p
        class={`mt-1 text-sm ${
          props.highlighted ? 'text-steel-300' : 'text-steel-600'
        }`}
      >
        {props.description}
      </p>

      <A
        href={props.ctaHref}
        class={`tac-label mt-7 inline-flex w-full items-center justify-center rounded-none px-5 py-3.5 ${
          props.highlighted
            ? 'bg-olive-600 text-white hover:bg-olive-500'
            : 'bg-ink-900 text-white hover:bg-ink-800'
        }`}
      >
        {props.ctaLabel}
      </A>

      <ul
        class={`mt-8 space-y-3 border-t pt-6 ${
          props.highlighted ? 'border-ink-800' : 'border-steel-200'
        }`}
      >
        <For each={props.features}>
          {(f) => (
            <li class="flex items-start gap-2.5">
              <Icon
                path={f.included ? check : xMark}
                class={`h-4 w-4 shrink-0 ${
                  f.included
                    ? props.highlighted
                      ? 'text-olive-400'
                      : 'text-olive-600'
                    : 'text-steel-400'
                }`}
              />
              <span
                class={`text-sm ${
                  f.included
                    ? props.highlighted
                      ? 'text-steel-200'
                      : 'text-steel-700'
                    : 'text-steel-400 line-through'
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
