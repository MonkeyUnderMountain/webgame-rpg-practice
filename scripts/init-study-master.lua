-- scripts/init-study-master.lua
-- 初始化 640×360（4 帧循环动画）的书房 Aseprite 主工程：
--   artwork/study/room/study-master.aseprite
--
-- 图层结构（严格遵守 纯材质 / 氛围 / 定向光 三层分离）：
--   00_room_base          (石砖墙 y=0..291、凿石踢脚 y=292..301 与一点透视石砖地面 y=302..359)
--   02_floor_decor/       (地面织物：一点透视磨损旧地毯 prop_rug，承接上方阴影与壁灯暖光)
--   05_atmosphere/        (暗黑哥特冷影与接触 AO：prop_room_ambient、prop_floor_shade，不含彩色光源)
--   08_back_light/        (墙地背光：prop_wall_lamp_glow、prop_window_bounce、prop_window_light)
--   10_beyond/            (窗外远景：prop_window_view，含晴空、远山绿谷与浮空尖塔城堡)
--   20_furniture/         (纯固有材质家具与道具：窗框、门、黑板框、公告板、纸箱、静态铁艺壁灯壳、
--                          荆棘嵌入砖缝的孽刃、笔直落地铁座星象法杖、桌、电脑、书、墨水瓶羽毛笔、
--                          转椅、prop_bookcase 书柜组、以及位于书柜第 3 层的静态水晶底座 prop_crystal_stand)
--   30_chalkboard/        (黑板数学图：prop_chalkboard_d1，后续 Step 2.4 可扩展 d2/d3 多状态)
--   35_notice_papers/     (三张可读便签：图层名即标题，User Data 即正文)
--   40_lights_and_screens/(独立 4 帧循环微动画：prop_monitor_pulse、prop_wall_lamp_flame、prop_crystal_float)
--   45_front_light/       (Z-buffer 前景定向受光：prop_lamp_rim、prop_window_rim、prop_crystal_glow)
--   50_atmosphere_fg/     (家具前景暗黑哥特深影：prop_mood_shade)
--   99_hotspot_mask       (默认隐藏：六大栏目颜色掩膜备份；export-study.lua 已优先按家具实时 Alpha 自动生成)
--   _ref_reference        (隐藏备份：从 1280×720 reference.jpg 缩放至 640×360 的参考原图)

local NUM_FRAMES = 4
local FRAME_DURATION = 0.18
-- 去掉底部台阶后，全部家具、光影、便签与掩膜整体下移 24px，使墙脚落在 y=302，
-- 为上方顶栏与拱窗顶腾出充足砖墙留白。
local SHIFT_Y = 24

-- 读取可选的 artwork/study/room/layout.json（由 npm.cmd run art:sync 自动从母版回写），
-- 使得你在 Aseprite 中手动挪动过的坐标在重建母版时也能完整保留！
local layoutPos = {}
local layoutNotices = nil
local layoutCustom = {}
do
  local lf = io.open("artwork/study/room/layout.json", "r")
  if lf then
    local raw = lf:read("*a")
    lf:close()
    local posBlock = raw:match('"positions"%s*:%s*(%b{})')
    if posBlock then
      for id, x, y in posBlock:gmatch('"([^"]+)"%s*:%s*{%s*"x"%s*:%s*(%-?%d+)%s*,%s*"y"%s*:%s*(%-?%d+)%s*}') do
        layoutPos[id] = { x = tonumber(x), y = tonumber(y) }
      end
    end
    local noticeBlock = raw:match('"notices"%s*:%s*(%b[])')
    if noticeBlock then
      local parsed = {}
      for title, text, x, y in noticeBlock:gmatch('{%s*"title"%s*:%s*"(.-)"%s*,%s*"text"%s*:%s*"(.-)"%s*,%s*"x"%s*:%s*(%-?%d+)%s*,%s*"y"%s*:%s*(%-?%d+)%s*}') do
        local function unesc(s)
          return s:gsub('\\u(%x%x%x%x)', function(h) return string.char(tonumber(h, 16)) end):gsub('\\"', '"'):gsub('\\\\', '\\')
        end
        table.insert(parsed, { title = unesc(title), text = unesc(text), x = tonumber(x), y = tonumber(y) })
      end
      if #parsed > 0 then layoutNotices = parsed end
    end
    local customBlock = raw:match('"customProps"%s*:%s*(%b[])')
    if customBlock then
      for layer, file, group, x, y in customBlock:gmatch('{%s*"layer"%s*:%s*"([^"]+)"%s*,%s*"file"%s*:%s*"([^"]+)"%s*,%s*"group"%s*:%s*"([^"]+)"%s*,%s*"x"%s*:%s*(%-?%d+)%s*,%s*"y"%s*:%s*(%-?%d+)%s*}') do
        table.insert(layoutCustom, { layer = layer, file = file, group = group, x = tonumber(x), y = tonumber(y) })
      end
    end
    print("[study] Loaded saved coordinates from artwork/study/room/layout.json")
  end
