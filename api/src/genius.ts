const API = 'https://api.genius.com'

async function geniusGet(path: string, token: string) {
    const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) throw new Error(`Genius ${res.status} sur ${path}`)
    return res.json()
}

export async function pingGenius(token: string) {
    const data = await geniusGet('/search?q=Stromae', token)
    return { ok: true, hits: data.response.hits.length }
}

export function searchSong(token: string, title: string, artist: string) {
    return geniusGet(`/search?q=${encodeURIComponent(`${title} ${artist}`)}`, token)
}

export function getSongById(token: string, id: string) {
    return geniusGet(`/songs/${encodeURIComponent(id)}`, token)
}
