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
    question:
      'Do I still need a game server, or does MilSimLab host one for me?',
    answer:
      'MilSimLab is the config builder, not the host. You still bring your own server, Nitrado, GTX, self-hosted, anywhere that runs Reforger. We make the serverconfig.json that runs on it.',
  },
  {
    question: 'What happens to my configs when my access ends?',
    answer:
      'Your configs are never deleted. If your trial ends without a Pro purchase, your account goes read-only. You can still view, copy, and download every config you built. Creating and editing configs, workshop lookup, shared collections, operation guides, and image uploads pause until you buy Pro — and once you do, access never ends.',
  },
  {
    question: 'What happens when Reforger ships a new patch?',
    answer:
      'We will review as quickly as we can to update config information to keep up with the latest docs BI provides',
  },
  {
    question: "Can people who aren't members see the operation briefing?",
    answer:
      'Yes. Publish any operation guide as a read-only share link and send it however you like. Anyone with the link sees the guide text and images, nothing else (no passwords or server settings), and you can disable the link anytime.',
  },
  {
    question: 'Can my milsim group edit configs together?',
    answer:
      'Yes, during your trial or on Pro you create Collections, invite teammates by email or username, and co-edit configs together. Anyone you invite can view, but editing a shared config needs an open trial or Pro. Personal configs stay personal.',
  },
]

