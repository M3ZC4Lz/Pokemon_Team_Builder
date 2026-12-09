import os, glob
from PIL import Image

src_dir = "web/public/pokemon"
size = (96, 96)

for path in glob.glob(os.path.join(src_dir, "*.png")):
    try:
        im = Image.open(path).convert("RGBA")
        # resize with nearest neighbor to keep pixel art crisp
        im = im.resize(size, Image.NEAREST)
        im.save(path, "PNG", optimize=True)
    except Exception as e:
        print("ERR", path, e)

# create fallback placeholder
fallback = Image.new("RGBA", size, (240, 240, 240, 255))
from PIL import ImageDraw, ImageFont
draw = ImageDraw.Draw(fallback)
draw.text((size[0]//2 - 6, size[1]//2 - 8), "?", fill=(120,120,120,255))
fallback.save(os.path.join(src_dir, "fallback.png"), "PNG", optimize=True)
print("done")
