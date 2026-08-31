'use client';

import { PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import BlockElement from '@/components/common/BlockElement';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Select from '@/components/common/Select';
import WarningBlock from '@/components/common/WarningBlock';
import {
  computeHistogram,
  countLevels,
  histogramChannels,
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

// Full-size pictures can be far larger than the plot needs. Downscaling keeps
// the read and the tally quick without visibly changing the distribution.
const MAX_ANALYSIS_PIXELS = 4_000_000;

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

const formatCount = (value: number) => value.toLocaleString('en-GB');

/**
 * Decode a picture and read its pixels. The image is requested anonymously so
 * the CDN's CORS headers keep the canvas readable.
 */
const loadImageData = async (src: string) => {
  const image = new window.Image();
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  image.src = src;
  await image.decode();

  const { naturalWidth, naturalHeight } = image;
  const scale = Math.min(
    1,
    Math.sqrt(MAX_ANALYSIS_PIXELS / (naturalWidth * naturalHeight)),
  );
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable in this browser.');

  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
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
  const max = data.max[channel] * HEADROOM || 1;
  const scale = VIEW_HEIGHT / max;
  const bins = data.bins[channel];
  return buildAreaPath(
    Array.from({ length: VIEW_WIDTH }, (_, level) => bins[level] * scale),
  );
};

const HistogramPlot = ({
  data,
  channel,
  selection,
  onSelect,
}: {
  data: HistogramData;
  channel: HistogramChannel;
  selection: { from: number; to: number } | null;
  onSelect: (selection: { from: number; to: number } | null) => void;
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const anchorRef = useRef<number | null>(null);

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

  const levelAt = (clientX: number) => {
    const bounds = svgRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width === 0) return 0;
    const level = Math.round(
      ((clientX - bounds.left) / bounds.width) * VIEW_WIDTH,
    );
    return Math.min(HISTOGRAM_LEVELS - 1, Math.max(0, level));
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const level = levelAt(e.clientX);
    anchorRef.current = level;
    e.currentTarget.setPointerCapture(e.pointerId);
    onSelect({ from: level, to: level });
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const anchor = anchorRef.current;
    if (anchor === null) return;
    const level = levelAt(e.clientX);
    onSelect({
      from: Math.min(anchor, level),
      to: Math.max(anchor, level),
    });
  };

  const endDrag = (e: PointerEvent<SVGSVGElement>) => {
    if (anchorRef.current === null) return;
    anchorRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // 20 columns with a heavier line every fifth, matching the level ruler below.
  const thinStep = VIEW_WIDTH / 20;
  const thickStep = VIEW_WIDTH / 5;

  return (
    <BlockElement
      bgVariant="alternative"
      className="overflow-hidden select-none"
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        preserveAspectRatio="none"
        className="block w-full h-56 sm:h-64 cursor-crosshair touch-none"
        role="img"
        aria-label={`Levels from 0 to 255 for the ${channel} channel`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={() => onSelect(null)}
      >
        <g className="stroke-sp-gray-300 dark:stroke-sp-gray-600">
          {Array.from({ length: 19 }, (_, i) => (i + 1) * thinStep).map((x) => (
            <line
              key={`v${x}`}
              x1={x}
              y1={0}
              x2={x}
              y2={VIEW_HEIGHT}
              strokeWidth={0.2}
            />
          ))}
          {Array.from({ length: 7 }, (_, i) => (i + 1) * thinStep).map((y) => (
            <line
              key={`h${y}`}
              x1={0}
              y1={y}
              x2={VIEW_WIDTH}
              y2={y}
              strokeWidth={0.2}
            />
          ))}
          {Array.from({ length: 4 }, (_, i) => (i + 1) * thickStep).map((x) => (
            <line
              key={`t${x}`}
              x1={x}
              y1={0}
              x2={x}
              y2={VIEW_HEIGHT}
              strokeWidth={0.4}
            />
          ))}
        </g>
        {paths.map(({ key, fill, d }) => (
          <path
            key={key}
            d={d}
            fill={fill}
            className="stroke-black/35"
            strokeWidth={0.5}
          />
        ))}
        {selection && (
          <rect
            x={selection.from}
            y={0}
            width={Math.max(selection.to - selection.from, 0.5)}
            height={VIEW_HEIGHT}
            className="fill-black/40 stroke-black/70 dark:fill-white/25 dark:stroke-white/60"
            strokeWidth={0.5}
          />
        )}
      </svg>
    </BlockElement>
  );
};

const HistogramStats = ({
  data,
  channel,
  selection,
}: {
  data: HistogramData;
  channel: HistogramChannel;
  selection: { from: number; to: number } | null;
}) => {
  // The overlaid colours view reports the same figures as the combined RGB one.
  const statChannel: HistogramDataChannel =
    channel === 'colors' ? 'rgb' : channel;

  const from = selection?.from ?? 0;
  const to = selection?.to ?? HISTOGRAM_LEVELS - 1;
  const total = data.count[statChannel];
  const count = selection
    ? countLevels(data.bins[statChannel], from, to)
    : total;
  const percentile = total === 0 ? 0 : (100 * count) / total;

  const stats = [
    { label: 'Mean', value: data.mean[statChannel].toFixed(2) },
    { label: 'Median', value: data.median[statChannel].toString() },
    { label: 'Mode', value: data.mode[statChannel].toString() },
    { label: 'Std dev', value: data.stddev[statChannel].toFixed(2) },
    { label: 'Pixels', value: formatCount(data.count.red) },
    { label: 'Level', value: from === to ? `${from}` : `${from}–${to}` },
    { label: 'Count', value: formatCount(count) },
    { label: 'Percentile', value: `${percentile.toFixed(2)}%` },
  ];

  return (
    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {stats.map(({ label, value }) => (
        <BlockElement
          key={label}
          bgVariant="alternative"
          className="flex flex-col gap-1 p-4"
        >
          <dt className="text-sp-gray-500 dark:text-sp-gray-400">{label}</dt>
          <dd className="font-bold tabular-nums">{value}</dd>
        </BlockElement>
      ))}
    </dl>
  );
};

type HistogramResult = {
  src: string;
  data: HistogramData | null;
  error: string | null;
};

const PictureHistogram = ({ src }: { src: string }) => {
  const [result, setResult] = useState<HistogramResult | null>(null);
  const [channel, setChannel] = useState<HistogramChannel>('colors');
  const [selection, setSelection] = useState<{
    from: number;
    to: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    loadImageData(src)
      .then((imageData) => {
        if (!cancelled)
          setResult({ src, data: computeHistogram(imageData), error: null });
      })
      .catch(() => {
        if (!cancelled)
          setResult({
            src,
            data: null,
            error: 'The picture could not be read.',
          });
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  // A result carries the picture it came from, so an earlier one is never
  // shown while the next picture is still loading.
  const current = result?.src === src ? result : null;

  if (current?.error) {
    return <WarningBlock variation="error">{current.error}</WarningBlock>;
  }

  const data = current?.data;

  if (!data) {
    return (
      <div className="flex justify-center py-16">
        <LoadingAnimationCircle />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="sm:w-56">
        <Select
          label="Channel"
          id="histogram-channel"
          value={channel}
          onChange={(e) => {
            setChannel(e.target.value as HistogramChannel);
            setSelection(null);
          }}
        >
          {histogramChannels.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <HistogramPlot
        data={data}
        channel={channel}
        selection={selection}
        onSelect={setSelection}
      />
      <p className="text-sp-gray-500 dark:text-sp-gray-400">
        Drag across the plot to measure a range of levels, double-click to clear
        it.
      </p>
      <HistogramStats data={data} channel={channel} selection={selection} />
    </div>
  );
};

export default PictureHistogram;
