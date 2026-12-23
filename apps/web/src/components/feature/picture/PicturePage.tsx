'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import PictureCard from './PictureCard';
import {
  pictureKey,
  pictureQueryOptions,
  type PictureEntryData,
} from './pictureQueries';

/** Standalone picture route, seeds the cache with the server-fetched picture. */
const PicturePage = ({ initialData }: { initialData: PictureEntryData }) => {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    ...pictureQueryOptions(queryClient, pictureKey(initialData)),
    initialData,
    initialDataUpdatedAt: undefined,
  });

  return <PictureCard data={data ?? initialData} eagerImage />;
};

export default PicturePage;
