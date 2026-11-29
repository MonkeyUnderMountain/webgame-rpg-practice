-- scripts/export-study.lua
-- 从书房 Aseprite 主工程按 3× 导出资源，并将 640×360 原画布坐标写入场景清单。

local rgba = app.pixelColor.rgba
local rgbaR = app.pixelColor.rgbaR
local rgbaG = app.pixelColor.rgbaG
local rgbaB = app.pixelColor.rgbaB
local rgbaA = app.pixelColor.rgbaA

local roomId = "study"

local SECTION_SPECS = {
  { id = "news",     label = "News",         key = 1, priority = 2, labelBelow = false, outline = "all",     color = { 58, 215, 255 },  layers = { "prop_noticeboard" } },
  { id = "research", label = "Research",     key = 2, priority = 3, labelBelow = false, outline = "all",     color = { 89, 226, 138 },  layers = { "prop_chalkboard_frame" } },
  { id = "profile",  label = "About",        key = 3, priority = 6, labelBelow = false, outline = "all",     color = { 255, 210, 122 }, layers = { "prop_desk", "prop_desk_chair" } },
  { id = "notes",    label = "Notes",        key = 4, priority = 4, labelBelow = false, outline = "largest", color = { 255, 154, 120 }, layers = { "prop_bookcase" } },
  { id = "quests",   label = "Side Quests",  key = 5, priority = 5, labelBelow = false, outline = "all",     color = { 214, 140, 255 }, layers = { "prop_supply_box" } },
  { id = "door",     label = "Look outside", key = 6, priority = 1, labelBelow = false, outline = "all",     color = { 255, 122, 168 }, layers = { "prop_door" } },
}

