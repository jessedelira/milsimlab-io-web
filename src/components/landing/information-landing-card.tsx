import type { JSX } from 'solid-js'

interface InformationLandingCardProps {
  cardTitle: string
  cardDescription: string
  Icon: JSX.Element
  iconBackgroundStyle: string
}

export function InformationLandingCard(props: InformationLandingCardProps) {
  return (
    <div class="rounded-none border border-steel-200 bg-white p-8">
      <div class={props.iconBackgroundStyle}>{props.Icon}</div>
      <h3 class="text-2xl font-bold tracking-tight text-ink-900">
        {props.cardTitle}
      </h3>
      <p class="mt-3 text-lg text-steel-500">{props.cardDescription}</p>
    </div>
  )
}
