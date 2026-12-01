import { useEffect, useState } from 'react'

const parse = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const f = () => {
      setRoute(parse())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return route
}

export const go = (path: string) => {
  location.hash = path
}
