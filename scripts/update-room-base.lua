-- scripts/update-room-base.lua
-- 无损更新 study-master.aseprite 中的 00_room_base 图层（只替换底图，绝不动手修的家具、光影、便签与坐标）。

local rgba = app.pixelColor.rgba

local baseSpr = app.open("artwork/study/room/room-base.png")
assert(baseSpr, "Could not open artwork/study/room/room-base.png")
local palette = Palette(baseSpr.palettes[1])
app.activeSprite = baseSpr
app.command.ChangePixelFormat{ format="rgb" }
local baseImg = Image(baseSpr.width, baseSpr.height, ColorMode.RGB)
baseImg:clear(rgba(13, 17, 27, 255))
if baseSpr.cels[1] then
  baseImg:drawImage(baseSpr.cels[1].image, baseSpr.cels[1].position)
end
baseSpr:close()

local masterPath = "artwork/study/room/study-master.aseprite"
local master = app.open(masterPath)
assert(master, "Could not open " .. masterPath)
app.activeSprite = master
master:setPalette(palette)

local function findLayer(layers, name)
  for _, layer in ipairs(layers) do
    if layer.name == name then return layer end
    if layer.isGroup then
      local found = findLayer(layer.layers, name)
      if found then return found end
    end
  end
  return nil
end

local baseLayer = findLayer(master.layers, "00_room_base")
assert(baseLayer, "Missing 00_room_base layer in " .. masterPath)

local numFrames = #master.frames
for f = numFrames, 1, -1 do
  local cel = baseLayer:cel(f)
  if cel then master:deleteCel(cel) end
end

baseLayer.isContinuous = true
local frames = {}
for f = 1, numFrames do
  master:newCel(baseLayer, f, baseImg, Point(0, 0))
  frames[f] = f
end
app.range.layers = { baseLayer }
app.range.frames = frames
app.command.LinkCels()
app.range:clear()

master:saveCopyAs(masterPath)
master:close()
print("[study] Updated 00_room_base in study-master.aseprite (all other layers preserved).")
