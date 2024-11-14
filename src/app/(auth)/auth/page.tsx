import { redirect } from "next/navigation";
import InitialForm from "./InitialForm";
import { internal_checkAuth } from "@/lib/internalCheckAuth";

export default async function Page() {
  const user = await internal_checkAuth();

  if (user) {
    return redirect("/member");
  }

  return <InitialForm />;
}
