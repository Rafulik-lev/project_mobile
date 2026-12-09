from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.task import Task, TaskStatus, task_assignees
from app.models.user import User

async def find_deadline_conflicts(db: AsyncSession, team_id, window_days: int = 3) -> list[dict]:
    rows = (await db.execute(
        select(Task, User)
        .join(task_assignees, task_assignees.c.task_id == Task.id)
        .join(User, User.id == task_assignees.c.user_id)
        .where(Task.team_id == team_id,
               Task.status != TaskStatus.done,
               Task.deadline.is_not(None))
        .order_by(Task.deadline)
    )).all()

    by_user: dict = {}
    for task, user in rows:
        by_user.setdefault(user.id, {"user_id": str(user.id), "full_name": user.full_name, "tasks": []})
        by_user[user.id]["tasks"].append({"task_id": str(task.id), "title": task.title, "deadline": task.deadline.isoformat()})

    conflicts = []
    for uid, info in by_user.items():
        ts = sorted(info["tasks"], key=lambda x: x["deadline"])
        for i in range(len(ts) - 1):
            d1 = datetime.fromisoformat(ts[i]["deadline"])
            d2 = datetime.fromisoformat(ts[i+1]["deadline"])
            if (d2 - d1) <= timedelta(days=window_days):
                conflicts.append({
                    "user_id": uid,
                    "full_name": info["full_name"],
                    "task_ids": [ts[i]["task_id"], ts[i+1]["task_id"]],
                    "message": f"Дедлайны '{ts[i]['title']}' и '{ts[i+1]['title']}' близко ({ts[i]['deadline'][:10]} и {ts[i+1]['deadline'][:10]})",
                })
                break
    return conflicts