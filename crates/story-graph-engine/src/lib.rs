//! Deterministic, dependency-free graph analytics for large narrative datasets.
//! This engine is read-only and never mutates or promotes story canon.
use std::collections::{BTreeMap, BTreeSet, VecDeque};

#[derive(Debug, Clone, PartialEq)]
pub struct GraphEdge {
    pub source_id: String,
    pub target_id: String,
    /// Positive finite traversal cost; lower values mean shorter paths.
    pub weight: f64,
    pub relationship: String,
}
#[derive(Debug, Clone, PartialEq)]
pub struct GraphOptions { pub damping_factor: f64, pub max_iterations: usize, pub tolerance: f64 }
impl Default for GraphOptions {
    fn default() -> Self { Self { damping_factor: 0.85, max_iterations: 100, tolerance: 1e-10 } }
}
#[derive(Debug, Clone, PartialEq)]
pub struct GraphAnalysis {
    pub node_count: usize,
    pub edge_count: usize,
    pub weakly_connected_components: Vec<Vec<String>>,
    pub strongly_connected_components: Vec<Vec<String>>,
    pub pagerank: BTreeMap<String, f64>,
    pub topological_order: Option<Vec<String>>,
    pub cyclic_nodes: Vec<String>,
}
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum GraphError {
    DuplicateNode(String), UnknownSource(String), UnknownTarget(String),
    InvalidWeight(String, String), InvalidOptions,
}
#[derive(Debug, Clone)]
struct IndexedGraph { ids: Vec<String>, forward: Vec<Vec<(usize, f64)>>, reverse: Vec<Vec<usize>> }

fn indexed_graph(nodes: &[String], edges: &[GraphEdge]) -> Result<IndexedGraph, GraphError> {
    let mut ids = nodes.to_vec();
    ids.sort();
    let mut seen = BTreeSet::new();
    for id in &ids {
        if !seen.insert(id.clone()) { return Err(GraphError::DuplicateNode(id.clone())); }
    }
    let indices: BTreeMap<String, usize> = ids.iter().cloned().enumerate().map(|(i, id)| (id, i)).collect();
    let mut forward = vec![Vec::new(); ids.len()];
    let mut reverse = vec![Vec::new(); ids.len()];
    for edge in edges {
        if !edge.weight.is_finite() || edge.weight <= 0.0 {
            return Err(GraphError::InvalidWeight(edge.source_id.clone(), edge.target_id.clone()));
        }
        let source = *indices.get(&edge.source_id).ok_or_else(|| GraphError::UnknownSource(edge.source_id.clone()))?;
        let target = *indices.get(&edge.target_id).ok_or_else(|| GraphError::UnknownTarget(edge.target_id.clone()))?;
        forward[source].push((target, edge.weight));
        reverse[target].push(source);
    }
    for neighbors in &mut forward {
        neighbors.sort_by(|a, b| ids[a.0].cmp(&ids[b.0]).then_with(|| a.1.total_cmp(&b.1)));
    }
    for neighbors in &mut reverse { neighbors.sort_by(|a, b| ids[*a].cmp(&ids[*b])); }
    Ok(IndexedGraph { ids, forward, reverse })
}

fn weak_components(graph: &IndexedGraph) -> Vec<Vec<String>> {
    let mut undirected = vec![Vec::new(); graph.ids.len()];
    for (source, targets) in graph.forward.iter().enumerate() {
        for (target, _) in targets { undirected[source].push(*target); undirected[*target].push(source); }
    }
    for neighbors in &mut undirected { neighbors.sort_unstable(); neighbors.dedup(); }
    let mut visited = vec![false; graph.ids.len()];
    let mut components = Vec::new();
    for start in 0..graph.ids.len() {
        if visited[start] { continue; }
        visited[start] = true;
        let mut queue = VecDeque::from([start]);
        let mut component = Vec::new();
        while let Some(node) = queue.pop_front() {
            component.push(graph.ids[node].clone());
            for &next in &undirected[node] {
                if !visited[next] { visited[next] = true; queue.push_back(next); }
            }
        }
        component.sort(); components.push(component);
    }
    components.sort_by(|a, b| a.first().cmp(&b.first()));
    components
}

