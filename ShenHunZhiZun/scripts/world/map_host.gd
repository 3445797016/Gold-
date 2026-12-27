class_name MapHost
extends Node2D
## Orchestrates a playable 2.5D isometric map driven by JSON:
## - Godot 4.3 TileMapLayer (isometric 2:1, 128x64 diamond tiles)
## - ChunkManager streaming (32x32 chunks, load radius, hysteresis, delayed unload)
## - Y-Sorted entity layer (buildings, walls, trees, rocks, NPCs, resources, player)
## - Roof transparency fade when player stands behind ornate/tall buildings
## - NavigationRegion2D + AStarGrid2D walkability
## - Developer debug gizmo drawing (collision, nav bounds, portals, spawns, triggers, chunks)

const TILE_NAME_TO_ATLAS: Dictionary = {
	"grass": Vector2i(0, 0),
	"dirt": Vector2i(1, 0),
	"flagstone": Vector2i(2, 0),
	"jade_court": Vector2i(3, 0),
	"outer_earth": Vector2i(0, 1),
	"wood_floor": Vector2i(1, 1),
	"dungeon_stone": Vector2i(2, 1),
	"mountain_rock": Vector2i(3, 1),
	"wasteland": Vector2i(0, 2),
	"pool_water": Vector2i(1, 2),
	"plaza_stone": Vector2i(2, 2),
	"ritual_tile": Vector2i(3, 2),
}

var map_data: Dictionary = {}
var map_size: Vector2i = Vector2i(256, 256)
var tile_size: Vector2 = IsoMath.DEFAULT_TILE_SIZE
var chunk_manager: ChunkManager = ChunkManager.new()
var nav_manager: NavigationManager = NavigationManager.new()

var ground_layer: TileMapLayer = null
var entity_root: Node2D = null
var nav_region: NavigationRegion2D = null
var debug_overlay: Node2D = null
var player: PlayerController = null

var _chunk_nodes: Dictionary = {}       # Vector2i -> Node2D
var _fade_buildings: Array[Dictionary] = []
var _debug_flags: Dictionary = {
	"enabled": false,
	"chunks": true,
	"collisions": false,
	"nav": false,
	"spawns": true,
	"portals": true,
	"triggers": true,
}


func _ready() -> void:
	_setup_layers()


func _setup_layers() -> void:
	if nav_region == null:
		nav_region = NavigationRegion2D.new()
		nav_region.name = "NavigationRegion2D"
		add_child(nav_region)

	if ground_layer == null:
		ground_layer = TileMapLayer.new()
		ground_layer.name = "GroundTileMapLayer"
		ground_layer.tile_set = _build_isometric_tileset()
		add_child(ground_layer)

	if entity_root == null:
		entity_root = Node2D.new()
		entity_root.name = "YSortEntities"
		entity_root.y_sort_enabled = true
		add_child(entity_root)

	if debug_overlay == null:
		debug_overlay = _DebugGizmoNode.new(self)
		debug_overlay.name = "DebugGizmos"
		debug_overlay.z_index = 100
		add_child(debug_overlay)


func _build_isometric_tileset() -> TileSet:
	var ts: TileSet = TileSet.new()
	ts.tile_shape = TileSet.TILE_SHAPE_ISOMETRIC
	ts.tile_layout = TileSet.TILE_LAYOUT_DIAMOND_DOWN
	ts.tile_size = Vector2i(128, 64)

	var atlas_tex: Texture2D = MapLoader.get_texture_safe("res://assets/tilesets/shenhun_iso_tileset.png")
	if atlas_tex != null:
		var source: TileSetAtlasSource = TileSetAtlasSource.new()
		source.texture = atlas_tex
		source.texture_region_size = Vector2i(128, 80)
		for key in TILE_NAME_TO_ATLAS.keys():
			var coords: Vector2i = TILE_NAME_TO_ATLAS[key] as Vector2i
			source.create_tile(coords)
			var td: TileData = source.get_tile_data(coords, 0)
			if td != null:
				td.texture_origin = Vector2i(0, -8)
		ts.add_source(source, 0)
	return ts


