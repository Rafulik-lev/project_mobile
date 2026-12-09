import json
import re
from datetime import datetime, timedelta, timezone
from openai import AsyncOpenAI
from app.core.config import settings

_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None

TASK_PROMPT_TEMPLATE = """
Ты — умный ИИ-помощник в таск-менеджере.
Преобразуй текст пользователя в JSON-объект задачи.

ТЕКУЩАЯ ДАТА И ВРЕМЯ: {current_time} (формат ISO: YYYY-MM-DDTHH:MM:SS)

Правила:
1. "title": Краткое название (до 100 символов).
2. "description": Подробное описание (если есть).
3. "deadline": Если есть слова "завтра", "до 18:00", "в пятницу", вычисли дату в формате ISO (YYYY-MM-DDTHH:MM:SS). Если время не указано — ставь 18:00. Если даты нет — null.
4. "priority": "low", "medium" или "high".
5. "assignee_hint": Имя человека (или null).

Отвечай строго валидным JSON без markdown.
"""

ASSIGN_PROMPT = """Ты помощник по распределению задач. 
Тебе дают задачу и список участников с их текущей загрузкой (кол-во активных задач и дедлайны).
Выбери 1-2 наиболее подходящих исполнителя. Верни JSON:
{"suggestions":[{"user_id":"...","reason":"почему"}]}"""

SUMMARIZE_PROMPT = """Ты PM-ассистент. По метрикам команды составь краткий отчёт (3-5 предложений): 
что сделано, что в риске, что просрочено, что рекомендовать. Пиши по-русски."""

CONFLICT_PROMPT = """Ты PM-ассистент. Тебе дают список исполнителей с пересекающимися дедлайнами.
Сформулируй короткое предупреждение и 1-2 варианта решения. Пиши по-русски."""

async def _chat(system: str, user: str, json_mode: bool = False) -> str:
    if not _client:
        raise RuntimeError("AI disabled: no API key")
    kwargs = dict(model=settings.AI_MODEL,
                  messages=[{"role": "system", "content": system},
                            {"role": "user", "content": user}])
    if json_mode: kwargs["response_format"] = {"type": "json_object"}
    r = await _client.chat.completions.create(**kwargs)
    return r.choices[0].message.content

# --- УМНЫЙ ПАРСЕР БЕЗ ИИ ---
def parse_task_manual(text: str) -> dict:
    text_lower = text.lower()
    
    # Получаем текущее время с учетом часового пояса
    tz = timezone(timedelta(hours=settings.TIMEZONE_OFFSET))
    now = datetime.now(tz)
    
    deadline = None
    
    # 1. "завтра"
    if "завтра" in text_lower:
        deadline = now + timedelta(days=1)
    elif "послезавтра" in text_lower:
        deadline = now + timedelta(days=2)
    # 2. "через час"
    elif "через час" in text_lower or "через 1 час" in text_lower:
        deadline = now + timedelta(hours=1)
    # 3. Время "до 13:00"
    else:
        time_match = re.search(r'(?:до|в)\s*(\d{1,2}):(\d{2})', text_lower)
        if time_match:
            hour = int(time_match.group(1))
            minute = int(time_match.group(2))
            deadline = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
            if deadline < now:
                deadline += timedelta(days=1)

    # Если время не указано (например, просто "завтра"), ставим 18:00
    if deadline and deadline.hour == 0 and deadline.minute == 0:
        deadline = deadline.replace(hour=18, minute=0)

    priority = "medium"
    if any(w in text_lower for w in ["срочно", "важно", "критично", "asap"]):
        priority = "high"
    elif any(w in text_lower for w in ["потом", "не срочно"]):
        priority = "low"

    title = re.sub(r'(?:завтра|послезавтра|через \d+ час[а-я]*|до \d{1,2}:\d{2}|в \d{1,2}:\d{2})', '', text, flags=re.IGNORECASE)
    title = title.strip()
    if len(title) > 100: title = title[:100] + "..."

    return {
        "title": title or "Новая задача",
        "description": text,
        "deadline": deadline.isoformat() if deadline else None,
        "priority": priority,
        "assignee_hint": None
    }

async def parse_task(text: str) -> dict:
    if _client:
        try:
            now_str = datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
            system_prompt = TASK_PROMPT_TEMPLATE.format(current_time=now_str)
            response = await _chat(system_prompt, text, json_mode=True)
            parsed = json.loads(response)
            
            if parsed.get("deadline"):
                try:
                    datetime.fromisoformat(parsed["deadline"].replace('Z', '+00:00'))
                except ValueError:
                    parsed["deadline"] = None
            return parsed
        except Exception as e:
            print(f"AI Error: {e}. Используем ручной парсер.")
            
    # Если ИИ нет или он упал - используем ручной парсер
    return parse_task_manual(text)

async def suggest_assignees(task_title: str, task_desc: str, members: list[dict]) -> dict:
    if not _client:
        if not members: return {"suggestions": []}
        best = min(members, key=lambda m: m["active_tasks"])
        return {"suggestions": [{"user_id": best["user_id"], "reason": "наименьшая загрузка"}]}
    payload = {"task": {"title": task_title, "description": task_desc}, "members": members}
    return json.loads(await _chat(ASSIGN_PROMPT, json.dumps(payload, ensure_ascii=False), json_mode=True))

async def summarize_stats(stats: dict) -> str:
    if not _client:
        return f"Всего задач: {stats['total']}, выполнено: {stats['done']}, просрочено: {stats['overdue']}."
    return await _chat(SUMMARIZE_PROMPT, json.dumps(stats, ensure_ascii=False))

async def explain_conflicts(conflicts: list[dict]) -> str:
    if not _client:
        return f"Найдено конфликтов: {len(conflicts)}."
    return await _chat(CONFLICT_PROMPT, json.dumps(conflicts, ensure_ascii=False))