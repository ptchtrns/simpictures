import FindLayout from "./FindLayout";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <FindLayout>{children}</FindLayout>
    </>
  );
}
