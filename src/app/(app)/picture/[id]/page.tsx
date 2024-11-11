import NoPicture from './no-picture'
import ListPictures from '../../components/picture/listPictures'
import { imageSizes } from '@/lib/imageSizes'
import { pgFullPicture } from '@/app/types/data/pgPicture'
import pgConnect from '@/lib/pgConnect'
import locationPrefixConverter from '@/lib/locationPrefixConverter'
import axios from 'axios'

interface PictureProps {
  params: { id: string }
}

export async function generateMetadata({ params }: PictureProps) {
  const res = (
    await axios.get('/api/v1/getFullPictureData', {
      params: {
        ident: params.id,
      }
    })
  ).data;
  const picture: pgFullPicture = res ? JSON.parse(res) : null
  if(!picture) return {
    title: `Picture not found`,
  }
  return {
    title: `Picture by ${picture.user_username}`,
    description: picture.description,
    openGraph: {
      title: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
      description: picture.description,
      url: 'https://app.simpictures.com/picture/'+picture.id, // Replace with the actual URL
      images: [{
        url: `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        type: "image/jpeg",
        width: imageSizes(picture.aspect_ratio).width,
        height: imageSizes(picture.aspect_ratio).height,
        alt: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`
      }],
      siteName: 'SimPictures',
      publishedTime: picture.created_at,
      author: picture.user_username,
      locale: 'en_US',
      license: picture.usage_outside ? 'https://creativecommons.org/licenses/by-nd/4.0/' : "All Rights Reserved",
    },
  }
}


export default async function PicturePage ({params}: PictureProps) {
  const client = await pgConnect()
  const pictureExists = (await client.query(`SELECT EXISTS (SELECT 1 FROM pictures WHERE id = $1)`, [params.id,])).rows[0]["exists"]
  if(pictureExists){
    return(
      <>
        <ListPictures filter={JSON.stringify({id: params.id})} multiplePictures={false} />
      </>
    )
  }else{
    return(
      <>
        <NoPicture />
      </>
    )
  }
}