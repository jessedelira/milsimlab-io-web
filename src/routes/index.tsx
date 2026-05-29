import { A } from '@solidjs/router'
import { Icon } from 'solid-heroicons'
import {
  arrowPath,
  arrowRight,
  bolt,
  check,
  chevronDown,
  codeBracket,
  documentDuplicate,
  flag,
  globeAlt,
  puzzlePiece,
  rectangleStack,
  serverStack,
  xMark,
} from 'solid-heroicons/outline'
import { createSignal, For, type JSX } from 'solid-js'

const FAQ_ITEMS: Array<{ question: string; answer: string }> = [
  {
    question:
      'Do I need a credit card to use the free plan?',
    answer:
      'No. The free plan has no card requirement and no trial countdown — browse and use templates, build up to 3 configs, and download them without entering payment details. The Pro plan has a 30-day free trial that does require a card up front, but you can cancel anytime before it ends and pay nothing.',
  },
  {
    question:
      'Do I still need a game server, or does MilSimLab host one for me?',
    answer:
      'MilSimLab is the config builder, not the host. You still bring your own server — Nitrado, GTX, self-hosted, anywhere that runs Reforger. We make the serverconfig.json that runs on it.',
  },
  {
    question: 'Can I start from a premade template?',
    answer:
      'Yes. Pick a curated mod-pack template — Halo, World War II, Vietnam, Everon Life and more — and load it into a fresh config with the mods, scenario, and sensible defaults already set. Templates are available to both Free and Pro accounts. Edit from there or use it as-is.',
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
      'Mods auto-pin to latest unless you version-lock them, so most patches keep working. We update the official scenarios list and field tooltips within a few days of each Reforger release.',
  },
  {
    question: 'Can my milsim group edit configs together?',
    answer:
      'Yes — Pro users create Collections, invite teammates by email or username, and co-edit configs together. Anyone can be invited and view (free or Pro), but only Pro accounts can edit. Personal configs stay personal.',
  },
]

