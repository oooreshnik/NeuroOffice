"""Convert only the diegetic lettering to editable cubic outlines. Segoe UI on the workstation."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os,json
root=Path(__file__).resolve().parent
def outline(text,file,size,x,y,maxwidth):
    font=TTFont(Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'/file)
    scale=size/font['head'].unitsPerEm
    glyphs=font.getGlyphSet()
    line=[glyphs[font.getBestCmap()[ord(c)]] for c in text]
    length=sum(g.width for g in line)*scale
    scale*=min(1,maxwidth/length)
    x-=sum(g.width for g in line)*scale/2
    pen=SVGPathPen(glyphs,ntos=lambda v:f'{v:.2f}')
    for glyph in line:
        glyph.draw(TransformPen(pen,(scale,0,0,-scale,x,y)))
        x+=glyph.width*scale
    return pen.getCommands()

strings={
 'app':('Бухгалтерия','segoeuib.ttf',23,154,289,183),
 'month':('ДЕКАБРЬ','segoeuib.ttf',15,418,287,100),
 'event':('НОВОГОДНИЙ','seguibl.ttf',38,270,367,396),
 'party':('КОРПОРАТИВ','seguibl.ttf',38,270,408,396),
 'amount':('180 000 ₽','seguibl.ttf',78,270,500,394)
}
(root.parent/'ny-ledger'/'outlines.mjs').write_text('export default '+json.dumps({k:outline(*v) for k,v in strings.items()},indent=2)+'\n',encoding='utf8')
