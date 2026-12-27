import { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

import { IconFrame, type IconProps } from './IconFrame';

export type { IconProps };

/** A sun on a horizon. */
export function TodayIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Path d="M4.5 11a3.5 3.5 0 0 1 7 0" />
      <Line x1={2} y1={11} x2={14} y2={11} />
    </IconFrame>
  );
}

/** A week on a page. */
export function ChallengeIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Rect x={2.5} y={3} width={11} height={10.5} rx={2} />
      <Line x1={2.5} y1={6.5} x2={13.5} y2={6.5} />
      <Line x1={5.5} y1={1.5} x2={5.5} y2={4} />
      <Line x1={10.5} y1={1.5} x2={10.5} y2={4} />
    </IconFrame>
  );
}

export function ProgressIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Line x1={3.5} y1={13} x2={3.5} y2={9} />
      <Line x1={8} y1={13} x2={8} y2={6} />
      <Line x1={12.5} y1={13} x2={12.5} y2={3} />
    </IconFrame>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Line x1={2.5} y1={5} x2={4.25} y2={5} />
      <Line x1={7.75} y1={5} x2={13.5} y2={5} />
      <Circle cx={6} cy={5} r={1.75} />
      <Line x1={2.5} y1={11} x2={8.25} y2={11} />
      <Line x1={11.75} y1={11} x2={13.5} y2={11} />
      <Circle cx={10} cy={11} r={1.75} />
    </IconFrame>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Line x1={6} y1={4} x2={6} y2={12} />
      <Line x1={10} y1={4} x2={10} y2={12} />
    </IconFrame>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Path d="M5.5 3.5v9l7-4.5z" />
    </IconFrame>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Line x1={3} y1={8} x2={13} y2={8} />
      <Path d="M9 4l4 4-4 4" />
    </IconFrame>
  );
}

export function CohortIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Circle cx={6} cy={5.5} r={2.25} />
      <Path d="M2 13a4 4 0 0 1 8 0" />
      <Circle cx={11.25} cy={6.25} r={1.75} />
      <Path d="M11 10a3 3 0 0 1 3 3" />
    </IconFrame>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Path d="M3.5 8.5l3 3 6-7" />
    </IconFrame>
  );
}

/** The Focus Device: a puck with its light. */
export function DeviceIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Ellipse cx={8} cy={5.5} rx={5.75} ry={2.5} />
      <Path d="M2.25 5.5v5c0 1.4 2.6 2.5 5.75 2.5s5.75-1.1 5.75-2.5v-5" />
      <Path d="M6 10.4c1.3.2 2.7.2 4 0" />
    </IconFrame>
  );
}

export function ChevronIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Path d="M6 3.5L10.5 8 6 12.5" />
    </IconFrame>
  );
}

/** Four apps on a grid. */
export function AppsIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Rect x={2.5} y={2.5} width={4.5} height={4.5} rx={1.25} />
      <Rect x={9} y={2.5} width={4.5} height={4.5} rx={1.25} />
      <Rect x={2.5} y={9} width={4.5} height={4.5} rx={1.25} />
      <Rect x={9} y={9} width={4.5} height={4.5} rx={1.25} />
    </IconFrame>
  );
}

export function SchedulesIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <Circle cx={8} cy={8} r={5.75} />
      <Path d="M8 4.75V8l2.25 1.5" />
    </IconFrame>
  );
}
