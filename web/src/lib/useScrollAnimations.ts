import { useEffect } from 'react'

/** CSS owns the hero entrance; optional libraries add scroll motion after loading. */
export function useScrollAnimations(catalogView = false, suspended = false) {
  useEffect(() => {
    if (suspended) return
    let cancelled = false
    let dispose: (() => void) | undefined
    void (async () => {
      try {
        const [{ gsap }, { ScrollTrigger }, lenisModule] = await Promise.all([
          import('gsap'), import('gsap/ScrollTrigger'), catalogView ? import('lenis') : undefined,
        ])
        if (cancelled) return
        gsap.registerPlugin(ScrollTrigger)
        const media = gsap.matchMedia()
        media.add('(prefers-reduced-motion: no-preference)', () => {
          const lenis = lenisModule && new lenisModule.default({ smoothWheel: true, duration: .85, anchors: { offset: -72 } })
          lenis?.on('scroll', ScrollTrigger.update)
          const raf = (time: number) => lenis?.raf(time * 1000)
          if (lenis) gsap.ticker.add(raf)
          if (!catalogView) {
            gsap.fromTo('.hero__media', { scale: 1, yPercent: 0 }, { scale: 1.12, yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .5 } })
            gsap.to('.hero__inner', { y: -65, opacity: .25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .5 } })
          }
          gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(element => {
            gsap.fromTo(element, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .65, ease: 'power2.out', scrollTrigger: { trigger: element, start: 'top 95%', once: true } })
          })
          gsap.utils.toArray<HTMLElement>('main h1, main h2').forEach(heading => {
            if (heading.closest('.hero')) return
            const words = heading.querySelectorAll('.split-word__inner')
            if (words.length) gsap.fromTo(words, { yPercent: 105, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .65, stagger: .045, ease: 'power3.out', scrollTrigger: { trigger: heading, start: 'top 95%', once: true } })
          })
          gsap.utils.toArray<HTMLElement>('.category .photo').forEach(photo => {
            gsap.fromTo(photo, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .9, ease: 'power3.inOut', scrollTrigger: { trigger: photo, start: 'top 95%', once: true } })
          })
          return () => { if (lenis) { gsap.ticker.remove(raf); lenis.destroy() } }
        })
        dispose = () => media.revert()
        void document.fonts.ready.then(() => { if (!cancelled) ScrollTrigger.refresh() })
      } catch { /* Native scrolling and visible content remain available. */ }
    })()
    return () => { cancelled = true; dispose?.() }
  }, [catalogView, suspended])
}
