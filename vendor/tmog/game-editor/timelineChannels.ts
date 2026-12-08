import type { TimelineTransform } from "./timelineTransforms";

export const axes = ["x", "y", "z"] as const;
export const properties = ["position", "rotation", "scale"] as const;
export type Axis = (typeof axes)[number];
export type TransformProperty = (typeof properties)[number];
export type Channel = `${TransformProperty}.${Axis}`;
export const channels = properties.flatMap((property) =>
  axes.map((axis): Channel => `${property}.${axis}`),
);
export type ChannelState = { controlled: boolean; editable: boolean };
export type EditTarget = { id: string; channels: Channel[] };

export function channelValue(value: TimelineTransform, channel: Channel) {
  const [property, axis] = channel.split(".") as [TransformProperty, Axis];
  return value[property][axis];
}

export function changedChannels(a: TimelineTransform, b: TimelineTransform) {
  return channels.filter(
    (channel) =>
      Math.abs(channelValue(a, channel) - channelValue(b, channel)) > 1e-6,
  );
}
