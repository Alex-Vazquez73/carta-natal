import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

import { isCircumpolar, type Place } from '../astro';
import { useCitySearch } from '../hooks/useCitySearch';
import { useFieldState } from '../hooks/useHover';
import { creamAlpha, gold, goldAlpha, popoverSurface, tracking } from '../styles/tokens';
import { inputBaseStyle } from './Field';

const listboxStyle: CSSProperties = {
  position: 'absolute',
  top: '100%',
  left: 0,
  right: 0,
  marginTop: 6,
  background: popoverSurface,
  border: `1px solid ${goldAlpha(0.3)}`,
  borderRadius: 12,
  overflow: 'hidden',
  overflowY: 'auto',
  maxHeight: 260,
  zIndex: 30,
  boxShadow: '0 18px 50px -18px rgba(0, 0, 0, 0.85)',
  margin: 0,
  padding: 0,
  listStyle: 'none',
};

const optionStyle: CSSProperties = {
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 9,
  width: '100%',
  boxSizing: 'border-box',
  padding: '11px 15px',
  fontSize: 14.5,
  color: gold.text,
};

const noteStyle: CSSProperties = { fontSize: 11.5, lineHeight: 1.45 };

interface CityAutocompleteProps {
  label: string;
  value: string;
  onQueryChange: (query: string) => void;
  onSelect: (place: Place) => void;
  selected: Place | null;
  placeholder?: string;
}

/**
 * Autocompletado de ciudad, en dos capas y accesible.
 *
 * **Accesibilidad.** El prototipo mostraba una lista de botones sin semántica
 * ni teclado: quien no usaba ratón no podía elegir ciudad, y sin ciudad no
 * hay carta. La pantalla de entrada era un muro. Aquí se sigue el patrón ARIA
 * de combobox — `aria-expanded`, `role="listbox"`/`"option"`,
 * `aria-activedescendant`, flechas, Enter y Escape — y el foco nunca sale del
 * input, para poder seguir refinando mientras se navega.
 *
 * **Dos capas.** Las ~49 ciudades del bundle responden al instante; la API de
 * Open-Meteo añade el resto del mundo con retardo. Si la red falla, lo local
 * sigue funcionando.
 */
