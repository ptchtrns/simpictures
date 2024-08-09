import { cookies } from "next/headers";
import { redirect } from "next/navigation"

export default function page () {
  async function insertCookie(formData: FormData) {
    "use server"
    const token = formData.get("token") as string
    cookies().set({
      name: "testing_token",
      value: token,
      httpOnly: true,
      path: "/",
      secure: true,
      sameSite: "strict",
      expires: Date.now() + 60*60*24*30
      });
    redirect("/")
  }
  async function removeCookie() {
    "use server"
    cookies().delete("testing_token")
    redirect("/")
  }
  return(
    <>
      Please authorize
      <form action={insertCookie}>
        <input type="password" placeholder="Your token" name="token" />
        <button type="submit">Submit</button>
      </form>
      <form action={removeCookie}>
        <button type="submit">Remove current cookie</button>
      </form>
    </>
  )
}