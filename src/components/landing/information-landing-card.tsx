import type { JSX } from '@solidjs/web'

interface InformationLandingCardProps {
  cardTitle: string
  cardDescription: string
  Icon: JSX.Element
  iconBackgroundStyle: string
}

export function InformationLandingCard(props: InformationLandingCardProps) {
  return (
    <div class="border-steel-200 rounded-none border bg-white p-8">
      <div class={props.iconBackgroundStyle}>{props.Icon}</div>
      <h3 class="text-ink-900 text-2xl font-bold tracking-tight">
        {props.cardTitle}
      </h3>
      <p class="text-steel-500 mt-3 text-lg">{props.cardDescription}</p>
    </div>
  )
}
