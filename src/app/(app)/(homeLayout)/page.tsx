import HomePage from "../../../components/feature/home/HomePage";

export async function generateMetadata() {
  return {
    title: "Home",
  };
}

export default function Page() {
  return <HomePage />;
}
