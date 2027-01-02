/** iPhone screens as [width, height, pixels per point]. iOS only shows an exact match. */
export const LAUNCH_SCREENS: [width: number, height: number, ratio: number][] = [
  [440, 956, 3],
  [420, 912, 3],
  [402, 874, 3],
  [430, 932, 3],
  [393, 852, 3],
  [428, 926, 3],
  [390, 844, 3],
  [375, 812, 3],
  [414, 896, 3],
  [414, 896, 2],
  [414, 736, 3],
  [375, 667, 2],
];

export const launchFile = (width: number, height: number, ratio: number) =>
  `/launch/${width * ratio}x${height * ratio}.png`;

/** What an iPhone shows from the tap on the icon until the first page arrives. */
export const launchImages = LAUNCH_SCREENS.map(([width, height, ratio]) => ({
  url: launchFile(width, height, ratio),
  media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
}));