const TEMPLATES: Array<{ name: string; tag: string; icon: typeof flag }> = [
  { name: 'Halo', tag: 'UNSC vs Covenant', icon: bolt },
  { name: 'World War II', tag: '1944 Western Front', icon: flag },
  { name: 'Vietnam', tag: 'Ia Drang / 1965', icon: globeAlt },
  { name: 'Everon Life', tag: 'Roleplay / civ ops', icon: rectangleStack },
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
              href="/templates"
              class="hidden tac-label px-4 py-2 text-steel-300 hover:text-white sm:inline-block"
            >
              Templates
            </A>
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

      {/* Hero — dark command surface */}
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
              pick a scenario, and copy a valid serverconfig.json. Or{' '}
              <span class="font-semibold text-white">
                start from a curated template
              </span>{' '}
              instead of a blank file.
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
              Free forever — no credit card. Pro&apos;s 30-day trial needs a card
              up front, cancel anytime.
            </p>
          </div>

          {/* Visual mockup — config dossier */}
          <div class="mt-16 max-w-3xl">
            <ConfigStackMockup />
          </div>
        </div>
      </section>

      {/* Templates — dedicated section */}
      <section class="border-b border-steel-200 bg-white">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="flex flex-col gap-4 border-b border-steel-200 pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p class="tac-label text-steel-500">02 / TEMPLATES</p>
              <h2 class="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-4xl">
                Start from a curated mod pack, not a blank file.
              </h2>
            </div>
            <A
              href="/templates"
              class="tac-label inline-flex shrink-0 items-center gap-2 text-olive-600 hover:text-olive-700"
            >
              Browse all templates
              <Icon
                path={arrowRight}
                class="h-4 w-4"
              />
            </A>
          </div>

          <p class="mt-8 max-w-2xl text-lg leading-relaxed text-steel-600">
            Pick a curated mod-pack template, load it into a fresh config with
            the mods, scenario, and sensible defaults already wired up, then tune
            from there.{' '}
            <span class="font-semibold text-ink-900">
              Templates are available to both Free and Pro users
            </span>{' '}
            — no upgrade required to deploy one.
          </p>

          <div class="mt-12 grid gap-px overflow-hidden border border-steel-200 bg-steel-200 sm:grid-cols-2 lg:grid-cols-4">
            <For each={TEMPLATES}>
              {(t, i) => (
                <TemplateCard
                  index={i() + 1}
                  name={t.name}
                  tag={t.tag}
                  icon={t.icon}
                />
              )}
            </For>
          </div>
        </div>
      </section>

      {/* Features */}
      <section class="border-b border-steel-200 bg-steel-50">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-b border-steel-200 pb-8">
            <p class="tac-label text-steel-500">03 / CAPABILITIES</p>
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
              icon={rectangleStack}
              title="Start from a template."
              body="Halo, World War II, Vietnam, Everon Life and more — curated mod packs loaded into a fresh config in one click. Available on Free and Pro alike."
            />
            <FeatureCard
              index="A-02"
              icon={puzzlePiece}
              title="Paste an ID. Get the mod."
              body="Search by mod name or paste a workshop URL — we pull the version, scenarios, downloads, and preview straight from the source."
            />
            <FeatureCard
              index="A-03"
              icon={codeBracket}
              title="Form on the left. JSON on the right."
              body="Guided fields with wiki-backed tooltips on every option. A live JSON preview builds itself as you type and validation catches mistakes before save."
            />
            <FeatureCard
              index="A-04"
              icon={arrowPath}
              title="Versions and scenarios on autopilot."
              body="Auto-pin mods to latest so Reforger patches don't quietly break you. Pick from 31 official scenarios — or any scenario from a mod you've looked up — in one click."
            />
            <FeatureCard
              index="A-05"
              icon={documentDuplicate}
              title="One config per scenario."
              body="Keep separate configs for Sunday ops, training, and one-off events. Duplicate, edit, and switch between them in a click."
            />
            <FeatureCard
              index="A-06"
              icon={serverStack}
              title="Share with your group, not the world."
              body="Pro users create collections, invite teammates, and co-edit configs together. Personal configs stay personal — shared ones are separate copies."
            />
          </div>

          <div class="mt-px grid gap-px overflow-hidden border border-t-0 border-steel-200 bg-steel-200">
            <FeatureCard
              index="A-07"
              icon={bolt}
              title="Campaign notes per config."
              body="A markdown notepad attached to every config — rules, briefings, ops orders — kept with the config instead of a separate doc."
            />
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
              Two plans.
            </h2>
            <p class="mt-4 max-w-xl text-lg text-steel-600">
              Start free. Upgrade when you outgrow it.
            </p>
          </div>

          <div class="mt-12 grid gap-px overflow-hidden border border-steel-200 bg-steel-200 lg:grid-cols-2 lg:items-stretch">
            <PricingCard
              tier="Free"
              price="$0"
              cadence="forever"
              tagline="No credit card, ever."
              description="Personal configs for your own server."
              ctaLabel="Get started"
              ctaHref="/register"
              features={[
                { text: 'No credit card, ever', included: true },
                { text: 'Browse and use mod-pack templates', included: true },
                { text: 'Up to 3 personal configs', included: true },
                { text: 'Form-first editor with wiki tooltips', included: true },
                { text: 'Live JSON preview & copy', included: true },
                { text: 'Auto-version pinning', included: true },
                { text: 'Workshop mod lookup & search', included: false },
                {
                  text: 'Campaign guide (rich notes per config)',
                  included: false,
                },
                { text: 'Shared collections', included: false },
              ]}
            />
            <PricingCard
              tier="Pro"
              price="$4.99"
              cadence="per month"
              tagline="30-day free trial — card required to start, cancel anytime."
              description="Unlimited configs + collections you can share with your group."
              ctaLabel="Start 30-day free trial"
              ctaHref="/register?next=/checkout?tier=pro"
              highlighted
              badge="Recommended"
              features={[
                { text: '30-day free trial, cancel anytime', included: true },
                { text: 'Browse and use mod-pack templates', included: true },
                { text: 'Unlimited personal configs', included: true },
                { text: 'Workshop mod lookup & search', included: true },
                { text: 'Operation guides per config', included: true },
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

          <p class="mt-8 border-l-2 border-olive-500 pl-4 text-sm leading-relaxed text-steel-600">
            <span class="font-semibold text-ink-900">
              Free forever — no credit card.
            </span>{' '}
            Pro&apos;s 30-day trial needs a card up front, and you can cancel
            anytime.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section class="border-b border-steel-200 bg-steel-50">
        <div class="mx-auto max-w-6xl px-6 py-24">
          <div class="border-b border-steel-200 pb-8">
            <p class="tac-label text-steel-500">05 / FAQ</p>
            <h2 class="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-4xl">
              Frequently asked questions
            </h2>
            <p class="mt-4 max-w-xl text-lg text-steel-600">
              Quick answers to what server admins ask before signing up.
            </p>
          </div>

          <div class="mt-8 max-w-3xl">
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

      {/* Bottom CTA — dark */}
      <section class="border-b border-ink-800 bg-ink-950 text-white">
        <div class="mx-auto max-w-4xl px-6 py-24 text-center">
          <p class="tac-label text-olive-400">06 / DEPLOY</p>
          <h2 class="mx-auto mt-5 max-w-2xl text-4xl font-black tracking-tighter text-white uppercase sm:text-5xl">
            Build your first config.
          </h2>
          <p class="mx-auto mt-5 max-w-xl text-lg text-steel-300">
            Start from scratch or a template. It&apos;s yours to keep.
          </p>
          <div class="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <A
              href="/register"
              class="tac-label inline-flex items-center justify-center gap-2 rounded-none bg-olive-600 px-7 py-4 text-white hover:bg-olive-500"
            >
              Get started — it&apos;s free
              <Icon
                path={arrowRight}
                class="h-4 w-4"
              />
            </A>
            <A
              href="/templates"
              class="tac-label inline-flex items-center justify-center rounded-none border border-steel-700 px-7 py-4 text-steel-200 hover:border-steel-500 hover:text-white"
            >
              Browse templates
            </A>
          </div>
          <p class="mt-5 font-mono text-xs text-steel-400">
            Free forever — no credit card required.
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
              href="/templates"
              class="tac-label hover:text-white"
            >
              Templates
            </A>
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

function TemplateCard(props: {
  index: number
  name: string
  tag: string
  icon: { path: JSX.Element; outline: boolean; mini: boolean }
}) {
  const num = () => String(props.index).padStart(2, '0')
  return (
    <A
      href="/templates"
      class="group flex flex-col justify-between gap-8 bg-white p-7 transition-colors hover:bg-steel-50"
    >
      <div class="flex items-start justify-between">
        <span class="flex h-11 w-11 items-center justify-center border border-steel-300 text-ink-800 group-hover:border-olive-500 group-hover:text-olive-600">
          <Icon
            path={props.icon}
            class="h-5 w-5"
          />
        </span>
        <span class="font-mono text-xs text-steel-400">T-{num()}</span>
      </div>
      <div>
        <h3 class="text-xl font-extrabold tracking-tight text-ink-900 uppercase">
          {props.name}
        </h3>
        <p class="mt-1 font-mono text-xs text-steel-500 uppercase">
          {props.tag}
        </p>
      </div>
    </A>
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

      {/* Card body — config rows */}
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
