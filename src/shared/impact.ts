import type { DiffGraph, GNode } from './viz'

function walk(graph: DiffGraph, seeds: GNode[], side: 'before' | 'after', hops: number): Map<string, number> {
  const callers = new Map<string, string[]>()
  const absent = side === 'before' ? 'added' : 'removed'
  for (const e of graph.edges) {
    if (e.status === absent) continue
    const list = callers.get(e.source) ?? []
    list.push(e.target)
    callers.set(e.source, list)
  }
  let frontier = seeds.filter((n) => n.status !== absent).map((n) => n.id)
  const paths = new Map(frontier.map((id) => [id, 0]))
  for (let d = 1; d <= hops && frontier.length; d++) {
    const next: string[] = []
    for (const id of frontier) for (const caller of callers.get(id) ?? []) {
      if (paths.has(caller)) continue
      paths.set(caller, d)
      next.push(caller)
    }
    frontier = next
  }
  return paths
}

/** Impact edges point from a dependency to its caller. Walk each revision separately. */
export function traceImpact(graph: DiffGraph, seeds: GNode[], hops: number, limit = Infinity): DiffGraph {
  const before = walk(graph, seeds, 'before', hops)
  const after = walk(graph, seeds, 'after', hops)
  const distance = (id: string) => Math.min(before.get(id) ?? Infinity, after.get(id) ?? Infinity)
  const reachable = [...new Set([...before.keys(), ...after.keys()])]
    .sort((a, b) => distance(a) - distance(b) || a.localeCompare(b))
  const shown = new Set(reachable.slice(0, Math.max(limit, seeds.length)))
  const nodes = graph.nodes.filter((n) => shown.has(n.id)).map((n) => {
    const dist = distance(n.id)
    return { ...n, dist, impact: { before: before.get(n.id), after: after.get(n.id) }, sub: dist === 0 ? '改动点' : `第 ${dist} 层引用方` }
  })
  const edges = graph.edges.filter((e) => shown.has(e.source) && shown.has(e.target) && (
    (e.status !== 'added' && before.has(e.source) && before.has(e.target))
    || (e.status !== 'removed' && after.has(e.source) && after.has(e.target))
  ))
  return { nodes, edges, truncated: (graph.truncated ?? 0) + reachable.length - shown.size || undefined }
}
