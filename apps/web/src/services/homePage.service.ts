import 'server-only';
import { ivaoExampleEvents } from '@/lib/constants/ivaoExampleEvents';
import { vatsimExampleEvents } from '@/lib/constants/vatsimExampleEvents';
import { where2flyExampleConditions } from '@/lib/constants/where2flyExampleConditions';
import { cacheLife } from 'next/cache';
import { fetchPictures } from './pictures/getPictures.service';
import { getBlogPosts } from './blog/blog.service';
import { getConfig, getIntegration } from '@/lib/config';

export const fetchIvaoEvents = async () => {
  'use cache';
  cacheLife('integration');

  const [configError, config] = getConfig();
  if (configError) throw new Error('Missing config');

  // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful
  // for development/testing) or IVAO is not configured.
  const [ivaoError, ivao] = getIntegration('ivao');
  if (config.EXAMPLE_EVENTS === 'TRUE' || ivaoError) {
    return ivaoExampleEvents;
  }

  const openidUrl = 'https://api.ivao.aero/.well-known/openid-configuration';

  const openIdConfig = await fetch(openidUrl).then((r) => r.json());
  const token = await fetch(openIdConfig.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: ivao.IVAO_CLIENT_ID,
      client_secret: ivao.IVAO_CLIENT_SECRET,
      scope: '',
    }),
  })
    .then((r) => r.json())
    .then((d) => d.access_token);

  const data = await fetch('https://api.ivao.aero/v1/events', {
    headers: { Authorization: `Bearer ${token}` },
  }).then((r) => r.json());
  return data;
};

export const fetchVatsimEvents = async () => {
  'use cache';
  cacheLife('integration');

  const [configError, config] = getConfig();
  if (configError) throw new Error('Missing config');

  // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
  if (config.EXAMPLE_EVENTS === 'TRUE') {
    return vatsimExampleEvents;
  }

  const data = await fetch('https://my.vatsim.net/api/v2/events/latest').then(
    (r) => r.json(),
  );
  return data.data;
};

export const fetchWhere2flyConditions = async () => {
  'use cache';
  cacheLife('integration');

  const [configError, config] = getConfig();
  if (configError) throw new Error('Missing config');

  // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
  if (config.EXAMPLE_EVENTS === 'TRUE') {
    return where2flyExampleConditions.data;
  }

  const data = await fetch('https://where2fly.today/api/top').then((r) =>
    r.json(),
  );
  return data.data;
};

export const fetchHighligtedPictures = async () => {
  const { rows } = await fetchPictures({
    filter: { status: 'highlighted' },
  });

  return rows.slice(0, 8);
};

export const fetchBlogPostsHomePage = async () => {
  const [, posts] = await getBlogPosts('');
  return posts;
};
