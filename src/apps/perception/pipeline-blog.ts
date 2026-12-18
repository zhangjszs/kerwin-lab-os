// Stable IDs are public link targets, not display labels or translated URL fragments.
export const pipelineArticles=[
 ['clustering','Keeping clustering semantics','ros1-performance-01-clustering',2],
 ['timing','End-to-end timing and scheduling','ros1-performance-02-latency',6],
 ['pose','Bounded causal pose matching','ros1-performance-03-pose-sync',3],
 ['geometry','Path geometry and guarded commit','ros1-performance-04-validation',4],
 ['scheduling','Native computation and hybrid scheduling','ros1-performance-05-scheduling',6],
 ['delivery','Shared memory and recovery','ros1-performance-06-delivery',7],
] as const;

export function pipelineArticle(target:string){
 return pipelineArticles.find(([id])=>id===target);
}
