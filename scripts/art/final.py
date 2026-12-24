"""Write the welcome cards: python3 final.py [torn|flat|strips|music]"""
import sys
from PIL import Image
from bg import *
kind=sys.argv[1] if len(sys.argv)>1 else 'torn'; out='/home/claude/woodshed/src/assets/players/'
for n,i in {'clarinet':'clarinet','flute':'flute','alto2':'alto-sax','tenor':'tenor-sax','trumpet':'trumpet','guitar':'guitar','bass':'bass','piano':'piano'}.items():
    Image.fromarray(make(n,kind)).save(out+i+'.webp',quality=66,method=6)
