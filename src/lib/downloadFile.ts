"use client";

import axios from "axios";

const downloadFile = async (fileUrl: string, fileName: string) => {
  try {
    const response = await axios.get(fileUrl, {
      responseType: "blob", // Important for downloading files
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName; // Specify the desired file name
    a.click();
    window.URL.revokeObjectURL(fileUrl);
  } catch (error) {
    console.error("Download failed:", error);
  }
};

export default downloadFile;