func load_map(data: Dictionary, p_player: PlayerController, spawn_grid: Vector2) -> void:
	_setup_layers()
	chunk_manager.clear_all()
	_clear_chunk_nodes()
	_fade_buildings.clear()
	ground_layer.clear()

	map_data = data
	var gd: Dictionary = map_data.get("game_design", {})
	var sz: Array = gd.get("map_size", [256, 256])
	var tsz: Array = gd.get("tile_size", [128, 64])
	map_size = Vector2i(int(sz[0]), int(sz[1]))
	tile_size = Vector2(float(tsz[0]), float(tsz[1]))

	# Register portals & build walkability
	PortalManager.register_portals(map_data.get("portals", []))
	nav_manager.build_from_map(map_data)
	nav_manager.apply_to_navigation_region(nav_region, tile_size)

	# Attach player into Y-sorted layer
	player = p_player
	if player != null:
		if player.get_parent() != entity_root:
			if player.get_parent() != null:
				player.get_parent().remove_child(player)
			entity_root.add_child(player)
		player.nav_manager = nav_manager
		player.set_grid_position(spawn_grid, tile_size)

	# Spawn map-level interactive portals & quest triggers (lightweight Area2Ds)
	_spawn_persistent_map_triggers()

	# Configure chunk streaming
	var cfg: Dictionary = map_data.get("chunk_config", {})
	chunk_manager.configure(
		cfg,
		map_size,
		Callable(self, "_on_chunk_load"),
		Callable(self, "_on_chunk_unload")
	)
	chunk_manager.update_player_grid(spawn_grid)
	if debug_overlay != null:
		debug_overlay.queue_redraw()


func _clear_chunk_nodes() -> void:
	for key in _chunk_nodes.keys():
		var n: Node2D = _chunk_nodes[key] as Node2D
		if is_instance_valid(n):
			n.queue_free()
	_chunk_nodes.clear()
	# Remove previous persistent trigger containers
	for child in entity_root.get_children():
		if child != player and child.name.begins_with("Persistent"):
			child.queue_free()


func _spawn_persistent_map_triggers() -> void:
	var holder: Node2D = Node2D.new()
	holder.name = "PersistentTriggers"
	entity_root.add_child(holder)

	for p in map_data.get("portals", []):
		if not (p is Dictionary):
			continue
		var gx: float = float(p.get("x", 0))
		var gy: float = float(p.get("y", 0))
		var area: Interactable = Interactable.new()
		area.interact_id = str(p.get("id", ""))
		area.display_name = str(p.get("label", "传送点"))
		area.kind = "portal"
		area.payload = p
		area.position = IsoMath.grid_to_world(Vector2(gx, gy), tile_size)
		var col: CollisionShape2D = CollisionShape2D.new()
		var shape: CircleShape2D = CircleShape2D.new()
		shape.radius = 68.0
		col.shape = shape
		area.add_child(col)
		var glow: Sprite2D = Sprite2D.new()
		glow.texture = MapLoader.get_texture_safe("res://assets/effects/qi_glow.png")
		glow.modulate = Color(0.55, 0.92, 0.86, 0.72)
		area.add_child(glow)
		holder.add_child(area)

	for qt in map_data.get("quest_triggers", []):
		if not (qt is Dictionary):
			continue
		var area: Interactable = Interactable.new()
		area.interact_id = str(qt.get("id", ""))
		area.display_name = str(qt.get("label", "剧情节点"))
		area.kind = "quest_trigger"
		area.payload = qt
		area.position = IsoMath.grid_to_world(Vector2(float(qt.get("x", 0)), float(qt.get("y", 0))), tile_size)
		var col: CollisionShape2D = CollisionShape2D.new()
		var shape: CircleShape2D = CircleShape2D.new()
		shape.radius = float(qt.get("radius", 2)) * 36.0
		col.shape = shape
		area.add_child(col)
		var glow: Sprite2D = Sprite2D.new()
		glow.texture = MapLoader.get_texture_safe("res://assets/effects/qi_glow.png")
		glow.modulate = Color(0.98, 0.82, 0.36, 0.65)
		area.add_child(glow)
		holder.add_child(area)


func _process(delta: float) -> void:
	if player != null and not map_data.is_empty():
		chunk_manager.update_player_grid(player.current_grid)
		chunk_manager.tick(delta)
		_update_roof_fade()
		if bool(_debug_flags["enabled"]) and debug_overlay != null:
			debug_overlay.queue_redraw()


func _update_roof_fade() -> void:
	if player == null:
		return
	var alive: Array[Dictionary] = []
	for item in _fade_buildings:
		var spr: Sprite2D = item["sprite"] as Sprite2D
		if not is_instance_valid(spr):
			continue
		alive.append(item)
		var rect: Rect2i = item["rect"] as Rect2i
		var px: float = player.current_grid.x
		var py: float = player.current_grid.y
		var behind: bool = (
			px >= rect.position.x - 1.5 and px <= rect.end.x + 1.5
			and py >= rect.position.y - 3.5 and py <= rect.position.y + 1.0
		)
		var target_alpha: float = 0.42 if behind else 1.0
		spr.modulate.a = lerpf(spr.modulate.a, target_alpha, 0.2)
	_fade_buildings = alive


