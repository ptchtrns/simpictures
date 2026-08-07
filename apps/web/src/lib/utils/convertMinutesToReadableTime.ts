export default function convertZuluToFullTime(zulu: string) {
  const paddedZulu = zulu.padStart(4, '0');
  // Format the time
  const formattedTime =
    paddedZulu.slice(0, 2) + 'h ' + paddedZulu.slice(2, 4) + 'm';

  return formattedTime;
}
