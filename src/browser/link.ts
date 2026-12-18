const MAP_PARAM = 'mapa';

export function mapFromLink(): string | null {
  return new URLSearchParams(location.search).get(MAP_PARAM);
}

export function rememberMap(id: string): void {
  const url = new URL(location.href);
  url.searchParams.set(MAP_PARAM, id);
  history.replaceState(null, '', url);
}

export function roomFromLink(): string {
  return location.hash.slice(1);
}

/** Com a sala no endereço, o link copiado já é o convite. */
export function rememberRoom(code: string | null): void {
  const url = new URL(location.href);
  url.hash = code ?? '';
  history.replaceState(null, '', url.href.replace(/#$/, ''));
}

/** Abre o compartilhar do sistema ou copia o link. Devolve o que dizer na tela. */
export async function shareLink(): Promise<string> {
  const data = { title: document.title, text: 'bora jogar', url: location.href };
  try {
    await navigator.clipboard.writeText(data.url);
    return 'link copiado';
  } catch {
    if (navigator.canShare?.(data)) {
      await navigator.share(data).catch(() => undefined);
      return '';
    }
    return `copia o link: ${data.url}`;
  }
}
