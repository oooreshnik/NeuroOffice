from pathlib import Path
import os,runpy
root=Path(__file__).resolve().parent
os.chdir(root)
runpy.run_path(str(root.parent/'lottie'/'episode.py'),run_name='__main__')
