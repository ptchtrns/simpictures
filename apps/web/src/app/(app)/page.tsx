import HomePage from '@/components/feature/home/HomePage';

export async function generateMetadata() {
  return {
    title: 'Home',
  };
}

const Page = () => {
  return <HomePage />;
};

export default Page;
