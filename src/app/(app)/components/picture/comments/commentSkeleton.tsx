export default function CommentSkeleton(){
  return(
    <div className="px-2 sm:px-2 py-2">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <div className="flex flex-row items-start">
            <div className="relative w-8 h-8 rounded-full mr-2 background-color-secondary animate-pulse">
            </div>
            <div className="flex flex-col text-sm">
              <div className="h-2.5 w-16 rounded-xl background-color-secondary mt-0.5 mb-1.5 animate-pulse"></div>
              <div className="h-2.5 w-24 rounded-xl background-color-secondary animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3">
        <div className="h-8 w-full 2xl:w-3/4 rounded-xl background-color-secondary animate-pulse"></div>
      </div>
    </div>
  )
}