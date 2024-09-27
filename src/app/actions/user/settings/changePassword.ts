"use server"

import { z, ZodError } from "zod";
import { AuthCheck, checkAuth } from "../../auth/checkAuth";
import bcrypt from "bcryptjs";
import isaac from "isaac"
import pgConnect from "@/lib/pgConnect";
import logger from "@/lib/logger";
import setPassword from "@/lib/setPassword";

export default async function changePassword(prevState: any, formData: FormData){
  const oldPassword: string = formData.get("oldPassword") as string
  const newPassword: string = formData.get("newPassword") as string
  const repeatNewPassword: string = formData.get("repeatNewPassword") as string

  const user: AuthCheck | null = await checkAuth();

  const client = await pgConnect()

  const errors: any = {
    oldPassword: "",
    newPassword: "",
    repeatNewPassword: "",
    result: ""
  }

  if(!user){
    errors.result = "You are not authorized to perform this action."
    return errors
  }



  const Data = z.object({
    oldPassword: z.string().max(100, { message: "Password must be 100 or less characters long" }),
    newPassword: z.string().min(8, {message: "Password should be at least 8 characters long"}).max(100, { message: "Password must be 100 or less characters long" }),
    repeatNewPassword: z.string().max(100, { message: "Password must be 100 or less characters long" }),
  }).refine(data => data.newPassword === data.repeatNewPassword, {
    message: "Passwords do not match",
    path: ["repeatNewPassword"]
  }).refine(data => data.newPassword !== data.oldPassword, {
    message: "New password must not match the old password",
    path: ["newPassword"]
  });

  try{

    const userPassword = (await client.query(`SELECT password FROM users WHERE id = $1`, [user.id])).rows[0]["password"]
  
    const passwordMatches = bcrypt.compareSync(oldPassword, userPassword);
  
    if (!passwordMatches) {
      errors.oldPassword = "Incorrect password"
      return errors
    }

  }catch(error){
    console.log("Error comparing passwords: ", error)
    errors.result = "Error comparing passwords"
    return errors
  }

  try {
    Data.parse({
      oldPassword: oldPassword,
      newPassword: newPassword,
      repeatNewPassword: repeatNewPassword
    })
  } catch (error) {
    if (error instanceof ZodError) {
      // Handle validation errors
      error.errors.forEach((err) => {
        const field = err.path[0];
        errors[field] = err.message;
      });
      console.log(errors)
      return errors
    } else {
      errors.result = "An unexpected error occurred during validation.";
      console.log("An unexpected error occurred during validation: ", errors)
      return errors
    }
  }

  try{
    await setPassword(user.id, newPassword)
  }catch(error){
    errors.result = "An unexpected error occurred during setting your new password.";
    console.log("An unexpected error occurred during setting a new password: ", errors)
    return errors
  }

  errors.result = "success"
  return errors
}