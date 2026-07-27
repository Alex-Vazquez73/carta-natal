import { useCallback, useState } from 'react';

import { birthLine, makeChart, type NatalChart, type Place } from './astro';
import { Background } from './components/Background';
import { GlossaryModal } from './components/GlossaryModal';
import { MoonDisc } from './components/MoonDisc';
import { NavBar, type ScreenId } from './components/NavBar';
import { useSavedPeople, type SavedPerson } from './hooks/useSavedPeople';
import { Carta } from './screens/Carta';
import { Casas } from './screens/Casas';
import { Clima } from './screens/Clima';
import { Conexion } from './screens/Conexion';
import { Cuadrantes } from './screens/Cuadrantes';
import { Imagen } from './screens/Imagen';
import { Resumen } from './screens/Resumen';
import { Welcome } from './screens/Welcome';
import { bg, creamAlpha, font, gold, goldAlpha, layout, motion } from './styles/tokens';

export function App() {
  const [screen, setScreen] = useState<ScreenId>('welcome');
  const [chart, setChart] = useState<NatalChart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [glossaryTerm, setGlossaryTerm] = useState<string | null>(null);

  const { people, save, remove } = useSavedPeople();

  const generate = useCallback(
    (name: string, date: string, time: string, place: Place, persist: boolean) => {
      try {
        const next = makeChart(name, date, time, place);
        if (persist) save({ name: name.trim(), date, time, city: place });
        setChart(next);
        setError(null);
        setScreen('carta');
        window.scrollTo(0, 0);
      } catch (e) {
        // Un fallo aquí significa datos imposibles, no un bug esperable.
        // Se muestra en lugar de dejar la pantalla en blanco.
        setError(e instanceof Error ? e.message : 'No se pudo calcular la carta.');
      }
    },
    [save],
  );

  const handleSubmit = useCallback(
    (name: string, date: string, time: string, place: Place) =>
      generate(name, date, time, place, true),
    [generate],
  );

  const handleUseSaved = useCallback(
    (index: number) => {
      const person: SavedPerson | undefined = people[index];
      if (!person) return;
      // No se vuelve a guardar: ya está en la lista, y persistir la
      // reordenaría sin que el usuario lo haya pedido.
      generate(person.name, person.date, person.time, person.city, false);
    },
    [people, generate],
  );

  const navigate = useCallback((next: ScreenId) => {
    setScreen(next);
    // El glosario no debe sobrevivir a un cambio de pantalla: quedaría
    // abierto sobre un contenido que ya no es el que lo motivó.
    setGlossaryTerm(null);
    window.scrollTo(0, 0);
  }, []);

  const openGlossary = useCallback((term: string) => setGlossaryTerm(term), []);
  const closeGlossary = useCallback(() => setGlossaryTerm(null), []);

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflowX: 'hidden',
        background: bg.page,
        color: gold.text,
        fontFamily: font.sans,
        fontWeight: 300,
      }}
    >
      <Background />

      {screen === 'welcome' || !chart ? (
        <>
          <Welcome
            saved={people}
            onSubmit={handleSubmit}
            onUseSaved={handleUseSaved}
            onDeleteSaved={remove}
          />
          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        </>
      ) : (
        <div style={{ position: 'relative', zIndex: 2 }}>
          <NavBar current={screen} onNavigate={navigate} onGoHome={() => setScreen('welcome')} />

          <div
            className="leu-page"
            style={{ maxWidth: 1100, margin: '0 auto', padding: '34px 20px 90px' }}
          >
            {screen === 'carta' && <ChartHeader chart={chart} />}

            {screen === 'carta' && <Carta chart={chart} onOpenGlossary={openGlossary} />}
            {screen === 'casas' && <Casas chart={chart} onOpenGlossary={openGlossary} />}
            {screen === 'resumen' && <Resumen chart={chart} onOpenGlossary={openGlossary} />}
            {screen === 'cuadrantes' && <Cuadrantes chart={chart} onOpenGlossary={openGlossary} />}
            {screen === 'clima' && <Clima chart={chart} />}
            {screen === 'imagen' && <Imagen chart={chart} onOpenGlossary={openGlossary} />}
            {screen === 'conexion' && <Conexion chart={chart} onOpenGlossary={openGlossary} />}
          </div>

          <GlossaryModal term={glossaryTerm} onClose={closeGlossary} />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function ChartHeader({ chart }: { chart: NatalChart }) {
  return (
    <header style={{ textAlign: 'center', marginBottom: 34, animation: `riseIn 0.7s ease both` }}>
      <p
        style={{
          fontSize: 12,
          letterSpacing: '0.34em',
          color: gold.base,
          opacity: 0.8,
          margin: 0,
        }}
      >
        EL CIELO DEL DÍA QUE LLEGASTE
      </p>
      <h1
        style={{
          fontFamily: font.serif,
          fontWeight: 500,
          fontSize: 'clamp(34px, 6vw, 52px)',
          margin: '8px 0 6px',
          color: gold.cream,
        }}
      >
        Hola, {chart.birth.name || 'viajero'}
      </h1>
      <p style={{ color: creamAlpha(0.6), fontSize: 14.5, margin: 0 }}>{birthLine(chart)}</p>

      {/* Fase lunar del nacimiento. */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          marginTop: 12,
          padding: '7px 15px 7px 11px',
          borderRadius: 20,
          background: goldAlpha(0.07),
          border: `1px solid ${goldAlpha(0.22)}`,
        }}
      >
        <MoonDisc
          illumination={chart.moonPhase.illumination}
          waxing={chart.moonPhase.waxing}
          phaseName={chart.moonPhase.name}
          size={20}
        />
        <span style={{ fontSize: 13, color: creamAlpha(0.85) }}>
          {chart.moonPhase.name} · {chart.moonPhase.illumination}% iluminada
        </span>
      </div>

      {chart.houseSystem === 'whole-sign' && (
        <p
          style={{
            marginTop: 14,
            fontSize: 12.5,
            color: creamAlpha(0.6),
            maxWidth: layout.contentMax,
            marginInline: 'auto',
            border: `1px solid ${goldAlpha(0.25)}`,
            borderRadius: 12,
            padding: '10px 14px',
          }}
        >
          Naciste en una latitud polar, donde el sistema Placidus no está definido. Las casas de
          esta carta usan el sistema de signo completo.
        </p>
      )}
    </header>
  );
}

function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div
      role="alert"
      style={{
        position: 'fixed',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
        maxWidth: 460,
        width: 'calc(100% - 40px)',
        background: 'rgba(20, 14, 41, 0.97)',
        border: '1px solid rgba(224, 146, 95, 0.5)',
        borderRadius: 14,
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        animation: `riseIn ${motion.riseIn}`,
      }}
    >
      <span style={{ flex: 1, fontSize: 13.5, color: creamAlpha(0.9) }}>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Cerrar aviso"
        style={{
          cursor: 'pointer',
          border: 'none',
          background: 'transparent',
          color: creamAlpha(0.6),
          fontSize: 15,
        }}
      >
        <span aria-hidden="true">✕</span>
      </button>
    </div>
  );
}