local room = {
  exportScale = 3,
  masterPath = "artwork/study/room/study-master.aseprite",
  outDir = "public/art/study/",
  artBase = "art/study/",
  manifestPath = "src/study-scene.json",
  props = {
    {
      id = "rug",
      label = "Worn Tapestry Rug",
      zIndex = 0,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_rug", file = "rug.png" },
      },
    },
    {
      id = "room-ambient",
      label = "Room Ambient",
      zIndex = 0,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_room_ambient", file = "room-ambient.png" },
      },
    },
    {
      id = "floor-shade",
      label = "Floor Shade",
      zIndex = 0,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_floor_shade", file = "floor-shade.png" },
      },
    },
    {
      id = "wall-lamp-glow",
      label = "Lantern Glow",
      zIndex = 0,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_wall_lamp_glow", file = "wall-lamp-glow.png" },
      },
    },
    {
      id = "window-bounce",
      label = "Window Wall Bounce",
      zIndex = 0,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_window_bounce", file = "window-bounce.png" },
      },
    },
    {
      id = "window-light",
      label = "Window Light",
      zIndex = 0,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_window_light", file = "window-light.png" },
      },
    },
    {
      id = "window-view",
      label = "Window View",
      zIndex = 0,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_window_view", file = "window-view.png" },
      },
    },
    {
      id = "window-frame",
      label = "Arched Window",
      zIndex = 1,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_window_frame", file = "window-frame.png" },
      },
    },
    {
      id = "door",
      label = "Door",
      zIndex = 2,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_door", file = "door.png" },
      },
    },
    {
      id = "chalkboard-frame",
      label = "Chalkboard Frame",
      zIndex = 2,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_chalkboard_frame", file = "chalkboard-frame.png" },
      },
    },
    {
      id = "desk",
      label = "Desk",
      zIndex = 2,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_desk", file = "desk.png" },
      },
    },
    {
      id = "computer",
      label = "Computer",
      zIndex = 3,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_computer", file = "computer.png" },
      },
    },
    {
      id = "book",
      label = "Open Book",
      zIndex = 3,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_book", file = "book.png" },
      },
    },
    {
      id = "greatsword",
      label = "Gothic Greatsword",
      zIndex = 2,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_greatsword", file = "greatsword.png" },
      },
    },
    {
      id = "staff",
      label = "Glintstone Staff",
      zIndex = 2,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_staff", file = "staff.png" },
      },
    },
    {
      id = "inkwell",
      label = "Inkwell and Quill",
      zIndex = 3,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_inkwell", file = "inkwell.png" },
      },
    },
    {
      id = "crystal-stand",
      label = "Crystal Chalice",
      zIndex = 3,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_crystal_stand", file = "crystal-stand.png" },
      },
    },
    {
      id = "desk-chair",
      label = "Desk Chair",
      zIndex = 4,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_desk_chair", file = "desk-chair.png" },
      },
    },
    {
      id = "bookcase",
      label = "Bookcase",
      zIndex = 2,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_bookcase", file = "bookcase.png" },
      },
    },
    {
      id = "chalkboard-diagram",
      label = "Chalkboard Diagram",
      zIndex = 3,
      interactive = false,
      defaultState = "diagram_1",
      states = {
        { id = "diagram_1", layer = "prop_chalkboard_d1", file = "chalkboard-d1.png" },
        { id = "diagram_2", layer = "prop_chalkboard_d2", file = "chalkboard-d2.png", optional = true },
      },
    },
    {
      id = "chalkboard-eraser",
      label = "Wipe board",
      zIndex = 4,
      interactive = true,
      priority = 16,
      outline = "largest",
      action = { type = "cycle-prop", target = "chalkboard-diagram" },
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_chalkboard_eraser", file = "chalkboard-eraser.png" },
      },
    },
    {
      id = "wall-lamp",
      label = "Wall Lantern",
      zIndex = 3,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_wall_lamp", file = "wall-lamp.png" },
      },
    },
    {
      id = "wall-lamp-flame",
      label = "Lantern Flame",
      zIndex = 4,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_wall_lamp_flame", file = "wall-lamp-flame.png", durationMs = 280 },
      },
    },
    {
      id = "monitor-pulse",
      label = "Monitor Pulse",
      zIndex = 4,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_monitor_pulse", file = "monitor-pulse.png", durationMs = 900 },
      },
    },
    {
      id = "crystal-float",
      label = "Floating Glintstone Crystal",
      zIndex = 4,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_crystal_float", file = "crystal-float.png", durationMs = 520 },
      },
    },
    {
      id = "lamp-rim",
      label = "Lantern Rim Light",
      zIndex = 5,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_lamp_rim", file = "lamp-rim.png" },
      },
    },
    {
      id = "window-rim",
      label = "Window Rim Light",
      zIndex = 5,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_window_rim", file = "window-rim.png" },
      },
    },
    {
      id = "crystal-glow",
      label = "Glintstone Glow",
      zIndex = 5,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_crystal_glow", file = "crystal-glow.png" },
      },
    },
    {
      id = "mood-shade",
      label = "Foreground Mood Shade",
      zIndex = 6,
      interactive = false,
      defaultState = "default",
      states = {
        { id = "default", layer = "prop_mood_shade", file = "mood-shade.png" },
      },
    },
  },
}

local spr = app.open(room.masterPath)
app.activeSprite = spr
app.command.ChangePixelFormat{ format="rgb" }

local baseW = spr.width
local baseH = spr.height
local numFrames = #spr.frames
local frameDurationMs = math.floor((spr.frames[1].duration or 0.18) * 1000 + 0.5)

-- 递归查找图层
local function findLayer(layers, name)
  for _, layer in ipairs(layers) do
    if layer.name == name then
      return layer
    end
    if layer.isGroup then
      local found = findLayer(layer.layers, name)
      if found then return found end
    end
  end
  return nil
end

-- 获取某个图层在指定帧的整画布图像 (baseW × baseH)
local function getLayerFrameImage(layer, frameIndex)
  local out = Image(baseW, baseH, ColorMode.RGB)
  out:clear(rgba(0, 0, 0, 0))
  if not layer then return out end
  local cel = layer:cel(frameIndex)
  if not cel then return out end
  out:drawImage(cel.image, cel.position)
  return out
end

