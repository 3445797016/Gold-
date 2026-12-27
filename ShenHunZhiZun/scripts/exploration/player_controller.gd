class_name PlayerController
extends CharacterBody2D
## 8-direction normalized isometric player movement, interaction (E), roof-fade tracking,
## and Camera2D zoom control. Ensures diagonal speed does NOT exceed cardinal speed.

signal interacted_message(text: String)
signal prompt_changed(text: String)
signal moved_grid(grid_pos: Vector2)

@export var move_speed: float = 290.0
var tile_size: Vector2 = IsoMath.DEFAULT_TILE_SIZE
var current_grid: Vector2 = Vector2.ZERO
var nav_manager: NavigationManager = null

var interact_area: Area2D = null
var _nearby_interactables: Array[Interactable] = []
var _last_prompt: String = ""


func _ready() -> void:
	_ensure_input_actions()
	interact_area = get_node_or_null("InteractArea") as Area2D
	if interact_area != null:
		interact_area.area_entered.connect(_on_area_entered)
		interact_area.area_exited.connect(_on_area_exited)


static func _ensure_input_actions() -> void:
	var bindings: Dictionary = {
		"move_up": [KEY_W, KEY_UP],
		"move_down": [KEY_S, KEY_DOWN],
		"move_left": [KEY_A, KEY_LEFT],
		"move_right": [KEY_D, KEY_RIGHT],
		"interact": [KEY_E],
		"toggle_map": [KEY_M],
		"toggle_debug": [KEY_G, KEY_F3],
		"save_game": [KEY_F5],
		"load_game": [KEY_F9],
	}
	for action in bindings.keys():
		if not InputMap.has_action(action):
			InputMap.add_action(action)
		if InputMap.action_get_events(action).is_empty():
			for kc in bindings[action]:
				var ev: InputEventKey = InputEventKey.new()
				ev.physical_keycode = kc
				InputMap.action_add_event(action, ev)


func set_grid_position(grid_pos: Vector2, p_tile_size: Vector2) -> void:
	tile_size = p_tile_size
	current_grid = grid_pos
	position = IsoMath.grid_to_world(grid_pos, tile_size)
	WorldState.player_grid = current_grid


func compute_normalized_velocity(input_vec: Vector2) -> Vector2:
	if input_vec.length_squared() <= 0.0001:
		return Vector2.ZERO
	return input_vec.normalized() * move_speed


func _physics_process(_delta: float) -> void:
	var input_vec: Vector2 = Input.get_vector("move_left", "move_right", "move_up", "move_down")
	velocity = compute_normalized_velocity(input_vec)
	# Isometric screen-space vertical scale matches 2:1 ratio cleanly.
	velocity.y *= 0.65

	if velocity.length_squared() > 0.1:
		var dt: float = get_physics_process_delta_time()
		var full_grid: Vector2i = IsoMath.world_to_grid_i(position + velocity * dt, tile_size)
		if nav_manager != null and nav_manager.is_blocked(full_grid):
			var try_x: Vector2 = Vector2(velocity.x, 0.0)
			var try_y: Vector2 = Vector2(0.0, velocity.y)
			if not nav_manager.is_blocked(IsoMath.world_to_grid_i(position + try_x * dt, tile_size)):
				velocity = try_x
			elif not nav_manager.is_blocked(IsoMath.world_to_grid_i(position + try_y * dt, tile_size)):
				velocity = try_y
			else:
				velocity = Vector2.ZERO
		if velocity.length_squared() > 0.1:
			move_and_slide()
			current_grid = IsoMath.world_to_grid(position, tile_size)
			WorldState.player_grid = current_grid
			_update_facing(input_vec)
			moved_grid.emit(current_grid)

	_refresh_prompt()


func _update_facing(input_vec: Vector2) -> void:
	if absf(input_vec.x) > absf(input_vec.y):
		WorldState.player_facing = "east" if input_vec.x > 0.0 else "west"
	else:
		WorldState.player_facing = "south" if input_vec.y > 0.0 else "north"


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("interact"):
		var target: Interactable = _get_nearest_interactable()
		if target != null:
			var msg: String = target.trigger()
			interacted_message.emit(msg)
	elif event is InputEventMouseButton and event.pressed:
		var mb: InputEventMouseButton = event as InputEventMouseButton
		var cam: CameraRig = get_node_or_null("Camera2D") as CameraRig
		if cam != null:
			if mb.button_index == MOUSE_BUTTON_WHEEL_UP:
				cam.zoom_by(1.0)
			elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
				cam.zoom_by(-1.0)


func _on_area_entered(area: Area2D) -> void:
	if area is Interactable and not _nearby_interactables.has(area):
		_nearby_interactables.append(area as Interactable)


func _on_area_exited(area: Area2D) -> void:
	if area is Interactable:
		_nearby_interactables.erase(area as Interactable)


func _get_nearest_interactable() -> Interactable:
	var best: Interactable = null
	var best_d: float = INF
	for item in _nearby_interactables:
		if not is_instance_valid(item):
			continue
		var d: float = position.distance_squared_to(item.global_position)
		if d < best_d:
			best_d = d
			best = item
	return best


func _refresh_prompt() -> void:
	var target: Interactable = _get_nearest_interactable()
	var p: String = target.get_prompt() if target != null else ""
	if p != _last_prompt:
		_last_prompt = p
		prompt_changed.emit(p)
