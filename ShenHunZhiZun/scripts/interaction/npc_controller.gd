class_name NpcController
extends CharacterBody2D
## Placeholder NPC controller with collision, sprite fallback, and canon dialogue metadata.

@export var npc_id: String = ""
@export var npc_name: String = ""
@export var canon_verified: bool = false
var grid_pos: Vector2 = Vector2.ZERO
var nav_agent: NavigationAgent2D = null


func setup(info: Dictionary, spawn_grid: Vector2, tile_size: Vector2) -> void:
	npc_id = str(info.get("id", "npc_unknown"))
	npc_name = str(info.get("name", "无名人物"))
	canon_verified = bool(info.get("canon_verified", false))
	grid_pos = spawn_grid
	position = IsoMath.grid_to_world(grid_pos, tile_size)

	# Collision shape
	var col: CollisionShape2D = CollisionShape2D.new()
	var shape: CircleShape2D = CircleShape2D.new()
	shape.radius = 18.0
	col.shape = shape
	col.position = Vector2(0.0, -6.0)
	add_child(col)

	# Character sprite (procedural placeholder with fallback)
	var sprite_name: String = _pick_sprite(npc_id)
	var spr: Sprite2D = Sprite2D.new()
	spr.texture = MapLoader.get_texture_safe("res://assets/characters/%s.png" % sprite_name)
	spr.offset = Vector2(0.0, -40.0)
	add_child(spr)

	# Name label
	var lbl: Label = Label.new()
	lbl.text = npc_name
	lbl.position = Vector2(-48.0, -106.0)
	lbl.custom_minimum_size = Vector2(96.0, 20.0)
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.add_theme_font_size_override("font_size", 13)
	lbl.add_theme_color_override("font_color", Color(0.98, 0.94, 0.82) if canon_verified else Color(0.84, 0.82, 0.78))
	lbl.add_theme_color_override("font_outline_color", Color(0.08, 0.06, 0.04, 0.9))
	lbl.add_theme_constant_override("outline_size", 4)
	add_child(lbl)

	# NavigationAgent2D hook for future AI patrols/schedules
	nav_agent = NavigationAgent2D.new()
	add_child(nav_agent)

	# Interactable Area2D
	var area: Interactable = Interactable.new()
	area.interact_id = npc_id
	area.display_name = npc_name
	area.kind = "npc"
	area.payload = info
	var acol: CollisionShape2D = CollisionShape2D.new()
	var ashape: CircleShape2D = CircleShape2D.new()
	ashape.radius = 56.0
	acol.shape = ashape
	area.add_child(acol)
	add_child(area)


func _pick_sprite(id_str: String) -> String:
	if "chuner" in id_str:
		return "npc_chuner"
	if "guard" in id_str or "rose" in id_str:
		return "npc_guard"
	if "cangmu" in id_str or "cook" in id_str:
		return "npc_merchant"
	return "npc_elder"
