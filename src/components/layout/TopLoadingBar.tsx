import NextTopLoader from "nextjs-toploader";

export default function TopLoadingBar() {
  return (
    <NextTopLoader
      color="#1DA4DE"
      initialPosition={0.08}
      crawlSpeed={200}
      height={3}
      crawl={true}
      showSpinner={false}
      easing="ease"
      speed={250}
      shadow="0 0 10px #2299DD,0 0 5px #2299DD"
    />
  );
}