-- 计算一组图层在所有帧上的非透明像素联合包围盒 (Alpha > 0)
local function computeUnionBounds(layerNames)
  local minX, minY = baseW, baseH
  local maxX, maxY = -1, -1
  for _, name in ipairs(layerNames) do
    local layer = findLayer(spr.layers, name)
    if layer then
      for f = 1, numFrames do
        local cel = layer:cel(f)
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
    end
  end
  if maxX < minX or maxY < minY then
    return nil
  end
  return {
    x = minX,
    y = minY,
    width = maxX - minX + 1,
    height = maxY - minY + 1,
  }
end

-- 判断两个裁剪区域的像素是否完全一致（用于自动区分静态单帧与多帧动画）
local function regionsEqual(imgA, imgB, bounds)
  for y = bounds.y, bounds.y + bounds.height - 1 do
    for x = bounds.x, bounds.x + bounds.width - 1 do
      if imgA:getPixel(x, y) ~= imgB:getPixel(x, y) then
        return false
      end
    end
  end
  return true
end

-- Nearest-Neighbor 整数倍放大图像
local function scaleImageNearest(src, scale)
  if scale == 1 then return src:clone() end
  local dst = Image(src.width * scale, src.height * scale, ColorMode.RGB)
  dst:clear(rgba(0, 0, 0, 0))
  for y = 0, src.height - 1 do
    for x = 0, src.width - 1 do
      local px = src:getPixel(x, y)
      if rgbaA(px) > 0 then
        local dx0 = x * scale
        local dy0 = y * scale
        for sy = 0, scale - 1 do
          for sx = 0, scale - 1 do
            dst:drawPixel(dx0 + sx, dy0 + sy, px)
          end
        end
      end
    end
  end
  return dst
end

-- 导出一个图层（自动检测 1 帧或 N 帧横向精灵图）到指定 PNG 文件
local function exportTrimmedLayer(layerName, bounds, outPath, scale)
  local layer = findLayer(spr.layers, layerName)
  if not layer then
    error("Missing layer in " .. room.masterPath .. ": " .. layerName)
  end

  local frameImgs = {}
  local celCount = #layer.cels
  local isAnimated = false

  if celCount <= 1 then
    -- 若图层仅有一个 cel（如 continuous 静态层或仅画在第 1 帧的新零件），按 1 帧静态图导出，避免闪烁消失
    local singleCel = layer.cels[1]
    if singleCel then
      frameImgs[1] = getLayerFrameImage(layer, singleCel.frameNumber)
    else
      frameImgs[1] = getLayerFrameImage(layer, 1)
    end
  else
    for f = 1, numFrames do
      frameImgs[f] = getLayerFrameImage(layer, f)
      if f > 1 and not regionsEqual(frameImgs[1], frameImgs[f], bounds) then
        isAnimated = true
      end
    end
  end

  local exportFrames = isAnimated and numFrames or 1
  local sheet1x = Image(bounds.width * exportFrames, bounds.height, ColorMode.RGB)
  sheet1x:clear(rgba(0, 0, 0, 0))

  for f = 1, exportFrames do
    local src = frameImgs[f]
    local offsetX = (f - 1) * bounds.width
    for y = 0, bounds.height - 1 do
      for x = 0, bounds.width - 1 do
        local px = src:getPixel(bounds.x + x, bounds.y + y)
        sheet1x:drawPixel(offsetX + x, y, px)
      end
    end
  end

  local finalSheet = scaleImageNearest(sheet1x, scale)
  finalSheet:saveAs(outPath)
  return exportFrames
end

-- 1. 导出 00_room_base -> <outDir>study.png (1920×1080)
local baseLayer = findLayer(spr.layers, "00_room_base")
local baseImg1x = getLayerFrameImage(baseLayer, 1)
local background = scaleImageNearest(baseImg1x, room.exportScale)
background:saveAs(room.outDir .. "study.png")
print(string.format("[%s] Exported study.png (%dx%d)", roomId, background.width, background.height))

