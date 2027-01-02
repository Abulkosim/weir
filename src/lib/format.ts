import { isWindows } from './platform.ts'
import { loadedMs, type Meaning, type Metered, type PlanComparison, type Report, type TestError } from './model.ts'

/** Three significant figures at most, decided after rounding so 9.97 reads 10, not 10.0. */
export function formatMbps(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '–'
  if (Math.round(value * 10) >= 100) return String(Math.round(value))
  if (Math.round(value * 100) >= 100) return value.toFixed(1)
  return value.toFixed(2)
}

export function formatMs(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '–'
  return value < 1 ? '<1' : String(Math.round(value))
}

export function formatMb(bytes: number): string {
  const mb = bytes / 1_000_000
  if (mb < 1) return '<1 MB'
  return `${Math.round(mb * 10) < 100 ? mb.toFixed(1) : Math.round(mb)} MB`
}

export function relativeAge(at: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - at) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? '1 day ago' : `${days} days ago`
}

export function clock(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

const cities: Record<string, string> = {
  AMS: 'Amsterdam', ARN: 'Stockholm', ATH: 'Athens', ATL: 'Atlanta', BCN: 'Barcelona', BEG: 'Belgrade', BKK: 'Bangkok', BNE: 'Brisbane',
  BOG: 'Bogotá', BOM: 'Mumbai', BOS: 'Boston', BRU: 'Brussels', BUD: 'Budapest', CAI: 'Cairo', CDG: 'Paris', CGK: 'Jakarta', CPH: 'Copenhagen',
  CPT: 'Cape Town', DEL: 'New Delhi', DEN: 'Denver', DFW: 'Dallas', DME: 'Moscow', DOH: 'Doha', DUB: 'Dublin', DUS: 'Düsseldorf', DXB: 'Dubai',
  EWR: 'Newark', EZE: 'Buenos Aires', FCO: 'Rome', FRA: 'Frankfurt', GIG: 'Rio de Janeiro', GRU: 'São Paulo', HAM: 'Hamburg', HEL: 'Helsinki',
  HKG: 'Hong Kong', IAD: 'Ashburn', ICN: 'Seoul', IST: 'Istanbul', JNB: 'Johannesburg', KIX: 'Osaka', KUL: 'Kuala Lumpur', LAX: 'Los Angeles',
  LHR: 'London', LIM: 'Lima', LIS: 'Lisbon', MAD: 'Madrid', MAN: 'Manchester', MEL: 'Melbourne', MEX: 'Mexico City', MIA: 'Miami',
  MRS: 'Marseille', MSP: 'Minneapolis', MUC: 'Munich', MXP: 'Milan', NBO: 'Nairobi', NRT: 'Tokyo', ORD: 'Chicago', OSL: 'Oslo', OTP: 'Bucharest',
  PDX: 'Portland', PHX: 'Phoenix', PRG: 'Prague', SCL: 'Santiago', SEA: 'Seattle', SFO: 'San Francisco', SIN: 'Singapore', SJC: 'San Jose',
  SOF: 'Sofia', SYD: 'Sydney', TLV: 'Tel Aviv', TPE: 'Taipei', VIE: 'Vienna', WAW: 'Warsaw', YUL: 'Montréal', YVR: 'Vancouver', YYZ: 'Toronto',
  ZRH: 'Zurich', ALA: 'Almaty', TAS: 'Tashkent', TBS: 'Tbilisi', EVN: 'Yerevan', GYD: 'Baku', KBP: 'Kyiv', LED: 'Saint Petersburg', RIX: 'Riga',
  TLL: 'Tallinn', VNO: 'Vilnius', KHI: 'Karachi', ISB: 'Islamabad', LHE: 'Lahore', DAC: 'Dhaka', CMB: 'Colombo', MNL: 'Manila', SGN: 'Ho Chi Minh City',
  HAN: 'Hanoi', AKL: 'Auckland', PER: 'Perth', LOS: 'Lagos', ACC: 'Accra', CMN: 'Casablanca', TUN: 'Tunis', RUH: 'Riyadh', JED: 'Jeddah',
  KWI: 'Kuwait City', BAH: 'Manama', MCT: 'Muscat', AMM: 'Amman', BEY: 'Beirut',
}

export function server(provider: string, colo: string | null): string {
  if (!colo) return provider
  return `${provider}, ${cities[colo] ?? colo}`
}

/** "250 MB", or "1 GB" and "1.2 GB" from 1000 MB up. */
export function dataSize(mb: number): string {
  return mb < 1000 ? `${mb} MB` : `${(mb / 1000).toFixed(1).replace(/\.0$/, '')} GB`
}

export function estimateText(estimate: { upTo: boolean; mb: number }): string {
  return `Uses ${estimate.upTo ? 'up to' : 'about'} ${dataSize(estimate.mb)}`
}

export const errorCopy: Record<TestError, { title: string; detail: string }> = {
  offline: { title: 'No internet', detail: 'Weir couldn’t reach Cloudflare. Check your connection.' },
  refused: { title: 'Cloudflare refused the test', detail: 'Try again in a few minutes.' },
  serverError: { title: 'Cloudflare server error', detail: 'Try again in a few minutes.' },
  stalled: { title: 'Connection stalled', detail: 'Data stopped arriving before the test could finish.' },
  tooShort: { title: 'Test too short to measure', detail: 'The connection didn’t settle long enough for a fair number.' },
  dropped: { title: 'Connection kept dropping', detail: 'More than half the connections failed.' },
  networkChanged: { title: 'Network changed during the test', detail: 'Test again on the new network.' },
  cancelled: { title: 'Cancelled', detail: 'No result was saved.' },
}

export const meteredCopy: Record<Metered, string> = {
  hotspot: 'You’re on a hotspot. Test anyway?',
  lowData: 'Low Data Mode is on. Test anyway?',
  metered: 'This connection is metered. Test anyway?',
  roaming: 'You’re roaming. Test anyway?',
  overLimit: 'You’re over your data limit. Test anyway?',
}

export const meteredLabel: Record<Metered, string> = {
  hotspot: 'Hotspot',
  lowData: 'Low Data Mode',
  metered: 'Metered connection',
  roaming: 'Roaming',
  overLimit: 'Over data limit',
}

/** Keyboard shortcut label for this platform, e.g. ⌘T or Ctrl+T. */
export function shortcut(key: string): string {
  return isWindows ? `Ctrl+${key}` : `⌘${key}`
}

/** The same shortcut as separate keys, for key caps. */
export function shortcutKeys(key: string): string[] {
  return [isWindows ? 'Ctrl' : '⌘', key]
}

/** Plain-text result for a chat with an internet provider or a note. */
export function summaryText(report: Report, meaning: Meaning | null, plan: PlanComparison | null = null): string {
  const when = new Date(report.startedAtMs).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
  const lines = [`Weir speed test · ${when} · ${server(report.provider, report.colo)}`]
  const speeds = [`Download ${formatMbps(report.download.mbps)} Mbps`]
  speeds.push(report.upload ? `Upload ${formatMbps(report.upload.mbps)} Mbps` : 'Upload not measured')
  lines.push(speeds.join(' · '))
  if (report.latency) {
    const loaded = loadedMs(report)
    const latency = [`Latency ${formatMs(report.latency.medianMs)} ms${loaded === null ? '' : `, ${formatMs(loaded)} ms under load`}`]
    if (report.latency.jitterMs !== null) latency.push(`Jitter ${formatMs(report.latency.jitterMs)} ms`)
    lines.push(latency.join(' · '))
  }
  const shares = [plan?.download && ['Download', plan.download] as const, plan?.upload && ['Upload', plan.upload] as const]
    .flatMap(item => item ? [`${item[0]} ${item[1].atLeast ? 'at least ' : ''}${item[1].percent}% of the ${item[1].paidMbps} Mbps plan`] : [])
  if (shares.length) lines.push(shares.join(' · '))
  if (meaning) lines.push(meaning.headline)
  return lines.join('\n')
}
