"use server";

export async function deleteUser(formData: FormData) {
  const confirm = formData.get("confirm");
  return console.log(confirm);
}
