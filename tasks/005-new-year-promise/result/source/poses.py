import subprocess as sp,io,sys
from PIL import Image
from pathlib import Path
player='../../../tools/lottie-studio/engine/player.mjs'
frames=[str(i) for i in [0,73,147,*[184+32*j for j in range(9)],519,606,702,818,1064,1103]]
data=sp.check_output(['node',player,'Promise.json','270',*frames])
sheet=Image.new('RGB',(6*270,3*480))
for i,chunk in enumerate(data.split(b'\x89PNG\r\n\x1a\n')[1:]):
 im=Image.open(io.BytesIO(b'\x89PNG\r\n\x1a\n'+chunk))
 sheet.paste(im,((i%6)*270,i//6*480))
sheet.save('qa/poses.jpg',quality=94)
