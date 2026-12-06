// Agrupa los pedidos de una cuenta para Mi cuenta (Álvaro, 5-dic: «es el mismo pedido, solo que ha habido
// incidencias»). Antes cada «Pagar» fallido dejaba un pedido nuevo; ahora el servidor reutiliza el pendiente, pero
// los antiguos siguen ahí. Regla: pedidos del MISMO producto seguidos, sin uno pagado en medio y a menos de 24 h
// del anterior, son un solo pedido. El pagado cierra el grupo.
//   → [{ id, principal, pedidos: [...], estado: 'pagado' | 'incidencia' | <estado>, intentos: [...] }] (recientes primero)
const DIA = 24 * 3600 * 1000;
const t = (p) => new Date(p.creado_en).getTime();

export function agruparPedidos(pedidos, intentos = []) {
  const orden = [...(pedidos || [])].sort((a, b) => t(a) - t(b));
  const abiertos = new Map(); // producto → grupo abierto
  const grupos = [];
  for (const p of orden) {
    const g = abiertos.get(p.producto_id);
    const ultimo = g?.pedidos[g.pedidos.length - 1];
    if (g && ultimo.estado !== 'pagado' && t(p) - t(ultimo) < DIA) {
      g.pedidos.push(p);
    } else {
      const nuevo = { pedidos: [p] };
      grupos.push(nuevo);
      abiertos.set(p.producto_id, nuevo);
    }
  }
  return grupos.map((g) => {
    const pagado = g.pedidos.find((p) => p.estado === 'pagado');
    const principal = pagado ?? g.pedidos[g.pedidos.length - 1];
    const ids = new Set(g.pedidos.map((p) => p.id));
    const suyos = (intentos || []).filter((i) => (i.pedidos || []).some((id) => ids.has(id)))
      .sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
    const estado = pagado ? 'pagado' : (principal.estado === 'pendiente' ? 'incidencia' : principal.estado);
    return { id: principal.id, principal, pedidos: g.pedidos, estado, intentos: suyos };
  }).sort((a, b) => t(b.principal) - t(a.principal));
}
