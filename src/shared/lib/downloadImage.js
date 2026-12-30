function safeFilename(name, url = '') {
  const clean = String(name || 'producto')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_ ]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 70);
  const match = String(url || '').match(/\.(jpe?g|png|webp|gif)(?:\?|$)/i);
  const ext = match ? match[1].toLowerCase() : 'jpg';
  return `${clean || 'producto'}.${ext}`;
}

export async function downloadStoreImage(url, name = 'producto') {
  if (!url) return false;
  const filename = safeFilename(name, url);
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) throw new Error('No se pudo descargar');
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return true;
  } catch {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
      return true;
    } catch {
      return false;
    }
  }
}
