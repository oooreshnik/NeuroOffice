// Entry for direct.py / build.validate. Only the experimental driver calls compile().
exports.compile=async (project,frames,mouth)=>{
 const {compile}=await import('../../lottie/adapter.mjs')
 const {stage}=await import('../../vibro/scene.mjs')
 return compile(project,frames,mouth,stage,60)
}
exports.frame=()=>{throw Error('Use studio/vibro/film.py for the Lottie renderer')}
