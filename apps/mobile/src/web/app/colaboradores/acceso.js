// ¿Quién ve las pestañas «Colaborador» y «Organización»? Quien tenga su llave de acceso (lib/accesos.js):
// 'colaborador' y 'organizacion'. Las da Admin desde su panel; hoy solo las tienen las cuentas de demostración.
import { partesPermitidas } from '../../lib/accesos.js';

export const esColaborador = (productos) => partesPermitidas(productos).colaborador;
export const esDeOrganizacion = (productos) => partesPermitidas(productos).organizacion;
