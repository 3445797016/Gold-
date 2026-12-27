class_name RpgHud3D
extends CanvasLayer
## Immersive Oriental Xianxia RPG HUD (NOT a web admin bar!):
##   - Top-left: Portrait frame, Name/Realm, HP & 元力 bars, active quest tracker
##   - Top-right: Circular minimap + Region/Time plaque
##   - Bottom center: 6-slot cultivation/skill hotbar + contextual [E] prompt
##   - [M]: Macro World Map overlay (canon hierarchy, locked nodes clearly shown)
##   - [F12]: Isolated developer overlay (FPS, coords, zoom, draw calls)

var world: Slice3DBuilder = null
var _hp_bar: ProgressBar = null
var _qi_bar: ProgressBar = null
var _zone_label: Label = null
var _time_label: Label = null
var _prompt_label: Label = null
var _toast_label: Label = null
var _toast_timer: float = 0.0
var _minimap: _MiniMapControl = null
var _world_overlay: PanelContainer = null
var _dev_panel: PanelContainer = null
var _dev_label: Label = null


func setup(p_world: Slice3DBuilder) -> void:
	world = p_world
	if world != null:
		world.interactables_updated.connect(_on_prompt_changed)
		if world.player != null:
			world.player.interacted_text.connect(_show_toast)
	_build_ui()


func _load_tex(path: String) -> Texture2D:
	if ResourceLoader.exists(path):
		var r: Resource = ResourceLoader.load(path)
		if r is Texture2D:
			return r as Texture2D
	if FileAccess.file_exists(path):
		var img: Image = Image.load_from_file(ProjectSettings.globalize_path(path))
		if img != null and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null


func _make_xianxia_box(bg: Color, border: Color, rad: int = 8) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(rad)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb


