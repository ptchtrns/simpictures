"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";

const checkAuth = async () => {
  return await internal_checkAuth();
};

export default checkAuth;
