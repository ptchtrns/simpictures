"use client"

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrashCan,
  faTriangleExclamation,
  faAngleLeft,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link"
import { useState } from "react"
import { deleteUser } from "@/app/actions/user/settings/deleteUser";
import AuthBackButton from "../AuthBackButton";

export default function DeleteForm(){
  const [checked, setChecked] = useState(false)
  return(
    <>
      <AuthBackButton />
      <h1 className="text-3xl font-extrabold block mb-2">
        Be careful!
      </h1>
      <span className="text-base font-normal block mb-12">
        Are you sure you would like to delete your account and all of its data? This action is inreversable!
      </span>
      <FontAwesomeIcon icon={faTriangleExclamation} className="text-8xl block text-center w-full mb-12" />
      <form action={deleteUser}>
        <label htmlFor="confirm" className="block mb-3">
          <input type="checkbox" name="confirm" id="confirm" defaultChecked={checked} onChange={() => setChecked((state) => !state)} />&nbsp;
          <span>Yes, I am sure I would like to perform this action</span>
        </label>
        <div className="block relative mb-4">
          <FontAwesomeIcon
            icon={faTrashCan}
            className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            color="white"
          />
          <button className="btn btn-red w-full" disabled={!checked}>
            Delete my account
          </button>
        </div>
      </form>
    </>
  )
}