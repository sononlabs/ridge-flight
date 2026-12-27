import sys
from PIL import Image
o,c,w,*f=sys.argv[1:];c=int(c);w=int(w);I=[Image.open(x).convert('RGB') for x in f];I=[i.resize((w,i.height*w//i.width)) for i in I];h=I[0].height;S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for k,i in enumerate(I):S.paste(i,(k%c*w,k//c*h))
S.save(o,quality=88)