func _build_ui() -> void:
	var root_ctrl: Control = Control.new()
	root_ctrl.set_anchors_preset(Control.PRESET_FULL_RECT)
	root_ctrl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sys_font: SystemFont = SystemFont.new()
	sys_font.font_names = PackedStringArray(["Noto Serif CJK SC", "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", "SimHei"])
	var theme: Theme = Theme.new()
	theme.default_font = sys_font
	root_ctrl.theme = theme
	add_child(root_ctrl)

	var gold: Color = Color(0.82, 0.68, 0.38, 0.92)
	var ink_bg: Color = Color(0.08, 0.09, 0.11, 0.78)

	# === TOP-LEFT: Character Portrait, Name, Realm, HP & 元力 ===
	var char_panel: PanelContainer = PanelContainer.new()
	char_panel.position = Vector2(18, 16)
	char_panel.add_theme_stylebox_override("panel", _make_xianxia_box(ink_bg, gold, 10))
	root_ctrl.add_child(char_panel)

	var hbox: HBoxContainer = HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 12)
	char_panel.add_child(hbox)

	var portrait: TextureRect = TextureRect.new()
	portrait.texture = _load_tex("res://assets_3d/ui/portrait_zhuowen.png")
	portrait.custom_minimum_size = Vector2(64, 64)
	portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hbox.add_child(portrait)

	var stats_v: VBoxContainer = VBoxContainer.new()
	stats_v.custom_minimum_size = Vector2(190, 0)
	stats_v.add_theme_constant_override("separation", 4)
	hbox.add_child(stats_v)

	var name_row: HBoxContainer = HBoxContainer.new()
	stats_v.add_child(name_row)
	var name_lbl: Label = Label.new()
	name_lbl.text = "卓文"
	name_lbl.add_theme_font_size_override("font_size", 18)
	name_lbl.add_theme_color_override("font_color", Color(0.98, 0.93, 0.80))
	name_row.add_child(name_lbl)
	var realm_lbl: Label = Label.new()
	realm_lbl.text = "  · 凝血境（初期）"
	realm_lbl.add_theme_font_size_override("font_size", 12)
	realm_lbl.add_theme_color_override("font_color", Color(0.54, 0.90, 0.82))
	realm_lbl.size_flags_vertical = Control.SIZE_SHRINK_END
	name_row.add_child(realm_lbl)

	_hp_bar = _make_bar(Color(0.76, 0.20, 0.18), 100.0, 100.0, "气血")
	stats_v.add_child(_hp_bar)
	_qi_bar = _make_bar(Color(0.18, 0.62, 0.82), 68.0, 100.0, "元力")
	stats_v.add_child(_qi_bar)

	# Quest tracker scroll beneath portrait
	var qpanel: PanelContainer = PanelContainer.new()
	qpanel.position = Vector2(18, 110)
	qpanel.add_theme_stylebox_override("panel", _make_xianxia_box(Color(0.09, 0.08, 0.07, 0.72), Color(0.68, 0.56, 0.34, 0.75), 6))
	root_ctrl.add_child(qpanel)
	var qlbl: Label = Label.new()
	qlbl.text = "主线 · 残破的玉鼎\n前往演武场触碰觉魂碑"
	qlbl.add_theme_font_size_override("font_size", 12)
	qlbl.add_theme_color_override("font_color", Color(0.94, 0.86, 0.66))
	qpanel.add_child(qlbl)

	# === TOP-RIGHT: Circular Minimap + Region/Time Badge ===
	var mm_holder: VBoxContainer = VBoxContainer.new()
	mm_holder.anchor_left = 1.0
	mm_holder.anchor_right = 1.0
	mm_holder.offset_left = -168
	mm_holder.offset_right = -18
	mm_holder.offset_top = 14
	mm_holder.offset_bottom = 210
	mm_holder.add_theme_constant_override("separation", 6)
	root_ctrl.add_child(mm_holder)

	_minimap = _MiniMapControl.new(world)
	_minimap.custom_minimum_size = Vector2(142, 142)
	mm_holder.add_child(_minimap)

	var zone_panel: PanelContainer = PanelContainer.new()
	zone_panel.add_theme_stylebox_override("panel", _make_xianxia_box(ink_bg, gold, 6))
	mm_holder.add_child(zone_panel)
	var zv: VBoxContainer = VBoxContainer.new()
	zv.add_theme_constant_override("separation", 1)
	zone_panel.add_child(zv)
	_zone_label = Label.new()
	_zone_label.text = "卓家外院"
	_zone_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_zone_label.add_theme_font_size_override("font_size", 13)
	_zone_label.add_theme_color_override("font_color", Color(0.98, 0.92, 0.76))
	zv.add_child(_zone_label)
	_time_label = Label.new()
	_time_label.text = "午时 · 晴岚 [N 切换]"
	_time_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_time_label.add_theme_font_size_override("font_size", 11)
	_time_label.add_theme_color_override("font_color", Color(0.76, 0.78, 0.72))
	zv.add_child(_time_label)

	# === BOTTOM CENTER: Contextual Interact Prompt + 6-slot Skill/Item Hotbar ===
	_prompt_label = Label.new()
	_prompt_label.anchor_left = 0.5
	_prompt_label.anchor_right = 0.5
	_prompt_label.anchor_top = 1.0
	_prompt_label.anchor_bottom = 1.0
	_prompt_label.offset_left = -220
	_prompt_label.offset_right = 220
	_prompt_label.offset_top = -126
	_prompt_label.offset_bottom = -94
	_prompt_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_prompt_label.add_theme_font_size_override("font_size", 15)
	_prompt_label.add_theme_color_override("font_color", Color(0.99, 0.92, 0.66))
	_prompt_label.add_theme_color_override("font_outline_color", Color(0.05, 0.04, 0.03, 0.95))
	_prompt_label.add_theme_constant_override("outline_size", 5)
	_prompt_label.visible = false
	root_ctrl.add_child(_prompt_label)

	var hotbar_panel: PanelContainer = PanelContainer.new()
	hotbar_panel.anchor_left = 0.5
	hotbar_panel.anchor_right = 0.5
	hotbar_panel.anchor_top = 1.0
	hotbar_panel.anchor_bottom = 1.0
	hotbar_panel.offset_left = -216
	hotbar_panel.offset_right = 216
	hotbar_panel.offset_top = -82
	hotbar_panel.offset_bottom = -16
	hotbar_panel.add_theme_stylebox_override("panel", _make_xianxia_box(Color(0.07, 0.08, 0.1, 0.80), gold, 10))
	root_ctrl.add_child(hotbar_panel)

	var slots_row: HBoxContainer = HBoxContainer.new()
	slots_row.alignment = BoxContainer.ALIGNMENT_CENTER
	slots_row.add_theme_constant_override("separation", 8)
	hotbar_panel.add_child(slots_row)
	for pair in [["1", "玉鼎"], ["2", "拳诀"], ["3", "身法"], ["4", "回元丹"], ["5", "灵草"], ["M", "舆图"]]:
		var sbox: PanelContainer = PanelContainer.new()
		sbox.custom_minimum_size = Vector2(58, 48)
		sbox.add_theme_stylebox_override("panel", _make_xianxia_box(Color(0.14, 0.16, 0.19, 0.9), Color(0.58, 0.48, 0.28, 0.82), 5))
		var sv: VBoxContainer = VBoxContainer.new()
		sv.alignment = BoxContainer.ALIGNMENT_CENTER
		var k: Label = Label.new()
		k.text = pair[0]
		k.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		k.add_theme_font_size_override("font_size", 10)
		k.add_theme_color_override("font_color", Color(0.84, 0.72, 0.46))
		sv.add_child(k)
		var lb: Label = Label.new()
		lb.text = pair[1]
		lb.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lb.add_theme_font_size_override("font_size", 12)
		lb.add_theme_color_override("font_color", Color(0.95, 0.92, 0.84))
		sv.add_child(lb)
		sbox.add_child(sv)
		slots_row.add_child(sbox)

	# Quiet control hint in bottom-left
	var hint_lbl: Label = Label.new()
	hint_lbl.anchor_top = 1.0
	hint_lbl.anchor_bottom = 1.0
	hint_lbl.offset_left = 18
	hint_lbl.offset_top = -34
	hint_lbl.offset_right = 360
	hint_lbl.offset_bottom = -12
	hint_lbl.text = "WASD 移动 · Shift 疾行 · 滚轮缩放 · E 交互 · N 昼夜 · M 舆图"
	hint_lbl.add_theme_font_size_override("font_size", 11)
	hint_lbl.add_theme_color_override("font_color", Color(0.86, 0.84, 0.76, 0.75))
	hint_lbl.add_theme_color_override("font_outline_color", Color(0.05, 0.04, 0.03, 0.85))
	hint_lbl.add_theme_constant_override("outline_size", 3)
	root_ctrl.add_child(hint_lbl)

	# Toast message
	_toast_label = Label.new()
	_toast_label.anchor_left = 0.5
	_toast_label.anchor_right = 0.5
	_toast_label.offset_left = -300
	_toast_label.offset_right = 300
	_toast_label.offset_top = 26
	_toast_label.offset_bottom = 66
	_toast_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast_label.add_theme_font_size_override("font_size", 15)
	_toast_label.add_theme_color_override("font_color", Color(0.99, 0.94, 0.78))
	_toast_label.add_theme_color_override("font_outline_color", Color(0.05, 0.04, 0.03, 0.95))
	_toast_label.add_theme_constant_override("outline_size", 5)
	_toast_label.visible = false
	root_ctrl.add_child(_toast_label)

	# === [M] MACRO WORLD MAP OVERLAY ===
	_world_overlay = PanelContainer.new()
	_world_overlay.set_anchors_preset(Control.PRESET_CENTER)
	_world_overlay.offset_left = -360
	_world_overlay.offset_right = 360
	_world_overlay.offset_top = -220
	_world_overlay.offset_bottom = 220
	_world_overlay.add_theme_stylebox_override("panel", _make_xianxia_box(Color(0.09, 0.08, 0.07, 0.92), gold, 12))
	_world_overlay.visible = false
	root_ctrl.add_child(_world_overlay)
	var wtext: RichTextLabel = RichTextLabel.new()
	wtext.bbcode_enabled = true
	wtext.text = "[b]天铠大陆 · 宏观舆图（与探索场景共享世界ID，未解锁区域禁止传送）[/b]\n\n" + _build_hierarchy_bbcode()
	_world_overlay.add_child(wtext)

	# === [F12] ISOLATED DEVELOPER PANEL ===
	_dev_panel = PanelContainer.new()
	_dev_panel.position = Vector2(18, 178)
	_dev_panel.custom_minimum_size = Vector2(280, 110)
	_dev_panel.add_theme_stylebox_override("panel", _make_xianxia_box(Color(0.05, 0.07, 0.09, 0.85), Color(0.35, 0.85, 0.72), 6))
	_dev_panel.visible = false
	root_ctrl.add_child(_dev_panel)
	_dev_label = Label.new()
	_dev_label.add_theme_font_size_override("font_size", 12)
	_dev_label.add_theme_color_override("font_color", Color(0.75, 0.98, 0.88))
	_dev_panel.add_child(_dev_label)