/// Iterative Kosaraju traversal avoids recursion-depth failures on deep graphs.
fn strong_components(graph: &IndexedGraph) -> Vec<Vec<String>> {
    let n = graph.ids.len();
    let mut visited = vec![false; n];
    let mut finish = Vec::with_capacity(n);
    for start in 0..n {
        if visited[start] { continue; }
        visited[start] = true;
        let mut stack = vec![(start, 0usize)];
        while let Some((node, next_index)) = stack.pop() {
            if next_index < graph.forward[node].len() {
                stack.push((node, next_index + 1));
                let next = graph.forward[node][next_index].0;
                if !visited[next] { visited[next] = true; stack.push((next, 0)); }
            } else { finish.push(node); }
        }
    }
    visited.fill(false);
    let mut components = Vec::new();
    for &start in finish.iter().rev() {
        if visited[start] { continue; }
        visited[start] = true;
        let mut stack = vec![start];
        let mut component = Vec::new();
        while let Some(node) = stack.pop() {
            component.push(graph.ids[node].clone());
            for &next in graph.reverse[node].iter().rev() {
                if !visited[next] { visited[next] = true; stack.push(next); }
            }
        }
        component.sort(); components.push(component);
    }
    components.sort_by(|a, b| a.first().cmp(&b.first()));
    components
}

fn cyclic_nodes(graph: &IndexedGraph, components: &[Vec<String>]) -> Vec<String> {
    let mut cyclic = BTreeSet::new();
    for component in components {
        if component.len() > 1 {
            cyclic.extend(component.iter().cloned());
        } else if let Some(id) = component.first() {
            if let Ok(index) = graph.ids.binary_search(id) {
                if graph.forward[index].iter().any(|(target, _)| *target == index) {
                    cyclic.insert(id.clone());
                }
            }
        }
    }
    cyclic.into_iter().collect()
}

fn page_rank(graph: &IndexedGraph, options: &GraphOptions) -> BTreeMap<String, f64> {
    let n = graph.ids.len();
    if n == 0 { return BTreeMap::new(); }
    let mut ranks = vec![1.0 / n as f64; n];
    let base = (1.0 - options.damping_factor) / n as f64;
    for _ in 0..options.max_iterations {
        let dangling: f64 = (0..n).filter(|&i| graph.forward[i].is_empty()).map(|i| ranks[i]).sum();
        let mut next = vec![base + options.damping_factor * dangling / n as f64; n];
        for source in 0..n {
            let total: f64 = graph.forward[source].iter().map(|(_, weight)| weight).sum();
            if total == 0.0 { continue; }
            for &(target, weight) in &graph.forward[source] {
                next[target] += options.damping_factor * ranks[source] * weight / total;
            }
        }
        let delta: f64 = next.iter().zip(&ranks).map(|(a, b)| (a - b).abs()).sum();
        ranks = next;
        if delta <= options.tolerance { break; }
    }
    graph.ids.iter().cloned().zip(ranks).collect()
}

fn topological(graph: &IndexedGraph) -> (Option<Vec<String>>, Vec<String>) {
    let n = graph.ids.len();
    let mut indegree = vec![0usize; n];
    for targets in &graph.forward { for (target, _) in targets { indegree[*target] += 1; } }
    let mut ready: BTreeSet<usize> = indegree.iter().enumerate()
        .filter_map(|(i, degree)| (*degree == 0).then_some(i)).collect();
    let mut order = Vec::with_capacity(n);
    while let Some(node) = ready.pop_first() {
        order.push(graph.ids[node].clone());
        for (target, _) in &graph.forward[node] {
            indegree[*target] -= 1;
            if indegree[*target] == 0 { ready.insert(*target); }
        }
    }
    if order.len() == n { return (Some(order), Vec::new()); }
    let cyclic = indegree.iter().enumerate()
        .filter_map(|(i, degree)| (*degree > 0).then_some(graph.ids[i].clone())).collect();
    (None, cyclic)
}

/// Compute graph components, weighted PageRank and dependency ordering.
pub fn analyze_graph(nodes: &[String], edges: &[GraphEdge], options: &GraphOptions) -> Result<GraphAnalysis, GraphError> {
    if !options.damping_factor.is_finite() || !(0.0..1.0).contains(&options.damping_factor)
        || options.max_iterations == 0 || !options.tolerance.is_finite() || options.tolerance <= 0.0 {
        return Err(GraphError::InvalidOptions);
    }
    let graph = indexed_graph(nodes, edges)?;
    let components = strong_components(&graph);
    let cyclic_nodes = cyclic_nodes(&graph, &components);
    let (topological_order, _blocked_by_cycle) = topological(&graph);
    Ok(GraphAnalysis {
        node_count: graph.ids.len(), edge_count: edges.len(),
        weakly_connected_components: weak_components(&graph),
        strongly_connected_components: components,
        pagerank: page_rank(&graph, options), topological_order, cyclic_nodes,
    })
}