func _chunk_bounds(chunk: Vector2i) -> Rect2i:
	if not chunk_manager.enabled:
		return Rect2i(0, 0, map_size.x, map_size.y)
	var cs: int = chunk_manager.chunk_size
	var x0: int = chunk.x * cs
	var y0: int = chunk.y * cs
	return Rect2i(x0, y0, min(cs, map_size.x - x0), min(cs, map_size.y - y0))


func _resolve_tile_name(x: int, y: int) -> String:
	var terrain: Dictionary = map_data.get("terrain", {})
	var chosen: String = str(terrain.get("base_tile", "grass"))
	for r in terrain.get("rects", []):
		if r is Dictionary:
			var rx: int = int(r.get("x", 0))
			var ry: int = int(r.get("y", 0))
			if x >= rx and x < rx + int(r.get("w", 0)) and y >= ry and y < ry + int(r.get("h", 0)):
				chosen = str(r.get("tile", chosen))
	for p in terrain.get("paths", []):
		if p is Dictionary:
			var px: int = int(p.get("x", 0))
			var py: int = int(p.get("y", 0))
			if x >= px and x < px + int(p.get("w", 0)) and y >= py and y < py + int(p.get("h", 0)):
				chosen = str(p.get("tile", chosen))
	return chosen


func _on_chunk_load(chunk: Vector2i) -> void:
	if _chunk_nodes.has(chunk):
		return  # Guard against duplicate instantiation
	var bounds: Rect2i = _chunk_bounds(chunk)
	# Paint ground tiles into TileMapLayer
	for y in range(bounds.position.y, bounds.end.y):
		for x in range(bounds.position.x, bounds.end.x):
			var tile_name: String = _resolve_tile_name(x, y)
			var atlas: Vector2i = TILE_NAME_TO_ATLAS.get(tile_name, Vector2i(0, 0)) as Vector2i
			ground_layer.set_cell(Vector2i(x, y), 0, atlas)

	var cnode: Node2D = Node2D.new()
	cnode.name = "Chunk_%d_%d" % [chunk.x, chunk.y]
	cnode.y_sort_enabled = true
	entity_root.add_child(cnode)
	_chunk_nodes[chunk] = cnode

	var terrain: Dictionary = map_data.get("terrain", {})
	# Wall loop sprites inside chunk
	for wl in terrain.get("wall_loops", []):
		if not (wl is Dictionary):
			continue
		var wx: int = int(wl.get("x", 0))
		var wy: int = int(wl.get("y", 0))
		var ww: int = int(wl.get("w", 0))
		var wh: int = int(wl.get("h", 0))
		var gates: Array = wl.get("gates", [])
		var spr_key: String = str(wl.get("sprite", "city_wall"))
		for x in range(max(bounds.position.x, wx), min(bounds.end.x, wx + ww + 1)):
			for ty in [wy, wy + wh]:
				if ty >= bounds.position.y and ty < bounds.end.y and not nav_manager.is_gate_cell(x, ty, gates):
					_add_prop_sprite(cnode, spr_key, Vector2(float(x), float(ty)), "buildings", Vector2(0.0, -24.0))
		for y in range(max(bounds.position.y, wy + 1), min(bounds.end.y, wy + wh)):
			for tx in [wx, wx + ww]:
				if tx >= bounds.position.x and tx < bounds.end.x and not nav_manager.is_gate_cell(tx, y, gates):
					_add_prop_sprite(cnode, spr_key, Vector2(float(tx), float(y)), "buildings", Vector2(0.0, -24.0))

	# Buildings anchored in chunk
	for b in map_data.get("buildings", []):
		if not (b is Dictionary):
			continue
		var bx: int = int(b.get("x", 0))
		var by: int = int(b.get("y", 0))
		if not bounds.has_point(Vector2i(bx, by)):
			continue
		var bw: float = float(b.get("w", 1))
		var bh: float = float(b.get("h", 1))
		var spr: Sprite2D = _add_prop_sprite(
			cnode,
			str(b.get("sprite", "common_house")),
			Vector2(float(bx) + bw * 0.5, float(by) + bh * 0.5),
			"buildings",
			Vector2(0.0, -56.0)
		)
		var lbl: Label = Label.new()
		lbl.text = str(b.get("name", ""))
		lbl.position = Vector2(-64.0, -142.0)
		lbl.custom_minimum_size = Vector2(128.0, 20.0)
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.add_theme_font_size_override("font_size", 12)
		lbl.add_theme_color_override("font_color", Color(0.98, 0.94, 0.80) if bool(b.get("canon_verified", false)) else Color(0.8, 0.8, 0.78))
		lbl.add_theme_color_override("font_outline_color", Color(0.07, 0.05, 0.04, 0.9))
		lbl.add_theme_constant_override("outline_size", 4)
		spr.add_child(lbl)
		if bool(b.get("has_fade_roof", false)):
			_fade_buildings.append({"sprite": spr, "rect": Rect2i(bx, by, int(bw), int(bh))})

	# Trees & rocks inside chunk
	for t in terrain.get("trees", []):
		if t is Dictionary and bounds.has_point(Vector2i(int(t.get("x", 0)), int(t.get("y", 0)))):
			_add_prop_sprite(cnode, str(t.get("sprite", "pine_tree")), Vector2(float(t["x"]), float(t["y"])), "vegetation", Vector2(0.0, -48.0))
	for rk in terrain.get("rocks", []):
		if rk is Dictionary and bounds.has_point(Vector2i(int(rk.get("x", 0)), int(rk.get("y", 0)))):
			_add_prop_sprite(cnode, str(rk.get("sprite", "rock")), Vector2(float(rk["x"]), float(rk["y"])), "vegetation", Vector2(0.0, -18.0))

	# Resources inside chunk (skip already collected via WorldState)
	var mid: String = str(map_data.get("id", ""))
	for res in map_data.get("resources", []):
		if not (res is Dictionary):
			continue
		var rid: String = str(res.get("id", ""))
		if WorldState.is_resource_collected(mid, rid):
			continue
		var rx: int = int(res.get("x", 0))
		var ry: int = int(res.get("y", 0))
		if not bounds.has_point(Vector2i(rx, ry)):
			continue
		var area: Interactable = Interactable.new()
		area.interact_id = rid
		area.display_name = str(res.get("name", "资源点"))
		area.kind = "resource"
		area.payload = res
		area.position = IsoMath.grid_to_world(Vector2(float(rx), float(ry)), tile_size)
		var col: CollisionShape2D = CollisionShape2D.new()
		var shape: CircleShape2D = CircleShape2D.new()
		shape.radius = 52.0
		col.shape = shape
		area.add_child(col)
		var glow: Sprite2D = Sprite2D.new()
		glow.texture = MapLoader.get_texture_safe("res://assets/effects/qi_glow.png")
		glow.modulate = Color(0.75, 0.95, 0.65, 0.78)
		area.add_child(glow)
		cnode.add_child(area)

	# NPCs inside chunk
	for sp in map_data.get("npc_spawns", []):
		if not (sp is Dictionary):
			continue
		var nx: int = int(sp.get("x", 0))
		var ny: int = int(sp.get("y", 0))
		if not bounds.has_point(Vector2i(nx, ny)):
			continue
		var npc_info: Dictionary = MapLoader.get_npc_info(str(sp.get("npc_id", "")))
		if npc_info.is_empty():
			npc_info = {"id": str(sp.get("npc_id", "npc")), "name": "无名", "dialogue": []}
		var npc: NpcController = NpcController.new()
		npc.setup(npc_info, Vector2(float(nx), float(ny)), tile_size)
		cnode.add_child(npc)


