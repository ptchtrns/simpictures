import { isValidObjectId } from 'mongoose'
import NoPicture from './no-picture'
import ListPictures from '../../components/picture/listPictures'
import { imageSizes } from '@/lib/imageSizes'
import { getFullPictureData } from '@/app/actions/picture/getFullPictureData'
import { pgFullPicture } from '@/app/types/data/pgPicture'
import pgConnect from '@/lib/pgConnect'

interface PictureProps {
  params: { id: string }
}

export async function generateMetadata({ params }: PictureProps) {
  const res = await getFullPictureData(Number(params.id))
  const picture: pgFullPicture = res ? JSON.parse(res) : null
  if(!picture) return {
    title: `Picture not found`,
  }
  return {
    title: `Picture by ${picture.user_username}`,
    description: picture.description,
    openGraph: {
      title: `Picture by ${picture.user_username}`,
      description: picture.description,
      images: [{
        url: `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
        type: "image/jpeg",
        width: imageSizes(picture.aspect_ratio).width,
        height: imageSizes(picture.aspect_ratio).height,
      }],
      card: `Picture by ${picture.user_username}`,
      siteName: "SimPictures",
    }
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