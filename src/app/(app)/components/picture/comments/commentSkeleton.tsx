export default function CommentSkeleton(){
  return(
    <div className="px-2 sm:px-2 py-3">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <div className="flex flex-row items-start">
            <div className="relative w-8 h-8 rounded-full mr-2 background-color-secondary animate-pulse">
            </div>
            <div className="flex flex-col text-sm">
              <div className="h-3 w-16 rounded-xl background-color-secondary mb-1 animate-pulse"></div>
              <div className="h-3 w-36 rounded-xl background-color-secondary animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3">
        <div className="h-8 w-full rounded-xl background-color-secondary animate-pulse"></div>
      </div>
    </div>
  )
}