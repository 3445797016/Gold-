class_name CombatInterface
extends RefCounted
## Extension contracts for V6.7+ real-time combat, martial skills, arcanist arrays,
## spirit beasts, equipment/yuan weapons, pills, and sect/world event systems.


static func evaluate_attack_stub(attacker_realm_idx: int, defender_realm_idx: int, base_power: float) -> float:
	var diff: float = float(attacker_realm_idx - defender_realm_idx)
	return maxf(1.0, base_power * (1.0 + diff * 0.25))


static func describe_reserved_systems() -> Array[String]:
	return [
		"ArmorSoul（铠魂系统）",
		"CultivationRealm（修炼境界系统）",
		"CultivationArt（功法系统）",
		"MartialSkill（武技系统）",
		"Arcanist（奥术师系统）",
		"YuanBeast（元兽系统）",
		"Equipment（装备与元兵系统）",
		"AlchemyPill（丹药系统）",
		"Gathering（资源采集系统）",
		"FactionSect（家族及宗门系统）",
		"NpcAI（NPC行为系统）",
		"RealtimeCombat（实时战斗系统）",
		"SecretRealm（秘境传承系统）",
		"QuestSystem（主线与支线任务系统）",
		"WorldEvents（世界事件系统）",
	]