-- 1b. 导出完整合成预览图 -> <outDir>preview.png (1920×1080，含全部可见家具、光影、便签与第 1 帧动画，供 og:image 与美术对比)
local savedVis = {}
local function hideNonRenderLayers(layers)
  for _, layer in ipairs(layers) do
    if layer.name == "99_hotspot_mask" or layer.name:sub(1, 5) == "_ref_" then
      savedVis[layer] = layer.isVisible
      layer.isVisible = false
    elseif layer.name == "00_room_base" then
      savedVis[layer] = layer.isVisible
      layer.isVisible = true
    elseif layer.isGroup then
      hideNonRenderLayers(layer.layers)
    end
  end
end
hideNonRenderLayers(spr.layers)
local preview1x = Image(baseW, baseH, ColorMode.RGB)
preview1x:clear(rgba(13, 17, 27, 255))
preview1x:drawSprite(spr, 1)
for layer, vis in pairs(savedVis) do
  layer.isVisible = vis
end
local preview = scaleImageNearest(preview1x, room.exportScale)
preview:saveAs(room.outDir .. "preview.png")
print(string.format("[%s] Exported preview.png (%dx%d)", roomId, preview.width, preview.height))

-- 2. 按家具图层实时 Alpha 自动合成 <outDir>hotspots.png (1×)
--    在 Aseprite 中直接挪动门、黑板、书柜、桌椅、公告板、纸箱位置后，无需手绘 99_hotspot_mask，
--    导出脚本会自动跟随家具最新位置重算点击掩膜与青蓝悬停轮廓；若找不到对应图层则回退读取 99_hotspot_mask。
local exportedSections = {}
local maskImg1x = Image(baseW, baseH, ColorMode.RGB)
maskImg1x:clear(rgba(0, 0, 0, 0))

local function stampLayerAlpha(layer, r, g, b)
  if not layer then return false end
  if layer.isGroup then
    local any = false
    for _, child in ipairs(layer.layers) do
      if child.isVisible then
        if stampLayerAlpha(child, r, g, b) then any = true end
      end
    end
    return any
  end
  local cel = layer:cel(1) or layer.cels[1]
  if not cel then return false end
  local img = cel.image
  local ox, oy = cel.position.x, cel.position.y
  local stamped = false
  local pxColor = rgba(r, g, b, 255)
  for y = 0, img.height - 1 do
    local gy = oy + y
    if gy >= 0 and gy < baseH then
      for x = 0, img.width - 1 do
        if rgbaA(img:getPixel(x, y)) > 0 then
          local gx = ox + x
          if gx >= 0 and gx < baseW then
            maskImg1x:drawPixel(gx, gy, pxColor)
            stamped = true
          end
        end
      end
    end
  end
  return stamped
end

local manualMaskLayer = findLayer(spr.layers, "99_hotspot_mask")
local manualMaskImg = manualMaskLayer and getLayerFrameImage(manualMaskLayer, 1) or nil

for _, sec in ipairs(SECTION_SPECS) do
  local c = sec.color
  local stamped = false
  if sec.layers then
    for _, layerName in ipairs(sec.layers) do
      local lyr = findLayer(spr.layers, layerName)
      if lyr and lyr.isVisible then
        if stampLayerAlpha(lyr, c[1], c[2], c[3]) then stamped = true end
      end
    end
  end
  -- 回退：如果某个栏目没有关联可见家具层，保留 99_hotspot_mask 中该颜色的手动像素
  if not stamped and manualMaskImg then
    local pxColor = rgba(c[1], c[2], c[3], 255)
    for y = 0, baseH - 1 do
      for x = 0, baseW - 1 do
        local px = manualMaskImg:getPixel(x, y)
        if rgbaA(px) > 0 and rgbaR(px) == c[1] and rgbaG(px) == c[2] and rgbaB(px) == c[3] then
          maskImg1x:drawPixel(x, y, pxColor)
        end
      end
    end
  end
end

maskImg1x:saveAs(room.outDir .. "hotspots.png")
print(string.format("[%s] Exported hotspots.png (%dx%d, synced from live furniture layers)", roomId, maskImg1x.width, maskImg1x.height))

