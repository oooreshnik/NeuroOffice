// Entry for direct.py / build.validate. The Lottie driver calls compile().
exports.compile=async (project,frames,mouth)=>{
 const {compile}=await import('../../lottie/adapter.mjs')
 const {stage}=await import('../../ny-team/scene.mjs')
 return compile(project,frames,mouth,stage,60)
}
exports.frame=()=>{throw Error('Use studio/ny-team/film.py for the Lottie renderer')}