end

local function posOf(id, defaultX, defaultY)
  local p = layoutPos[id]
  if p then return p.x, p.y end
  return defaultX, defaultY
end

local rgba = app.pixelColor.rgba
local rgbaA = app.pixelColor.rgbaA

local pixelRoom = app.open("artwork/study/room/room-base.png")
local BASE_W, BASE_H = pixelRoom.width, pixelRoom.height
local palette = Palette(pixelRoom.palettes[1])
app.activeSprite = pixelRoom
app.command.ChangePixelFormat{ format="rgb" }
local baseImg = pixelRoom.cels[1].image:clone()
pixelRoom:close()

local srcSpr = app.open("artwork/study/references/reference.jpg")
app.activeSprite = srcSpr
app.command.ChangePixelFormat{ format="rgb" }
srcSpr:resize(BASE_W, BASE_H)

local refImg = Image(BASE_W, BASE_H, ColorMode.RGB)
refImg:clear(rgba(0, 0, 0, 255))
if srcSpr.cels[1] then
  refImg:drawImage(srcSpr.cels[1].image, srcSpr.cels[1].position)
end
srcSpr:close()

local master = Sprite(BASE_W, BASE_H, ColorMode.RGB)
app.activeSprite = master
master:setPalette(palette)
master.frames[1].duration = FRAME_DURATION
for f = 2, NUM_FRAMES do
  local frame = master:newEmptyFrame(f)
  frame.duration = FRAME_DURATION
end

local function makeEmptyImg()
  local img = Image(BASE_W, BASE_H, ColorMode.RGB)
  img:clear(rgba(0, 0, 0, 0))
  return img
end

-- 静态画稿的四帧链接到同一张图，编辑任意一帧都不会在播放时闪回旧画面。
local function fillLinkedFrames(layer, image, pos)
  layer.isContinuous = true
  local frames = {}
  for f = 1, NUM_FRAMES do
    master:newCel(layer, f, image, pos)
    frames[f] = f
  end
  app.range.layers = { layer }
  app.range.frames = frames
  app.command.LinkCels()
  app.range:clear()
end

local propDir = "artwork/study/room/props/"
local function addStaticImage(group, name, image, x, y)
  local layer = master:newLayer()
  layer.name = name
  layer.parent = group
  fillLinkedFrames(layer, image, Point(x, y))
  return layer
end

local function addStaticProp(group, name, file, x, y)
  return addStaticImage(group, name, Image{ fromFile = propDir .. file }, x, y)
end

