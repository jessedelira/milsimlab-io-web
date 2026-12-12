import type { JSX } from '@solidjs/web'

export { default as adjustmentsHorizontal } from '@iconify-icons/heroicons/adjustments-horizontal'
export { default as arrowLeft } from '@iconify-icons/heroicons/arrow-left'
export { default as arrowPath } from '@iconify-icons/heroicons/arrow-path'
export { default as arrowRight } from '@iconify-icons/heroicons/arrow-right'
export { default as arrowTopRightOnSquare } from '@iconify-icons/heroicons/arrow-top-right-on-square'
export { default as arrowUpTray } from '@iconify-icons/heroicons/arrow-up-tray'
export { default as bars3 } from '@iconify-icons/heroicons/bars-3'
export { default as check } from '@iconify-icons/heroicons/check'
export { default as checkCircle } from '@iconify-icons/heroicons/check-circle'
export { default as chevronDown } from '@iconify-icons/heroicons/chevron-down'
export { default as chevronRight } from '@iconify-icons/heroicons/chevron-right'
export { default as clipboard } from '@iconify-icons/heroicons/clipboard'
export { default as clock } from '@iconify-icons/heroicons/clock'
export { default as cog } from '@iconify-icons/heroicons/cog'
export { default as cpuChip } from '@iconify-icons/heroicons/cpu-chip'
export { default as documentDuplicate } from '@iconify-icons/heroicons/document-duplicate'
export { default as envelope } from '@iconify-icons/heroicons/envelope'
export { default as exclamationCircle } from '@iconify-icons/heroicons/exclamation-circle'
export { default as exclamationTriangle } from '@iconify-icons/heroicons/exclamation-triangle'
export { default as eye } from '@iconify-icons/heroicons/eye'
export { default as eyeSlash } from '@iconify-icons/heroicons/eye-slash'
export { default as globeAlt } from '@iconify-icons/heroicons/globe-alt'
export { default as informationCircle } from '@iconify-icons/heroicons/information-circle'
export { default as lockClosed } from '@iconify-icons/heroicons/lock-closed'
export { default as magnifyingGlass } from '@iconify-icons/heroicons/magnifying-glass'
export { default as photo } from '@iconify-icons/heroicons/photo'
export { default as plus } from '@iconify-icons/heroicons/plus'
export { default as puzzlePiece } from '@iconify-icons/heroicons/puzzle-piece'
export { default as serverStack } from '@iconify-icons/heroicons/server-stack'
export { default as trash } from '@iconify-icons/heroicons/trash'
export { default as userGroup } from '@iconify-icons/heroicons/user-group'
export { default as xMark } from '@iconify-icons/heroicons/x-mark'

export type IconData = { body: string }

export function Icon(props: {
  class?: JSX.SvgSVGAttributes<SVGSVGElement>['class']
  path: IconData
}) {
  // The SVG body comes from the bundled Heroicons modules, not user input.
  return (
    <svg
      viewBox="0 0 24 24"
      class={props.class}
      innerHTML={props.path.body}
    />
  )
}
