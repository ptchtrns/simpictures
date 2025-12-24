import locationPrefixOptionsArray from "./locationPrefixOptionsArray";

export default function locationPrefixConverter(prefix: string) {
  const location = locationPrefixOptionsArray.find(
    (option) => option.value === prefix,
  );

  return location ? location.label : ""; // If location is found, return its label, otherwise return an empty string
}
// TODO: rename prefix > type