-- 四帧火苗和屏幕光点各自独立成像，不链接 cel；导出脚本会自动识别为动画。
local function addAnimatedImages(group, name, images, x, y)
  assert(#images == NUM_FRAMES, name .. " needs " .. NUM_FRAMES .. " frames")
  local layer = master:newLayer()
  layer.name = name
  layer.parent = group
  for f, image in ipairs(images) do
    master:newCel(layer, f, image, Point(x, y))
  end
  return layer
end

-- 1. 23 色底图
local baseLayer = master.layers[1]
baseLayer.name = "00_room_base"
fillLinkedFrames(baseLayer, baseImg, Point(0, 0))

-- 1a. 地面织物/装饰层（位于石地之上、氛围阴影与壁灯光之下，自然承接真实地面阴影与反光）
local floorDecorGroup = master:newGroup()
floorDecorGroup.name = "02_floor_decor"
local rgx, rgy = posOf("rug", 91, 306)
addStaticProp(floorDecorGroup, "prop_rug", "rug.png", rgx, rgy)

-- 1b. 氛围压暗与接触阴影层（纯暗黑哥特冷影与家具 AO，不含彩色光源）
local atmoGroup = master:newGroup()
atmoGroup.name = "05_atmosphere"
local ax, ay = posOf("room-ambient", 0, 0)
addStaticProp(atmoGroup, "prop_room_ambient", "room-ambient.png", ax, ay)
local fsx, fsy = posOf("floor-shade", 0, 277 + SHIFT_Y)
addStaticProp(atmoGroup, "prop_floor_shade", "floor-shade.png", fsx, fsy)

-- 1c. 墙地背光层（压在家具下方：壁灯暖光、窗周砖面日光漫反射、透视地面窗光）
local backLight = master:newGroup()
backLight.name = "08_back_light"
local wlgx, wlgy = posOf("wall-lamp-glow", 46, 76 + SHIFT_Y)
addStaticProp(backLight, "prop_wall_lamp_glow", "wall-lamp-glow.png", wlgx, wlgy)
local wbx, wby = posOf("window-bounce", 370, 18)
addStaticProp(backLight, "prop_window_bounce", "window-bounce.png", wbx, wby)
-- 两个尖拱和顶部小窗沿一点透视投向右前方；窗台投在后沿，窗顶投在前沿。
local wlx, wly = posOf("window-light", 416, 278 + SHIFT_Y)
addStaticProp(backLight, "prop_window_light", "window-light.png", wlx, wly)

-- 2. 窗外风景层
local beyondGroup = master:newGroup()
beyondGroup.name = "10_beyond"
local wvx, wvy = posOf("window-view", 418, 24 + SHIFT_Y)
addStaticProp(beyondGroup, "prop_window_view", "window-view.png", wvx, wvy)

-- 3. 静态家具层（便于独立调节位置、自动 Alpha 描边、补全后方砖墙）
local furnitureGroup = master:newGroup()
furnitureGroup.name = "20_furniture"
local wfx, wfy = posOf("window-frame", 399, 5 + SHIFT_Y)
local doorX, doorY = posOf("door", 4, 66 + SHIFT_Y)
local cbX, cbY = posOf("chalkboard-frame", 132, 76 + SHIFT_Y)
local erX, erY = posOf("chalkboard-eraser", 153, 181)
local nbX, nbY = posOf("noticeboard", 349, 84 + SHIFT_Y)
local sbX, sbY = posOf("supply-box", 285, 240 + SHIFT_Y)
local lampX, lampY = posOf("wall-lamp", 111, 103 + SHIFT_Y)
local deskX, deskY = posOf("desk", 338, 216 + SHIFT_Y)
local compX, compY = posOf("computer", 362, 173 + SHIFT_Y)
local bookX, bookY = posOf("book", 456, 214 + SHIFT_Y)
local swordX, swordY = posOf("greatsword", 137, 218)
local staffX, staffY = posOf("staff", 262, 224)
local inkX, inkY = posOf("inkwell", 507, 230)
local standX, standY = posOf("crystal-stand", 599, 231)
local chairX, chairY = posOf("desk-chair", 359, 251)

addStaticProp(furnitureGroup, "prop_window_frame", "window-frame.png", wfx, wfy)
addStaticProp(furnitureGroup, "prop_door", "door.png", doorX, doorY)
addStaticProp(furnitureGroup, "prop_chalkboard_frame", "chalkboard-frame.png", cbX, cbY)
addStaticProp(furnitureGroup, "prop_chalkboard_eraser", "chalkboard-eraser.png", erX, erY)
addStaticProp(furnitureGroup, "prop_noticeboard", "noticeboard.png", nbX, nbY)
addStaticProp(furnitureGroup, "prop_supply_box", "supply-box.png", sbX, sbY)
-- 静态铁艺灯壳（永远 1 帧不动，避免精灵图平移造成亚像素微抖）
addStaticProp(furnitureGroup, "prop_wall_lamp", "wall-lamp.png", lampX, lampY)
addStaticProp(furnitureGroup, "prop_greatsword", "greatsword.png", swordX, swordY)
addStaticProp(furnitureGroup, "prop_staff", "staff.png", staffX, staffY)
addStaticProp(furnitureGroup, "prop_desk", "desk.png", deskX, deskY)
addStaticProp(furnitureGroup, "prop_computer", "computer.png", compX, compY)
addStaticProp(furnitureGroup, "prop_book", "book.png", bookX, bookY)
addStaticProp(furnitureGroup, "prop_inkwell", "inkwell.png", inkX, inkY)
addStaticProp(furnitureGroup, "prop_desk_chair", "desk-chair.png", chairX, chairY)
local bookcase = master:newGroup()
bookcase.name = "prop_bookcase"
bookcase.parent = furnitureGroup
-- 书柜层板按柜底锚定（bottom - 160），因此无论柜顶雕花加高或精修，四层层板始终稳贴柜腔
local caseX, caseY = posOf("bookcase", 544, 84)
local caseFrameImg = Image{ fromFile = propDir .. "bookcase/frame.png" }
local caseBottom = caseY + caseFrameImg.height
addStaticImage(bookcase, "frame", caseFrameImg, caseX, caseY)

local parts = {}
for _, name in ipairs({ "shelf", "upright", "leaning", "stack", "scrolls" }) do
  parts[name] = Image{ fromFile = propDir .. "bookcase/" .. name .. ".png" }
end
-- 每组书按底边对齐同一块层板。横向偏移量相对柜体，无需重画即可重新排列。
local shelves = {
  { { "upright", 11 }, { "upright", 40 } },
  { { "upright", 12 }, { "leaning", 40 } },
  { { "stack", 12 } },
  { { "scrolls", 13 } },
}
for row, books in ipairs(shelves) do
  local tier = master:newGroup()
  tier.name = "shelf_" .. row
  tier.parent = bookcase
  local y = (caseBottom - 160) + (row - 1) * 46
  addStaticImage(tier, "board", parts.shelf, caseX + 10, y)
  for i, book in ipairs(books) do
    local kind, x = book[1], book[2]
    local image = parts[kind]
    addStaticImage(tier, kind .. "_" .. i, image, caseX + x, y + 2 - image.height)
  end
  if row == 3 then
    local ornament = Image{ fromFile = propDir .. "tetrahedron.png" }
    -- 放在第三层叠放的平装古籍正上方，把右侧暗木格让给悬浮青蓝辉石水晶！
    addStaticImage(tier, "tetrahedron", ornament, caseX + 19, y + 2 - parts.stack.height + 3 - ornament.height)
  end
end
-- 水晶底座放在 prop_bookcase 之后，保证在 Aseprite 合成图里稳稳呈现在第 3 层书架木格前方
addStaticProp(furnitureGroup, "prop_crystal_stand", "crystal-stand.png", standX, standY)

-- 4. 黑板粉笔图
local chalkGroup = master:newGroup()
chalkGroup.name = "30_chalkboard"
local cd2X, cd2Y = posOf("chalkboard-d2", 155, 80)
local d2Layer = addStaticProp(chalkGroup, "prop_chalkboard_d2", "chalk-diagram-d2.png", cd2X, cd2Y)
d2Layer.isVisible = false
local cdX, cdY = posOf("chalkboard-d1", 167, 87)
addStaticProp(chalkGroup, "prop_chalkboard_d1", "chalk-diagram.png", cdX, cdY)

-- 便签共用纸片原稿。复制图层后，图层名即标题，User Data 文本即正文。
local papers = master:newGroup()
papers.name = "35_notice_papers"
local paperImage = Image{ fromFile = propDir .. "notice-paper.png" }
local function pinNote(title, text, x, y)
  local layer = addStaticImage(papers, title, paperImage, x, y)
  layer.data = text
end
if layoutNotices then
  for _, n in ipairs(layoutNotices) do
    pinNote(n.title, n.text, n.x, n.y)
  end
else
  pinNote("On the board", "Join either end of a diameter to a third point on the circle. The angle at that point is a right angle.", 355, 93 + SHIFT_Y)
  pinNote("Reading marker", "The open book is at the triangle diagram. Compare it with the construction on the slate.", 365, 113 + SHIFT_Y)
  pinNote("Spare supplies", "Find the rolled plans, file folder and spare cable in the box beside the desk.", 356, 134 + SHIFT_Y)
end

-- 5. 动态光源与屏幕
local lightsGroup = master:newGroup()
lightsGroup.name = "40_lights_and_screens"
local pulses = {}
for i = 1, NUM_FRAMES do
  pulses[i] = Image{ fromFile = propDir .. "monitor-pulse-" .. i .. ".png" }
end
local mpX, mpY = posOf("monitor-pulse", 362, 173 + SHIFT_Y)
addAnimatedImages(lightsGroup, "prop_monitor_pulse", pulses, mpX, mpY)
local lampFlames = {}
for i = 1, NUM_FRAMES do
  lampFlames[i] = Image{ fromFile = propDir .. "wall-lamp-flame-" .. i .. ".png" }
end
-- 原来火苗贴在灯壳内部偏移 (4, 12)，所以世界坐标是 (111 + 4, 103 + SHIFT_Y + 12)
local lfX, lfY = posOf("wall-lamp-flame", 115, 115 + SHIFT_Y)
addAnimatedImages(lightsGroup, "prop_wall_lamp_flame", lampFlames, lfX, lfY)
local crystalFrames = {}
for i = 1, NUM_FRAMES do
  crystalFrames[i] = Image{ fromFile = propDir .. "crystal-float-" .. i .. ".png" }
end
local cfX, cfY = posOf("crystal-float", 598, 209)
addAnimatedImages(lightsGroup, "prop_crystal_float", crystalFrames, cfX, cfY)

-- 5b. 家具前景受光层（完全独立于家具固有材质，方便后续按晴天/黄昏/星空切换氛围）
local frontLight = master:newGroup()
frontLight.name = "45_front_light"
local lrX, lrY = posOf("lamp-rim", 74, 100)
local wrX, wrY = posOf("window-rim", 348, 29)
local cgX, cgY = posOf("crystal-glow", 0, 0)
addStaticProp(frontLight, "prop_lamp_rim", "lamp-rim.png", lrX, lrY)
addStaticProp(frontLight, "prop_window_rim", "window-rim.png", wrX, wrY)
addStaticProp(frontLight, "prop_crystal_glow", "crystal-glow.png", cgX, cgY)

-- 5c. 家具前景氛围层（将角落家具融入同源暗黑哥特环境深度，与 05_atmosphere 联动切换）
local atmoFg = master:newGroup()
atmoFg.name = "50_atmosphere_fg"
local msX, msY = posOf("mood-shade", 0, 0)
addStaticProp(atmoFg, "prop_mood_shade", "mood-shade.png", msX, msY)

-- 恢复 layout.json 中记录的用户自定义 prop_* 图层
local groupsByName = {
  ["02_floor_decor"] = floorDecorGroup,
  ["05_atmosphere"] = atmoGroup,
  ["08_back_light"] = backLight,
  ["10_beyond"] = beyondGroup,
  ["20_furniture"] = furnitureGroup,
  ["30_chalkboard"] = chalkGroup,
  ["40_lights_and_screens"] = lightsGroup,
  ["45_front_light"] = frontLight,
  ["50_atmosphere_fg"] = atmoFg,
}
for _, cp in ipairs(layoutCustom) do
  local grp = groupsByName[cp.group] or furnitureGroup
  if app.fs.isFile(propDir .. cp.file) then
    addStaticProp(grp, cp.layer, cp.file, cp.x, cp.y)
  end
end

-- 6. 六大栏目颜色掩膜（默认隐藏）
-- 掩膜直接从物件的 Alpha 轮廓生成，确保命中区贴着门、黑板、公告板、书柜、
-- 纸箱和桌椅本身。颜色必须与 export-study.lua 的 SECTION_SPECS 完全一致。
local maskLayer = master:newLayer()
maskLayer.name = "99_hotspot_mask"
maskLayer.isVisible = false
maskLayer.isContinuous = true
local maskImg = makeEmptyImg()

local sectionMasks = {
  { color = { 58, 215, 255 }, images = { { nbX, nbY, "noticeboard.png" } } },                      -- News
  { color = { 89, 226, 138 }, images = { { cbX, cbY, "chalkboard-frame.png" } } },                 -- Research
  { color = { 255, 210, 122 }, images = { { deskX, deskY, "desk.png" }, { chairX, chairY, "desk-chair.png" } } }, -- About
  { color = { 255, 154, 120 }, images = { { caseX, caseY, "bookcase/frame.png" } } },              -- Notes
  { color = { 214, 140, 255 }, images = { { sbX, sbY, "supply-box.png" } } },                      -- Side quests
  { color = { 255, 122, 168 }, images = { { doorX, doorY, "door.png" } } },                        -- Look outside
}

for _, section in ipairs(sectionMasks) do
  local r, g, b = section.color[1], section.color[2], section.color[3]
  for _, entry in ipairs(section.images) do
    local x0, y0, file = entry[1], entry[2], entry[3]
    local source = Image{ fromFile = propDir .. file }
    for y = 0, source.height - 1 do
      for x = 0, source.width - 1 do
        if rgbaA(source:getPixel(x, y)) > 0 then
          local px, py = x0 + x, y0 + y
          if px >= 0 and px < BASE_W and py >= 0 and py < BASE_H then
            maskImg:drawPixel(px, py, rgba(r, g, b, 255))
          end
        end
      end
    end
  end
end
master:newCel(maskLayer, 1, maskImg, Point(0, 0))

-- 7. 参考备份层（以 _ref_ 开头，导出脚本会忽略；保留缩放后的参考图供取色/对照）
local refLayer = master:newLayer()
refLayer.name = "_ref_reference"
refLayer.isVisible = false
refLayer.isEditable = false
refLayer.isContinuous = true
master:newCel(refLayer, 1, refImg:clone(), Point(0, 0))

master:saveCopyAs("artwork/study/room/study-master.aseprite")
print("Saved artwork/study/room/study-master.aseprite (" .. BASE_W .. "x" .. BASE_H .. ", " .. NUM_FRAMES .. " frames)")
master:close()
