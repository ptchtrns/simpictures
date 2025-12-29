import locationTypes from "@/constants/locationTypes";

export default function locationTypeConverter(prefix: string) {
  const location = locationTypes.find(
    (option) => option.value === prefix,
  );

  return location ? location.label : ""; // If location is found, return its label, otherwise return an empty string
}
