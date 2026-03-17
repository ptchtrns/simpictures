/**
 * Clears all data from the object, saving the keys
 * @param obj Object
 * @returns Cleared object
 */

export default function resetFields<T extends Record<string, unknown>>(
  obj: T,
): T {
  for (const key in obj) {
    obj[key] = '' as unknown as T[typeof key]; // Assign an empty string with type casting
  }
  return obj;
}
