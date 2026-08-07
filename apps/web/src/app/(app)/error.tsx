'use client'; // Error boundaries must be Client Components

import { useEffect } from 'react';

const Error = ({ error }: { error: Error & { digest?: string } }) => {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error);
  }, [error]);

  return (
    <div className="flex items-center justify-center">
      <h1 className="text-sp-gray-500 dark:text-sp-gray-400">
        Something went wrong :[
      </h1>
    </div>
  );
};

export default Error;
