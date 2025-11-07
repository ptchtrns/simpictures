import { useEffect, useRef, useState } from "react"

function useSticky(precision: number) {
    const ref = useRef<HTMLDivElement>(null)

    const [isSticky, setIsSticky] = useState(false)

    useEffect(() => {
        if (!ref.current) {
            return
        }

        const observer = new IntersectionObserver(
            ([event]) => setIsSticky(event.intersectionRatio < 1),
            {threshold: [1], rootMargin: `-${precision}px 0px 0px 0px`,}
        )
        observer.observe(ref.current)

        return () => observer.disconnect()
    }, [precision])

    return {ref, isSticky}
}

export default useSticky