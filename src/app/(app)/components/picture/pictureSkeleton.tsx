export default function PictureSkeleton(){
  return (
    <>
      <div className={`w-full relative background-color-secondary aspect-[16/9] rounded-[14px] animate-pulse`}>
      </div>
      <div>
        <div className="px-6 py-6">
          <div className="h-16 background-color-secondary w-full rounded-2xl mb-4 animate-pulse"></div>
          <div className="h-24 background-color-secondary w-full rounded-2xl animate-pulse"></div>
        </div>
      </div>
    </>
  )
}