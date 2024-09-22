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
      expires: new Date(Date.now() + 60 * 60 * 24 * 30 * 1000)
      });
  }
  async function removeCookie() {
    "use server"
    cookies().delete("testing_token")
  }
  return(
    <>
      <p>Hello, tester! Please authorize.</p>
      <form action={insertCookie}>
        <input type="password" placeholder="Your access key" name="token" />
        <button type="submit">Submit</button>
      </form>
      <p>After entering the key, you should be able to access <a href="/">the app</a>.</p>
      <form action={removeCookie}>
        <button type="submit">Remove current cookie</button>
      </form>
    </>
  )
}