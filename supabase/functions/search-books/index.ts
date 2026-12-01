// Búsqueda de libros para Book Tracker.
// Combina Open Library y Google Books, junta los duplicados y ordena primero
// las ediciones en español con portada. Si una fuente falla o tarda, se sigue
// con la otra.
//
// Opcional: secreto GOOGLE_BOOKS_API_KEY en Supabase (Edge Functions → Secrets)
// para no depender del cupo anónimo de Google.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

const OL_HEADERS = {
  'User-Agent': 'MyBookTracker/1.0 (+https://mybooktracker.net)',
}

const GOOGLE_KEY = Deno.env.get('GOOGLE_BOOKS_API_KEY') || ''
const TIMEOUT_MS = 6000

export interface BookResult {
  title: string
  author: string
  coverUrl: string | null
  totalPages: number
  genre: string | null
  description: string | null
  language: string | null
  isbn: string | null
  sagaName: string
  sagaOrder: string
  source: string
}

// ─── Utilidades ───────────────────────────────────────────────────────────────

export function normalize(str: string): string {
  return str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

function cleanTitle(title: string): string {
  return title
    .replace(/\s*[:(–—-]\s*.+$/, '')
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/\s*#\d+.*$/, '')
    .trim()
}

function cleanAuthor(author: string): string {
  const parts = author.split(',')
  if (parts.length > 1 && !parts[1].trim().includes(' ')) return `${parts[1].trim()} ${parts[0].trim()}`
  return author.replace(/\s+/g, ' ').trim()
}

function lastName(author: string): string {
  const first = cleanAuthor(author.split(/,|&| y /)[0] || '')
  const parts = first.split(' ')
  return parts[parts.length - 1] || ''
}

/** "Alas de sangre (Empíreo 1)" → { title: "Alas de sangre", saga: "Empíreo", order: "1" } */
export function sagaFromTitle(title: string): { title: string; saga: string; order: string } {
  const m = title.match(/^(.*?)\s*\(\s*([^()]+?)[\s,]+(?:vol\.?|libro|book|n\.?º|#)?\s*(\d+(?:[.,]\d+)?)\s*\)\s*$/i)
  if (m && m[1].trim()) return { title: m[1].trim(), saga: m[2].trim(), order: m[3].replace(',', '.') }
  return { title, saga: '', order: '' }
}

function fetchWithTimeout(url: string, init: RequestInit = {}, ms = TIMEOUT_MS): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(ms) })
}

// ─── Open Library ─────────────────────────────────────────────────────────────

const OL_FIELDS = 'key,title,author_name,cover_i,isbn,number_of_pages_median,subject,language,series,editions,editions.key,editions.title,editions.cover_i,editions.isbn,editions.number_of_pages,editions.language,editions.series'

async function olSearch(query: string, author?: string): Promise<any[]> {
  const urls = [
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&lang=es&fields=${OL_FIELDS}&limit=12`,
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&language=spa&fields=${OL_FIELDS}&limit=8`,
  ]
  if (author) {
    urls.push(`https://openlibrary.org/search.json?author=${encodeURIComponent(author)}&title=${encodeURIComponent(query)}&lang=es&fields=${OL_FIELDS}&limit=8`)
  }
  const lists = await Promise.all(urls.map(async (url) => {
    try {
      const res = await fetchWithTimeout(url, { headers: OL_HEADERS })
      return res.ok ? ((await res.json()).docs || []) : []
    } catch { return [] }
  }))
  const seen = new Set<string>()
  return lists.flat().filter((doc: any) => {
    if (!doc?.key || seen.has(doc.key)) return false
    seen.add(doc.key)
    return true
  })
}

export function olDocToBook(doc: any): BookResult {
  const spanishEd = doc.editions?.docs?.find((e: any) =>
    (e.language || []).some((l: string) => ['spa', 'es'].includes(l.toLowerCase())))
  const langs: string[] = doc.language || []
  const isSpanish = !!spanishEd || langs.some((l) => ['spa', 'es'].includes(l.toLowerCase()))
  const isbn = (spanishEd?.isbn || doc.isbn || []).find((i: string) => i.length === 13) || null
  const coverId = spanishEd?.cover_i || doc.cover_i
  const coverUrl = coverId
    ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
    : isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : null

  const seriesText = String((spanishEd?.series || doc.series || [])[0] || '').trim()
  const seriesMatch = seriesText.match(/^(.+?)[\s,;]+(?:vol\.?\s*|book\s*|libro\s*|#)?(\d+(?:\.\d+)?)\s*$/i)
  const fromTitle = sagaFromTitle(spanishEd?.title || doc.title || '')

  return {
    title: fromTitle.title,
    author: (doc.author_name || []).slice(0, 2).join(', '),
    coverUrl,
    totalPages: spanishEd?.number_of_pages || doc.number_of_pages_median || 0,
    genre: (doc.subject || [])[0] || null,
    description: null,
    language: isSpanish ? 'es' : (langs[0] || null),
    isbn,
    sagaName: seriesMatch ? seriesMatch[1].trim() : seriesText || fromTitle.saga,
    sagaOrder: seriesMatch ? seriesMatch[2] : fromTitle.order,
    source: 'Open Library',
  }
}

// ─── Google Books ─────────────────────────────────────────────────────────────

async function googleSearch(q: string): Promise<any[]> {
  const key = GOOGLE_KEY ? `&key=${GOOGLE_KEY}` : ''
  const urls = [
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&printType=books&langRestrict=es&maxResults=20${key}`,
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&printType=books&maxResults=10${key}`,
  ]
  const lists = await Promise.all(urls.map(async (url) => {
    try {
      const res = await fetchWithTimeout(url)
      if (!res.ok) {
        console.warn('Google Books', res.status)
        return []
      }
      return (await res.json()).items || []
    } catch { return [] }
  }))
  const seen = new Set<string>()
  return lists.flat().filter((item: any) => {
    if (!item?.id || seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

/** Portada de Google en buen tamaño (las miniaturas por defecto son de 128 px). */
export function googleCover(item: any): string | null {
  const links = item.volumeInfo?.imageLinks
  if (!links) return null
  const best: string = links.extraLarge || links.large || links.medium || links.thumbnail || links.smallThumbnail
  if (!best) return null
  const url = best.replace(/^http:/, 'https:').replace(/&edge=curl/g, '').replace(/&zoom=\d/, '&zoom=1')
  return url.includes('fife=') ? url : `${url}&fife=w600`
}

export function googleItemToBook(item: any): BookResult {
  const v = item.volumeInfo || {}
  const ids: { type: string; identifier: string }[] = v.industryIdentifiers || []
  const isbn = ids.find((i) => i.type === 'ISBN_13')?.identifier || null
  const fromTitle = sagaFromTitle(v.title || '')
  return {
    title: fromTitle.title,
    author: (v.authors || []).slice(0, 2).join(', '),
    coverUrl: googleCover(item),
    totalPages: v.pageCount || 0,
    genre: (v.categories || [])[0] || null,
    description: v.description || null,
    language: v.language || null,
    isbn,
    sagaName: fromTitle.saga,
    sagaOrder: fromTitle.order,
    source: 'Google Books',
  }
}

// ─── Mezcla y orden ───────────────────────────────────────────────────────────

const bookKey = (b: BookResult) => `${normalize(cleanTitle(b.title))}|${normalize(lastName(b.author))}`

/** Junta el mismo libro de las dos fuentes quedándose con lo mejor de cada una. */
export function mergeBooks(books: BookResult[]): BookResult[] {
  const map = new Map<string, BookResult>()
  for (const book of books) {
    if (!book.title || !book.author) continue
    const key = bookKey(book)
    const prev = map.get(key)
    if (!prev) { map.set(key, { ...book }); continue }
    const prevEs = prev.language === 'es'
    const bookEs = book.language === 'es'
    map.set(key, {
      ...prev,
      title: !prevEs && bookEs ? book.title : prev.title,
      coverUrl: prev.coverUrl || book.coverUrl,
      totalPages: prev.totalPages || book.totalPages,
      genre: prev.genre || book.genre,
      description: prev.description || book.description,
      language: prevEs || bookEs ? 'es' : prev.language || book.language,
      isbn: prev.isbn || book.isbn,
      sagaName: prev.sagaName || book.sagaName,
      sagaOrder: prev.sagaOrder || book.sagaOrder,
      source: prev.source === book.source ? prev.source : 'Open Library + Google Books',
    })
  }
  return [...map.values()]
}

export function scoreBook(book: BookResult, normQuery: string): number {
  const t = normalize(book.title)
  const a = normalize(book.author)
  const words = normQuery.split(' ').filter((w) => w.length > 2)
  let titleScore = 0
  if (t === normQuery) titleScore = 100
  else if (normQuery.includes(t) && t.length > 3) titleScore = 70
  else if (t.includes(normQuery)) titleScore = 60
  else if (words.length) titleScore = (words.filter((w) => t.includes(w)).length / words.length) * 50
  const authorScore = words.some((w) => a.includes(w)) ? 15 : 0
  return titleScore + authorScore +
    (book.language === 'es' ? 30 : 0) +
    (book.coverUrl ? 20 : 0) +
    (book.totalPages > 0 ? 5 : 0) +
    (book.sagaName ? 3 : 0)
}

// ─── Portadas para CoverSearch ────────────────────────────────────────────────

async function amazonCover(isbn: string): Promise<string | null> {
  const to10 = (isbn13: string) => {
    if (isbn13.length !== 13 || !isbn13.startsWith('978')) return null
    const core = isbn13.slice(3, 12)
    let sum = 0
    for (let i = 0; i < 9; i++) sum += parseInt(core[i]) * (10 - i)
    const check = (11 - (sum % 11)) % 11
    return core + (check === 10 ? 'X' : String(check))
  }
  try {
    const url = `https://images-na.ssl-images-amazon.com/images/P/${to10(isbn) || isbn}.01.LZZZZZZZ.jpg`
    const res = await fetchWithTimeout(url, { method: 'HEAD' }, 3000)
    if (res.ok && res.headers.get('content-type')?.startsWith('image/jpeg') && parseInt(res.headers.get('content-length') || '0') > 15000) return url
  } catch { /* sin portada */ }
  return null
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

// ─── Handler ──────────────────────────────────────────────────────────────────

if (import.meta.main) Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders })

  try {
    const { query, title, author, isbn, coversOnly } = await req.json()
    if (!query && !title && !isbn) return json({ error: 'Query or title is required' }, 400)

    // Varias portadas para elegir (Editar libro → Buscar portadas)
    if (coversOnly && title) {
      const t = cleanTitle(title)
      const a = author ? cleanAuthor(author) : ''
      const [olDocs, gItems] = await Promise.all([
        olSearch(t, a || undefined),
        googleSearch(a ? `intitle:${t} inauthor:${lastName(a)}` : t),
      ])
      const covers: { url: string; source: string }[] = []
      const seen = new Set<string>()
      const add = (url: string | null, source: string) => {
        if (url && !seen.has(url)) { seen.add(url); covers.push({ url, source }) }
      }
      gItems.slice(0, 6).forEach((item) => add(googleCover(item), 'Google Books'))
      olDocs.slice(0, 6).forEach((doc) => add(olDocToBook(doc).coverUrl, 'Open Library'))
      if (isbn) add(await amazonCover(isbn), 'Amazon')
      return json({ covers: covers.slice(0, 10) })
    }

    const raw = String(query || title || isbn || '').trim()
    const maybeIsbn = raw.replace(/[-\s]/g, '')
    const isIsbn = /^(97[89])?\d{9}[\dX]$/i.test(maybeIsbn)

    const searchTerm = isIsbn ? maybeIsbn : title ? cleanTitle(title) : raw
    const searchAuthor = author ? cleanAuthor(author) : undefined
    const googleQuery = isIsbn ? `isbn:${maybeIsbn}` : searchAuthor ? `${searchTerm} inauthor:${lastName(searchAuthor)}` : searchTerm

    const [olDocs, gItems] = await Promise.all([
      olSearch(isIsbn ? `isbn:${maybeIsbn}` : searchTerm, searchAuthor),
      googleSearch(googleQuery),
    ])

    const books = mergeBooks([
      ...gItems.map(googleItemToBook),
      ...olDocs.map(olDocToBook),
    ])
    const normQ = normalize(searchTerm)
    books.sort((a, b) => scoreBook(b, normQ) - scoreBook(a, normQ))

    return json({ books: books.slice(0, 15) })
  } catch (err) {
    console.error('Error:', err)
    return json({ error: 'Internal error' }, 500)
  }
})
