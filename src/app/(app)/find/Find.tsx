import StyledSelect from "@/app/components/styledComponents/StyledSelect"
import { usePathname, useSearchParams, useRouter } from "next/navigation"
import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react"
import UserCard from "../components/user/UserCard"
import { findUsers } from "@/app/actions/user/findUsers"

const Find = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams()
  const q = searchParams.get("q") || ""
  const [contentType, setContentType] = useState(
    (searchParams.get("contentType") === "members" || searchParams.get("contentType") === "pictures")
    ? searchParams.get("contentType") as string
    : "members"
  )
  const [resultNumber, setResultNumber] = useState(0)

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set(name, value) // Set or update the 'q' parameter
  
      return `?${params.toString()}` // Return with '?' for correct URL
    },
    [searchParams]
  )

  useEffect(() => {
    router.push(pathname + createQueryString("contentType", contentType));
  }, [contentType])

  return(
    <>
      <div className="block-element p-6 mb-4">
        <h1 className="text-2xl font-bold mb-4">
          {resultNumber} results by search <q>{q}</q>
        </h1>
        <h3 className="mb-2 font-semibold">Search options</h3>
        <StyledSelect id="contentType" label="Content type" name="contentType" value={contentType} onChange={(val: string) => setContentType(val)}>
          <option value="members">Members</option>
          <option value="pictures">Pictures</option>
        </StyledSelect>
      </div>
      {contentType === "members" && <FindMembers q={q} setResultNumber={setResultNumber} />}
    </>
  )
}

const FindMembers = ({q, setResultNumber}: {q: string, setResultNumber: Dispatch<SetStateAction<number>>}) => {
  const [userResult, setUserResult] = useState<{username: string, pfp: string, pfp_preview_hash: string, quick_bio: string}[]>([])

  useEffect(() => {
    const fetch = async () => {
      const res = JSON.parse(await findUsers(q))
      setUserResult(res)
      setResultNumber(res.length)
    }
    fetch()
  }, [q])

  return(
    <div className="grid xl:grid-cols-2 gap-6">
      {
        userResult.map((user) => <UserCard username={user.username} pfp={user.pfp} previewHash={user.pfp_preview_hash} shortBio={user.quick_bio} key={user.username} />)
      }
    </div>
  )
}

export default Find