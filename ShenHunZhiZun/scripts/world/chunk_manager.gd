class_name ChunkManager
extends RefCounted
## Configurable chunk streaming manager with preload ring, unload hysteresis,
## and delayed unload to prevent thrashing at chunk boundaries.

var map_size: Vector2i = Vector2i(256, 256)
var chunk_size: int = 32
var load_radius: int = 2
var unload_hysteresis: int = 1
var unload_delay_sec: float = 3.0
var enabled: bool = true

var current_chunk: Vector2i = Vector2i(-999, -999)
var loaded_chunks: Dictionary = {}          # Vector2i -> true
var pending_unload: Dictionary = {}         # Vector2i -> remaining_sec (float)
var load_events: int = 0
var unload_events: int = 0

var _on_load: Callable
var _on_unload: Callable


func configure(cfg: Dictionary, p_map_size: Vector2i, on_load: Callable, on_unload: Callable) -> void:
	map_size = p_map_size
	enabled = bool(cfg.get("enabled", true))
	chunk_size = max(8, int(cfg.get("chunk_size", 32)))
	load_radius = max(0, int(cfg.get("load_radius", 2)))
	unload_hysteresis = max(0, int(cfg.get("unload_hysteresis", 1)))
	unload_delay_sec = max(0.0, float(cfg.get("unload_delay_sec", 3.0)))
	_on_load = on_load
	_on_unload = on_unload
	current_chunk = Vector2i(-999, -999)
	loaded_chunks.clear()
	pending_unload.clear()
	load_events = 0
	unload_events = 0


func max_chunk_coord() -> Vector2i:
	return Vector2i(
		max(0, ceili(float(map_size.x) / float(chunk_size)) - 1),
		max(0, ceili(float(map_size.y) / float(chunk_size)) - 1)
	)


func total_chunks() -> int:
	var mc: Vector2i = max_chunk_coord()
	return (mc.x + 1) * (mc.y + 1)


func update_player_grid(player_grid: Vector2) -> void:
	if not enabled:
		# Load entire small interior map once without duplicate instantiation.
		if not loaded_chunks.has(Vector2i.ZERO):
			loaded_chunks[Vector2i.ZERO] = true
			load_events += 1
			if _on_load.is_valid():
				_on_load.call(Vector2i.ZERO)
		current_chunk = Vector2i.ZERO
		return

	var new_chunk: Vector2i = IsoMath.grid_to_chunk(Vector2i(floori(player_grid.x), floori(player_grid.y)), chunk_size)
	var mc: Vector2i = max_chunk_coord()
	new_chunk.x = clampi(new_chunk.x, 0, mc.x)
	new_chunk.y = clampi(new_chunk.y, 0, mc.y)
	current_chunk = new_chunk

	var keep_radius: int = load_radius + unload_hysteresis

	# Load missing chunks inside load_radius; cancel pending unload inside keep_radius.
	for cy in range(max(0, current_chunk.y - load_radius), min(mc.y, current_chunk.y + load_radius) + 1):
		for cx in range(max(0, current_chunk.x - load_radius), min(mc.x, current_chunk.x + load_radius) + 1):
			var c: Vector2i = Vector2i(cx, cy)
			if pending_unload.has(c):
				pending_unload.erase(c)
			if not loaded_chunks.has(c):
				loaded_chunks[c] = true
				load_events += 1
				if _on_load.is_valid():
					_on_load.call(c)

	# Also cancel unload for chunks safely inside hysteresis band.
	for key in loaded_chunks.keys():
		var c: Vector2i = key as Vector2i
		var dist: int = max(absi(c.x - current_chunk.x), absi(c.y - current_chunk.y))
		if dist <= keep_radius:
			if pending_unload.has(c):
				pending_unload.erase(c)
		elif not pending_unload.has(c):
			pending_unload[c] = unload_delay_sec


func tick(delta: float) -> void:
	if not enabled or pending_unload.is_empty():
		return
	var to_unload: Array[Vector2i] = []
	for key in pending_unload.keys():
		var c: Vector2i = key as Vector2i
		var rem: float = float(pending_unload[c]) - delta
		if rem <= 0.0:
			to_unload.append(c)
		else:
			pending_unload[c] = rem
	for c in to_unload:
		pending_unload.erase(c)
		if loaded_chunks.has(c):
			loaded_chunks.erase(c)
			unload_events += 1
			if _on_unload.is_valid():
				_on_unload.call(c)


func clear_all() -> void:
	for key in loaded_chunks.keys():
		var c: Vector2i = key as Vector2i
		if _on_unload.is_valid():
			_on_unload.call(c)
	loaded_chunks.clear()
	pending_unload.clear()
