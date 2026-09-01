'use client';

import { useMemo, useState } from 'react';
import BlockElement from '@/components/common/BlockElement';
import Select from '@/components/common/Select';
import {
  histogramChannels,
  histogramFromBins,
  HistogramBins,
  HistogramChannel,
  HistogramData,
  HistogramDataChannel,
  HISTOGRAM_LEVELS,
} from '@/lib/utils/histogram';

// Plot is drawn one unit per level and stretched to the container, so the
// x coordinate of a path point is the level it represents.
const VIEW_WIDTH = HISTOGRAM_LEVELS;
const VIEW_HEIGHT = 100;

// Empty levels are drawn this far outside the viewBox so they leave no sliver
// along the baseline.
const OFFSCREEN = 10;

// Tallest bin sits this far below the top edge.
const HEADROOM = 1.1;

const COLOR_CHANNELS = ['red', 'green', 'blue'] as const;

// Channel colours follow the SimPictures palette. Overlap colours are the
// additive mixes of the channels stacked underneath them.
const LAYER_FILL = {
  red: '#de1d1d',
  green: '#3eb833',
  blue: '#1da4de',
  redGreen: '#d8b52a',
  redBlue: '#c02fae',
  greenBlue: '#2fbfae',
  redGreenBlue: '#9d9d9d',
} as const;

type Layer = keyof typeof LAYER_FILL;

// Painted in order, so the tallest channel ends up under the mixes that
// overlap it.
const LAYER_ORDER: Layer[] = [
  'red',
  'green',
  'blue',
  'redGreen',
  'redBlue',
  'greenBlue',
  'redGreenBlue',
];

const PAIR_LAYER: Record<string, Layer> = {
  'red+green': 'redGreen',
  'red+blue': 'redBlue',
  'green+blue': 'greenBlue',
};

const SINGLE_FILL: Record<HistogramDataChannel, string> = {
  red: LAYER_FILL.red,
  green: LAYER_FILL.green,
  blue: LAYER_FILL.blue,
  luminance: LAYER_FILL.redGreenBlue,
  rgb: LAYER_FILL.redGreenBlue,
};

/** Turn bin heights into a closed area path along the baseline. */
const buildAreaPath = (heights: number[]) => {
  const line = heights
    .map(
      (height, level) =>
        `L${level} ${VIEW_HEIGHT - (height <= 0 ? -OFFSCREEN : height)}`,
    )
    .join('');
  return (
    `M0 ${VIEW_HEIGHT}${line}` +
    `L${VIEW_WIDTH + OFFSCREEN} ${VIEW_HEIGHT + OFFSCREEN}` +
    `L${-OFFSCREEN} ${VIEW_HEIGHT + OFFSCREEN}Z`
  );
};

/**
 * Split the red, green and blue bins into stacked layers: at every level the
 * tallest channel keeps its own colour, the next one is drawn in the mix of
 * the two above it, and the shortest in the mix of all three.
 */
const buildColorLayers = (data: HistogramData) => {
  const max =
    Math.max(data.max.red, data.max.green, data.max.blue) * HEADROOM || 1;
  const scale = VIEW_HEIGHT / max;

  const layers = Object.fromEntries(
    LAYER_ORDER.map((layer) => [layer, new Array<number>(VIEW_WIDTH).fill(0)]),
  ) as Record<Layer, number[]>;

  for (let level = 0; level < VIEW_WIDTH; level++) {
    const [tallest, middle, shortest] = COLOR_CHANNELS.map((channel) => ({
      channel,
      height: data.bins[channel][level] * scale,
    })).sort((a, b) => b.height - a.height);

    const pair =
      PAIR_LAYER[
        COLOR_CHANNELS.filter(
          (channel) =>
            channel === tallest.channel || channel === middle.channel,
        ).join('+')
      ];

    layers[tallest.channel][level] = tallest.height;
    layers[pair][level] = middle.height;
    layers.redGreenBlue[level] = shortest.height;
  }

  return layers;
};

const buildSinglePath = (
  data: HistogramData,
  channel: HistogramDataChannel,
) => {
  const scale = VIEW_HEIGHT / (data.max[channel] * HEADROOM || 1);
  const bins = data.bins[channel];
  return buildAreaPath(
    Array.from({ length: VIEW_WIDTH }, (_, level) => bins[level] * scale),
  );
};

/** Minimal tonal plot, no axes, labels or figures. */
const PictureHistogram = ({ bins }: { bins: HistogramBins }) => {
  const [channel, setChannel] = useState<HistogramChannel>('colors');

  const data: HistogramData = useMemo(() => histogramFromBins(bins), [bins]);

  const paths = useMemo(() => {
    if (channel === 'colors') {
      const layers = buildColorLayers(data);
      return LAYER_ORDER.map((layer) => ({
        key: layer,
        fill: LAYER_FILL[layer],
        d: buildAreaPath(layers[layer]),
      }));
    }
    return [
      {
        key: channel,
        fill: SINGLE_FILL[channel],
        d: buildSinglePath(data, channel),
      },
    ];
  }, [data, channel]);

  return (
    <BlockElement className="flex flex-col gap-3 p-4">
      <div className="sm:w-56">
        <Select
          label="Channel"
          id="histogram-channel"
          value={channel}
          onChange={(e) => setChannel(e.target.value as HistogramChannel)}
        >
          {histogramChannels.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <BlockElement bgVariant="alternative" className="overflow-hidden">
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          preserveAspectRatio="none"
          className="block w-full h-40 sm:h-52"
          role="img"
          aria-label={`Tonal distribution of the picture, ${channel} channel`}
        >
          {paths.map(({ key, fill, d }) => (
            <path key={key} d={d} fill={fill} />
          ))}
        </svg>
      </BlockElement>
    </BlockElement>
  );
};

export default PictureHistogram;
