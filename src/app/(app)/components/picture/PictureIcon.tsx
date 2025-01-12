import ImageDisplay from "./ImageDisplay"

const PictureIcon = ({
  image,
  aspectRatio,
  previewHash,
}: {
  image: string;
  aspectRatio: string;
  previewHash: string;
}) => {
  return(
    <ImageDisplay
      image={image}
      alt={`123123`} /* ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string} */
      aspectRatio={aspectRatio}
      previewHash={previewHash}
      quality={5}
    />
  )
}

export default PictureIcon