export function LoadingAnimationCircle() {
  return (
    <div className="flex items-center justify-center">
      <div className="w-[56px] h-[56px] rounded-full
         bg-[conic-gradient(#0000_10%,#1da4de)]
         [mask:radial-gradient(farthest-side,#0000_calc(100%-9px),#000_0)]
         animate-loading-spinner flex"></div>
    </div>
  );
}
export function SmallLoadingAnimationCircle() {
  return (
    <div className="flex items-center justify-center">
      <div className="w-[34.5px] h-[34.5px] rounded-full
         bg-[conic-gradient(#0000_10%,#1da4de)]
         [mask:radial-gradient(farthest-side,#0000_calc(100%-6.75px),#000_0)]
         animate-loading-spinner flex"></div>
    </div>
  );
}
