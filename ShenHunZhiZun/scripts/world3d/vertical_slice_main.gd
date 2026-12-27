extends Node3D
## Root controller for the continuous 3D Tengjia City vertical slice.

@onready var world_3d: Slice3DBuilder = $Slice3DBuilder
@onready var hud: RpgHud3D = $RpgHud3D


func _ready() -> void:
	if hud != null and world_3d != null:
		hud.setup(world_3d)
