"use server"

import { z, ZodError } from "zod";
import { AuthCheck, checkAuth } from "../../auth/checkAuth";
import bcrypt from "bcryptjs-react";
import isaac from "isaac"
import pgConnect from "@/lib/pgConnect";
import logger from "@/lib/logger";

export default async function changePassword(prevState: any, formData: FormData){
  const oldPassword: string = formData.get("oldPassword") as string
  const newPassword: string = formData.get("newPassword") as string
  const repeatNewPassword: string = formData.get("repeatNewPassword") as string

  const user: AuthCheck | null = await checkAuth();

  const client = await pgConnect()

  let errors: any = {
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
  
    const passwordMatches = await bcrypt.compare(oldPassword, userPassword);
  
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
    const validatedFields = Data.parse({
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

    bcrypt.setRandomFallback((len) => {
      const buf = new Array(len);
      
      for (let i = 0; i < len; i++) {
        buf[i] = Math.floor(isaac.random() * 256);
      }
    
      return buf;
    });

    const newHashedPassword = bcrypt.hashSync(newPassword, 10)

    await client.query(`UPDATE users SET password = $1 WHERE id = $2`, [newHashedPassword,user.id])

  }catch(error){
    errors.result = "An unexpected error occurred during setting your new password.";
    console.log("An unexpected error occurred during setting a new password: ", errors)
    return errors
  }

  logger.info(`${user.username} | password_update`)

  errors.result = "success"
  return errors
}