do
  local boundsByKey = {}
  for _, sec in ipairs(SECTION_SPECS) do
    boundsByKey[sec.key] = { minX = baseW, minY = baseH, maxX = -1, maxY = -1 }
  end

  for y = 0, baseH - 1 do
    for x = 0, baseW - 1 do
      local px = maskImg1x:getPixel(x, y)
      if rgbaA(px) > 0 then
        local r, g, b = rgbaR(px), rgbaG(px), rgbaB(px)
        for _, sec in ipairs(SECTION_SPECS) do
          local c = sec.color
          if r == c[1] and g == c[2] and b == c[3] then
            local bd = boundsByKey[sec.key]
            if x < bd.minX then bd.minX = x end
            if x > bd.maxX then bd.maxX = x end
            if y < bd.minY then bd.minY = y end
            if y > bd.maxY then bd.maxY = y end
            break
          end
        end
      end
    end
  end

  for _, sec in ipairs(SECTION_SPECS) do
    local bd = boundsByKey[sec.key]
    if bd.maxX >= bd.minX and bd.maxY >= bd.minY then
      table.insert(exportedSections, {
        id = sec.id,
        label = sec.label,
        key = sec.key,
        color = sec.color,
        x = bd.minX,
        y = bd.minY,
        width = bd.maxX - bd.minX + 1,
        height = bd.maxY - bd.minY + 1,
        priority = sec.priority,
        labelBelow = sec.labelBelow,
        outline = sec.outline,
      })
    end
  end
end

-- 3. 导出场景零件（只导出已绘制了非透明像素的图层）
local PROP_SPECS = room.props
local knownLayers = {
  ["00_room_base"] = true,
  ["99_hotspot_mask"] = true,
}
for _, p in ipairs(PROP_SPECS) do
  for _, st in ipairs(p.states) do
    knownLayers[st.layer] = true
  end
end

-- Visible paper layers are authored by title; export-only IDs keep arbitrary
-- titles (including duplicates) out of file paths and layer-name lookups.
local function collectNoticePapers(group)
  if not group.isVisible then return end
  for index, layer in ipairs(group.layers) do
    local first = not layer.isGroup and layer:cel(1)
    if layer.isVisible and first then
      local id = "notice-paper-" .. index
      local title, text = layer.name, layer.data
      layer.name = "_export_" .. id
      -- Papers are stationary. Moving a paper on frame 1 sets its web position.
      for frame = numFrames, 2, -1 do
        local cel = layer:cel(frame)
        if cel then spr:deleteCel(cel) end
      end
      local readable = text ~= "" and text ~= nil
      table.insert(PROP_SPECS, {
        id = id, label = title, zIndex = 4, priority = 15, interactive = readable,
        outline = "largest", defaultState = "default",
        action = readable and { type = "read-note", text = text } or nil,
        states = { { id = "default", layer = layer.name, file = id .. ".png" } },
      })
    end
  end
end

-- 自动扫描用户在 Aseprite 中新增的独立 prop_<id> 图层（忽略 _ref_* 等辅助层）
local function discoverCustomPropLayers(layers)
  for _, layer in ipairs(layers) do
    if layer.isGroup then
      if layer.name == "35_notice_papers" then
        collectNoticePapers(layer)
      elseif not knownLayers[layer.name] then
        discoverCustomPropLayers(layer.layers)
      end
    elseif not knownLayers[layer.name] and layer.name:sub(1, 5) == "prop_" then
      local rawId = layer.name:sub(6):gsub("_", "-")
      knownLayers[layer.name] = true
      table.insert(PROP_SPECS, {
        id = rawId,
        label = rawId,
        zIndex = 2,
        interactive = false,
        defaultState = "default",
        states = {
          { id = "default", layer = layer.name, file = rawId .. ".png" },
        },
      })
    end
  end
end
discoverCustomPropLayers(spr.layers)

local exportedProps = {}

