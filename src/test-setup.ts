/**
 * Configuración de los tests de componentes.
 *
 * `@testing-library/jest-dom` añade los matchers semánticos
 * (`toBeDisabled`, `toHaveTextContent`, `toBeInTheDocument`…), que expresan
 * la intención mucho mejor que comparar propiedades del DOM a mano.
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Sin esto, cada test hereda el DOM del anterior y las consultas por rol
// encuentran elementos duplicados.
afterEach(cleanup);
