const HeaderSkeleton = () => {
  return (
    <header className="hidden md:flex fixed top-0 left-0 right-0 z-20 items-center py-3 px-12 xl:px-48 2xl:px-56 backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92">
      <div className="flex items-center w-full max-w-[1300px] mx-auto">
        <div className="flex items-center gap-2 grow">
          <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-md animate-pulse" />
        </div>

        <div className="max-w-xs mx-10">
          <div className="w-full h-8 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-md animate-pulse" />
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-full animate-pulse" />
          <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-full animate-pulse" />
          <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-full animate-pulse" />
        </div>
      </div>
    </header>
  );
};

export default HeaderSkeleton;
