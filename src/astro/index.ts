/**
 * Núcleo astronómico de "La energía del Universo".
 *
 * TypeScript puro: sin React, sin DOM, sin red, sin dependencias.
 * Recibe datos de nacimiento y devuelve estructura. La UI importa desde aquí.
 *
 * ```ts
 * import { makeChart, computeSynastry } from './astro';
 *
 * const chart = makeChart('Alex', '1990-03-14', '08:30', {
 *   name: 'Ciudad de México, MX', lat: 19.43, lon: -99.13, tz: 'America/Mexico_City',
 * });
 * ```
 */

export * from './types';
export * from './constants';
export * from './math';
export * from './time';
export * from './longitudes';
export * from './ephemeris';
export * from './houses';
export * from './moon';
export * from './chart';
export * from './synastry';
export * from './weather';
export * from './readings';
export * from './glossary';