for _, prop in ipairs(PROP_SPECS) do
  local layerNames = {}
  local states = {}
  local missingLayer = false
  for _, st in ipairs(prop.states) do
    local layer = findLayer(spr.layers, st.layer)
    if not layer and not st.optional then
      missingLayer = true
    elseif layer and layer.isGroup then
      -- 仅在未保存的导出副本中合成这个零件，母版保留可编辑的层板和书组。
      local parent, index = layer.parent, layer.stackIndex
      app.range.layers = { layer }
      app.command.FlattenLayers()
      parent.layers[index].name = st.layer
      app.range:clear()
    end
    if not st.optional or (layer and computeUnionBounds({ st.layer })) then
      table.insert(layerNames, st.layer)
      table.insert(states, st)
    end
  end
  if not missingLayer then
    local bounds = computeUnionBounds(layerNames)
    if bounds then
      local statesMeta = {}
      for _, st in ipairs(states) do
        local relFile = "props/" .. st.file
        local outPath = room.outDir .. relFile
        local frames = exportTrimmedLayer(st.layer, bounds, outPath, room.exportScale)
        print(string.format("[%s] Exported %s (%dx%d @ %dx, %d frame(s))", roomId, relFile, bounds.width, bounds.height, room.exportScale, frames))
        table.insert(statesMeta, {
          id = st.id,
          src = relFile,
          frames = frames,
          frameDurationMs = st.durationMs or frameDurationMs,
        })
      end
      table.insert(exportedProps, {
        id = prop.id,
        label = prop.label,
        x = bounds.x,
        y = bounds.y,
        width = bounds.width,
        height = bounds.height,
        zIndex = prop.zIndex,
        interactive = prop.interactive,
        priority = prop.priority,
        labelBelow = prop.labelBelow,
        outline = prop.outline,
        action = prop.action,
        defaultState = prop.defaultState,
        states = statesMeta,
      })
    end
  end
end

-- 4. 序列化为格式化的 JSON 写入 manifestPath
local ARRAY_KEYS = {
  sections = true,
  props = true,
  states = true,
  color = true,
}

