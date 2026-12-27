class_name Player3D
extends CharacterBody3D
## Player controller for 2.5D orthographic 3D exploration.
## Movement aligns strictly to the 45-degree isometric camera basis,
## with procedural breathing/walk/sprint sway animations and smooth facing.

signal interacted_text(msg: String)
signal zone_changed(zone_name: String)

@export var walk_speed: float = 5.6
@export var run_speed: float = 9.2
@export var accel: float = 16.0
@export var cam_yaw_deg: float = 45.0
@export var cam_pitch_deg: float = -40.0
@export var ortho_size: float = 18.0
@export var min_ortho_size: float = 10.5
@export var max_ortho_size: float = 29.0

var model_root: Node3D = null
var cam_pivot: Node3D = null
var camera: Camera3D = null
var _anim_t: float = 0.0
var _base_model_y: float = 0.0
var _current_interact_hint: String = ""
var _gravity: float = 24.0


func _ready() -> void:
	_ensure_input_actions()
	model_root = get_node_or_null("ModelRoot") as Node3D
	cam_pivot = get_node_or_null("CamPivot") as Node3D
	camera = get_node_or_null("CamPivot/Camera3D") as Camera3D
	if model_root != null:
		_base_model_y = model_root.position.y
	_apply_camera_rig()


static func _ensure_input_actions() -> void:
	var bindings: Dictionary = {
		"move_forward": [KEY_W, KEY_UP],
		"move_back": [KEY_S, KEY_DOWN],
		"move_left": [KEY_A, KEY_LEFT],
		"move_right": [KEY_D, KEY_RIGHT],
		"sprint": [KEY_SHIFT],
		"interact": [KEY_E],
		"toggle_map": [KEY_M],
		"toggle_dev": [KEY_F12],
		"toggle_night": [KEY_N],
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


func _apply_camera_rig() -> void:
	if cam_pivot == null or camera == null:
		return
	cam_pivot.rotation_degrees = Vector3(cam_pitch_deg, cam_yaw_deg, 0.0)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = ortho_size
	camera.near = 0.5
	camera.far = 220.0
	camera.position = Vector3(0.0, 0.0, 56.0)


func set_camera_zoom(new_size: float) -> void:
	ortho_size = clampf(new_size, min_ortho_size, max_ortho_size)
	if camera != null:
		camera.size = ortho_size


func get_interact_hint() -> String:
	return _current_interact_hint


func set_interact_hint(hint: String) -> void:
	_current_interact_hint = hint


func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y -= _gravity * delta
	else:
		velocity.y = -0.2

	var inp: Vector2 = Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var desired: Vector3 = Vector3.ZERO
	if inp.length_squared() > 0.001:
		var yaw_rad: float = deg_to_rad(cam_yaw_deg)
		var right_vec: Vector3 = Vector3(cos(yaw_rad), 0.0, -sin(yaw_rad))
		var fwd_vec: Vector3 = Vector3(-sin(yaw_rad), 0.0, -cos(yaw_rad))
		desired = (right_vec * inp.x - fwd_vec * inp.y).normalized()

	var speed: float = run_speed if Input.is_action_pressed("sprint") else walk_speed
	var target_vx: float = desired.x * speed
	var target_vz: float = desired.z * speed
	velocity.x = lerpf(velocity.x, target_vx, clampf(accel * delta, 0.0, 1.0))
	velocity.z = lerpf(velocity.z, target_vz, clampf(accel * delta, 0.0, 1.0))
	move_and_slide()

	# Smoothly rotate character toward movement direction + procedural animations
	if model_root != null:
		var hspeed: float = Vector2(velocity.x, velocity.z).length()
		if hspeed > 0.35:
			var target_angle: float = atan2(velocity.x, velocity.z)
			model_root.rotation.y = lerp_angle(model_root.rotation.y, target_angle, clampf(12.0 * delta, 0.0, 1.0))
			var freq: float = 12.5 if Input.is_action_pressed("sprint") else 8.8
			_anim_t += delta * freq
			model_root.position.y = _base_model_y + absf(sin(_anim_t)) * (0.11 if Input.is_action_pressed("sprint") else 0.065)
			model_root.rotation.z = sin(_anim_t) * 0.045
			model_root.rotation.x = 0.08 if Input.is_action_pressed("sprint") else 0.03
		else:
			_anim_t += delta * 2.4
			model_root.position.y = _base_model_y + sin(_anim_t) * 0.018
			model_root.rotation.z = lerpf(model_root.rotation.z, 0.0, 0.15)
			model_root.rotation.x = lerpf(model_root.rotation.x, 0.0, 0.15)

	# Keep camera pivot smoothly tracking player
	if cam_pivot != null:
		cam_pivot.position = cam_pivot.position.lerp(Vector3(0.0, 1.15, 0.0), clampf(8.0 * delta, 0.0, 1.0))


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		var mb: InputEventMouseButton = event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			set_camera_zoom(ortho_size - 1.5)
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			set_camera_zoom(ortho_size + 1.5)
