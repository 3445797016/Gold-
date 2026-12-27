class_name CameraRig
extends Camera2D
## Smooth isometric camera following player with configurable zoom clamp.

@export var min_zoom: float = 0.45
@export var max_zoom: float = 1.65
@export var zoom_step: float = 0.1
@export var follow_speed: float = 8.0


func _ready() -> void:
	zoom = Vector2(0.9, 0.9)
	position_smoothing_enabled = true
	position_smoothing_speed = follow_speed


func zoom_by(delta_steps: float) -> void:
	var next_z: float = clampf(zoom.x + delta_steps * zoom_step, min_zoom, max_zoom)
	zoom = Vector2(next_z, next_z)
