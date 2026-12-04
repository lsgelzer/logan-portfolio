'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

function scrollToHash(hash, smooth = true) {
  if (!hash) return false
  const id = hash.replace(/^#/, '')
  const el = document.getElementById(id)
  if (!el) return false

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const style = window.getComputedStyle(el)
  const scrollMargin = parseInt(style.scrollMarginTop, 10) || 0
  const rect = el.getBoundingClientRect()
  const targetY = window.scrollY + rect.top - scrollMargin

  window.scrollTo({
    top: targetY,
    behavior: prefersReduced || !smooth ? 'instant' : 'smooth',
  })
  return true
}

function handleHashLinkClick(e) {
  const target = e.target.closest('a[href*="#"]')
  if (!target) return
  
  const href = target.getAttribute('href')
  if (!href) return
  
  const hashMatch = href.match(/#([^?]+)/)
  if (!hashMatch) return
  
  const hash = hashMatch[1]
  const hrefPath = href.split('#')[0] || '/'
  const currentPath = window.location.pathname
  
  const isHashLink = hrefPath === '' || hrefPath === '/' || hrefPath === currentPath
  
  const el = document.getElementById(hash)
  if (isHashLink && el) {
    e.preventDefault()
    e.stopPropagation()
    
    const style = window.getComputedStyle(el)
    const scrollMargin = parseInt(style.scrollMarginTop, 10) || 0
    const rect = el.getBoundingClientRect()
    const targetY = window.scrollY + rect.top - scrollMargin
    
    console.log('[HashScroll] Scrolling to', hash, {
      scrollY: window.scrollY,
      rectTop: rect.top,
      scrollMargin,
      targetY
    })
    
    window.scrollTo({ top: targetY, behavior: 'smooth' })
    window.history.pushState(null, '', `#${hash}`)
  }
}

export default function HashScroll() {
  const pathname = usePathname()
  const lastHash = useRef('')

  useEffect(() => {
    const hash = window.location.hash
    if (!hash) return

    if (hash === lastHash.current) return
    lastHash.current = hash

    let cancelled = false
    const timers = []

    const attemptScroll = () => {
      if (cancelled) return
      scrollToHash(hash, false)
    }

    attemptScroll()

    const scheduleRecheck = (delay) => {
      timers.push(setTimeout(() => {
        if (!cancelled) attemptScroll()
      }, delay))
    }

    scheduleRecheck(100)
    scheduleRecheck(400)
    scheduleRecheck(1000)

    const onLoad = () => {
      if (!cancelled) {
        requestAnimationFrame(() => {
          attemptScroll()
        })
      }
    }

    if (document.readyState === 'complete') {
      onLoad()
    } else {
      window.addEventListener('load', onLoad)
    }

    let resizeObserver
    const id = hash.replace(/^#/, '')
    const target = document.getElementById(id)
    if (target && typeof ResizeObserver !== 'undefined') {
      let resizeCount = 0
      resizeObserver = new ResizeObserver(() => {
        if (cancelled || resizeCount > 10) return
        resizeCount++
        requestAnimationFrame(() => {
          if (!cancelled) attemptScroll()
        })
      })
      resizeObserver.observe(document.body)
      timers.push(setTimeout(() => {
        if (resizeObserver) {
          resizeObserver.disconnect()
          resizeObserver = null
        }
      }, 2000))
    }

    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
      window.removeEventListener('load', onLoad)
      if (resizeObserver) resizeObserver.disconnect()
    }
  }, [pathname])

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash
      if (hash && hash !== lastHash.current) {
        lastHash.current = hash
        scrollToHash(hash, true)
      }
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    document.addEventListener('click', handleHashLinkClick, true)
    return () => document.removeEventListener('click', handleHashLinkClick, true)
  }, [])

  return null
}

export function scrollToElement(id, smooth = true) {
  return scrollToHash(`#${id}`, smooth)
}
