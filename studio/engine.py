"""New episodes default to Lottie. Prefix with motion only for historical projects or explicit fallback."""
from pathlib import Path
import argparse,sys,subprocess as sp,re
studio=Path(__file__).resolve().parent
cli=argparse.ArgumentParser(description=__doc__)

cli.add_argument('episode')
cli.add_argument('steps',nargs='+')
cli.add_argument('--plan',action='store_true',help='show commands without running them')
argv=sys.argv[1:]
engine=argv.pop(0) if argv and argv[0] in ('motion','lottie') else 'lottie'
args=cli.parse_args(argv)
args.engine=engine
if not re.fullmatch('[a-z][a-z0-9-]{0,40}',args.episode):cli.error('Invalid episode id')
episode=studio/args.episode
compiled=(episode/'scene.mjs').is_file() and (episode/'film.py').is_file()
if args.engine=='lottie':
    if not compiled:cli.error('Provide a vector scene.mjs and film.py, or use tools/lottie-studio/engine/render.py for JSON')
    if not all(s in {'compile','sheet','proxy','studio','studio-smoke','movie','preview'} or s.startswith('edit=') and len(s)>5 for s in args.steps):cli.error('Unsupported Lottie stage')
    plan=[(episode,['film.py',*args.steps])]
elif compiled:
    cli.error('This scene has no Motion drawing module. No automatic substitution.')
elif (episode/'film.py').is_file():
    if not set(args.steps)<={'sheet','proxy','movie','all','mux'}:cli.error('Check episode README')
    plan=[(episode,['film.py',*args.steps])]
elif (studio/'projects'/(args.episode+'.json')).is_file():
    if not set(args.steps)<={'sheet','proxy','full'}:cli.error('Use sheet, proxy or full')
    plan=[(studio,['build.py',args.episode,s]) for s in args.steps]
else:cli.error('No episode found')
for cwd,cmd in plan:
    print(engine,cwd,'python',*cmd,flush=True)
    if not args.plan:sp.run([sys.executable,*cmd],cwd=cwd,check=True)