func _on_chunk_unload(chunk: Vector2i) -> void:
	var bounds: Rect2i = _chunk_bounds(chunk)
	for y in range(bounds.position.y, bounds.end.y):
		for x in range(bounds.position.x, bounds.end.x):
			ground_layer.erase_cell(Vector2i(x, y))
	if _chunk_nodes.has(chunk):
		var n: Node2D = _chunk_nodes[chunk] as Node2D
		if is_instance_valid(n):
			n.queue_free()
		_chunk_nodes.erase(chunk)


func _add_prop_sprite(parent: Node2D, sprite_name: String, grid_pos: Vector2, folder: String, offset: Vector2) -> Sprite2D:
	var spr: Sprite2D = Sprite2D.new()
	spr.texture = MapLoader.get_texture_safe("res://assets/%s/%s.png" % [folder, sprite_name])
	spr.position = IsoMath.grid_to_world(grid_pos, tile_size)
	spr.offset = offset
	parent.add_child(spr)
	return spr


func set_debug_flags(flags: Dictionary) -> void:
	for k in flags.keys():
		_debug_flags[k] = flags[k]
	if debug_overlay != null:
		debug_overlay.queue_redraw()


func get_debug_stats() -> Dictionary:
	return {
		"map_id": str(map_data.get("id", "")),
		"map_name": str(map_data.get("name", "")),
		"source_chapters": map_data.get("source_chapters", []),
		"chunk_current": chunk_manager.current_chunk,
		"chunks_loaded": chunk_manager.loaded_chunks.size(),
		"chunks_total": chunk_manager.total_chunks(),
		"chunk_load_events": chunk_manager.load_events,
		"chunk_unload_events": chunk_manager.unload_events,
		"active_chunk_nodes": _chunk_nodes.size(),
		"fps": Engine.get_frames_per_second(),
		"mem_mb": snappedf(float(OS.get_static_memory_usage()) / (1024.0 * 1024.0), 0.1),
	}


