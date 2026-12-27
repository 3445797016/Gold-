class_name MainController
extends Node
## Root scene controller wiring MapHost, PlayerController, HUD, WorldMapUI (M),
## DebugPanel (G/F3, gated in release builds), and SaveManager (F5/F9).

@onready var map_host: MapHost = $MapHost
@onready var player: PlayerController = $Player
@onready var title_label: Label = $UILayer/HUD/TopBar/TitleLabel
@onready var coord_label: Label = $UILayer/HUD/TopBar/CoordLabel
@onready var prompt_label: Label = $UILayer/HUD/PromptLabel
@onready var toast_label: Label = $UILayer/HUD/ToastLabel
@onready var world_map_panel: PanelContainer = $UILayer/WorldMapUI
@onready var world_map_text: RichTextLabel = $UILayer/WorldMapUI/VBox/HierarchyText
@onready var debug_panel: PanelContainer = $UILayer/DebugPanel
@onready var debug_stats_label: Label = $UILayer/DebugPanel/VBox/StatsLabel
@onready var debug_jump_bar: HBoxContainer = $UILayer/DebugPanel/VBox/JumpBar

var _toast_timer: float = 0.0


func _ready() -> void:
	WorldManager.active_map_changed.connect(_on_active_map_changed)
	PortalManager.portal_blocked.connect(func(_id: String, reason: String) -> void: _show_toast("传送受限：%s" % reason))
	SaveManager.game_saved.connect(func(_p: String) -> void: _show_toast("已保存进度（F9 读档）"))
	SaveManager.game_loaded.connect(func(_p: String) -> void: _show_toast("已读取存档"))
	if player != null:
		player.interacted_message.connect(_show_toast)
		player.prompt_changed.connect(_on_prompt_changed)

	world_map_panel.visible = false
	debug_panel.visible = false
	_populate_world_map_text()
	_setup_debug_buttons()

	# Boot directly into 藤甲城 vertical slice
	WorldManager.switch_map("tengjia_city", "zhuo_outer_courtyard_spawn")


func _setup_debug_buttons() -> void:
	if not OS.is_debug_build():
		debug_jump_bar.visible = false
		return
	for mid in WorldManager.get_playable_map_ids():
		var btn: Button = Button.new()
		btn.text = mid
		btn.pressed.connect(func() -> void: WorldManager.switch_map(mid, "", true))
		debug_jump_bar.add_child(btn)


func _on_active_map_changed(_map_id: String, map_data: Dictionary, _spawn_id: String) -> void:
	map_host.load_map(map_data, player, WorldState.player_grid)
	var canon: Dictionary = map_data.get("canon", {})
	title_label.text = "%s（%s · 原著章：%s）" % [
		str(map_data.get("name", "")),
		str(canon.get("level", "L3")),
		str(canon.get("source_chapters", [])),
	]
	_show_toast("已进入 %s" % str(map_data.get("name", "")))


func _populate_world_map_text() -> void:
	var lines: PackedStringArray = PackedStringArray()
	lines.append("[b]《神魂至尊》L0–L4 五级世界层级（工程分级）[/b]\n")
	for node_dict in WorldManager.hierarchy.get("nodes", []):
		if not (node_dict is Dictionary):
			continue
		var status: String = str(node_dict.get("status", ""))
		var badge: String = "【可探索】" if status == "playable" else "【待扩展】"
		lines.append("• [%s] %s %s  (%s)" % [
			str(node_dict.get("level", "")),
			badge,
			str(node_dict.get("name", "")),
			str(node_dict.get("source_chapters", [])),
		])
	world_map_text.text = "\n".join(lines)


func _on_prompt_changed(text: String) -> void:
	prompt_label.text = text
	prompt_label.visible = text != ""


func _show_toast(msg: String) -> void:
	toast_label.text = msg
	toast_label.visible = true
	_toast_timer = 3.2


func _process(delta: float) -> void:
	if _toast_timer > 0.0:
		_toast_timer -= delta
		if _toast_timer <= 0.0:
			toast_label.visible = false
	if player != null:
		coord_label.text = "坐标 (%.1f, %.1f)  |  WASD 移动 · E 交互 · M 地图 · F5/F9 存取 · G 调试" % [
			player.current_grid.x,
			player.current_grid.y,
		]
	if debug_panel.visible:
		var st: Dictionary = map_host.get_debug_stats()
		debug_stats_label.text = (
			"地图: %s (%s)\n" +
			"原著章节: %s\n" +
			"玩家坐标: (%.2f, %.2f) 朝向:%s\n" +
			"当前 Chunk: %s | 已加载: %d / %d (节点:%d)\n" +
			"加载事件: %d | 卸载事件: %d\n" +
			"FPS: %d | 静态内存: %.1f MB"
		) % [
			st["map_name"], st["map_id"], str(st["source_chapters"]),
			player.current_grid.x, player.current_grid.y, WorldState.player_facing,
			str(st["chunk_current"]), st["chunks_loaded"], st["chunks_total"], st["active_chunk_nodes"],
			st["chunk_load_events"], st["chunk_unload_events"],
			st["fps"], st["mem_mb"],
		]


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("toggle_map"):
		world_map_panel.visible = not world_map_panel.visible
	elif event.is_action_pressed("toggle_debug") and OS.is_debug_build():
		debug_panel.visible = not debug_panel.visible
		map_host.set_debug_flags({"enabled": debug_panel.visible, "collisions": debug_panel.visible, "nav": debug_panel.visible})
	elif event.is_action_pressed("save_game"):
		SaveManager.save_game()
	elif event.is_action_pressed("load_game"):
		SaveManager.load_game()
