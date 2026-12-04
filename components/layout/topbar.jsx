'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import { getBookingHref } from '@/lib/site-config'

const NAV = [
  { href: '/about', label: 'About', isPage: true },
  { href: '/services', label: 'Services', isPage: true },
  { href: '/#clients', label: 'Clients', hash: 'clients' },
  { href: '/work', label: 'Work', isPage: true },
  { href: '/#contact', label: 'Contact', hash: 'contact' },
]

const CLOCK_FMT =
  typeof Intl !== 'undefined'
    ? new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null

function scrollToElement(id) {
  const el = document.getElementById(id)
  if (!el) return false
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const style = window.getComputedStyle(el)
  const scrollMargin = parseInt(style.scrollMarginTop, 10) || 0
  const rect = el.getBoundingClientRect()
  const targetY = window.scrollY + rect.top - scrollMargin
  window.scrollTo({
    top: targetY,
    behavior: prefersReduced ? 'instant' : 'smooth'
  })
  return true
}

export default function TopBar() {
  const pathname = usePathname()
  const [clock, setClock] = useState('--:--:-- EST')
  const isHome = pathname === '/'

  const handleHashClick = useCallback((e, hash) => {
    if (!hash) return
    if (isHome) {
      e.preventDefault()
      e.stopPropagation()
      scrollToElement(hash)
      window.history.pushState(null, '', `#${hash}`)
    }
  }, [isHome])

  useEffect(() => {
    if (!CLOCK_FMT) return

    let id
    const tick = () => {
      setClock(`${CLOCK_FMT.format(new Date())} EST`)
    }
    const start = () => {
      tick()
      clearInterval(id)
      id = setInterval(tick, 1000)
    }
    const stop = () => clearInterval(id)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') start()
      else stop()
    }

    start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-line bg-paper/75 px-6 py-3.5 font-mono text-[12px] text-ink-dim backdrop-blur-lg"
      role="banner"
    >
      <a href="/" className="inline-flex items-center gap-2.5 text-ink" aria-label="Logan Gelzer home">
        <Image
          src="/portfolio/logan-author-headshot.png"
          alt=""
          aria-hidden
          width={28}
          height={28}
          priority
          className="size-7 rounded-full object-cover"
        />
        <b className="font-display text-[15px] font-semibold -tracking-[0.02em] text-green-ink">
          Logan Gelzer
        </b>
      </a>
      <nav className="hidden gap-[22px] md:flex" aria-label="Primary">
        {NAV.map((n) =>
          n.isPage ? (
            <Link
              key={n.href}
              href={n.href}
              className="relative transition-colors before:opacity-40 before:content-['↗_'] hover:text-green"
            >
              {n.label}
            </Link>
          ) : (
            <a
              key={n.href}
              href={n.href}
              onClick={(e) => handleHashClick(e, n.hash)}
              className="relative transition-colors before:opacity-40 before:content-['↗_'] hover:text-green"
            >
              {n.label}
            </a>
          ),
        )}
      </nav>
      <div className="flex items-center gap-4">
        <a
          href={getBookingHref()}
          className="hidden rounded-full bg-green px-4 py-1.5 font-mono text-[11px] text-cream transition-colors hover:bg-blue hover:text-green-ink sm:inline-flex"
        >
          Book a call →
        </a>
        <div className="flex items-center gap-2.5">
          <span
            className="size-2 rounded-full bg-green shadow-[0_0_10px_var(--green)] motion-safe:animate-pulse"
            aria-hidden
          />
          <span aria-label="Current time in Homestead, FL">{clock}</span>
        </div>
      </div>
    </header>
  )
}
