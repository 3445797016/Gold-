class_name CultivationInterface
extends RefCounted
## Extensible cultivation realm ladder & hooks (canon Ch.2-3 order).

const CANON_REALMS: Array[String] = [
	"凝血境", "神勇境", "魂变境", "阴虚境", "阳实境",
	"昭王境", "皇极境", "四尊境", "帝权境", "朝圣境",
	"化神境", "虚天境", "破天境"
]


static func get_realm_name(index: int) -> String:
	if index < 0:
		return CANON_REALMS[0]
	if index >= CANON_REALMS.size():
		return "%s（高阶）" % CANON_REALMS[CANON_REALMS.size() - 1]
	return CANON_REALMS[index]


static func can_breakthrough(current_index: int, _qi_value: float) -> bool:
	return current_index + 1 < CANON_REALMS.size()


# Future module interface hooks (intentionally minimal contracts for V6.6+):
static func get_armor_soul_slot(_player_state: Dictionary) -> Dictionary:
	return {"id": "pending", "name": "待觉醒", "grade": null}
