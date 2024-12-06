import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import SearchBar from "../components/SearchBar";
import Link from "next/link";
import ListUsers from "../components/user/ListUsers";

const Find = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") || "";
  const [inputValue, setInputValue] = useState<string>(
    (searchParams.get("q") as string) || "",
  );

  return (
    <>
      <div className="md:hidden">
        <Suspense>
          <SearchBar
            onTop={false}
            inputValue={inputValue}
            setInputValue={setInputValue}
          />
        </Suspense>
      </div>
      <Link
        href={`/find/members?q=${q}`}
        className="flex items-center my-3 py-3"
      >
        <h2 className="grow">Members</h2>
        <span className="text-color-secondary">See more</span>
      </Link>
      <ListUsers q={q} limit={4} />
      <Link href="/find/pictures" className="flex items-center my-3 py-3">
        <h2 className="grow">Pictures</h2>
        <span className="text-color-secondary">See more</span>
      </Link>
      <p className="text-color-secondary">
        This features will be available in the next updates
      </p>
    </>
  );
};

export default Find;
