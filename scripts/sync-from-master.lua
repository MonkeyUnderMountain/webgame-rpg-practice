-- scripts/sync-from-master.lua
-- 将 artwork/study/room/study-master.aseprite 中手修过的 1× 像素与最新坐标
-- 反向同步回 artwork/study/room/props/*.png 和 artwork/study/room/layout.json，
-- 确保后续即使执行 npm.cmd run art:init 重建母版，也不会丢失你在 Aseprite 中的手修成果。

local rgba  = app.pixelColor.rgba
local rgbaA = app.pixelColor.rgbaA

local masterPath = "artwork/study/room/study-master.aseprite"
local propDir    = "artwork/study/room/props/"
local layoutPath = "artwork/study/room/layout.json"

local spr = app.open(masterPath)
assert(spr, "Could not open " .. masterPath)
app.activeSprite = spr
app.command.ChangePixelFormat{ format="rgb" }

local baseW, baseH = spr.width, spr.height
local numFrames = #spr.frames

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

local function getLayerFrameImage(layer, frameIndex)
  local out = Image(baseW, baseH, ColorMode.RGB)
  out:clear(rgba(0, 0, 0, 0))
  if not layer then return out end
  local cel = layer:cel(frameIndex) or layer.cels[1]
  if not cel then return out end
  out:drawImage(cel.image, cel.position)
  return out
end

local function computeBounds(layer, allFrames)
  local minX, minY = baseW, baseH
  local maxX, maxY = -1, -1
  local lastFrame = allFrames and numFrames or 1
  for f = 1, lastFrame do
    local cel = layer:cel(f)
    if not cel and f == 1 then cel = layer.cels[1] end
    if cel then
      local img = cel.image
      local ox, oy = cel.position.x, cel.position.y
      for y = 0, img.height - 1 do
        for x = 0, img.width - 1 do
          if rgbaA(img:getPixel(x, y)) > 0 then
            local gx, gy = ox + x, oy + y
            if gx >= 0 and gx < baseW and gy >= 0 and gy < baseH then
              if gx < minX then minX = gx end
              if gx > maxX then maxX = gx end
              if gy < minY then minY = gy end
              if gy > maxY then maxY = gy end
            end
          end
        end
      end
    end
  end
  if maxX < minX or maxY < minY then return nil end
  return { x = minX, y = minY, width = maxX - minX + 1, height = maxY - minY + 1 }
end

local function cropAndSave(srcImg, x0, y0, w, h, outPath)
  local out = Image(w, h, ColorMode.RGB)
  out:clear(rgba(0, 0, 0, 0))
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      out:drawPixel(x, y, srcImg:getPixel(x0 + x, y0 + y))
    end
  end
  out:saveAs(outPath)
end

-- 固定映射的 1× 静态与多帧零件清单
local SYNC_SPECS = {
  { id = "rug",              layer = "prop_rug",              file = "rug.png" },
  -- 全宽氛围层保留完整 640px 宽度，供 pave-floor.lua 采样左右边缘列 (x=0, x=639)
  { id = "room-ambient",     layer = "prop_room_ambient",     file = "room-ambient.png",     fixedBox = { x = 0, y = 0, width = 640, height = 302 } },
  { id = "floor-shade",      layer = "prop_floor_shade",      file = "floor-shade.png",      fixedBox = { x = 0, y = 301, width = 640, height = 59 } },
  { id = "wall-lamp-glow",   layer = "prop_wall_lamp_glow",   file = "wall-lamp-glow.png" },
  { id = "window-bounce",    layer = "prop_window_bounce",    file = "window-bounce.png" },
  { id = "window-light",     layer = "prop_window_light",     file = "window-light.png" },
  { id = "window-view",      layer = "prop_window_view",      file = "window-view.png" },
  { id = "window-frame",     layer = "prop_window_frame",     file = "window-frame.png" },
  { id = "door",             layer = "prop_door",             file = "door.png" },
  { id = "chalkboard-frame", layer = "prop_chalkboard_frame", file = "chalkboard-frame.png" },
  { id = "chalkboard-eraser", layer = "prop_chalkboard_eraser", file = "chalkboard-eraser.png" },
  { id = "noticeboard",      layer = "prop_noticeboard",      file = "noticeboard.png" },
  { id = "supply-box",       layer = "prop_supply_box",       file = "supply-box.png" },
  { id = "wall-lamp",        layer = "prop_wall_lamp",        file = "wall-lamp.png" },
  { id = "desk",             layer = "prop_desk",             file = "desk.png" },
  { id = "computer",         layer = "prop_computer",         file = "computer.png" },
  { id = "book",             layer = "prop_book",             file = "book.png" },
  { id = "greatsword",       layer = "prop_greatsword",       file = "greatsword.png" },
  { id = "staff",            layer = "prop_staff",            file = "staff.png" },
  { id = "inkwell",          layer = "prop_inkwell",          file = "inkwell.png" },
  { id = "crystal-stand",    layer = "prop_crystal_stand",    file = "crystal-stand.png" },
  { id = "desk-chair",       layer = "prop_desk_chair",       file = "desk-chair.png" },
  { id = "chalkboard-d1",    layer = "prop_chalkboard_d1",    file = "chalk-diagram.png" },
  { id = "chalkboard-d2",    layer = "prop_chalkboard_d2",    file = "chalk-diagram-d2.png" },
  { id = "lamp-rim",         layer = "prop_lamp_rim",         file = "lamp-rim.png" },
  { id = "window-rim",       layer = "prop_window_rim",       file = "window-rim.png" },
  { id = "crystal-glow",     layer = "prop_crystal_glow",     file = "crystal-glow.png" },
  { id = "mood-shade",       layer = "prop_mood_shade",       file = "mood-shade.png" },
  -- 多帧动画层：按联合包围盒导出全部 4 帧
  { id = "monitor-pulse",    layer = "prop_monitor_pulse",    prefix = "monitor-pulse-",    animated = true },
  { id = "wall-lamp-flame",  layer = "prop_wall_lamp_flame",  prefix = "wall-lamp-flame-",  animated = true },
  { id = "crystal-float",    layer = "prop_crystal_float",    prefix = "crystal-float-",    animated = true },
}

local knownLayerNames = {
  ["00_room_base"] = true,
  ["99_hotspot_mask"] = true,
  ["prop_bookcase"] = true,
}
for _, spec in ipairs(SYNC_SPECS) do
  knownLayerNames[spec.layer] = true
end

local positions = {}
local syncedCount = 0

for _, spec in ipairs(SYNC_SPECS) do
  local layer = findLayer(spr.layers, spec.layer)
  if layer and not layer.isGroup then
    local box = spec.fixedBox or computeBounds(layer, spec.animated)
    if box then
      positions[spec.id] = { x = box.x, y = box.y }
      if spec.animated then
        for f = 1, numFrames do
          local img = getLayerFrameImage(layer, f)
          cropAndSave(img, box.x, box.y, box.width, box.height, propDir .. spec.prefix .. f .. ".png")
        end
        print(string.format("[sync] %s -> props/%s1..%d.png (%dx%d at %d,%d)", spec.layer, spec.prefix, numFrames, box.width, box.height, box.x, box.y))
      else
        local img = getLayerFrameImage(layer, 1)
        cropAndSave(img, box.x, box.y, box.width, box.height, propDir .. spec.file)
        print(string.format("[sync] %s -> props/%s (%dx%d at %d,%d)", spec.layer, spec.file, box.width, box.height, box.x, box.y))
      end
      syncedCount = syncedCount + 1
    end
  end
end

-- 同步书柜组：回写柜体 frame.png、底层卷轴、小瓶与四面体，并记录柜体坐标
local bookcaseGroup = findLayer(spr.layers, "prop_bookcase")
if bookcaseGroup and bookcaseGroup.isGroup then
  local frameLayer = findLayer(bookcaseGroup.layers, "frame")
  if frameLayer then
    local box = computeBounds(frameLayer, false)
    if box then
      positions["bookcase"] = { x = box.x, y = box.y }
      cropAndSave(getLayerFrameImage(frameLayer, 1), box.x, box.y, box.width, box.height, propDir .. "bookcase/frame.png")
      print(string.format("[sync] prop_bookcase/frame -> props/bookcase/frame.png (%dx%d at %d,%d)", box.width, box.height, box.x, box.y))
      syncedCount = syncedCount + 1
    end
  end
  local extraBookcaseParts = {
    { name = "scrolls_1",   file = "bookcase/scrolls.png" },
    { name = "tetrahedron", file = "tetrahedron.png" },
  }
  for _, ep in ipairs(extraBookcaseParts) do
    local lyr = findLayer(bookcaseGroup.layers, ep.name)
    if lyr and not lyr.isGroup then
      local b = computeBounds(lyr, false)
      if b then
        cropAndSave(getLayerFrameImage(lyr, 1), b.x, b.y, b.width, b.height, propDir .. ep.file)
      end
    end
  end
end

-- 同步用户在 Aseprite 中手动新增的自定义 prop_* 图层
local customProps = {}
local function collectCustom(layers, parentGroupName)
  for _, layer in ipairs(layers) do
    if layer.isGroup then
      if layer.name ~= "35_notice_papers" and layer.name ~= "prop_bookcase" then
        collectCustom(layer.layers, layer.name)
      end
    elseif not knownLayerNames[layer.name] and layer.name:sub(1, 5) == "prop_" then
      local box = computeBounds(layer, false)
      if box then
        local fileName = layer.name:sub(6):gsub("_", "-") .. ".png"
        cropAndSave(getLayerFrameImage(layer, 1), box.x, box.y, box.width, box.height, propDir .. fileName)
        table.insert(customProps, {
          layer = layer.name,
          file = fileName,
          group = parentGroupName or "20_furniture",
          x = box.x,
          y = box.y,
        })
        print(string.format("[sync] custom %s -> props/%s (%dx%d at %d,%d)", layer.name, fileName, box.width, box.height, box.x, box.y))
        syncedCount = syncedCount + 1
      end
    end
  end
end
collectCustom(spr.layers, nil)

-- 同步 35_notice_papers 里的便签位置、标题与正文
local notices = {}
local noticeGroup = findLayer(spr.layers, "35_notice_papers")
if noticeGroup and noticeGroup.isGroup then
  for _, layer in ipairs(noticeGroup.layers) do
    if not layer.isGroup and layer.isVisible then
      local box = computeBounds(layer, false)
      if box then
        table.insert(notices, {
          title = layer.name,
          text = layer.data or "",
          x = box.x,
          y = box.y,
        })
      end
    end
  end
end

-- 写入格式化的 layout.json
local function jsonStr(s)
  local escaped = (s or ""):gsub('[%z\1-\31\\"]', function(ch)
    if ch == '"' or ch == '\\' then return '\\' .. ch end
    return string.format('\\u%04x', string.byte(ch))
  end)
  return '"' .. escaped .. '"'
end

local lines = { "{" }
table.insert(lines, '  "positions": {')
local posKeys = {}
for k in pairs(positions) do table.insert(posKeys, k) end
table.sort(posKeys)
for i, k in ipairs(posKeys) do
  local p = positions[k]
  local comma = (i < #posKeys) and "," or ""
  table.insert(lines, string.format('    %s: { "x": %d, "y": %d }%s', jsonStr(k), p.x, p.y, comma))
end
table.insert(lines, '  },')

table.insert(lines, '  "notices": [')
for i, n in ipairs(notices) do
  local comma = (i < #notices) and "," or ""
  table.insert(lines, string.format('    { "title": %s, "text": %s, "x": %d, "y": %d }%s',
    jsonStr(n.title), jsonStr(n.text), n.x, n.y, comma))
end
table.insert(lines, '  ],')

table.insert(lines, '  "customProps": [')
for i, cp in ipairs(customProps) do
  local comma = (i < #customProps) and "," or ""
  table.insert(lines, string.format('    { "layer": %s, "file": %s, "group": %s, "x": %d, "y": %d }%s',
    jsonStr(cp.layer), jsonStr(cp.file), jsonStr(cp.group), cp.x, cp.y, comma))
end
table.insert(lines, '  ]')
table.insert(lines, "}")

local f = io.open(layoutPath, "w")
assert(f, "Could not write " .. layoutPath)
f:write(table.concat(lines, "\n") .. "\n")
f:close()

spr:close()
print(string.format("[sync] Synced %d prop(s) and wrote %s.", syncedCount, layoutPath))
