import DeleteForm from "./deleteForm";
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Account deletion"
}

export default async function EmailSent(){
    return(
        <>
          <DeleteForm />
        </>
    )
}