func _make_bar(col: Color, val: float, mx: float, prefix: String) -> ProgressBar:
	var bar: ProgressBar = ProgressBar.new()
	bar.max_value = mx
	bar.value = val
	bar.show_percentage = false
	bar.custom_minimum_size = Vector2(180, 14)
	var bg: StyleBoxFlat = StyleBoxFlat.new()
	bg.bg_color = Color(0.14, 0.14, 0.16, 0.9)
	bg.set_corner_radius_all(4)
	var fg: StyleBoxFlat = StyleBoxFlat.new()
	fg.bg_color = col
	fg.set_corner_radius_all(4)
	bar.add_theme_stylebox_override("background", bg)
	bar.add_theme_stylebox_override("fill", fg)
	var lbl: Label = Label.new()
	lbl.text = "%s %d/%d" % [prefix, int(val), int(mx)]
	lbl.set_anchors_preset(Control.PRESET_FULL_RECT)
	lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lbl.offset_left = 6
	lbl.add_theme_font_size_override("font_size", 10)
	lbl.add_theme_color_override("font_color", Color(0.98, 0.96, 0.92))
	lbl.add_theme_color_override("font_outline_color", Color(0.05, 0.05, 0.06, 0.9))
	lbl.add_theme_constant_override("outline_size", 2)
	bar.add_child(lbl)
	return bar