class _DebugGizmoNode extends Node2D:
	var host: MapHost

	func _init(p_host: MapHost) -> void:
		host = p_host

	func _draw() -> void:
		if not bool(host._debug_flags.get("enabled", false)):
			return
		var tsz: Vector2 = host.tile_size
		# Draw loaded chunk outlines
		if bool(host._debug_flags.get("chunks", true)):
			for key in host.chunk_manager.loaded_chunks.keys():
				var c: Vector2i = key as Vector2i
				var b: Rect2i = host._chunk_bounds(c)
				var pts: PackedVector2Array = PackedVector2Array([
					IsoMath.grid_to_world(Vector2(b.position.x, b.position.y), tsz),
					IsoMath.grid_to_world(Vector2(b.end.x, b.position.y), tsz),
					IsoMath.grid_to_world(Vector2(b.end.x, b.end.y), tsz),
					IsoMath.grid_to_world(Vector2(b.position.x, b.end.y), tsz),
					IsoMath.grid_to_world(Vector2(b.position.x, b.position.y), tsz),
				])
				draw_polyline(pts, Color(0.25, 0.85, 0.55, 0.65), 2.0)

		# Draw navigation map perimeter
		if bool(host._debug_flags.get("nav", false)):
			var w: float = float(host.map_size.x)
			var h: float = float(host.map_size.y)
			draw_polyline(PackedVector2Array([
				IsoMath.grid_to_world(Vector2(1, 1), tsz),
				IsoMath.grid_to_world(Vector2(w - 1, 1), tsz),
				IsoMath.grid_to_world(Vector2(w - 1, h - 1), tsz),
				IsoMath.grid_to_world(Vector2(1, h - 1), tsz),
				IsoMath.grid_to_world(Vector2(1, 1), tsz),
			]), Color(0.35, 0.72, 0.98, 0.85), 3.0)

		# Draw solid collision cells near player
		if bool(host._debug_flags.get("collisions", false)) and host.player != null:
			var pg: Vector2i = Vector2i(floori(host.player.current_grid.x), floori(host.player.current_grid.y))
			for y in range(pg.y - 16, pg.y + 17):
				for x in range(pg.x - 16, pg.x + 17):
					if host.nav_manager.is_blocked(Vector2i(x, y)):
						var p: Vector2 = IsoMath.grid_to_world(Vector2(x, y), tsz)
						draw_circle(p, 10.0, Color(0.95, 0.25, 0.22, 0.45))

		# Draw portals, spawns, quest triggers
		if bool(host._debug_flags.get("portals", true)):
			for p in host.map_data.get("portals", []):
				if p is Dictionary:
					draw_circle(IsoMath.grid_to_world(Vector2(float(p["x"]), float(p["y"])), tsz), 22.0, Color(0.25, 0.92, 0.88, 0.55))
		if bool(host._debug_flags.get("spawns", true)):
			for s in host.map_data.get("npc_spawns", []):
				if s is Dictionary:
					draw_circle(IsoMath.grid_to_world(Vector2(float(s["x"]), float(s["y"])), tsz), 14.0, Color(0.96, 0.72, 0.28, 0.7))
		if bool(host._debug_flags.get("triggers", true)):
			for qt in host.map_data.get("quest_triggers", []):
				if qt is Dictionary:
					draw_circle(IsoMath.grid_to_world(Vector2(float(qt["x"]), float(qt["y"])), tsz), 30.0, Color(0.96, 0.88, 0.24, 0.32))