/// Deterministic Dijkstra shortest paths from one declared node.
pub fn shortest_paths(nodes: &[String], edges: &[GraphEdge], source_id: &str) -> Result<BTreeMap<String, Option<f64>>, GraphError> {
    let graph = indexed_graph(nodes, edges)?;
    let source = graph.ids.binary_search_by(|id| id.as_str().cmp(source_id))
        .map_err(|_| GraphError::UnknownSource(source_id.to_owned()))?;
    let mut distances = vec![f64::INFINITY; graph.ids.len()];
    let mut settled = vec![false; graph.ids.len()];
    distances[source] = 0.0;
    for _ in 0..graph.ids.len() {
        let next = (0..graph.ids.len()).filter(|&i| !settled[i] && distances[i].is_finite())
            .min_by(|&a, &b| distances[a].total_cmp(&distances[b]).then_with(|| graph.ids[a].cmp(&graph.ids[b])));
        let Some(node) = next else { break; };
        settled[node] = true;
        for &(target, weight) in &graph.forward[node] {
            let candidate = distances[node] + weight;
            if candidate < distances[target] { distances[target] = candidate; }
        }
    }
    Ok(graph.ids.into_iter().zip(distances.into_iter().map(|d| d.is_finite().then_some(d))).collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn edge(source: &str, target: &str, weight: f64) -> GraphEdge {
        GraphEdge { source_id: source.into(), target_id: target.into(), weight, relationship: "depends_on".into() }
    }
    #[test]
    fn components_rank_and_topological_order_are_deterministic() {
        let nodes = vec!["C".into(), "A".into(), "B".into(), "D".into()];
        let edges = vec![edge("A", "B", 1.0), edge("B", "C", 1.0)];
        let report = analyze_graph(&nodes, &edges, &GraphOptions::default()).unwrap();
        assert_eq!(report.weakly_connected_components, vec![vec!["A", "B", "C"], vec!["D"]]);
        assert_eq!(report.strongly_connected_components.len(), 4);
        assert_eq!(report.topological_order, Some(vec!["A", "B", "C", "D"].into_iter().map(String::from).collect()));
        assert!((report.pagerank.values().sum::<f64>() - 1.0).abs() < 1e-8);
    }
    #[test]
    fn cycles_are_reported_without_inventing_an_order() {
        let nodes = vec!["A".into(), "B".into(), "C".into()];
        let edges = vec![edge("A", "B", 1.0), edge("B", "A", 1.0), edge("B", "C", 1.0)];
        let report = analyze_graph(&nodes, &edges, &GraphOptions::default()).unwrap();
        assert_eq!(report.topological_order, None);
        assert_eq!(report.cyclic_nodes, vec!["A", "B"]);
        assert!(report.strongly_connected_components.iter().any(|part| part == &vec!["A", "B"]));
    }
    #[test]
    fn shortest_paths_respect_weights_and_unreachable_nodes() {
        let nodes = vec!["A".into(), "B".into(), "C".into(), "Z".into()];
        let edges = vec![edge("A", "B", 4.0), edge("A", "C", 1.0), edge("C", "B", 1.0)];
        let paths = shortest_paths(&nodes, &edges, "A").unwrap();
        assert_eq!(paths["B"], Some(2.0)); assert_eq!(paths["Z"], None);
    }
    #[test]
    fn rejects_invalid_nodes_edges_and_options() {
        let nodes = vec!["A".into(), "A".into()];
        assert_eq!(analyze_graph(&nodes, &[], &GraphOptions::default()), Err(GraphError::DuplicateNode("A".into())));
        let nodes = vec!["A".into()];
        assert!(matches!(analyze_graph(&nodes, &[edge("A", "B", 1.0)], &GraphOptions::default()), Err(GraphError::UnknownTarget(_))));
        assert!(matches!(analyze_graph(&nodes, &[edge("A", "A", 0.0)], &GraphOptions::default()), Err(GraphError::InvalidWeight(_, _))));
        assert_eq!(analyze_graph(&nodes, &[], &GraphOptions { damping_factor: 1.0, ..GraphOptions::default() }), Err(GraphError::InvalidOptions));
    }
    #[test]
    fn analysis_is_independent_of_input_order() {
        let a = vec!["A".into(), "B".into(), "C".into()];
        let b = vec!["C".into(), "A".into(), "B".into()];
        let ea = vec![edge("A", "B", 1.0), edge("B", "C", 2.0)];
        let eb = vec![edge("B", "C", 2.0), edge("A", "B", 1.0)];
        assert_eq!(analyze_graph(&a, &ea, &GraphOptions::default()), analyze_graph(&b, &eb, &GraphOptions::default()));
    }
}