func _build_hierarchy_bbcode() -> String:
	var lines: PackedStringArray = PackedStringArray()
	var wm: Node = get_tree().root.get_node_or_null("WorldManager")
	if wm != null:
		for node_dict in wm.hierarchy.get("nodes", []):
			if node_dict is Dictionary:
				var unlocked: bool = str(node_dict.get("status", "")) == "playable"
				var tag: String = "[color=#7be3c2]【当前可探索】[/color]" if unlocked else "[color=#9a9486]【未解锁】[/color]"
				lines.append("[%s] %s %s" % [str(node_dict.get("level", "")), tag, str(node_dict.get("name", ""))])
	return "\n".join(lines)


func _on_prompt_changed(hint: String) -> void:
	_prompt_label.text = hint
	_prompt_label.visible = hint != ""


func _show_toast(msg: String) -> void:
	_toast_label.text = msg
	_toast_label.visible = true
	_toast_timer = 3.8


func _process(delta: float) -> void:
	if _toast_timer > 0.0:
		_toast_timer -= delta
		if _toast_timer <= 0.0:
			_toast_label.visible = false
	if world != null and world.player != null:
		_zone_label.text = world.get_zone_name(world.player.global_position)
		_time_label.text = "%s [N]" % world.get_time_label()
		_minimap.queue_redraw()
		if _dev_panel.visible:
			var p: Vector3 = world.player.global_position
			_dev_label.text = "DEV [F12]\nFPS: %d | DrawCalls: %d\nPos: (%.1f, %.1f, %.1f)\nOrthoSize: %.1fm\nZone: %s" % [
				Engine.get_frames_per_second(),
				int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),
				p.x, p.y, p.z,
				world.player.ortho_size,
				world.get_zone_name(p),
			]


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("toggle_map"):
		_world_overlay.visible = not _world_overlay.visible
	elif event.is_action_pressed("toggle_dev"):
		_dev_panel.visible = not _dev_panel.visible


class _MiniMapControl extends Control:
	var world: Slice3DBuilder

	func _init(p_world: Slice3DBuilder) -> void:
		world = p_world

	func _draw() -> void:
		var c: Vector2 = size * 0.5
		var rad: float = minf(size.x, size.y) * 0.48
		draw_circle(c, rad + 3.0, Color(0.82, 0.68, 0.38, 0.92))
		draw_circle(c, rad, Color(0.10, 0.14, 0.13, 0.88))
		if world == null or world.player == null:
			return
		var pp: Vector3 = world.player.global_position
		var map_scale: float = 1.65
		# Draw key landmarks relative to player inside circular frame
		var marks: Array = [
			[Vector3(-26, 0, 22.5), Color(0.82, 0.68, 0.44), 5.0],  # 破旧阁楼
			[Vector3(17.5, 0, -3.5), Color(0.24, 0.94, 0.86), 5.5],  # 觉魂碑
			[Vector3(-16, 0, -29), Color(0.32, 0.78, 0.64), 6.0],    # 凝香阁
			[Vector3(-4, 0, -18.5), Color(0.22, 0.64, 0.78), 7.5],   # 莲池
			[Vector3(47.5, 0, 25.5), Color(0.92, 0.70, 0.24), 6.0],  # 万宝阁
			[Vector3(12.5, 0, 18.5), Color(0.82, 0.38, 0.28), 4.5],  # 卓家大门
		]
		for mk in marks:
			var rel: Vector2 = Vector2((mk[0].x - pp.x) * map_scale, (mk[0].z - pp.z) * map_scale)
			if rel.length() < rad - 7.0:
				draw_circle(c + rel, mk[2], mk[1])
		# Player marker at center
		draw_circle(c, 4.5, Color(1.0, 0.95, 0.78))
		draw_circle(c, 2.5, Color(0.18, 0.56, 0.92))
		# North rim tick
		draw_circle(Vector2(c.x, c.y - rad + 2.0), 3.0, Color(0.95, 0.42, 0.32))