export function CityAutocomplete({
  label,
  value,
  onQueryChange,
  onSelect,
  selected,
  placeholder = 'Ciudad… (ej. Ciudad de México)',
}: CityAutocompleteProps) {
  const id = useId();
  const listboxId = `${id}-listbox`;

  const { results, loading, error, search, reset } = useCitySearch();
  const [highlighted, setHighlighted] = useState(-1);
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const state = useFieldState({ borderColor: goldAlpha(0.4) }, { borderColor: goldAlpha(0.7) });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  // Cuando llegan resultados de la red, mantener el resaltado dentro de rango.
  useEffect(() => {
    setHighlighted((current) => {
      if (results.length === 0) return -1;
      return current < 0 || current >= results.length ? 0 : current;
    });
  }, [results]);

  function handleQueryChange(query: string) {
    onQueryChange(query);
    search(query);
    setOpen(query.trim().length > 0);
  }

  function choose(place: Place) {
    onSelect(place);
    setOpen(false);
    setHighlighted(-1);
    reset();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) {
      if (event.key === 'ArrowDown' && value.length > 0) {
        event.preventDefault();
        search(value);
        setOpen(true);
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setHighlighted((i) => (i + 1) % results.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setHighlighted((i) => (i - 1 + results.length) % results.length);
        break;
      case 'Enter': {
        const choice = results[highlighted];
        if (choice) {
          // Enter aquí significa «elijo esta ciudad», no «envía el formulario».
          event.preventDefault();
          choose(choice);
        }
        break;
      }
      case 'Escape':
        event.preventDefault();
        setOpen(false);
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  }

  const expanded = open && results.length > 0;
  const searching = open && loading;
  const empty = open && !loading && results.length === 0 && value.trim().length >= 2;

  return (
    <div
      ref={containerRef}
      style={{ display: 'flex', flexDirection: 'column', gap: 7, position: 'relative' }}
    >
      {/*
       * El indicador de carga va FUERA del <label>. Dentro, pasaría a formar
       * parte del nombre accesible del campo, que se convertiría en «Lugar de
       * nacimiento buscando…» mientras hay red en vuelo. El nombre de un
       * campo no debe cambiar según su estado — para eso está `aria-busy`.
       */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <label
          htmlFor={id}
          style={{
            fontSize: 11,
            letterSpacing: tracking.label,
            textTransform: 'uppercase',
            color: goldAlpha(0.85),
          }}
        >
          {label}
        </label>
        {searching && (
          <span aria-hidden="true" style={{ fontSize: 10, color: creamAlpha(0.45) }}>
            buscando…
          </span>
        )}
      </div>

      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          expanded && highlighted >= 0 ? `${id}-option-${highlighted}` : undefined
        }
        aria-busy={loading}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => handleQueryChange(e.target.value)}
        onKeyDown={handleKeyDown}
        {...state.props}
        style={{ ...inputBaseStyle, ...state.style }}
      />

      <span role="status" aria-live="polite" className="sr-only">
        {expanded
          ? `${results.length} ${results.length === 1 ? 'ciudad encontrada' : 'ciudades encontradas'}`
          : empty
            ? 'Ninguna ciudad encontrada'
            : ''}
      </span>

      {expanded && (
        <ul id={listboxId} role="listbox" aria-label="Ciudades" style={listboxStyle}>
          {results.map((place, index) => (
            <li
              key={`${place.name}-${place.lat}-${place.lon}`}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === highlighted}
              // `onPointerDown` y no `onClick`: el clic llega tras el blur,
              // y para entonces la lista ya se habría cerrado.
              onPointerDown={(e) => {
                e.preventDefault();
                choose(place);
              }}
              onMouseEnter={() => setHighlighted(index)}
              style={{
                ...optionStyle,
                background: index === highlighted ? goldAlpha(0.1) : 'transparent',
              }}
            >
              <span aria-hidden="true" style={{ color: gold.base }}>
                ◦
              </span>
              {place.name}
            </li>
          ))}
        </ul>
      )}

      {empty && (
        <p style={{ ...noteStyle, color: creamAlpha(0.5), margin: 0 }}>
          No encontramos esa ciudad. Prueba con el nombre en español o con la capital más cercana.
        </p>
      )}

      {error && (
        <p role="status" style={{ ...noteStyle, color: 'rgba(224, 146, 95, 0.9)', margin: 0 }}>
          {error}
        </p>
      )}

      {selected && <SelectedNote place={selected} />}
    </div>
  );
}

/**
 * Confirmación de la ciudad elegida.
 *
 * Muestra coordenadas y zona horaria —que es lo que de verdad determina la
 * carta— y avisa si la latitud obliga a cambiar de sistema de casas. Ese
 * aviso solo es posible desde que existe la búsqueda libre: la lista local
 * no llega a los 53°, pero Open-Meteo devuelve Tromsø sin problema.
 */
function SelectedNote({ place }: { place: Place }) {
  const polar = isCircumpolar(place.lat);

  return (
    <>
      <p style={{ ...noteStyle, color: creamAlpha(0.45), margin: 0 }}>{formatCoordinates(place)}</p>

      {polar && (
        <p
          style={{
            ...noteStyle,
            color: creamAlpha(0.75),
            margin: 0,
            border: `1px solid ${goldAlpha(0.3)}`,
            borderRadius: 10,
            padding: '9px 12px',
          }}
        >
          <span aria-hidden="true" style={{ color: gold.base }}>
            ✦{' '}
          </span>
          Latitud polar. Ahí el sistema Placidus no está definido —hay grados del zodiaco que nunca
          salen ni se ponen—, así que las casas se calcularán por signo completo.
        </p>
      )}
    </>
  );
}

/** Coordenadas legibles: «19.43° N, 99.13° O · America/Mexico_City». */
function formatCoordinates(place: Place): string {
  const lat = `${Math.abs(place.lat).toFixed(2)}° ${place.lat >= 0 ? 'N' : 'S'}`;
  const lon = `${Math.abs(place.lon).toFixed(2)}° ${place.lon >= 0 ? 'E' : 'O'}`;
  const tz = typeof place.tz === 'string' ? place.tz : `UTC${place.tz >= 0 ? '+' : ''}${place.tz}`;
  return `${lat}, ${lon} · ${tz}`;
}
