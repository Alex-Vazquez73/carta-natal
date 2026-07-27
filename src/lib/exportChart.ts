/**
 * Exportación de la rueda natal a PNG y SVG.
 *
 * El PNG se compone en un canvas: fondo degradado, la rueda encima y un pie
 * con el nombre. Sin ese fondo la rueda saldría sobre transparencia y sería
 * ilegible en cualquier visor con tema claro — que es donde acaba una imagen
 * cuando se comparte.
 */

const EXPORT_SIZE = 1240;

export interface ExportOptions {
  /** `id` del elemento SVG en el documento. */
  readonly svgId: string;
  /** Nombre de la persona, para el pie de la imagen y el archivo. */
  readonly name: string;
}

export class ExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExportError';
  }
}

/** Nombre de archivo seguro a partir del nombre de la persona. */
function fileName(name: string, extension: string): string {
  const slug = name
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

  return slug ? `carta-natal-${slug}.${extension}` : `carta-natal.${extension}`;
}

/** Serializa el SVG del documento a una cadena XML autónoma. */
function serialize(svgId: string, size: number): string {
  const svg = document.getElementById(svgId);
  if (!svg) throw new ExportError('No se encontró la rueda para exportar.');

  const clone = svg.cloneNode(true) as SVGElement;
  clone.setAttribute('width', String(size));
  clone.setAttribute('height', String(size));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  // Los atributos de interacción no significan nada en un archivo estático
  // y solo estorban a quien abra el SVG en un editor.
  for (const node of clone.querySelectorAll('[role], [tabindex], [aria-pressed]')) {
    node.removeAttribute('role');
    node.removeAttribute('tabindex');
    node.removeAttribute('aria-pressed');
  }

  return new XMLSerializer().serializeToString(clone);
}

function triggerDownload(href: string, name: string): void {
  const link = document.createElement('a');
  link.download = name;
  link.href = href;
  link.click();
}

/** Descarga la rueda como SVG: vectorial, editable, sin pérdida. */
export function downloadSvg({ svgId, name }: ExportOptions): void {
  const xml = serialize(svgId, EXPORT_SIZE);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  triggerDownload(url, fileName(name, 'svg'));
  // Se libera en el siguiente tick: revocar de inmediato cancelaría la
  // descarga en algunos navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Descarga la rueda como PNG, sobre el fondo violeta de la app.
 *
 * Es asíncrona porque hay que esperar a que el navegador decodifique el SVG
 * como imagen antes de poder pintarlo en el canvas.
 */
export function downloadPng({ svgId, name }: ExportOptions): Promise<void> {
  const xml = serialize(svgId, EXPORT_SIZE);

  // `btoa` solo acepta Latin-1, y la carta está llena de glifos Unicode:
  // hay que codificar a UTF-8 primero.
  const encoded = btoa(unescape(encodeURIComponent(xml)));
  const dataUrl = `data:image/svg+xml;base64,${encoded}`;

  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = EXPORT_SIZE;
        canvas.height = EXPORT_SIZE;

        const ctx = canvas.getContext('2d');
        if (!ctx) throw new ExportError('Tu navegador no permite generar la imagen.');

        const gradient = ctx.createRadialGradient(620, 560, 60, 620, 620, 720);
        gradient.addColorStop(0, '#161033');
        gradient.addColorStop(1, '#0c0a1e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);

        ctx.drawImage(image, 0, 0, EXPORT_SIZE, EXPORT_SIZE);

        ctx.fillStyle = '#d4af37';
        ctx.font = "italic 30px 'Cormorant Garamond', serif";
        ctx.textAlign = 'center';
        ctx.fillText(
          `La energía del Universo${name.trim() ? ` · ${name.trim()}` : ''}`,
          EXPORT_SIZE / 2,
          1205,
        );

        triggerDownload(canvas.toDataURL('image/png'), fileName(name, 'png'));
        resolve();
      } catch (error) {
        reject(error instanceof Error ? error : new ExportError('No se pudo generar la imagen.'));
      }
    };

    image.onerror = () =>
      reject(new ExportError('No se pudo convertir la rueda en imagen.'));

    image.src = dataUrl;
  });
}
