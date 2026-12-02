import './style.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

if (!reduce) {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
}

const nav = document.getElementById('nav')
ScrollTrigger.create({
  start: 'top -60',
  onUpdate: (self) => nav.classList.toggle('scrolled', self.scroll() > 60),
})

const toggle = document.getElementById('mobile-toggle')
const menu = document.getElementById('mobile-menu')
toggle?.addEventListener('click', () => menu.classList.toggle('open'))
menu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => menu.classList.remove('open')))

if (!reduce) {
  gsap.from('.hero-copy > *', { opacity: 0, y: 20, duration: 0.7, stagger: 0.09, ease: 'power3.out', delay: 0.1 })
  gsap.from('.hero-visual', { opacity: 0, y: 30, duration: 0.9, ease: 'power3.out', delay: 0.35 })

  const groups = [
    '.problem-card', '.module', '.step', '.stat', '.vertical', '.security-card',
    '.about-text > *', '.founder', '.waitlist > *', '.waitlist-form',
  ]
  groups.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      gsap.from(el, {
        opacity: 0, y: 22, duration: 0.6, ease: 'power3.out', delay: (i % 3) * 0.07,
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      })
    })
  })
  document.querySelectorAll('.section-tag, .section-title, .lead').forEach((el) => {
    if (el.closest('.about-text') || el.closest('.waitlist')) return
    gsap.from(el, {
      opacity: 0, y: 18, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    })
  })
}

// Lista de espera: POST no webhook do n8n. Se falhar, abre o e-mail.
const WEBHOOK = 'https://n8n.gabrielgouvea.com.br/webhook/lista-espera-gouvea-growth'
const form = document.getElementById('waitlist-form')
const hint = document.getElementById('form-hint')
const mailtoFallback = (nome, email, tipo) => {
  const body = [
    'Quero entrar na lista de espera da Gouvea Growth.',
    '',
    `Nome: ${nome}`,
    `E-mail: ${email}`,
    `Tipo de escritório: ${tipo}`,
  ].join('\n')
  window.location.href = `mailto:gabriel@gouveagrowth.com.br?subject=${encodeURIComponent('Lista de espera: Gouvea Growth')}&body=${encodeURIComponent(body)}`
}
form?.addEventListener('submit', async (ev) => {
  ev.preventDefault()
  const data = new FormData(form)
  const nome = String(data.get('nome') || '').trim()
  const email = String(data.get('email') || '').trim()
  const tipo = String(data.get('tipo') || '')
  const website = String(data.get('website') || '').trim()
  if (!nome || !/^\S+@\S+\.\S+$/.test(email)) {
    hint.textContent = 'Preencha o nome e um e-mail válido para continuar.'
    hint.classList.add('error')
    hint.classList.remove('ok')
    return
  }
  hint.classList.remove('error', 'ok')
  hint.textContent = 'Enviando…'
  const btn = form.querySelector('button[type="submit"]')
  if (btn) btn.disabled = true
  window.ggTrack?.('Lead')
  try {
    const res = await fetch(WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ nome, email, tipo, website }),
    })
    let payload = null
    try { payload = await res.json() } catch (e) { payload = null }
    if (res.ok && payload && payload.ok) {
      hint.textContent = 'Recebemos o seu cadastro. Avisamos quando houver novidade.'
      hint.classList.add('ok')
      form.reset()
      return
    }
    throw new Error((payload && payload.error) || 'falha')
  } catch (e) {
    hint.textContent = 'Não foi possível registrar agora. Abrimos o seu e-mail como alternativa, ou escreva para gabriel@gouveagrowth.com.br.'
    hint.classList.add('error')
    mailtoFallback(nome, email, tipo)
  } finally {
    if (btn) btn.disabled = false
  }
})