export function LandingPage() {
  return (
    <div class="bg-steel-50 text-ink-900 min-h-screen">
      {/* Top nav */}
      <header class="border-ink-800 bg-ink-950 text-steel-100 border-b">
        <div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <A
            href="/"
            class="flex items-center gap-2.5"
          >
            <span class="border-brass-500 text-brass-400 flex h-7 w-7 items-center justify-center border">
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
              class="tac-label text-steel-300 hidden px-4 py-2 hover:text-white sm:inline-block"
            >
              Pricing
            </a>
            <A
              href="/login"
              class="tac-label text-steel-300 hidden px-4 py-2 hover:text-white sm:inline-block"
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
      <section class="border-ink-800 bg-ink-950 relative overflow-hidden border-b text-white">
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

            <p class="text-steel-300 mt-7 max-w-xl text-lg leading-relaxed">
              MilSim Lab turns the Reforger workshop into a form: paste a mod
              ID, pick a scenario, and copy a valid serverconfig.json. No more
              hand-editing a blank file.
            </p>
          </div>

          {/* Visual mockup, config dossier */}
          <div class="mt-16 max-w-3xl">
            <ConfigStackMockup />
          </div>
        </div>
      </section>

      {/* Features */}
      <section class="border-steel-200 bg-steel-50 border-b">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-steel-200 border-b pb-8">
            <p class="tac-label text-steel-500">02 / CAPABILITIES</p>
            <h2 class="text-ink-900 mt-3 max-w-2xl text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
              Built for groups that run more than one scenario.
            </h2>
            <p class="text-steel-600 mt-4 max-w-xl text-lg">
              Manage each scenario&apos;s mods, settings, and notes in one
              place.
            </p>
          </div>

          <div class="border-steel-200 bg-steel-200 mt-12 grid gap-px overflow-hidden border sm:grid-cols-2 lg:grid-cols-3">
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
              title="Share with your group"
              body="Create collections, invite teammates, and co-edit configs together. Personal configs stay personal; shared ones are separate copies."
            />
          </div>
        </div>
      </section>

      {/* Share */}
      <section class="border-ink-800 bg-ink-950 border-b text-white">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p class="tac-label text-olive-400">03 / SHARE</p>
              <h2 class="mt-3 text-3xl font-extrabold tracking-tight text-white uppercase sm:text-4xl">
                Brief your whole op with one link.
              </h2>
              <p class="text-steel-300 mt-5 max-w-xl text-lg leading-relaxed">
                Publish any operation guide as a read-only page and drop the
                link in Discord. No PDFs, no emails, no logins. Everyone joining
                sees the briefing, rules, and images straight from MilSim Lab,
                while your passwords and server settings stay private.
              </p>
            </div>

            {/* Faux read-only briefing link */}
            <div class="border-ink-800 bg-ink-900 border p-6">
              <p class="tac-label text-steel-500">Read-only briefing</p>
              <div class="border-ink-800 bg-ink-950 mt-3 flex items-center gap-2 overflow-hidden border px-3 py-2.5 font-mono text-sm text-olive-300">
                <Icon
                  path={documentDuplicate}
                  class="text-steel-500 h-4 w-4 shrink-0"
                />
                <span class="truncate">milsimlab.io/g/a8Kd2Pq7</span>
              </div>
              <div class="mt-5 space-y-2">
                <div class="bg-ink-800 h-3 w-1/2" />
                <div class="bg-ink-800/70 h-2.5 w-full" />
                <div class="bg-ink-800/70 h-2.5 w-5/6" />
                <div class="mt-3 grid grid-cols-3 gap-2">
                  <div class="bg-ink-800 aspect-video" />
                  <div class="bg-ink-800 aspect-video" />
                  <div class="bg-ink-800 aspect-video" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section
        id="pricing"
        class="border-steel-200 border-b bg-white"
      >
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-steel-200 border-b pb-8">
            <p class="tac-label text-steel-500">04 / PRICING</p>
            <h2 class="text-ink-900 mt-3 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
              One price. No subscription.
            </h2>
            <p class="text-steel-600 mt-4 max-w-xl text-lg">
              Start with full access for 14 days, no credit card. Then one $20
              payment unlocks Pro for life — no renewals, no card on file.
            </p>
          </div>

          <div class="border-steel-200 bg-steel-200 mx-auto mt-12 grid max-w-4xl gap-px overflow-hidden border lg:grid-cols-2">
            <PricingCard
              tier="Pro"
              price="$20"
              cadence="one-time"
              tagline="Starts with a 14-day free trial, no card required."
              description="Everything MilSimLab does. Unlimited configs + collections you can share with your group. Pay once, own it forever."
              ctaLabel="Start your 14-day free trial"
              ctaHref="/register"
              highlighted
              badge="14-day free trial"
              features={[
                { text: '14 days free, no credit card', included: true },
                { text: 'One-time payment, never auto-renews', included: true },
                { text: 'Unlimited personal configs', included: true },
                {
                  text: 'Form-first editor with wiki tooltips',
                  included: true,
                },
                { text: 'Workshop mod lookup & search', included: true },
                { text: 'Operation guides per config', included: true },
                {
                  text: 'Create collections and share with other users',
                  included: true,
                },
                {
                  text: 'Co-edit shared configs with teammates',
                  included: true,
                },
                { text: 'Email support', included: true },
              ]}
            />
            <PricingCard
              tier="Supporter"
              price="$10"
              cadence="/year · optional"
              tagline="Back the project, get a direct line."
              badge="ADD-ON"
              description="For people who want MilSimLab to stick around. It doesn't change what the app can do — Pro already unlocks everything."
              ctaLabel="Become a Supporter"
              ctaHref="/checkout?plan=supporter"
              features={[
                { text: 'Priority support from the developer', included: true },
                {
                  text: 'Direct feature requests — your ideas top the list',
                  included: true,
                },
                { text: 'Keeps the servers running', included: true },
                { text: 'Cancel anytime, no questions', included: true },
              ]}
            />
          </div>

          <p class="text-steel-600 mt-8 border-l-2 border-olive-500 pl-4 text-sm leading-relaxed">
            <span class="text-ink-900 font-semibold">
              No credit card to start, no subscription needed.
            </span>{' '}
            When the trial ends, a one-time $20 unlocks Pro forever — or stay
            read-only. Your configs are always yours to view and download. Want
            to back the project? An optional Supporter add-on ($10/year) gets
            you priority support and a direct line for feature requests — it
            never gates features.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section class="border-steel-200 bg-steel-50 border-b">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-steel-200 pb-8 text-center">
            <p class="tac-label text-steel-500">05 / FAQ</p>
            <h2 class="text-ink-900 mt-3 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
              Frequently asked questions
            </h2>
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
      <section class="border-ink-800 bg-ink-950 border-b text-white">
        <div class="mx-auto max-w-4xl px-6 py-24 text-center">
          <p class="tac-label text-olive-400">06 / DEPLOY</p>
          <h2 class="mx-auto mt-5 max-w-2xl text-4xl font-black tracking-tighter text-white uppercase sm:text-5xl">
            Build your first config.
          </h2>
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
          </div>
          <p class="text-steel-400 mt-5 font-mono text-xs">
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
            <span class="text-steel-700 hidden sm:inline">/</span>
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
    <div class="border-steel-200 border-t last:border-b">
      <button
        type="button"
        onClick={() => setOpen(!open())}
        class="flex w-full items-center justify-between gap-6 py-5 text-left"
        aria-expanded={open()}
      >
        <span class="flex items-baseline gap-4">
          <span class="text-steel-400 font-mono text-xs">{num()}</span>
          <span class="text-ink-900 text-base font-semibold sm:text-lg">
            {props.question}
          </span>
        </span>
        <Icon
          path={chevronDown}
          class={`text-steel-500 h-5 w-5 shrink-0 transition-transform duration-200 ${
            open() ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open() && (
        <div class="text-steel-600 pb-5 pl-10 text-sm leading-relaxed sm:text-base">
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
        <span class="border-steel-300 text-ink-800 flex h-10 w-10 items-center justify-center border">
          <Icon
            path={props.icon}
            class="h-5 w-5"
          />
        </span>
        <span class="text-steel-400 font-mono text-xs">{props.index}</span>
      </div>
      <h3 class="text-ink-900 mt-5 text-lg font-bold tracking-tight">
        {props.title}
      </h3>
      <p class="text-steel-600 mt-2 text-sm leading-relaxed">{props.body}</p>
    </div>
  )
}

function ConfigStackMockup() {
  return (
    <div class="border-ink-800 bg-ink-900 border shadow-2xl">
      {/* Card header */}
      <div class="border-ink-800 flex items-center justify-between border-b px-6 py-4">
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
            <div class="text-steel-400 font-mono text-xs">
              32 PLAYERS · 4 MODS · EDITED 2H AGO
            </div>
          </div>
        </div>
        <span class="tac-label border border-olive-600 px-2 py-1 text-olive-400">
          Live
        </span>
      </div>

      {/* Card body, config rows */}
      <div class="bg-ink-800 grid gap-px sm:grid-cols-2">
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
      <div class="border-ink-800 flex items-center justify-between border-t px-6 py-3">
        <span class="text-steel-300 font-mono text-xs">serverconfig.json</span>
        <span class="text-steel-500 font-mono text-xs">
          SAVED · REFORGER v1.3.4
        </span>
      </div>
    </div>
  )
}

function ConfigRow(props: { label: string; value: string; badge?: string }) {
  return (
    <div class="bg-ink-900 flex items-center justify-between px-6 py-3">
      <span class="tac-label text-steel-500">{props.label}</span>
      <span class="flex items-center gap-2">
        <span class="text-steel-100 font-mono text-xs">{props.value}</span>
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
            {props.cadence}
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
            : 'bg-ink-900 hover:bg-ink-800 text-white'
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
