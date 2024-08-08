/**
 * Clears all data from the object, saving the keys
 * @param obj Object
 * @returns Cleared object
 */

export default function resetFields(obj: any){
  for (const key in obj) {
    obj[key] = "";
  }
  return obj;
}