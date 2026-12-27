class_name IsoMath
extends RefCounted
## Exact 2:1 isometric coordinate projection utilities (configurable tile size).

const DEFAULT_TILE_SIZE: Vector2 = Vector2(128.0, 64.0)


static func grid_to_world(grid: Vector2, tile_size: Vector2 = DEFAULT_TILE_SIZE, elevation: float = 0.0) -> Vector2:
	var half_w: float = tile_size.x * 0.5
	var half_h: float = tile_size.y * 0.5
	var wx: float = (grid.x - grid.y) * half_w
	var wy: float = (grid.x + grid.y) * half_h - elevation * (half_h * 0.65)
	return Vector2(wx, wy)


static func world_to_grid(world: Vector2, tile_size: Vector2 = DEFAULT_TILE_SIZE) -> Vector2:
	var half_w: float = tile_size.x * 0.5
	var half_h: float = tile_size.y * 0.5
	if half_w <= 0.0 or half_h <= 0.0:
		return Vector2.ZERO
	var gx: float = (world.x / half_w + world.y / half_h) * 0.5
	var gy: float = (world.y / half_h - world.x / half_w) * 0.5
	return Vector2(gx, gy)


static func world_to_grid_i(world: Vector2, tile_size: Vector2 = DEFAULT_TILE_SIZE) -> Vector2i:
	var g: Vector2 = world_to_grid(world, tile_size)
	return Vector2i(floori(g.x), floori(g.y))


static func grid_to_chunk(grid: Vector2i, chunk_size: int) -> Vector2i:
	if chunk_size <= 0:
		return Vector2i.ZERO
	return Vector2i(floori(float(grid.x) / float(chunk_size)), floori(float(grid.y) / float(chunk_size)))