local function toJson(val, indent, keyName)
  indent = indent or 0
  local pad = string.rep("  ", indent)
  local nextPad = string.rep("  ", indent + 1)
  local t = type(val)
  if t == "nil" then
    return "null"
  elseif t == "boolean" or t == "number" then
    return tostring(val)
  elseif t == "string" then
    -- Lua's %q emits Lua-only escapes for multiline user data.
    local escaped = val:gsub('[%z\1-\31\\"]', function(char)
      if char == '"' or char == '\\' then return '\\' .. char end
      return string.format('\\u%04x', string.byte(char))
    end)
    return '"' .. escaped .. '"'
  elseif t == "table" then
    local isArray = (#val > 0) or (keyName and ARRAY_KEYS[keyName])
    if isArray then
      if #val == 0 then
        return "[]"
      end
      if #val == 3 and type(val[1]) == "number" then
        return string.format("[%d, %d, %d]", val[1], val[2], val[3])
      end
      local items = {}
      for i = 1, #val do
        table.insert(items, nextPad .. toJson(val[i], indent + 1, nil))
      end
      return "[\n" .. table.concat(items, ",\n") .. "\n" .. pad .. "]"
    else
      local keyOrder = {
        "artBase", "baseWidth", "baseHeight", "exportScale", "exportWidth", "exportHeight",
        "background", "hotspotMask", "extensions", "top", "bottom", "left", "right", "side", "sections", "props",
        "id", "label", "key", "color", "x", "y", "width", "height", "zIndex",
        "interactive", "priority", "labelBelow", "outline",
        "action", "type", "text", "target",
        "defaultState", "states", "src", "frames", "frameDurationMs",
      }
      local seen = {}
      local keys = {}
      for _, k in ipairs(keyOrder) do
        if val[k] ~= nil then
          table.insert(keys, k)
          seen[k] = true
        end
      end
      for k, v in pairs(val) do
        if not seen[k] and v ~= nil then
          table.insert(keys, k)
        end
      end
      local pairsList = {}
      for _, k in ipairs(keys) do
        table.insert(pairsList, nextPad .. string.format("%q", k) .. ": " .. toJson(val[k], indent + 1, k))
      end
      return "{\n" .. table.concat(pairsList, ",\n") .. "\n" .. pad .. "}"
    end
  end
  return "null"
end

-- 4. 导出四周 Tiled 延展带素材（artwork/study/room/tiles/*.png -> public/art/study/tiles/*.png）
local tileSrcDir = "artwork/study/room/tiles/"
local tileOutDir = room.outDir .. "tiles/"
local exportedExtensions = {}
local EXTENSION_FILES = {
  { key = "top",    file = "wall-tile.png" },
  { key = "bottom", file = "floor-bottom-tile.png" },
  { key = "left",   file = "side-left.png" },
  { key = "right",  file = "side-right.png" },
  { key = "side",   file = "side-strip.png" },
}
for _, item in ipairs(EXTENSION_FILES) do
  local srcPath = tileSrcDir .. item.file
  if app.fs.isFile(srcPath) then
    local tileSpr = app.open(srcPath)
    app.activeSprite = tileSpr
    app.command.ChangePixelFormat{ format="rgb" }
    local tileImg = Image(tileSpr.width, tileSpr.height, ColorMode.RGB)
    tileImg:clear(rgba(0, 0, 0, 0))
    if tileSpr.cels[1] then
      tileImg:drawImage(tileSpr.cels[1].image, tileSpr.cels[1].position)
    end
    local outTile = scaleImageNearest(tileImg, room.exportScale)
    outTile:saveAs(tileOutDir .. item.file)
    exportedExtensions[item.key] = {
      src = "tiles/" .. item.file,
      width = tileSpr.width,
      height = tileSpr.height,
    }
    print(string.format("[%s] Exported tiles/%s (%dx%d @ %dx)", roomId, item.file, tileSpr.width, tileSpr.height, room.exportScale))
    tileSpr:close()
  end
end

-- 5. 序列化为格式化的 JSON 写入 manifestPath
local manifest = {
  artBase = room.artBase,
  baseWidth = baseW,
  baseHeight = baseH,
  exportScale = room.exportScale,
  exportWidth = baseW * room.exportScale,
  exportHeight = baseH * room.exportScale,
  background = "study.png",
  hotspotMask = "hotspots.png",
  extensions = next(exportedExtensions) and exportedExtensions or nil,
  sections = exportedSections,
  props = exportedProps,
}

local f = io.open(room.manifestPath, "w")
f:write(toJson(manifest, 0, nil) .. "\n")
f:close()
print(string.format("[%s] Generated %s (%d section(s), %d modular prop(s)).", roomId, room.manifestPath, #exportedSections, #exportedProps))

spr:close()

-- 6. 同步按相同倍率导出 artwork/study/ui/*.png -> public/art/study/ui/*.png
local uiSrcDir = "artwork/study/ui/"
local uiOutDir = room.outDir .. "ui/"
if app.fs.isDirectory(uiSrcDir) then
  for _, file in ipairs(app.fs.listFiles(uiSrcDir)) do
    if file:sub(-4) == ".png" then
      local uiSpr = app.open(uiSrcDir .. file)
      app.activeSprite = uiSpr
      app.command.ChangePixelFormat{ format="rgb" }
      local srcImg = Image(uiSpr.width, uiSpr.height, ColorMode.RGB)
      srcImg:clear(rgba(0, 0, 0, 0))
      if uiSpr.cels[1] then
        srcImg:drawImage(uiSpr.cels[1].image, uiSpr.cels[1].position)
      end
      local outImg = scaleImageNearest(srcImg, room.exportScale)
      outImg:saveAs(uiOutDir .. file)
      print(string.format("[ui] Exported ui/%s (%dx%d @ %dx)", file, uiSpr.width, uiSpr.height, room.exportScale))
      uiSpr:close()
    end
  end
end
