'use client';

const downloadFile = async (fileUrl: string, fileName: string) => {
  try {
    const response = await fetch(fileUrl, { cache: 'no-store' });
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName; // Specify the desired file name
    a.click();
    window.URL.revokeObjectURL(fileUrl);
  } catch (error) {
    console.error('Download failed:', error);
  }
};

export default downloadFile;
