"use server"

import { z, ZodError } from "zod";
import bcrypt from "bcryptjs-react";
import isaac from "isaac"
import { redirect } from "next/navigation"
import pgConnect from "@/lib/pgConnect";
import logger from "@/lib/logger";

export default async function resetPassword(prevState: any, formData: FormData){

  const key: string = formData.get("resetKey") as string
  const email: string = formData.get("email") as string
  const newPassword: string = formData.get("newPassword") as string
  const repeatNewPassword: string = formData.get("repeatNewPassword") as string

  const client = await pgConnect()

  const user = (await client.query(`SELECT id, password_change_at, password, username FROM users WHERE email = $1 AND password_change_key = $2`, [email,key])).rows[0]


  let errors: any = {
    newPassword: "",
    repeatNewPassword: "",
    result: ""
  }



  const Data = z.object({
    newPassword: z.string().min(8, {message: "Password should be at least 8 characters long"}).max(100, { message: "Password must be 100 or less characters long" }),
    repeatNewPassword: z.string().max(100, { message: "Password must be 100 or less characters long" }),
    key: z.string().max(100, { message: "Incorrect data" }),
    email: z.string().max(75, { message: "Incorrect data" }).email({message: "Incorrect data"}),
  }).refine(data => data.newPassword === data.repeatNewPassword, {
    message: "Passwords do not match",
    path: ["repeatNewPassword"]
  })


  try{

    if(!user){
      errors.result = "E-mail and key incorrect"
      return errors
    }

    if(user.password_change_at && (Date.now() - new Date(user.password_change_at).getTime()) > (2 * 60 * 60 * 1000)){ // no more than two hours
      errors.result = "Key is too old. Please request password reset one more time."
      return errors
    }

  }catch(error){
    console.log("Error comparing data from database: ", error)
    errors.result = "Error comparing data from database"
    return errors
  }

  try {
    const validatedFields = Data.parse({
      newPassword: newPassword,
      repeatNewPassword: repeatNewPassword,
      key: key,
      email: email
    })
  } catch (error) {
    if (error instanceof ZodError) {
      // Handle validation errors
      error.errors.forEach((err) => {
        const field = err.path[0];
        errors[field] = err.message;
      });
      if(errors.key || errors.email){
        errors.result = "E-mail and key incorrect"
      }
      console.log(errors)
      return errors
    } else {
      errors.result = "An unexpected error occurred during validation.";
      console.log("An unexpected error occurred during validation: ", errors)
      return errors
    }
  }

  try{

    const passwordMatches = await bcrypt.compare(newPassword, user.password);
  
    if (passwordMatches) {
      errors.newPassword = "New password should not be the same as the old one."
      return errors
    }

  }catch(error){
    console.log("Error comparing data from database, 2: ", error)
    errors.result = "Error comparing data from database"
    return errors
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

    await client.query(`UPDATE users SET password = $1, password_change_key = null WHERE id = $2`, [newHashedPassword,user.id])

    logger.info(`${user.username} | reset_password`)
  }catch(error){
    errors.result = "An unexpected error occurred during setting your new password.";
    console.log("An unexpected error occurred during setting a new password: ", errors)
    return errors
  }

  redirect("/auth/set-new-password/success");
}