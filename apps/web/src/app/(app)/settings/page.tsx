import { redirect } from 'next/navigation';

const Page = async () => {
  redirect('/settings/profile/');
};

export default Page;
