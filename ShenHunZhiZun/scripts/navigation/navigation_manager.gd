class_name NavigationManager
extends RefCounted
## Builds grid walkability (AStarGrid2D) for NPC pathfinding & reachability checks,
## and syncs boundary polygons with Godot NavigationRegion2D.

var astar: AStarGrid2D = AStarGrid2D.new()
var map_size: Vector2i = Vector2i(256, 256)
var blocked_cells: Dictionary = {}  # Vector2i -> true


func build_from_map(map_data: Dictionary) -> void:
	var gd: Dictionary = map_data.get("game_design", {})
	var sz: Array = gd.get("map_size", [256, 256])
	map_size = Vector2i(int(sz[0]), int(sz[1]))
	blocked_cells.clear()

	astar = AStarGrid2D.new()
	astar.region = Rect2i(0, 0, map_size.x, map_size.y)
	astar.cell_size = Vector2(1.0, 1.0)
	astar.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	astar.update()

	# Mark outer 1-tile boundary as solid
	for x in range(map_size.x):
		_block(x, 0)
		_block(x, map_size.y - 1)
	for y in range(map_size.y):
		_block(0, y)
		_block(map_size.x - 1, y)

	var terrain: Dictionary = map_data.get("terrain", {})
	# Wall loops with gate openings
	for wl in terrain.get("wall_loops", []):
		if not (wl is Dictionary):
			continue
		var wx: int = int(wl.get("x", 0))
		var wy: int = int(wl.get("y", 0))
		var ww: int = int(wl.get("w", 0))
		var wh: int = int(wl.get("h", 0))
		var gates: Array = wl.get("gates", [])
		for x in range(wx, wx + ww + 1):
			if not _is_gate_cell(x, wy, gates):
				_block(x, wy)
			if not _is_gate_cell(x, wy + wh, gates):
				_block(x, wy + wh)
		for y in range(wy, wy + wh + 1):
			if not _is_gate_cell(wx, y, gates):
				_block(wx, y)
			if not _is_gate_cell(wx + ww, y, gates):
				_block(wx + ww, y)

	# Solid buildings
	for b in map_data.get("buildings", []):
		if b is Dictionary and bool(b.get("blocks_movement", true)):
			var bx: int = int(b.get("x", 0))
			var by: int = int(b.get("y", 0))
			var bw: int = int(b.get("w", 1))
			var bh: int = int(b.get("h", 1))
			for dy in range(bh):
				for dx in range(bw):
					_block(bx + dx, by + dy)


func _block(x: int, y: int) -> void:
	if x < 0 or y < 0 or x >= map_size.x or y >= map_size.y:
		return
	var c: Vector2i = Vector2i(x, y)
	blocked_cells[c] = true
	astar.set_point_solid(c, true)


func _is_gate_cell(x: int, y: int, gates: Array) -> bool:
	return is_gate_cell(x, y, gates)


func is_gate_cell(x: int, y: int, gates: Array) -> bool:
	for g in gates:
		if not (g is Dictionary):
			continue
		var gx: int = int(g.get("x", -1))
		var gy: int = int(g.get("y", -1))
		var gw: int = int(g.get("width", 2))
		var side: String = str(g.get("side", ""))
		if side in ["north", "south"]:
			if y == gy and absi(x - gx) <= gw:
				return true
		else:
			if x == gx and absi(y - gy) <= gw:
				return true
	return false


func is_blocked(cell: Vector2i) -> bool:
	if cell.x < 0 or cell.y < 0 or cell.x >= map_size.x or cell.y >= map_size.y:
		return true
	return blocked_cells.has(cell)


func find_path(from_cell: Vector2i, to_cell: Vector2i) -> Array[Vector2i]:
	if not astar.is_in_boundsv(from_cell) or not astar.is_in_boundsv(to_cell):
		return []
	if astar.is_point_solid(to_cell):
		return []
	return astar.get_id_path(from_cell, to_cell)


func apply_to_navigation_region(region: NavigationRegion2D, tile_size: Vector2) -> void:
	if region == null:
		return
	var nav_poly: NavigationPolygon = NavigationPolygon.new()
	var top: Vector2 = IsoMath.grid_to_world(Vector2(1.0, 1.0), tile_size)
	var right: Vector2 = IsoMath.grid_to_world(Vector2(float(map_size.x - 1), 1.0), tile_size)
	var bottom: Vector2 = IsoMath.grid_to_world(Vector2(float(map_size.x - 1), float(map_size.y - 1)), tile_size)
	var left: Vector2 = IsoMath.grid_to_world(Vector2(1.0, float(map_size.y - 1)), tile_size)
	nav_poly.vertices = PackedVector2Array([top, right, bottom, left])
	nav_poly.add_polygon(PackedInt32Array([0, 1, 2, 3]))
	region.navigation_polygon = nav_poly
