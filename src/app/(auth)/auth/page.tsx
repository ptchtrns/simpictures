import { checkAuth } from "../../actions/auth/checkAuth";
import { redirect } from "next/navigation";
import InitialForm from "./InitialForm";

export default async function AddForm() {
  const user = await checkAuth();

  if (user) {
    return redirect("/member");
  }

  return <InitialForm />;
}
